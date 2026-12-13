// /api/settings — rates and fixed prices.
//   GET  public: shown on the landing page, the calculator and parcel pages (polled every 30 s).
//   PUT  admin:  { key: "shipping_rates" | "special_items", value } replaces one setting.
//   POST admin:  { shipping_rates, special_items } creates the missing settings (never overwrites).
import { requireAdmin } from "./_lib/auth.js";
import {
  handle,
  HttpError,
  isPlainObject,
  json,
  optionalString,
  readJsonObject,
  requireNonNegativeNumber,
  requireString,
} from "./_lib/http.js";
import { getSetting, initializeSettings, upsertSetting, type SettingKey } from "./_lib/settings.js";

export const GET = handle(async () => {
  const [shippingRates, specialItems] = await Promise.all([
    getSetting("shipping_rates"),
    getSetting("special_items"),
  ]);
  return json({ shippingRates, specialItems });
});

/** { serviceFee, rateCapHaitien, ratePortAuPrince }: numbers ≥ 0, the rule of the settings screen. */
function shippingRatesValue(value: unknown): Record<string, unknown> {
  if (!isPlainObject(value)) throw new HttpError(400, "shipping_rates must be an object");
  for (const field of ["serviceFee", "rateCapHaitien", "ratePortAuPrince"]) {
    requireNonNegativeNumber(value[field], field);
  }
  return value;
}

/**
 * { items: [{ id, name, price, category }] }. The screen sends back the whole stored list, so
 * name and category are only checked when present (names may be empty while the admin types).
 */
function specialItemsValue(value: unknown): Record<string, unknown> {
  if (!isPlainObject(value) || !Array.isArray(value.items) || value.items.length > 500) {
    throw new HttpError(400, "special_items must be { items: [...] }");
  }
  value.items.forEach((item: unknown, i: number) => {
    if (!isPlainObject(item)) throw new HttpError(400, `items[${i}] must be an object`);
    requireString(item.id, `items[${i}].id`, { max: 200 });
    optionalString(item.name, `items[${i}].name`, 200);
    optionalString(item.category, `items[${i}].category`, 50);
    if (typeof item.price !== "number" || !Number.isFinite(item.price)) {
      throw new HttpError(400, `items[${i}].price must be a number`);
    }
  });
  return value;
}

const VALUE_CHECKS: Record<SettingKey, (value: unknown) => Record<string, unknown>> = {
  shipping_rates: shippingRatesValue,
  special_items: specialItemsValue,
};

export const PUT = handle(async (request) => {
  const userId = await requireAdmin(request);
  const body = await readJsonObject(request);
  const key = body.key;
  if (key !== "shipping_rates" && key !== "special_items") {
    throw new HttpError(400, "key must be shipping_rates or special_items");
  }
  await upsertSetting(key, VALUE_CHECKS[key](body.value), userId);
  return json({ ok: true });
});

export const POST = handle(async (request) => {
  await requireAdmin(request);
  const body = await readJsonObject(request);
  const created = await initializeSettings({
    shipping_rates: shippingRatesValue(body.shipping_rates),
    special_items: specialItemsValue(body.special_items),
  });
  return json({ ok: true, created });
});
