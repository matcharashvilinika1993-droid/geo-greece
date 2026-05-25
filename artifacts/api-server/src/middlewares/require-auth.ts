import type { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";

// Gates a route on a real, server-trusted user session. Verifies the user
// still exists and isn't banned on every request — localStorage cannot be
// trusted to grant access to checkout, orders, escrow, etc.
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Authentication required", code: "unauthorized" });
    return;
  }
  const [user] = await db
    .select({ id: usersTable.id, isBanned: usersTable.isBanned, isPhoneVerified: usersTable.isPhoneVerified })
    .from(usersTable)
    .where(eq(usersTable.id, userId));
  if (!user) {
    req.session.destroy(() => { res.status(401).json({ error: "Account no longer exists", code: "unauthorized" }); });
    return;
  }
  if (user.isBanned) {
    req.session.destroy(() => { res.status(403).json({ error: "Account suspended", code: "banned" }); });
    return;
  }
  if (!user.isPhoneVerified) {
    res.status(403).json({ error: "Phone number not verified", code: "unverified" });
    return;
  }
  next();
}
