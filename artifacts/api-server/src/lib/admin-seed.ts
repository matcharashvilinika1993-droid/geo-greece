import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { logger } from "./logger";

const DEFAULT_ADMIN_PHONE = "+995000000001";
const DEFAULT_ADMIN_PASSWORD = "Admin@2026";
const DEFAULT_ADMIN_NAME = "Administrator";

export async function ensureAdminUser(): Promise<void> {
  const isProd = process.env.NODE_ENV === "production";
  const phone = process.env.ADMIN_PHONE ?? (isProd ? undefined : DEFAULT_ADMIN_PHONE);
  const password = process.env.ADMIN_PASSWORD ?? (isProd ? undefined : DEFAULT_ADMIN_PASSWORD);
  const name = process.env.ADMIN_NAME ?? DEFAULT_ADMIN_NAME;

  if (!phone || !password) {
    logger.warn("ADMIN_PHONE / ADMIN_PASSWORD not set in production — skipping admin seed");
    return;
  }

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.phone, phone));

  if (existing) {
    if (!existing.isAdmin) {
      await db.update(usersTable).set({ isAdmin: true, isPhoneVerified: true }).where(eq(usersTable.id, existing.id));
      logger.info({ phone }, "Promoted existing user to admin");
    }
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await db.insert(usersTable).values({
    name,
    phone,
    passwordHash,
    isAdmin: true,
    isPhoneVerified: true,
    isVerified: true,
  });

  logger.info({ phone }, "Seeded default admin user");
}
