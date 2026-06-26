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
import { ObjectStorageService } from "../lib/objectStorage";
import { getObjectAclPolicy, setObjectAclPolicy } from "../lib/objectAcl";

const objectStorage = new ObjectStorageService();

type RouteLogger = {
  error: (o: object, m: string) => void;
  warn: (o: object, m: string) => void;
};

// Mark a single image object public IF the caller may do so.
// Authorization model:
//   - Allow when the object currently has NO ACL policy (fresh upload — first
//     publisher claims ownership).
//   - Allow when the object's existing ACL owner equals the calling user.
//   - Otherwise refuse: another user owns it, so the caller MUST NOT be able
//     to flip its visibility by simply quoting the path in a listing body.
// This prevents a logged-in attacker from publishing arbitrary known private
// objects via the listings create/update image fields.
async function markListingImagePublic(
  rawUrl: string,
  ownerId: number,
  log: RouteLogger,
) {
  try {
    const objectPath = rawUrl.startsWith("/api/storage/")
      ? rawUrl.slice("/api/storage".length)
      : rawUrl;
    // Only touch private-object entities; ignore data: URLs, external URLs,
    // public-objects, etc.
    if (
      !objectPath.startsWith("/objects/") &&
      !objectPath.startsWith("https://storage.googleapis.com/")
    ) {
      return;
    }
    const normalized = objectStorage.normalizeObjectEntityPath(objectPath);
    if (!normalized.startsWith("/objects/")) return;

    const ownerStr = String(ownerId);
    // Primary authorization: the path must lie inside the caller's
    // per-user upload namespace (`/objects/uploads/u-<ownerId>/...`),
    // which is enforced at presigned-URL issuance time. This prevents
    // a logged-in attacker from publishing arbitrary known private
    // objects via the listings image fields.
    const ownerPrefix = `/objects/uploads/u-${ownerStr}/`;
    if (!normalized.startsWith(ownerPrefix)) {
      log.warn(
        { rawUrl, attemptedBy: ownerStr, normalized },
        "Refusing to publish image outside caller's upload namespace",
      );
      return;
    }

    const objectFile = await objectStorage.getObjectEntityFile(normalized);
    // Defense-in-depth: also refuse to overwrite an existing ACL that
    // names a different owner. Should be unreachable given the prefix
    // gate above, but keeps the publish op idempotent and safe even if
    // the path layout changes.
    const existing = await getObjectAclPolicy(objectFile);
    if (existing && existing.owner !== ownerStr) {
      log.warn(
        { rawUrl, attemptedBy: ownerStr, actualOwner: existing.owner },
        "Refusing to publish image owned by a different user",
      );
      return;
    }
    await setObjectAclPolicy(objectFile, {
      owner: ownerStr,
      visibility: "public",
    });
  } catch (err) {
    log.error(
      { err, rawUrl },
      "Failed to set listing image ACL — image may not be viewable",
    );
  }
}

async function publishListingImages(
  imageUrl: string | null | undefined,
  imageUrls: string[] | null | undefined,
  ownerId: number,
  log: RouteLogger,
) {
  const all = new Set<string>();
  if (imageUrl) all.add(imageUrl);
  for (const u of imageUrls ?? []) all.add(u);
  await Promise.all(
    [...all].map((u) => markListingImagePublic(u, ownerId, log)),
  );
}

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

  const {
    category,
    subcategory,
    city,
    listingType,
    search,
    minPrice,
    maxPrice,
    limit = 20,
    offset = 0,
  } = params.data;

  const conditions = [publicVisibilityCondition];
  if (category) conditions.push(eq(listingsTable.category, category));
  if (subcategory) conditions.push(eq(listingsTable.subcategory, subcategory));
  if (city) conditions.push(eq(listingsTable.city, city));
  if (listingType) conditions.push(eq(listingsTable.listingType, listingType));
  if (search) {
    conditions.push(
      or(
        ilike(listingsTable.title, `%${search}%`),
        ilike(listingsTable.category, `%${search}%`),
        ilike(listingsTable.subcategory, `%${search}%`),
      ),
    );
  }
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
    req.log.warn(
      { issues: parsed.error.issues, body: req.body },
      "Listing create validation failed",
    );
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Always derive owner from the session — never from the request body.
  // Even if the client sends userId, we overwrite it here.
  const { userId: _ignored, ...rest } = parsed.data;
  void _ignored;
  const me = req.session.userId!;

  const [listing] = await db
    .insert(listingsTable)
    .values({
      ...rest,
      userId: me,
      imageUrls: rest.imageUrls ?? [],
    })
    .returning();

  // Mark uploaded images as publicly readable. Listings are public by design,
  // so every image attached to a listing must be visible to guests too.
  // ACL set AFTER insert so the listing row exists if the ACL call fails.
  await publishListingImages(listing.imageUrl, listing.imageUrls, me, req.log);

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

  // Join the seller so the detail page shows the real account name/avatar/
  // verified state instead of the denormalized columns on the listing row,
  // which can be stale or empty. Live user data takes precedence; the stored
  // columns remain a fallback if the user record is somehow missing.
  const [row] = await db
    .select({
      listing: listingsTable,
      sellerName: usersTable.name,
      sellerAvatar: usersTable.avatar,
      sellerVerified: usersTable.isVerified,
      sellerPhone: usersTable.phone,
    })
    .from(listingsTable)
    .leftJoin(usersTable, eq(usersTable.id, listingsTable.userId))
    .where(
      and(eq(listingsTable.id, params.data.id), publicVisibilityCondition),
    );

  if (!row) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  const { listing, sellerName, sellerAvatar, sellerVerified, sellerPhone } = row;

  await db
    .update(listingsTable)
    .set({ viewsCount: sql`${listingsTable.viewsCount} + 1` })
    .where(eq(listingsTable.id, listing.id));

  res.json(
    GetListingResponse.parse(
      serializeDates({
        ...listing,
        viewsCount: listing.viewsCount + 1,
        userName: sellerName ?? listing.userName,
        userAvatar: sellerAvatar ?? listing.userAvatar,
        userVerified: sellerVerified ?? listing.userVerified,
        // Only expose the seller's phone to authenticated users. Guests get
        // null so the number can't be scraped from the public API, matching
        // the client-side "Show Phone" auth gate.
        userPhone: req.session.userId ? (sellerPhone ?? null) : null,
      }),
    ),
  );
});

router.patch("/listings/:id", requireAuth, async (req, res): Promise<void> => {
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

  const me = req.session.userId!;
  const [existing] = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }
  if (existing.userId !== me) {
    res.status(403).json({ error: "You can only edit your own listings" });
    return;
  }

  // Strip identity & moderation fields so the owner cannot reassign or self-approve.
  const body = parsed.data as Record<string, unknown>;
  const { userId: _u, status: _s, isFeatured: _f, ...safe } = body;
  void _u;
  void _s;
  void _f;

  const [listing] = await db
    .update(listingsTable)
    .set(safe)
    .where(eq(listingsTable.id, params.data.id))
    .returning();

  // Re-publish ACLs for any (possibly new) images on the updated listing.
  await publishListingImages(listing.imageUrl, listing.imageUrls, me, req.log);

  res.json(UpdateListingResponse.parse(serializeDates(listing)));
});

router.delete("/listings/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const me = req.session.userId!;
  const [existing] = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }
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
  const newCount = newFavorited
    ? existing.favoritesCount + 1
    : Math.max(0, existing.favoritesCount - 1);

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
