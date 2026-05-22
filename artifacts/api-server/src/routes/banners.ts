import { Router, type IRouter } from "express";
import { eq, desc, and } from "drizzle-orm";
import { db, bannersTable } from "@workspace/db";
import {
  GetBannersResponse,
  GetBannersResponseItem,
  CreateBannerBody,
  UpdateBannerParams,
  UpdateBannerBody,
  UpdateBannerResponse,
  DeleteBannerParams,
} from "@workspace/api-zod";
import { serializeDates } from "../lib/serialize";

const router: IRouter = Router();

router.get("/banners", async (req, res): Promise<void> => {
  const zone = typeof req.query.zone === "string" ? req.query.zone : undefined;

  const conditions = [eq(bannersTable.isActive, true)];
  if (zone) conditions.push(eq(bannersTable.placementZone, zone));

  const banners = await db
    .select()
    .from(bannersTable)
    .where(and(...conditions))
    .orderBy(desc(bannersTable.createdAt));

  res.json(GetBannersResponse.parse(serializeDates(banners)));
});

router.post("/banners", async (req, res): Promise<void> => {
  const parsed = CreateBannerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = {
    ...parsed.data,
    isActive: parsed.data.isActive ?? true,
    expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
  };

  const [banner] = await db.insert(bannersTable).values(data).returning();
  res.status(201).json(GetBannersResponseItem.parse(serializeDates(banner)));
});

router.patch("/banners/:id", async (req, res): Promise<void> => {
  const params = UpdateBannerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateBannerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.expiresAt) {
    updateData.expiresAt = new Date(parsed.data.expiresAt);
  }

  const [banner] = await db
    .update(bannersTable)
    .set(updateData)
    .where(eq(bannersTable.id, params.data.id))
    .returning();

  if (!banner) {
    res.status(404).json({ error: "Banner not found" });
    return;
  }

  res.json(UpdateBannerResponse.parse(serializeDates(banner)));
});

router.delete("/banners/:id", async (req, res): Promise<void> => {
  const params = DeleteBannerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [banner] = await db
    .delete(bannersTable)
    .where(eq(bannersTable.id, params.data.id))
    .returning();

  if (!banner) {
    res.status(404).json({ error: "Banner not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
