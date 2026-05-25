import { Router, type IRouter } from "express";
import { GetPublicSettingsResponse } from "@workspace/api-zod";
import { getAllSettings, type SettingKey } from "../lib/settings";

const router: IRouter = Router();

router.get("/settings/public", async (_req, res): Promise<void> => {
  const all = await getAllSettings();
  const meta = all["site_meta"] as { siteName: string; tagline?: string; supportEmail?: string; defaultLanguage: string };
  const vip = all["vip_price"] as { amount: number; currency: string };
  const maint = all["maintenance_mode"] as { enabled: boolean; message?: string };
  const announcement = all["announcement"] as { active: boolean; message: string; severity: string; updatedAt: string } | null;
  res.json(
    GetPublicSettingsResponse.parse({
      siteName: meta.siteName,
      tagline: meta.tagline,
      supportEmail: meta.supportEmail,
      defaultLanguage: meta.defaultLanguage,
      vipPrice: vip.amount,
      vipCurrency: vip.currency,
      maintenanceMode: { enabled: !!maint?.enabled, message: maint?.message },
      announcement: announcement ?? null,
    }),
  );
});

// Keys an admin may write through this endpoint. Everything else is rejected.
const ALLOWED_KEYS: SettingKey[] = ["site_meta", "vip_price", "maintenance_mode", "announcement"];
export function isAllowedSettingKey(k: string): k is SettingKey {
  return (ALLOWED_KEYS as string[]).includes(k);
}

export default router;
