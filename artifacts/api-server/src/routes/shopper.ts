import { Router, type IRouter } from "express";
import { eq, desc, and } from "drizzle-orm";
import { db, shopperOrdersTable } from "@workspace/db";
import {
  GetShopperOrdersResponse,
  GetShopperOrderResponse,
  GetShopperOrderParams,
  CreateShopperOrderBody,
  UpdateShopperOrderParams,
  UpdateShopperOrderBody,
  UpdateShopperOrderResponse,
} from "@workspace/api-zod";
import { serializeDates } from "../lib/serialize";

const router: IRouter = Router();

router.get("/shopper", async (req, res): Promise<void> => {
  const userId = req.query.userId ? parseInt(String(req.query.userId), 10) : undefined;
  const status = typeof req.query.status === "string" ? req.query.status : undefined;

  const conditions = [];
  if (userId) conditions.push(eq(shopperOrdersTable.userId, userId));
  if (status) conditions.push(eq(shopperOrdersTable.status, status));

  const orders = await db
    .select()
    .from(shopperOrdersTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(shopperOrdersTable.createdAt));

  res.json(GetShopperOrdersResponse.parse(serializeDates(orders)));
});

router.post("/shopper", async (req, res): Promise<void> => {
  const parsed = CreateShopperOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [order] = await db.insert(shopperOrdersTable).values({
    ...parsed.data,
    currency: parsed.data.currency ?? "EUR",
    status: "requested",
    confirmationPhotos: [],
  }).returning();

  res.status(201).json(GetShopperOrderResponse.parse(serializeDates(order)));
});

router.get("/shopper/:id", async (req, res): Promise<void> => {
  const params = GetShopperOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [order] = await db.select().from(shopperOrdersTable).where(eq(shopperOrdersTable.id, params.data.id));
  if (!order) {
    res.status(404).json({ error: "Shopper order not found" });
    return;
  }

  res.json(GetShopperOrderResponse.parse(serializeDates(order)));
});

router.patch("/shopper/:id", async (req, res): Promise<void> => {
  const params = UpdateShopperOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateShopperOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [order] = await db
    .update(shopperOrdersTable)
    .set(parsed.data)
    .where(eq(shopperOrdersTable.id, params.data.id))
    .returning();

  if (!order) {
    res.status(404).json({ error: "Shopper order not found" });
    return;
  }

  res.json(UpdateShopperOrderResponse.parse(serializeDates(order)));
});

export default router;
