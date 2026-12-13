// /api/deliveries — admin only.
//   GET   delivery batches with their parcels (revenue screen)
//   POST  { shipmentIds, ownerId } marks the parcels as delivered in one batch
import { requireAdmin } from "./_lib/auth.js";
import { handle, HttpError, json, readJsonObject, requirePositiveInt, requireString } from "./_lib/http.js";
import { getDeliveredShipments, markMultipleShipmentsAsDelivered } from "./_lib/shipments.js";

export const GET = handle(async (request) => {
  await requireAdmin(request);
  return json(await getDeliveredShipments());
});

export const POST = handle(async (request) => {
  await requireAdmin(request);
  const body = await readJsonObject(request);
  if (!Array.isArray(body.shipmentIds) || body.shipmentIds.length === 0 || body.shipmentIds.length > 500) {
    throw new HttpError(400, "shipmentIds must be a non-empty array");
  }
  const shipmentIds = body.shipmentIds.map((id: unknown, i: number) => requirePositiveInt(id, `shipmentIds[${i}]`));
  const ownerId = requireString(body.ownerId, "ownerId", { max: 200, allowEmpty: false });
  return json(await markMultipleShipmentsAsDelivered(shipmentIds, ownerId), 201);
});
