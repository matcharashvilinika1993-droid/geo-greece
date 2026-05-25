import { pgTable, text, serial, timestamp, jsonb } from "drizzle-orm/pg-core";

// Generic key/value store for site-wide admin settings:
//   site_meta, vip_price, maintenance_mode, announcement, ...
export const siteSettingsTable = pgTable("site_settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type SiteSettings = typeof siteSettingsTable.$inferSelect;
