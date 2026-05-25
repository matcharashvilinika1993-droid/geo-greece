import { pgTable, text, serial, timestamp, jsonb } from "drizzle-orm/pg-core";

export const homepageConfigTable = pgTable("homepage_config", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type HomepageConfig = typeof homepageConfigTable.$inferSelect;
