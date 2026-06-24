import { Router, type IRouter } from "express";
import { eq, count, desc, ilike, sql, and, gte, lte, inArray } from "drizzle-orm";
import {
  db,
  usersTable,
  listingsTable,
  ordersTable,
  shopperOrdersTable,
  bannersTable,
  conversationsTable,
  messagesTable,
} from "@workspace/db";
import {
  GetAdminStatsResponse,
  GetAdminUsersResponse,
  AdminVerifyUserParams,
  GetUserResponse,
  AdminBanUserParams,
  GetAdminListingsResponse,
  GetAdminListingsQueryParams,
  GetAdminOrdersResponse,
  AdminReleaseEscrowParams,
  AdminReleaseEscrowResponse,
  GetAdminShopperOrdersResponse,
  GetAdminUserParams,
  GetAdminUserResponse,
  UpdateAdminUserParams,
  UpdateAdminUserBody,
  UpdateAdminUserResponse,
  DeleteAdminUserParams,
  UpdateAdminListingParams,
  UpdateAdminListingBody,
  UpdateAdminListingResponse,
  DeleteAdminListingParams,
  CreateAdminOrderBody,
  UpdateAdminOrderParams,
  UpdateAdminOrderBody,
  UpdateAdminOrderResponse,
  AdminRefundEscrowParams,
  AdminRefundEscrowBody,
  AdminRefundEscrowResponse,
  AdminDisputeOrderParams,
  AdminDisputeOrderBody,
  AdminDisputeOrderResponse,
  AdminCashVerifyOrderParams,
  AdminCashVerifyOrderBody,
  AdminCashVerifyOrderResponse,
} from "@workspace/api-zod";
import { serializeDates } from "../lib/serialize";

const router: IRouter = Router();

router.get("/admin/stats", async (_req, res): Promise<void> => {
  const [totalUsersRow] = await db.select({ count: count() }).from(usersTable);
  const [totalListingsRow] = await db.select({ count: count() }).from(listingsTable);
  const [totalOrdersRow] = await db.select({ count: count() }).from(ordersTable);
  const [activeBannersRow] = await db.select({ count: count() }).from(bannersTable).where(eq(bannersTable.isActive, true));
  const [pendingShopperRow] = await db
    .select({ count: count() })
    .from(shopperOrdersTable)
    .where(eq(shopperOrdersTable.status, "requested"));

  const escrowOrders = await db
    .select({ amount: ordersTable.totalAmount })
    .from(ordersTable)
    .where(eq(ordersTable.escrowStatus, "funds_held"));
  const escrowHeld = escrowOrders.reduce((sum, o) => sum + (o.amount ?? 0), 0);

  const allOrders = await db.select({ amount: ordersTable.totalAmount }).from(ordersTable);
  const totalRevenue = allOrders.reduce((sum, o) => sum + (o.amount ?? 0), 0);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [newUsersRow] = await db
    .select({ count: count() })
    .from(usersTable)
    .where(sql`${usersTable.createdAt} >= ${todayStart}`);

  const [newListingsRow] = await db
    .select({ count: count() })
    .from(listingsTable)
    .where(sql`${listingsTable.createdAt} >= ${todayStart}`);

  res.json(GetAdminStatsResponse.parse({
    totalUsers: totalUsersRow?.count ?? 0,
    totalListings: totalListingsRow?.count ?? 0,
    totalOrders: totalOrdersRow?.count ?? 0,
    escrowHeld,
    totalRevenue,
    pendingShopperOrders: pendingShopperRow?.count ?? 0,
    activeBanners: activeBannersRow?.count ?? 0,
    newUsersToday: newUsersRow?.count ?? 0,
    newListingsToday: newListingsRow?.count ?? 0,
  }));
});

router.get("/admin/users", async (req, res): Promise<void> => {
  const search = typeof req.query.search === "string" ? req.query.search : undefined;
  const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 50;
  const offset = req.query.offset ? parseInt(String(req.query.offset), 10) : 0;

  const users = await db
    .select()
    .from(usersTable)
    .where(search ? ilike(usersTable.name, `%${search}%`) : undefined)
    .orderBy(desc(usersTable.createdAt))
    .limit(limit)
    .offset(offset);

  res.json(GetAdminUsersResponse.parse(serializeDates(users)));
});

router.get("/admin/users/:id", async (req, res): Promise<void> => {
  const params = GetAdminUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, params.data.id));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(GetAdminUserResponse.parse(serializeDates(user)));
});

