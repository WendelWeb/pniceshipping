// /api/whatsapp-phone — the signed-in customer's own WhatsApp number.
//   GET              { phone } (null when none)
//   PUT { phone }    "+509" followed by 8 digits; updates the number or creates it
import { requireUser } from "./_lib/auth.js";
import { handle, HttpError, json, readJsonObject } from "./_lib/http.js";
import { getWhatsappPhone, saveWhatsappPhone } from "./_lib/shipments.js";

export const GET = handle(async (request) => {
  const userId = await requireUser(request);
  return json({ phone: await getWhatsappPhone(userId) });
});

export const PUT = handle(async (request) => {
  const userId = await requireUser(request);
  const body = await readJsonObject(request);
  if (typeof body.phone !== "string" || !/^\+509\d{8}$/.test(body.phone)) {
    throw new HttpError(400, "phone must be +509 followed by 8 digits");
  }
  const created = await saveWhatsappPhone(userId, body.phone);
  return json({ ok: true, created }, created ? 201 : 200);
});
