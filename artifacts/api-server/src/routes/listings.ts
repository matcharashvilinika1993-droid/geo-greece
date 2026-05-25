import { Router, type IRouter } from "express";
import { eq, and, gte, lte, ilike, desc, sql, or, isNull } from "drizzle-orm";
import { db, listingsTable, usersTable } from "@workspace/db";
import {
  GetListingsQueryParams,
  GetListingParams,
  GetListingResponse,
  UpdateListingParams,
  UpdateListingBody,
  UpdateListingResponse,
  DeleteListingParams,
  ToggleFavoriteListingParams,
  ToggleFavoriteListingResponse,
  GetListingsResponse,
  GetVipListingsResponse,
  GetRecentListingsQueryParams,
  GetRecentListingsResponse,
  CreateListingBody,
} from "@workspace/api-zod";
import { serializeDates } from "../lib/serialize";
import { requireAuth } from "../middlewares/require-auth";

const router: IRouter = Router();

// Common filter for public-facing listing queries:
//   - listing is approved
//   - the owning user is NOT shadow-banned and NOT fully banned
// Implemented as a NOT EXISTS subquery so we don't have to JOIN every public route.
const publicVisibilityCondition = and(
  eq(listingsTable.status, "approved"),
  sql`NOT EXISTS (SELECT 1 FROM ${usersTable} WHERE ${usersTable.id} = ${listingsTable.userId} AND (${usersTable.isShadowBanned} = true OR ${usersTable.isBanned} = true))`,
);

router.get("/listings", async (req, res): Promise<void> => {
  const params = GetListingsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { category, subcategory, city, listingType, search, minPrice, maxPrice, limit = 20, offset = 0 } = params.data;

  const conditions = [publicVisibilityCondition];
  if (category) conditions.push(eq(listingsTable.category, category));
  if (subcategory) conditions.push(eq(listingsTable.subcategory, subcategory));
  if (city) conditions.push(eq(listingsTable.city, city));
  if (listingType) conditions.push(eq(listingsTable.listingType, listingType));
  if (search) conditions.push(ilike(listingsTable.title, `%${search}%`));
  if (minPrice != null) conditions.push(gte(listingsTable.price, minPrice));
  if (maxPrice != null) conditions.push(lte(listingsTable.price, maxPrice));

  const listings = await db
    .select()
    .from(listingsTable)
    .where(and(...conditions))
    .orderBy(
      sql`CASE WHEN ${listingsTable.isFeatured} = true THEN 0 ELSE 1 END`,
      sql`CASE WHEN ${listingsTable.listingType} = 'vip' THEN 0 WHEN ${listingsTable.listingType} = 'top' THEN 1 ELSE 2 END`,
      desc(listingsTable.createdAt),
    )
    .limit(limit)
    .offset(offset);

  res.json(GetListingsResponse.parse(serializeDates(listings)));
});

router.post("/listings", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateListingBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ issues: parsed.error.issues, body: req.body }, "Listing create validation failed");
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Always derive owner from the session — never from the request body.
  // Even if the client sends userId, we overwrite it here.
  const { userId: _ignored, ...rest } = parsed.data;
  void _ignored;
  const me = req.session.userId!;

  const [listing] = await db.insert(listingsTable).values({
    ...rest,
    userId: me,
    imageUrls: rest.imageUrls ?? [],
  }).returning();

  req.log.info({ listingId: listing.id, userId: me }, "Listing created");
  res.status(201).json(GetListingResponse.parse(serializeDates(listing)));
});

router.get("/listings/vip", async (_req, res): Promise<void> => {
  const listings = await db
    .select()
    .from(listingsTable)
    .where(and(eq(listingsTable.listingType, "vip"), publicVisibilityCondition))
    .orderBy(
      sql`CASE WHEN ${listingsTable.isFeatured} = true THEN 0 ELSE 1 END`,
      desc(listingsTable.createdAt),
    )
    .limit(10);

  res.json(GetVipListingsResponse.parse(serializeDates(listings)));
});

router.get("/listings/recent", async (req, res): Promise<void> => {
  const params = GetRecentListingsQueryParams.safeParse(req.query);
  const limit = params.success ? (params.data.limit ?? 12) : 12;

  const listings = await db
    .select()
    .from(listingsTable)
    .where(publicVisibilityCondition)
    .orderBy(
      sql`CASE WHEN ${listingsTable.isFeatured} = true THEN 0 ELSE 1 END`,
      desc(listingsTable.createdAt),
    )
    .limit(limit);

  res.json(GetRecentListingsResponse.parse(serializeDates(listings)));
});

router.get("/listings/:id", async (req, res): Promise<void> => {
  const params = GetListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [listing] = await db
    .select()
    .from(listingsTable)
    .where(and(eq(listingsTable.id, params.data.id), publicVisibilityCondition));

  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  await db
    .update(listingsTable)
    .set({ viewsCount: sql`${listingsTable.viewsCount} + 1` })
    .where(eq(listingsTable.id, listing.id));

  res.json(GetListingResponse.parse(serializeDates({ ...listing, viewsCount: listing.viewsCount + 1 })));
});

router.patch("/listings/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateListingParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateListingBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const me = req.session.userId!;
  const [existing] = await db.select().from(listingsTable).where(eq(listingsTable.id, params.data.id));
  if (!existing) { res.status(404).json({ error: "Listing not found" }); return; }
  if (existing.userId !== me) {
    res.status(403).json({ error: "You can only edit your own listings" });
    return;
  }

  // Strip identity & moderation fields so the owner cannot reassign or self-approve.
  const body = parsed.data as Record<string, unknown>;
  const { userId: _u, status: _s, isFeatured: _f, ...safe } = body;
  void _u; void _s; void _f;

  const [listing] = await db.update(listingsTable).set(safe).where(eq(listingsTable.id, params.data.id)).returning();
  res.json(UpdateListingResponse.parse(serializeDates(listing)));
});

router.delete("/listings/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteListingParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const me = req.session.userId!;
  const [existing] = await db.select().from(listingsTable).where(eq(listingsTable.id, params.data.id));
  if (!existing) { res.status(404).json({ error: "Listing not found" }); return; }
  if (existing.userId !== me) {
    res.status(403).json({ error: "You can only delete your own listings" });
    return;
  }

  await db.delete(listingsTable).where(eq(listingsTable.id, params.data.id));
  res.sendStatus(204);
});

router.patch("/listings/:id/favorite", async (req, res): Promise<void> => {
  const params = ToggleFavoriteListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  const newFavorited = !existing.isFavorited;
  const newCount = newFavorited ? existing.favoritesCount + 1 : Math.max(0, existing.favoritesCount - 1);

  const [listing] = await db
    .update(listingsTable)
    .set({ isFavorited: newFavorited, favoritesCount: newCount })
    .where(eq(listingsTable.id, params.data.id))
    .returning();

  res.json(ToggleFavoriteListingResponse.parse(serializeDates(listing)));
});

// Suppress unused-import warning while keeping it imported for potential future use.
void or;
void isNull;

export default router;