router.patch("/admin/users/:id", async (req, res): Promise<void> => {
  const params = UpdateAdminUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateAdminUserBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  // Guard: prevent admin from banning / demoting themselves accidentally
  if (params.data.id === req.session.adminUserId && body.data.isBanned === true) {
    res.status(400).json({ error: "You cannot ban your own account" });
    return;
  }

  const [user] = await db
    .update(usersTable)
    .set(body.data)
    .where(eq(usersTable.id, params.data.id))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(UpdateAdminUserResponse.parse(serializeDates(user)));
});

router.delete("/admin/users/:id", async (req, res): Promise<void> => {
  const params = DeleteAdminUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (params.data.id === req.session.adminUserId) {
    res.status(400).json({ error: "You cannot delete your own account" });
    return;
  }

  const userId = params.data.id;

  // Cascade-delete everything that references the user so no orphan listings or
  // broken chats remain. The schema has no DB-level foreign keys (and
  // conversations.participantIds is an array, which can't be one), so we clean
  // up the relations explicitly inside a single transaction — either all of it
  // goes or none of it does.
  const deleted = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.id, userId));
    if (!existing) return null;

    // Every conversation the user takes part in. Deleting these removes the
    // thread for the other participant too, so no broken half-chat is left.
    const convos = await tx
      .select({ id: conversationsTable.id })
      .from(conversationsTable)
      .where(sql`${userId} = ANY(${conversationsTable.participantIds})`);
    const convoIds = convos.map((c) => c.id);

    // Messages inside those conversations (covers the user as both sender and
    // recipient), plus any stray messages they authored elsewhere.
    if (convoIds.length > 0) {
      await tx.delete(messagesTable).where(inArray(messagesTable.conversationId, convoIds));
    }
    await tx.delete(messagesTable).where(eq(messagesTable.senderId, userId));

    // The conversations themselves.
    if (convoIds.length > 0) {
      await tx.delete(conversationsTable).where(inArray(conversationsTable.id, convoIds));
    }

    // The user's listings.
    await tx.delete(listingsTable).where(eq(listingsTable.userId, userId));

    // Finally the user record.
    await tx.delete(usersTable).where(eq(usersTable.id, userId));
    return existing;
  });

  if (!deleted) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.sendStatus(204);
});

router.patch("/admin/users/:id/verify", async (req, res): Promise<void> => {
  const params = AdminVerifyUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [user] = await db
    .update(usersTable)
    .set({ isVerified: true })
    .where(eq(usersTable.id, params.data.id))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(GetUserResponse.parse(serializeDates(user)));
});

router.patch("/admin/users/:id/ban", async (req, res): Promise<void> => {
  const params = AdminBanUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  // Mirror the self-ban guard from PATCH /admin/users/:id so both paths are safe.
  if (params.data.id === req.session.adminUserId) {
    res.status(400).json({ error: "You cannot ban your own account" });
    return;
  }

  const [user] = await db
    .update(usersTable)
    .set({ isBanned: true })
    .where(eq(usersTable.id, params.data.id))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(GetUserResponse.parse(serializeDates(user)));
});

router.get("/admin/listings", async (req, res): Promise<void> => {
  const params = GetAdminListingsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const { search, status, category, minPrice, maxPrice, limit = 50, offset = 0 } = params.data;

  const conditions = [];
  if (search) conditions.push(ilike(listingsTable.title, `%${search}%`));
  if (status) conditions.push(eq(listingsTable.status, status));
  if (category) conditions.push(eq(listingsTable.category, category));
  if (minPrice != null) conditions.push(gte(listingsTable.price, minPrice));
  if (maxPrice != null) conditions.push(lte(listingsTable.price, maxPrice));

  const listings = await db
    .select()
    .from(listingsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(listingsTable.createdAt))
    .limit(limit)
    .offset(offset);

  res.json(GetAdminListingsResponse.parse(serializeDates(listings)));
});

router.patch("/admin/listings/:id", async (req, res): Promise<void> => {
  const params = UpdateAdminListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateAdminListingBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [listing] = await db
    .update(listingsTable)
    .set(body.data)
    .where(eq(listingsTable.id, params.data.id))
    .returning();
  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }
  res.json(UpdateAdminListingResponse.parse(serializeDates(listing)));
});

