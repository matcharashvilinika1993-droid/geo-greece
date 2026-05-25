import { Router, type IRouter } from "express";
import { eq, desc, and, ilike, sql } from "drizzle-orm";
import { db, conversationsTable, messagesTable, reportsTable } from "@workspace/db";
import {
  GetAdminConversationsQueryParams,
  GetAdminConversationsResponse,
  GetAdminConversationMessagesParams,
  GetAdminConversationMessagesResponse,
  GetAdminMessagesQueryParams,
  GetAdminMessagesResponse,
  DeleteAdminMessageParams,
  GetAdminReportsQueryParams,
  GetAdminReportsResponse,
  UpdateAdminReportParams,
  UpdateAdminReportBody,
  UpdateAdminReportResponse,
  DeleteAdminReportParams,
} from "@workspace/api-zod";
import { serializeDates } from "../lib/serialize";

const router: IRouter = Router();

// ---------- Messaging moderation ----------

router.get("/admin/conversations", async (req, res): Promise<void> => {
  const params = GetAdminConversationsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const { search, limit, offset } = params.data;

  const conversations = await db
    .select()
    .from(conversationsTable)
    .where(search ? ilike(conversationsTable.lastMessage, `%${search}%`) : undefined)
    .orderBy(desc(conversationsTable.lastMessageAt))
    .limit(limit)
    .offset(offset);

  res.json(GetAdminConversationsResponse.parse(serializeDates(conversations)));
});

router.get("/admin/conversations/:id/messages", async (req, res): Promise<void> => {
  const params = GetAdminConversationMessagesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const messages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, params.data.id))
    .orderBy(messagesTable.createdAt);

  res.json(GetAdminConversationMessagesResponse.parse(serializeDates(messages)));
});

router.get("/admin/messages", async (req, res): Promise<void> => {
  const params = GetAdminMessagesQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const { search, limit } = params.data;

  const messages = await db
    .select()
    .from(messagesTable)
    .where(search ? ilike(messagesTable.content, `%${search}%`) : undefined)
    .orderBy(desc(messagesTable.createdAt))
    .limit(limit);

  res.json(GetAdminMessagesResponse.parse(serializeDates(messages)));
});

router.delete("/admin/messages/:id", async (req, res): Promise<void> => {
  const params = DeleteAdminMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(messagesTable)
    .where(eq(messagesTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Message not found" });
    return;
  }
  res.sendStatus(204);
});

// ---------- Reports moderation ----------

router.get("/admin/reports", async (req, res): Promise<void> => {
  const params = GetAdminReportsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const { status, targetType, limit } = params.data;

  const conditions = [];
  if (status) conditions.push(eq(reportsTable.status, status));
  if (targetType) conditions.push(eq(reportsTable.targetType, targetType));

  const reports = await db
    .select()
    .from(reportsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(reportsTable.createdAt))
    .limit(limit);

  res.json(GetAdminReportsResponse.parse(serializeDates(reports)));
});

router.patch("/admin/reports/:id", async (req, res): Promise<void> => {
  const params = UpdateAdminReportParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateAdminReportBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  // When status transitions away from "pending", stamp who resolved/dismissed it and when.
  const adminId = req.session.adminUserId ?? null;
  const isResolution = body.data.status && body.data.status !== "pending";
  const updateSet: Record<string, unknown> = { ...body.data };
  if (isResolution) {
    updateSet.resolvedAt = new Date();
    updateSet.resolvedBy = adminId;
  } else if (body.data.status === "pending") {
    updateSet.resolvedAt = null;
    updateSet.resolvedBy = null;
  }

  const [report] = await db
    .update(reportsTable)
    .set(updateSet)
    .where(eq(reportsTable.id, params.data.id))
    .returning();

  if (!report) {
    res.status(404).json({ error: "Report not found" });
    return;
  }
  res.json(UpdateAdminReportResponse.parse(serializeDates(report)));
});

router.delete("/admin/reports/:id", async (req, res): Promise<void> => {
  const params = DeleteAdminReportParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(reportsTable)
    .where(eq(reportsTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Report not found" });
    return;
  }
  res.sendStatus(204);
});

// Avoid unused import warnings if drizzle adds these helpers we don't use directly.
void sql;

export default router;
