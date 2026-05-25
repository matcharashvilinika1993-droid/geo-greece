import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, visitorSessionsTable } from "@workspace/db";
import { PingVisitorBody } from "@workspace/api-zod";

const router: IRouter = Router();

// Best-effort periodic cleanup so the table doesn't grow forever. Must be
// declared BEFORE the route handlers below so it actually runs on ping
// traffic (route handlers don't call next() on success).
let lastSweep = 0;
async function maybeSweep() {
  const now = Date.now();
  if (now - lastSweep < 5 * 60_000) return;
  lastSweep = now;
  await db.execute(sql`DELETE FROM visitor_sessions WHERE last_seen < NOW() - INTERVAL '24 hours'`);
}
router.use((_req, _res, next) => { maybeSweep().catch(() => {}); next(); });

// Public — frontend heartbeats every ~30s with current path + sessionKey.
router.post("/analytics/ping", async (req, res): Promise<void> => {
  const parsed = PingVisitorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const ip = (req.headers["x-forwarded-for"]?.toString().split(",")[0].trim()) || req.ip || null;
  const ua = req.headers["user-agent"]?.toString().slice(0, 500) || null;
  const userId = req.session.adminUserId ?? null;

  const [existing] = await db.select().from(visitorSessionsTable).where(eq(visitorSessionsTable.sessionKey, parsed.data.sessionKey));
  if (existing) {
    await db
      .update(visitorSessionsTable)
      .set({ path: parsed.data.path, ip, userAgent: ua, lastSeen: new Date(), userId })
      .where(eq(visitorSessionsTable.sessionKey, parsed.data.sessionKey));
  } else {
    await db.insert(visitorSessionsTable).values({
      sessionKey: parsed.data.sessionKey, path: parsed.data.path, ip, userAgent: ua, userId,
    });
  }
  res.sendStatus(204);
});

export default router;
