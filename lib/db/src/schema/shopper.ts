import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const shopperOrdersTable = pgTable("personal_shopper_orders", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  userName: text("user_name"),
  userAvatar: text("user_avatar"),
  brandName: text("brand_name").notNull(),
  itemDescription: text("item_description").notNull(),
  size: text("size"),
  budget: real("budget").notNull(),
  currency: text("currency").notNull().default("EUR"),
  confirmationPhotos: text("confirmation_photos").array().notNull().default([]),
  status: text("status").notNull().default("requested"),
  shippingAddress: text("shipping_address"),
  trackingNumber: text("tracking_number"),
  agentNotes: text("agent_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertShopperOrderSchema = createInsertSchema(shopperOrdersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertShopperOrder = z.infer<typeof insertShopperOrderSchema>;
export type ShopperOrder = typeof shopperOrdersTable.$inferSelect;
