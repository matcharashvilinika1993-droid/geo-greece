import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, conversationsTable, messagesTable, usersTable } from "@workspace/db";
import {
  GetMessagesQueryParams,
  GetMessagesResponse,
  GetMessagesResponseItem,
  SendMessageBody,
  GetConversationsQueryParams,
  GetConversationsResponse,
} from "@workspace/api-zod";
import { serializeDates } from "../lib/serialize";

const router: IRouter = Router();

router.get("/messages", async (req, res): Promise<void> => {
  const params = GetMessagesQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const messages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, params.data.conversationId))
    .orderBy(messagesTable.createdAt);

  res.json(GetMessagesResponse.parse(serializeDates(messages)));
});

router.post("/messages", async (req, res): Promise<void> => {
  const parsed = SendMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Enforce moderation: a user that is banned or chat-restricted cannot send messages.
  const [sender] = await db
    .select({
      isBanned: usersTable.isBanned,
      isChatBanned: usersTable.isChatBanned,
      isShadowBanned: usersTable.isShadowBanned,
    })
    .from(usersTable)
    .where(eq(usersTable.id, parsed.data.senderId));

  if (!sender) {
    res.status(404).json({ error: "Sender not found" });
    return;
  }
  if (sender.isBanned) {
    res.status(403).json({ error: "Your account is banned and cannot send messages." });
    return;
  }
  if (sender.isChatBanned) {
    res.status(403).json({ error: "Your messaging privileges have been restricted by an administrator." });
    return;
  }

  const [message] = await db.insert(messagesTable).values({
    ...parsed.data,
    messageType: parsed.data.messageType ?? "text",
  }).returning();

  // Shadow-banned users see their own message persisted, but conversation list
  // is NOT updated for other participants — so it stays hidden from the recipient's
  // last-message preview. Drop the conversation update silently.
  if (sender.isShadowBanned) {
    res.status(201).json(GetMessagesResponseItem.parse(serializeDates(message)));
    return;
  }

  await db
    .update(conversationsTable)
    .set({
      lastMessage: parsed.data.content,
      lastMessageAt: new Date(),
    })
    .where(eq(conversationsTable.id, parsed.data.conversationId));

  res.status(201).json(GetMessagesResponseItem.parse(serializeDates(message!)));
});

router.get("/conversations", async (req, res): Promise<void> => {
  const params = GetConversationsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const conversations = await db
    .select()
    .from(conversationsTable)
    .orderBy(desc(conversationsTable.lastMessageAt))
    .limit(50);

  res.json(GetConversationsResponse.parse(serializeDates(conversations)));
});

export default router;