router.delete("/admin/listings/:id", async (req, res): Promise<void> => {
  const params = DeleteAdminListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db.delete(listingsTable).where(eq(listingsTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }
  res.sendStatus(204);
});

router.get("/admin/orders", async (_req, res): Promise<void> => {
  const orders = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt));
  res.json(GetAdminOrdersResponse.parse(serializeDates(orders)));
});

router.post("/admin/orders/:id/release", async (req, res): Promise<void> => {
  const params = AdminReleaseEscrowParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const order = await transitionOrder(
    params.data.id,
    "funds_released",
    "RELEASED to seller",
    undefined,
    req.session.adminUserId ?? null,
  );
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json(AdminReleaseEscrowResponse.parse(serializeDates(order)));
});

router.get("/admin/shopper", async (_req, res): Promise<void> => {
  const orders = await db.select().from(shopperOrdersTable).orderBy(desc(shopperOrdersTable.createdAt));
  res.json(GetAdminShopperOrdersResponse.parse(serializeDates(orders)));
});

// Helper — appends an audit note line so admins can see who did what and when.
function appendNote(existing: string | null | undefined, addition: string, adminId: number | null): string {
  const stamp = new Date().toISOString();
  const line = `[${stamp}] admin#${adminId ?? "?"} — ${addition}`;
  return existing ? `${existing}\n${line}` : line;
}

router.post("/admin/orders/create", async (req, res): Promise<void> => {
  const parsed = CreateAdminOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  // Cash orders entered by admin are pre-verified; escrow goes to funds_held; card is none.
  const escrowStatus =
    parsed.data.paymentMethod === "escrow" ? "funds_held"
    : parsed.data.paymentMethod === "cash" ? "cash_verified"
    : "none";
  const adminId = req.session.adminUserId ?? null;
  const [order] = await db.insert(ordersTable).values({
    ...parsed.data,
    currency: parsed.data.currency ?? "EUR",
    escrowStatus,
    notes: appendNote(parsed.data.notes ?? null, `manually created (${parsed.data.paymentMethod})`, adminId),
  }).returning();
  res.status(201).json(UpdateAdminOrderResponse.parse(serializeDates(order)));
});

router.patch("/admin/orders/:id", async (req, res): Promise<void> => {
  const params = UpdateAdminOrderParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const body = UpdateAdminOrderBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }
  const [order] = await db.update(ordersTable).set(body.data).where(eq(ordersTable.id, params.data.id)).returning();
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }
  res.json(UpdateAdminOrderResponse.parse(serializeDates(order)));
});

async function transitionOrder(
  orderId: number,
  newStatus: "funds_released" | "refunded" | "disputed" | "cash_verified",
  noteText: string,
  reqNotes: string | undefined,
  adminId: number | null,
) {
  const [existing] = await db.select().from(ordersTable).where(eq(ordersTable.id, orderId));
  if (!existing) return null;
  const composedNote = appendNote(existing.notes, reqNotes ? `${noteText} — ${reqNotes}` : noteText, adminId);
  const [order] = await db
    .update(ordersTable)
    .set({ escrowStatus: newStatus, notes: composedNote })
    .where(eq(ordersTable.id, orderId))
    .returning();
  return order;
}

router.post("/admin/orders/:id/refund", async (req, res): Promise<void> => {
  const params = AdminRefundEscrowParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const body = AdminRefundEscrowBody.safeParse(req.body ?? {});
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }
  const order = await transitionOrder(params.data.id, "refunded", "REFUNDED to buyer", body.data.notes, req.session.adminUserId ?? null);
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }
  res.json(AdminRefundEscrowResponse.parse(serializeDates(order)));
});

router.post("/admin/orders/:id/dispute", async (req, res): Promise<void> => {
  const params = AdminDisputeOrderParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const body = AdminDisputeOrderBody.safeParse(req.body ?? {});
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }
  const order = await transitionOrder(params.data.id, "disputed", "DISPUTE opened", body.data.notes, req.session.adminUserId ?? null);
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }
  res.json(AdminDisputeOrderResponse.parse(serializeDates(order)));
});

router.post("/admin/orders/:id/cash-verify", async (req, res): Promise<void> => {
  const params = AdminCashVerifyOrderParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const body = AdminCashVerifyOrderBody.safeParse(req.body ?? {});
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }
  const order = await transitionOrder(params.data.id, "cash_verified", "CASH payment verified", body.data.notes, req.session.adminUserId ?? null);
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }
  res.json(AdminCashVerifyOrderResponse.parse(serializeDates(order)));
});

export default router;
