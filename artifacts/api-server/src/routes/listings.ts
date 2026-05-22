import { Router, type IRouter } from "express";
import { eq, and, gte, lte, ilike, desc, sql } from "drizzle-orm";
import { db, listingsTable } from "@workspace/db";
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

const router: IRouter = Router();

router.get("/listings", async (req, res): Promise<void> => {
  const params = GetListingsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { category, subcategory, city, listingType, search, minPrice, maxPrice, limit = 20, offset = 0 } = params.data;

  const conditions = [];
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
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(
      sql`CASE WHEN ${listingsTable.listingType} = 'vip' THEN 0 WHEN ${listingsTable.listingType} = 'top' THEN 1 ELSE 2 END`,
      desc(listingsTable.createdAt)
    )
    .limit(limit)
    .offset(offset);

  res.json(GetListingsResponse.parse(serializeDates(listings)));
});

router.post("/listings", async (req, res): Promise<void> => {
  const parsed = CreateListingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [listing] = await db.insert(listingsTable).values({
    ...parsed.data,
    imageUrls: parsed.data.imageUrls ?? [],
  }).returning();

  res.status(201).json(GetListingResponse.parse(serializeDates(listing)));
});

router.get("/listings/vip", async (_req, res): Promise<void> => {
  const listings = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.listingType, "vip"))
    .orderBy(desc(listingsTable.createdAt))
    .limit(10);

  res.json(GetVipListingsResponse.parse(serializeDates(listings)));
});

router.get("/listings/recent", async (req, res): Promise<void> => {
  const params = GetRecentListingsQueryParams.safeParse(req.query);
  const limit = params.success ? (params.data.limit ?? 12) : 12;

  const listings = await db
    .select()
    .from(listingsTable)
    .orderBy(desc(listingsTable.createdAt))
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
    .where(eq(listingsTable.id, params.data.id));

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

router.patch("/listings/:id", async (req, res): Promise<void> => {
  const params = UpdateListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateListingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [listing] = await db
    .update(listingsTable)
    .set(parsed.data)
    .where(eq(listingsTable.id, params.data.id))
    .returning();

  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  res.json(UpdateListingResponse.parse(serializeDates(listing)));
});

router.delete("/listings/:id", async (req, res): Promise<void> => {
  const params = DeleteListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [listing] = await db
    .delete(listingsTable)
    .where(eq(listingsTable.id, params.data.id))
    .returning();

  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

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

export default router;
