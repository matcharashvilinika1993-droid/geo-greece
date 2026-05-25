import { pgTable, text, serial, timestamp, boolean, index } from "drizzle-orm/pg-core";

// Append-only log of admin (and optionally public) login attempts for fraud review.
export const loginAttemptsTable = pgTable(
  "login_attempts",
  {
    id: serial("id").primaryKey(),
    identifier: text("identifier").notNull(), // phone/email used in the attempt
    ip: text("ip"),
    userAgent: text("user_agent"),
    success: boolean("success").notNull(),
    scope: text("scope").notNull().default("admin"), // "admin" | "public"
    reason: text("reason"), // optional failure code
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    createdAtIdx: index("login_attempts_created_at_idx").on(table.createdAt),
    ipIdx: index("login_attempts_ip_idx").on(table.ip),
  }),
);

export type LoginAttempt = typeof loginAttemptsTable.$inferSelect;
