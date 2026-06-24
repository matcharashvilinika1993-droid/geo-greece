import { Router, type IRouter } from "express";
import { eq, ne, and, desc, inArray, isNull, sql } from "drizzle-orm";
import { db, conversationsTable, messagesTable, usersTable, listingsTable } from "@workspace/db";
import {
  GetMessagesQueryParams,
  GetMessagesResponse,
  GetMessagesResponseItem,
  SendMessageBody,
  GetConversationsQueryParams,
  GetConversationsResponse,
  GetConversationsResponseItem,
  CreateConversationBody,
} from "@workspace/api-zod";
import { serializeDates } from "../lib/serialize";
import { requireAuth } from "../middlewares/require-auth";

const router: IRouter = Router();

// Shapes a stored conversation row from the perspective of `viewerId`: the
// "other" participant's name/avatar/online state is resolved live rather than
// trusting the ambiguous denormalized columns (which can only be correct for
// one of the two participants).
type OtherUser = { id: number; name: string | null; avatar: string | null; isOnline: boolean };

function shapeConversation(
  conv: typeof conversationsTable.$inferSelect,
  viewerId: number,
  others: Map<number, OtherUser>,
) {
  const otherId = conv.participantIds.find((p) => p !== viewerId);
  const other = otherId != null ? others.get(otherId) : undefined;
  return {
    ...conv,
    otherUserName: other?.name ?? conv.otherUserName ?? null,
    otherUserAvatar: other?.avatar ?? conv.otherUserAvatar ?? null,
    otherUserOnline: other?.isOnline ?? false,
  };
}

// ---------- Conversations ----------

router.get("/conversations", requireAuth, async (req, res): Promise<void> => {
  // Query params are kept for contract compatibility, but the conversation
  // list is always scoped to the *session* user — never a client-supplied id.
  const params = GetConversationsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const userId = req.session.userId!;

  const conversations = await db
    .select()
    .from(conversationsTable)
    .where(sql`${userId} = ANY(${conversationsTable.participantIds})`)
    .orderBy(desc(conversationsTable.lastMessageAt));

  const otherIds = [
    ...new Set(
      conversations
        .map((c) => c.participantIds.find((p) => p !== userId))
        .filter((x): x is number => typeof x === "number"),
    ),
  ];

  const others = new Map<number, OtherUser>();
  if (otherIds.length) {
    const rows = await db
      .select({
        id: usersTable.id,
        name: usersTable.name,
        avatar: usersTable.avatar,
        isOnline: usersTable.isOnline,
      })
      .from(usersTable)
      .where(inArray(usersTable.id, otherIds));
    for (const r of rows) others.set(r.id, r);
  }

  // Per-viewer, per-conversation message stats computed live. Conversations are
  // strictly 2-party, so the per-message isSeen flag is an accurate per-user
  // read marker — no shared/denormalized counter is trusted:
  //  - visible: messages this viewer may see (their own + non-hidden)
  //  - unread:  incoming, unseen, non-hidden messages
  type ConvStats = { visible: number; unread: number };
  const statsByConv = new Map<number, ConvStats>();
  if (conversations.length) {
    const rows = await db
      .select({
        conversationId: messagesTable.conversationId,
        visible: sql<number>`count(*) FILTER (WHERE ${messagesTable.isHidden} = false OR ${messagesTable.senderId} = ${userId})::int`,
        unread: sql<number>`count(*) FILTER (WHERE ${messagesTable.senderId} <> ${userId} AND ${messagesTable.isSeen} = false AND ${messagesTable.isHidden} = false)::int`,
      })
      .from(messagesTable)
      .where(inArray(messagesTable.conversationId, conversations.map((c) => c.id)))
      .groupBy(messagesTable.conversationId);
    for (const r of rows) statsByConv.set(r.conversationId, { visible: r.visible, unread: r.unread });
  }

  // Conceal threads whose every message is hidden from this viewer (e.g. a
  // shadow-banned sender's thread) so shadow-ban also hides the thread's
  // existence. Brand-new threads that have no messages yet are kept.
  const shaped = conversations
    .filter((c) => {
      const s = statsByConv.get(c.id);
      return !s || s.visible > 0;
    })
    .map((c) => ({
      ...shapeConversation(c, userId, others),
      unreadCount: statsByConv.get(c.id)?.unread ?? 0,
    }));
  res.json(GetConversationsResponse.parse(serializeDates(shaped)));
});

