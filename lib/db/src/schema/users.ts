import { pgTable, text, serial, timestamp, boolean, real, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  passwordHash: text("password_hash"),
  isPhoneVerified: boolean("is_phone_verified").notNull().default(false),
  avatar: text("avatar"),
  bio: text("bio"),
  city: text("city"),
  isVerified: boolean("is_verified").notNull().default(false),
  isBanned: boolean("is_banned").notNull().default(false),
  isChatBanned: boolean("is_chat_banned").notNull().default(false),
  isShadowBanned: boolean("is_shadow_banned").notNull().default(false),
  adminNotes: text("admin_notes"),
  isAdmin: boolean("is_admin").notNull().default(false),
  isOnline: boolean("is_online").notNull().default(false),
  rating: real("rating").notNull().default(0),
  reviewsCount: integer("reviews_count").notNull().default(0),
  followersCount: integer("followers_count").notNull().default(0),
  followingCount: integer("following_count").notNull().default(0),
  listingsCount: integer("listings_count").notNull().default(0),
  membershipType: text("membership_type").notNull().default("regular"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
