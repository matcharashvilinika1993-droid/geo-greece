import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, conversationsTable, messagesTable } from "@workspace/db";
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

  const [message] = await db.insert(messagesTable).values({
    ...parsed.data,
    messageType: parsed.data.messageType ?? "text",
  }).returning();

  await db
    .update(conversationsTable)
    .set({
      lastMessage: parsed.data.content,
      lastMessageAt: new Date(),
    })
    .where(eq(conversationsTable.id, parsed.data.conversationId));

  res.status(201).json(GetMessagesResponseItem.parse(serializeDates(message)));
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
