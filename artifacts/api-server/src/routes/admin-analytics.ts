import { Router, type IRouter } from "express";
import { sql, desc, gte } from "drizzle-orm";
import { db, visitorSessionsTable, loginAttemptsTable, usersTable, listingsTable } from "@workspace/db";
import {
  GetOnlineVisitorsResponse,
  GetAnalyticsTrafficQueryParams,
  GetAnalyticsTrafficResponse,
  GetLoginAttemptsQueryParams,
  GetLoginAttemptsResponse,
  GetAdminSettingsResponse,
  UpdateAdminSettingParams,
  UpdateAdminSettingBody,
  UpdateAdminSettingResponse,
} from "@workspace/api-zod";
import { serializeDates } from "../lib/serialize";
import { getAllSettings, upsertSetting } from "../lib/settings";
import { isAllowedSettingKey } from "./settings";

const router: IRouter = Router();

router.get("/admin/settings", async (_req, res): Promise<void> => {
  const all = await getAllSettings();
  res.json(GetAdminSettingsResponse.parse(all));
});

router.put("/admin/settings/:key", async (req, res): Promise<void> => {
  const params = UpdateAdminSettingParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  if (!isAllowedSettingKey(params.data.key)) {
    res.status(400).json({ error: "Unknown setting key" });
    return;
  }
  const body = UpdateAdminSettingBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }
  // For announcement we stamp updatedAt server-side if the admin sent an active payload.
  let value: Record<string, unknown> = body.data;
  if (params.data.key === "announcement" && value && typeof value === "object" && value.active) {
    value = { ...value, updatedAt: new Date().toISOString() };
  }
  await upsertSetting(params.data.key, value);
  res.json(UpdateAdminSettingResponse.parse(value));
});

router.get("/admin/analytics/online", async (_req, res): Promise<void> => {
  const cutoff = new Date(Date.now() - 90_000);
  const rows = await db
    .select()
    .from(visitorSessionsTable)
    .where(gte(visitorSessionsTable.lastSeen, cutoff))
    .orderBy(desc(visitorSessionsTable.lastSeen));
  res.json(GetOnlineVisitorsResponse.parse(serializeDates(rows)));
});

router.get("/admin/analytics/traffic", async (req, res): Promise<void> => {
  const q = GetAnalyticsTrafficQueryParams.safeParse(req.query);
  const days = q.success && q.data.days ? Math.min(90, Math.max(1, q.data.days)) : 14;

  // Build a continuous day series so charts don't have gaps even on quiet days.
  const series = await db.execute<{ day: Date }>(sql`
    SELECT generate_series(
      date_trunc('day', NOW()) - (${days - 1} || ' days')::interval,
      date_trunc('day', NOW()),
      '1 day'
    )::date AS day
  `);

  const [visits, signups, listings] = await Promise.all([
    db.execute<{ day: Date; n: number }>(sql`
      SELECT date_trunc('day', first_seen)::date AS day, COUNT(DISTINCT session_key)::int AS n
      FROM visitor_sessions
      WHERE first_seen >= NOW() - (${days} || ' days')::interval
      GROUP BY 1
    `),
    db.execute<{ day: Date; n: number }>(sql`
      SELECT date_trunc('day', created_at)::date AS day, COUNT(*)::int AS n
      FROM ${usersTable}
      WHERE created_at >= NOW() - (${days} || ' days')::interval
      GROUP BY 1
    `),
    db.execute<{ day: Date; n: number }>(sql`
      SELECT date_trunc('day', created_at)::date AS day, COUNT(*)::int AS n
      FROM ${listingsTable}
      WHERE created_at >= NOW() - (${days} || ' days')::interval
      GROUP BY 1
    `),
  ]);

  const visitsMap = new Map(visits.rows.map((r) => [String(r.day).slice(0, 10), Number(r.n)]));
  const signupsMap = new Map(signups.rows.map((r) => [String(r.day).slice(0, 10), Number(r.n)]));
  const listingsMap = new Map(listings.rows.map((r) => [String(r.day).slice(0, 10), Number(r.n)]));

  const out = series.rows.map((row) => {
    const date = String(row.day).slice(0, 10);
    return {
      date,
      visits: visitsMap.get(date) ?? 0,
      signups: signupsMap.get(date) ?? 0,
      listings: listingsMap.get(date) ?? 0,
    };
  });
  res.json(GetAnalyticsTrafficResponse.parse(out));
});

router.get("/admin/analytics/login-attempts", async (req, res): Promise<void> => {
  const q = GetLoginAttemptsQueryParams.safeParse(req.query);
  const limit = q.success && q.data.limit ? Math.min(500, Math.max(1, q.data.limit)) : 100;
  const rows = await db
    .select()
    .from(loginAttemptsTable)
    .orderBy(desc(loginAttemptsTable.createdAt))
    .limit(limit);
  res.json(GetLoginAttemptsResponse.parse(serializeDates(rows)));
});

export default router;
