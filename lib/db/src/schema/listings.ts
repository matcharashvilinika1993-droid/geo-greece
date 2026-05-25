import { pgTable, text, serial, timestamp, boolean, real, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const listingsTable = pgTable("listings", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  titleGe: text("title_ge"),
  description: text("description"),
  descriptionGe: text("description_ge"),
  price: real("price"),
  currency: text("currency").notNull().default("EUR"),
  category: text("category").notNull(),
  subcategory: text("subcategory"),
  city: text("city").notNull(),
  listingType: text("listing_type").notNull().default("regular"),
  status: text("status").notNull().default("approved"),
  isFeatured: boolean("is_featured").notNull().default(false),
  imageUrl: text("image_url"),
  imageUrls: text("image_urls").array().notNull().default([]),
  userId: integer("user_id").notNull(),
  userName: text("user_name"),
  userAvatar: text("user_avatar"),
  userVerified: boolean("user_verified").notNull().default(false),
  favoritesCount: integer("favorites_count").notNull().default(0),
  viewsCount: integer("views_count").notNull().default(0),
  isFavorited: boolean("is_favorited").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertListingSchema = createInsertSchema(listingsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertListing = z.infer<typeof insertListingSchema>;
export type Listing = typeof listingsTable.$inferSelect;
