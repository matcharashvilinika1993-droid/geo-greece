import { Router, type IRouter } from "express";
import { eq, desc, and, or } from "drizzle-orm";
import { db, ordersTable, listingsTable, usersTable } from "@workspace/db";
import {
  GetOrdersResponse,
  GetOrderResponse,
  GetOrderParams,
  CreateOrderBody,
  UpdateOrderParams,
  UpdateOrderBody,
  UpdateOrderResponse,
  ReleaseEscrowParams,
  ReleaseEscrowResponse,
} from "@workspace/api-zod";
import { serializeDates } from "../lib/serialize";
import { requireAuth } from "../middlewares/require-auth";
import { getPaymentMode } from "../lib/payments";

const router: IRouter = Router();

// Every order route requires a real authenticated session.
router.use("/orders", requireAuth);

// Listing orders — a user only ever sees their own (as buyer OR seller).
// We intentionally do NOT honor arbitrary buyerId/sellerId query params from
// the client; those would let one user enumerate another user's orders.
router.get("/orders", async (req, res): Promise<void> => {
  const me = req.session.userId!;
  const escrowStatus = typeof req.query.escrowStatus === "string" ? req.query.escrowStatus : undefined;
  const role = typeof req.query.role === "string" ? req.query.role : undefined; // "buyer" | "seller"

  const conditions = [];
  if (role === "buyer") conditions.push(eq(ordersTable.buyerId, me));
  else if (role === "seller") conditions.push(eq(ordersTable.sellerId, me));
  else conditions.push(or(eq(ordersTable.buyerId, me), eq(ordersTable.sellerId, me))!);
  if (escrowStatus) conditions.push(eq(ordersTable.escrowStatus, escrowStatus));

  const orders = await db
    .select()
    .from(ordersTable)
    .where(and(...conditions))
    .orderBy(desc(ordersTable.createdAt));

  res.json(GetOrdersResponse.parse(serializeDates(orders)));
});

// Placing an order:
//   - buyer is derived from the session, never from request body
//   - listing must exist and be in an active state
//   - buyer must not be the seller (no self-purchase)
//   - totalAmount is taken from the live listing price, never from the body
//   - in TEST MODE we mark escrow as "test_hold" so success can never be
//     confused with real money having moved
router.post("/orders", async (req, res): Promise<void> => {
  const me = req.session.userId!;
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [listing] = await db.select().from(listingsTable).where(eq(listingsTable.id, parsed.data.listingId));
  if (!listing) {
    res.status(404).json({ error: "Listing not found", code: "listing_not_found" });
    return;
  }
  if (listing.status !== "approved") {
    res.status(409).json({ error: "Listing is not available for purchase", code: "listing_inactive" });
    return;
  }
  if (listing.userId === me) {
    res.status(403).json({ error: "You cannot purchase your own listing", code: "self_purchase" });
    return;
  }
  if (listing.price == null || listing.price <= 0) {
    res.status(409).json({ error: "Listing has no purchasable price", code: "no_price" });
    return;
  }

  const [seller] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, listing.userId));
  const [buyer] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, me));

  const mode = getPaymentMode();
  // Escrow status semantics:
  //   "funds_held"  — real money is being held by a payment provider
  //   "test_hold"   — TEST MODE; intent recorded but nothing was charged
  //   "none"        — off-platform (cash / direct card transfer)
  const escrowStatus =
    parsed.data.paymentMethod === "escrow"
      ? mode.testMode ? "test_hold" : "funds_held"
      : "none";

  const [order] = await db.insert(ordersTable).values({
    listingId: listing.id,
    buyerId: me,
    sellerId: listing.userId,
    totalAmount: listing.price,
    currency: listing.currency ?? "EUR",
    paymentMethod: parsed.data.paymentMethod,
    escrowStatus,
    listingTitle: listing.title,
    listingImage: listing.imageUrl,
    buyerName: buyer?.name,
    sellerName: seller?.name,
  }).returning();

  res.status(201).json(GetOrderResponse.parse(serializeDates(order)));
});

// Fetching a single order — only buyer or seller can read it. This is what
// the success page calls to validate the order really exists and belongs to
// the current user before rendering "Order Placed".
router.get("/orders/:id", async (req, res): Promise<void> => {
  const me = req.session.userId!;
  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.data.id));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  if (order.buyerId !== me && order.sellerId !== me) {
    res.status(403).json({ error: "You do not have access to this order" });
    return;
  }
  res.json(GetOrderResponse.parse(serializeDates(order)));
});

// Update is buyer/seller only and can never reassign ownership or amounts.
router.patch("/orders/:id", async (req, res): Promise<void> => {
  const me = req.session.userId!;
  const params = UpdateOrderParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateOrderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [existing] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.data.id));
  if (!existing) { res.status(404).json({ error: "Order not found" }); return; }
  if (existing.buyerId !== me && existing.sellerId !== me) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  // Strict allowlist: PATCH may only mutate free-text notes. Identity, value,
  // and escrow state are all immutable here — escrow transitions MUST go
  // through /orders/:id/release (buyer-only) so seller-initiated PATCH cannot
  // forge an escrow release.
  const body = parsed.data as Record<string, unknown>;
  const safe: Record<string, unknown> = {};
  if (typeof body.notes === "string" || body.notes === null) safe.notes = body.notes;

  if (Object.keys(safe).length === 0) {
    res.status(400).json({ error: "No allowed fields to update", code: "no_updatable_fields" });
    return;
  }

  const [order] = await db.update(ordersTable).set(safe).where(eq(ordersTable.id, params.data.id)).returning();
  res.json(UpdateOrderResponse.parse(serializeDates(order)));
});

// Escrow release — only the BUYER can release funds to the seller, and only
// when the escrow is currently held. TEST MODE releases move to "test_released"
// so the audit trail makes the dry run obvious.
router.post("/orders/:id/release", async (req, res): Promise<void> => {
  const me = req.session.userId!;
  const params = ReleaseEscrowParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [existing] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.data.id));
  if (!existing) { res.status(404).json({ error: "Order not found" }); return; }
  if (existing.buyerId !== me) {
    res.status(403).json({ error: "Only the buyer can release escrow" });
    return;
  }
  if (existing.escrowStatus !== "funds_held" && existing.escrowStatus !== "test_hold") {
    res.status(409).json({ error: `Cannot release escrow in state '${existing.escrowStatus}'` });
    return;
  }

  const next = existing.escrowStatus === "test_hold" ? "test_released" : "funds_released";
  const [order] = await db.update(ordersTable).set({ escrowStatus: next }).where(eq(ordersTable.id, params.data.id)).returning();
  res.json(ReleaseEscrowResponse.parse(serializeDates(order)));
});

export default router;