router.post("/conversations", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const buyerId = req.session.userId!;
  const { sellerId, listingId } = parsed.data;

  if (sellerId === buyerId) {
    res.status(400).json({ error: "You cannot start a conversation with yourself." });
    return;
  }

  const [seller] = await db
    .select({
      id: usersTable.id,
      name: usersTable.name,
      avatar: usersTable.avatar,
      isOnline: usersTable.isOnline,
    })
    .from(usersTable)
    .where(eq(usersTable.id, sellerId));
  if (!seller) {
    res.status(404).json({ error: "Seller not found" });
    return;
  }

  let listingTitle: string | null = null;
  if (listingId != null) {
    const [listing] = await db
      .select({ userId: listingsTable.userId, title: listingsTable.title })
      .from(listingsTable)
      .where(eq(listingsTable.id, listingId));
    if (!listing) {
      res.status(404).json({ error: "Listing not found" });
      return;
    }
    // A listing-scoped conversation must actually be about one of the seller's
    // listings — otherwise the thread context would be spoofable.
    if (listing.userId !== sellerId) {
      res.status(400).json({ error: "This listing does not belong to the specified seller." });
      return;
    }
    listingTitle = listing.title;
  }

  // Find-or-create, serialized via an advisory lock so two simultaneous
  // "Send message" clicks can't create duplicate threads (no unique constraint
  // exists on the unordered participant pair + listing).
  const [a, b] = buyerId < sellerId ? [buyerId, sellerId] : [sellerId, buyerId];
  const lockKey = `conversation:${listingId ?? "none"}:${a}:${b}`;

  const conv = await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`);

    const [existing] = await tx
      .select()
      .from(conversationsTable)
      .where(
        and(
          listingId != null
            ? eq(conversationsTable.listingId, listingId)
            : isNull(conversationsTable.listingId),
          sql`${buyerId} = ANY(${conversationsTable.participantIds})`,
          sql`${sellerId} = ANY(${conversationsTable.participantIds})`,
        ),
      );
    if (existing) return existing;

    const [created] = await tx
      .insert(conversationsTable)
      .values({
        participantIds: [buyerId, sellerId],
        listingId: listingId ?? null,
        listingTitle,
      })
      .returning();
    return created!;
  });

  const others = new Map<number, OtherUser>([[seller.id, seller]]);
  const shaped = { ...shapeConversation(conv, buyerId, others), unreadCount: 0 };
  res.status(201).json(GetConversationsResponseItem.parse(serializeDates(shaped)));
});

// ---------- Messages ----------

router.get("/messages", requireAuth, async (req, res): Promise<void> => {
  const params = GetMessagesQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const userId = req.session.userId!;
  const conversationId = params.data.conversationId;

  const [conversation] = await db
    .select({ participantIds: conversationsTable.participantIds })
    .from(conversationsTable)
    .where(eq(conversationsTable.id, conversationId));
  if (!conversation) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }
  if (!conversation.participantIds.includes(userId)) {
    res.status(403).json({ error: "You are not a participant in this conversation." });
    return;
  }

  // Hidden (shadow-banned) messages are visible only to their author.
  const messages = await db
    .select()
    .from(messagesTable)
    .where(
      and(
        eq(messagesTable.conversationId, conversationId),
        sql`(${messagesTable.isHidden} = false OR ${messagesTable.senderId} = ${userId})`,
      ),
    )
    .orderBy(messagesTable.createdAt);

  // Opening the thread marks the other party's visible messages as seen, which
  // is what clears the live unread count for this viewer.
  await db
    .update(messagesTable)
    .set({ isSeen: true })
    .where(
      and(
        eq(messagesTable.conversationId, conversationId),
        ne(messagesTable.senderId, userId),
        eq(messagesTable.isSeen, false),
        eq(messagesTable.isHidden, false),
      ),
    );

  res.json(GetMessagesResponse.parse(serializeDates(messages)));
});

router.post("/messages", requireAuth, async (req, res): Promise<void> => {
  const parsed = SendMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  // senderId is always the session user — never trusted from the request body.
  const senderId = req.session.userId!;
  const { conversationId, content, messageType } = parsed.data;

  const [conversation] = await db
    .select({ participantIds: conversationsTable.participantIds })
    .from(conversationsTable)
    .where(eq(conversationsTable.id, conversationId));
  if (!conversation) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }
  if (!conversation.participantIds.includes(senderId)) {
    res.status(403).json({ error: "You are not a participant in this conversation." });
    return;
  }

  // Enforce moderation: a banned or chat-restricted user cannot send messages.
  const [sender] = await db
    .select({
      name: usersTable.name,
      avatar: usersTable.avatar,
      isBanned: usersTable.isBanned,
      isChatBanned: usersTable.isChatBanned,
      isShadowBanned: usersTable.isShadowBanned,
    })
    .from(usersTable)
    .where(eq(usersTable.id, senderId));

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

  // Shadow-banned senders have their message persisted as hidden: the author
  // still sees it, but it never reaches the recipient (filtered on read, never
  // counted as unread) and does not update the conversation preview.
  const isHidden = sender.isShadowBanned;

  const [message] = await db
    .insert(messagesTable)
    .values({
      conversationId,
      senderId,
      content,
      messageType: messageType ?? "text",
      senderName: sender.name,
      senderAvatar: sender.avatar,
      isHidden,
    })
    .returning();

  if (!isHidden) {
    await db
      .update(conversationsTable)
      .set({ lastMessage: content, lastMessageAt: new Date() })
      .where(eq(conversationsTable.id, conversationId));
  }

  res.status(201).json(GetMessagesResponseItem.parse(serializeDates(message!)));
});

export default router;
