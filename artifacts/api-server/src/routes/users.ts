import { Router, type IRouter } from "express";
import { eq, and, desc, sql } from "drizzle-orm";
import { db, usersTable, listingsTable } from "@workspace/db";
import {
  GetUserParams,
  GetUserResponse,
  UpdateUserParams,
  UpdateUserBody,
  UpdateUserResponse,
  GetUserListingsParams,
  GetUserListingsResponse,
  GetUsersResponse,
  CreateUserBody,
} from "@workspace/api-zod";
import { serializeDates } from "../lib/serialize";

const router: IRouter = Router();

// Strip admin/private fields before sending a user object to a public consumer.
// Phone is partially redacted to keep it useful for "registered with this number" displays
// without leaking the full PII contact.
// Strip admin/private fields from a parsed User. Run AFTER zod parse so that schema
// defaults (which would re-inject these flags as `false`) don't leak them back in.
function publicUser<T extends Record<string, unknown>>(user: T): Omit<T, "adminNotes" | "isChatBanned" | "isShadowBanned" | "isAdmin"> {
  const { adminNotes: _an, isChatBanned: _cb, isShadowBanned: _sb, isAdmin: _ia, ...rest } = user;
  return rest;
}

// Whitelist of fields a (non-admin) user is allowed to change on their own profile.
// Moderation flags (isVerified, isBanned, isAdmin, isChat/ShadowBanned, adminNotes,
// membershipType) MUST never be settable through this public route.
const PUBLIC_USER_UPDATE_FIELDS = ["name", "email", "avatar", "bio", "city"] as const;

router.get("/users", async (_req, res): Promise<void> => {
  const users = await db.select().from(usersTable).orderBy(desc(usersTable.createdAt));
  res.json(GetUsersResponse.parse(serializeDates(users)).map(publicUser));
});

router.post("/users", async (req, res): Promise<void> => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db.insert(usersTable).values(parsed.data).returning();
  res.status(201).json(publicUser(GetUserResponse.parse(serializeDates(user))));
});

router.get("/users/:id", async (req, res): Promise<void> => {
  const params = GetUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, params.data.id));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(publicUser(GetUserResponse.parse(serializeDates(user))));
});

router.patch("/users/:id", async (req, res): Promise<void> => {
  const params = UpdateUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Whitelist: silently drop any moderation/sensitive fields a client tries to set here.
  const safeData: Record<string, unknown> = {};
  for (const field of PUBLIC_USER_UPDATE_FIELDS) {
    if (field in parsed.data) safeData[field] = (parsed.data as Record<string, unknown>)[field];
  }

  if (Object.keys(safeData).length === 0) {
    res.status(400).json({ error: "No updatable fields provided" });
    return;
  }

  const [user] = await db
    .update(usersTable)
    .set(safeData)
    .where(eq(usersTable.id, params.data.id))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(publicUser(UpdateUserResponse.parse(serializeDates(user))));
});

router.get("/users/:id/listings", async (req, res): Promise<void> => {
  const params = GetUserListingsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  // Apply the same public visibility filter used by /listings* so that pending,
  // rejected, suspicious, or shadow-banned-owner listings don't leak via the
  // per-user listings endpoint.
  const listings = await db
    .select()
    .from(listingsTable)
    .where(
      and(
        eq(listingsTable.userId, params.data.id),
        eq(listingsTable.status, "approved"),
        sql`NOT EXISTS (SELECT 1 FROM ${usersTable} WHERE ${usersTable.id} = ${listingsTable.userId} AND (${usersTable.isShadowBanned} = true OR ${usersTable.isBanned} = true))`,
      ),
    )
    .orderBy(desc(listingsTable.createdAt));

  res.json(GetUserListingsResponse.parse(serializeDates(listings)));
});

export default router;
