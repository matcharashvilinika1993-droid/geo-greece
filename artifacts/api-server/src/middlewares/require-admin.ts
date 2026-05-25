import type { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const userId = req.session?.adminUserId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [user] = await db
    .select({ isAdmin: usersTable.isAdmin, isBanned: usersTable.isBanned })
    .from(usersTable)
    .where(eq(usersTable.id, userId));

  if (!user || !user.isAdmin || user.isBanned) {
    req.session.destroy(() => {
      res.status(403).json({ error: "Admin access revoked" });
    });
    return;
  }

  next();
}
