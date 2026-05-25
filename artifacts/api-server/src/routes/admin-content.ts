import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, bannersTable, homepageConfigTable } from "@workspace/db";
import {
  GetAdminBannersResponse,
  CreateAdminBannerBody,
  UpdateAdminBannerParams,
  UpdateAdminBannerBody,
  UpdateAdminBannerResponse,
  DeleteAdminBannerParams,
  GetCategoryOrderResponse,
  UpdateCategoryOrderBody,
  UpdateCategoryOrderResponse,
} from "@workspace/api-zod";
import { serializeDates } from "../lib/serialize";

const router: IRouter = Router();

router.get("/admin/banners", async (_req, res): Promise<void> => {
  const banners = await db.select().from(bannersTable).orderBy(desc(bannersTable.createdAt));
  res.json(GetAdminBannersResponse.parse(serializeDates(banners)));
});

router.post("/admin/banners", async (req, res): Promise<void> => {
  const parsed = CreateAdminBannerBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const data = {
    ...parsed.data,
    isActive: parsed.data.isActive ?? true,
    expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
  };
  const [banner] = await db.insert(bannersTable).values(data).returning();
  res.status(201).json(UpdateAdminBannerResponse.parse(serializeDates(banner)));
});

router.patch("/admin/banners/:id", async (req, res): Promise<void> => {
  const params = UpdateAdminBannerParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const body = UpdateAdminBannerBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }
  const update: Record<string, unknown> = { ...body.data };
  // Allow callers to explicitly clear the expiry by sending null.
  if (body.data.expiresAt === null) update.expiresAt = null;
  else if (body.data.expiresAt) update.expiresAt = new Date(body.data.expiresAt);
  const [banner] = await db.update(bannersTable).set(update).where(eq(bannersTable.id, params.data.id)).returning();
  if (!banner) { res.status(404).json({ error: "Banner not found" }); return; }
  res.json(UpdateAdminBannerResponse.parse(serializeDates(banner)));
});

router.delete("/admin/banners/:id", async (req, res): Promise<void> => {
  const params = DeleteAdminBannerParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [deleted] = await db.delete(bannersTable).where(eq(bannersTable.id, params.data.id)).returning();
  if (!deleted) { res.status(404).json({ error: "Banner not found" }); return; }
  res.sendStatus(204);
});

const CATEGORY_ORDER_KEY = "category_order";

router.get("/admin/homepage-config/category-order", async (_req, res): Promise<void> => {
  const [row] = await db.select().from(homepageConfigTable).where(eq(homepageConfigTable.key, CATEGORY_ORDER_KEY));
  const order = (row?.value as { order?: string[] } | null)?.order ?? [];
  res.json(GetCategoryOrderResponse.parse({ order }));
});

router.put("/admin/homepage-config/category-order", async (req, res): Promise<void> => {
  const body = UpdateCategoryOrderBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }
  // Upsert by key — first row wins; subsequent saves overwrite.
  const [existing] = await db.select().from(homepageConfigTable).where(eq(homepageConfigTable.key, CATEGORY_ORDER_KEY));
  if (existing) {
    await db.update(homepageConfigTable).set({ value: { order: body.data.order } }).where(eq(homepageConfigTable.key, CATEGORY_ORDER_KEY));
  } else {
    await db.insert(homepageConfigTable).values({ key: CATEGORY_ORDER_KEY, value: { order: body.data.order } });
  }
  res.json(UpdateCategoryOrderResponse.parse({ order: body.data.order }));
});

export default router;
