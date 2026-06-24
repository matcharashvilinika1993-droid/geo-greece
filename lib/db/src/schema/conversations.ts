import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const conversationsTable = pgTable("conversations", {
  id: serial("id").primaryKey(),
  participantIds: integer("participant_ids").array().notNull().default([]),
  listingId: integer("listing_id"),
  listingTitle: text("listing_title"),
  otherUserName: text("other_user_name"),
  otherUserAvatar: text("other_user_avatar"),
  otherUserOnline: boolean("other_user_online").notNull().default(false),
  lastMessage: text("last_message"),
  lastMessageAt: timestamp("last_message_at", { withTimezone: true }),
  unreadCount: integer("unread_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const messagesTable = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull(),
  senderId: integer("sender_id").notNull(),
  senderName: text("sender_name"),
  senderAvatar: text("sender_avatar"),
  content: text("content").notNull(),
  messageType: text("message_type").notNull().default("text"),
  isSeen: boolean("is_seen").notNull().default(false),
  // Shadow-ban: the message is persisted and visible to its author, but hidden
  // from the other participant. Admin moderation views still see it.
  isHidden: boolean("is_hidden").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertConversationSchema = createInsertSchema(conversationsTable).omit({ id: true, createdAt: true });
export const insertMessageSchema = createInsertSchema(messagesTable).omit({ id: true, createdAt: true });
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Conversation = typeof conversationsTable.$inferSelect;
export type Message = typeof messagesTable.$inferSelect;
