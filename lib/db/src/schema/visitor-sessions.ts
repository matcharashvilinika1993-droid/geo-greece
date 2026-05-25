import { pgTable, text, serial, timestamp, integer, index } from "drizzle-orm/pg-core";

// One row per active anonymous browser session — upserted via /analytics/ping.
// `lastSeen` is used by admin live-traffic view to decide who's online.
export const visitorSessionsTable = pgTable(
  "visitor_sessions",
  {
    id: serial("id").primaryKey(),
    sessionKey: text("session_key").notNull().unique(),
    ip: text("ip"),
    userAgent: text("user_agent"),
    path: text("path"),
    userId: integer("user_id"),
    firstSeen: timestamp("first_seen", { withTimezone: true }).notNull().defaultNow(),
    lastSeen: timestamp("last_seen", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    lastSeenIdx: index("visitor_sessions_last_seen_idx").on(table.lastSeen),
  }),
);

export type VisitorSession = typeof visitorSessionsTable.$inferSelect;
