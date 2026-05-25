import { eq } from "drizzle-orm";
import { db, siteSettingsTable } from "@workspace/db";

// Defaults are the fallback when an admin has never set a key.
export const DEFAULT_SETTINGS = {
  site_meta: { siteName: "GEO GREECE", tagline: "Luxury marketplace for the Georgian & Greek community in Greece", supportEmail: "support@geogreece.com", defaultLanguage: "el" },
  vip_price: { amount: 9.9, currency: "EUR" },
  maintenance_mode: { enabled: false, message: "We're upgrading the platform. Be right back." },
  announcement: null as null | { active: boolean; message: string; severity: "info" | "warning" | "critical"; updatedAt: string },
} as const;

export type SettingKey = keyof typeof DEFAULT_SETTINGS;

export async function getAllSettings(): Promise<Record<string, unknown>> {
  const rows = await db.select().from(siteSettingsTable);
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows) out[r.key] = r.value;
  return out;
}

export async function getSetting<T = unknown>(key: SettingKey): Promise<T> {
  const [row] = await db.select().from(siteSettingsTable).where(eq(siteSettingsTable.key, key));
  return (row?.value ?? DEFAULT_SETTINGS[key]) as T;
}

export async function upsertSetting(key: string, value: unknown): Promise<void> {
  const [existing] = await db.select().from(siteSettingsTable).where(eq(siteSettingsTable.key, key));
  if (existing) {
    await db.update(siteSettingsTable).set({ value: value as object }).where(eq(siteSettingsTable.key, key));
  } else {
    await db.insert(siteSettingsTable).values({ key, value: value as object });
  }
}
