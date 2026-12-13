// Dynamic settings (rates and fixed prices), moved from src/utils/settingsQueries.ts.
// Missing rows come back as null: the web app keeps its default values (same as before).
import { eq } from "drizzle-orm";
import { settings } from "../../configs/schema.js";
import { getDb } from "./db.js";

export const SETTING_KEYS = ["shipping_rates", "special_items"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

export async function getSetting(key: SettingKey): Promise<unknown> {
  const db = await getDb();
  const result = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  return result.length > 0 ? result[0].value : null;
}

/** Same as updateShippingRates / updateSpecialItems before: update the row, or create it. */
export async function upsertSetting(key: SettingKey, value: unknown, updatedBy: string): Promise<void> {
  const db = await getDb();
  const existing = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  if (existing.length > 0) {
    await db.update(settings).set({ value, updatedAt: new Date(), updatedBy }).where(eq(settings.key, key));
  } else {
    await db.insert(settings).values({ key, value, updatedBy });
  }
}

/** Same as initializeSettings before: creates the missing rows only, never overwrites. */
export async function initializeSettings(defaults: Record<SettingKey, unknown>): Promise<SettingKey[]> {
  const db = await getDb();
  const created: SettingKey[] = [];
  for (const key of SETTING_KEYS) {
    const existing = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
    if (existing.length === 0) {
      await db.insert(settings).values({ key, value: defaults[key] });
      created.push(key);
    }
  }
  return created;
}
