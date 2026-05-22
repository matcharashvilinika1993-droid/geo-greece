import { Router, type IRouter } from "express";
import { eq, desc, and } from "drizzle-orm";
import { db, ordersTable } from "@workspace/db";
import {
  GetOrdersResponse,
  GetOrderResponse,
  GetOrderParams,
  CreateOrderBody,
  UpdateOrderParams,
  UpdateOrderBody,
  UpdateOrderResponse,
  ReleaseEscrowParams,
  ReleaseEscrowResponse,
} from "@workspace/api-zod";
import { serializeDates } from "../lib/serialize";

const router: IRouter = Router();

router.get("/orders", async (req, res): Promise<void> => {
  const buyerId = req.query.buyerId ? parseInt(String(req.query.buyerId), 10) : undefined;
  const sellerId = req.query.sellerId ? parseInt(String(req.query.sellerId), 10) : undefined;
  const escrowStatus = typeof req.query.escrowStatus === "string" ? req.query.escrowStatus : undefined;

  const conditions = [];
  if (buyerId) conditions.push(eq(ordersTable.buyerId, buyerId));
  if (sellerId) conditions.push(eq(ordersTable.sellerId, sellerId));
  if (escrowStatus) conditions.push(eq(ordersTable.escrowStatus, escrowStatus));

  const orders = await db
    .select()
    .from(ordersTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(ordersTable.createdAt));

  res.json(GetOrdersResponse.parse(serializeDates(orders)));
});

router.post("/orders", async (req, res): Promise<void> => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const escrowStatus = parsed.data.paymentMethod === "escrow" ? "funds_held" : "none";

  const [order] = await db.insert(ordersTable).values({
    ...parsed.data,
    currency: parsed.data.currency ?? "EUR",
    escrowStatus,
  }).returning();

  res.status(201).json(GetOrderResponse.parse(serializeDates(order)));
});

router.get("/orders/:id", async (req, res): Promise<void> => {
  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.data.id));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json(GetOrderResponse.parse(serializeDates(order)));
});

router.patch("/orders/:id", async (req, res): Promise<void> => {
  const params = UpdateOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [order] = await db
    .update(ordersTable)
    .set(parsed.data)
    .where(eq(ordersTable.id, params.data.id))
    .returning();

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json(UpdateOrderResponse.parse(serializeDates(order)));
});

router.post("/orders/:id/release", async (req, res): Promise<void> => {
  const params = ReleaseEscrowParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [existing] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const [order] = await db
    .update(ordersTable)
    .set({ escrowStatus: "funds_released" })
    .where(eq(ordersTable.id, params.data.id))
    .returning();

  res.json(ReleaseEscrowResponse.parse(serializeDates(order)));
});

export default router;
