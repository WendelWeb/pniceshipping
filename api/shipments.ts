// /api/shipments — parcels.
//   GET ?id=…        a parcel: its owner or an admin (parcel page /shipment/:id)
//   GET ?ownerId=…   a customer's parcels: that customer or an admin (dashboard, admin client page)
//   GET ?tracking=…  admin: lookup by tracking number, full rows (admin "add a parcel")
//   GET              admin: every parcel (back office)
//   POST             admin: create a parcel
//   PATCH            admin: { action: "status" | "weight" | "update", … }
//   DELETE ?id=…     admin: delete a parcel
import { requireAdmin, requireOwnerOrAdmin, requireUser } from "./_lib/auth.js";
import {
  handle,
  HttpError,
  json,
  queryParam,
  readJsonObject,
  requirePositiveInt,
  requireStatusDates,
  requireString,
} from "./_lib/http.js";
import {
  createShipment,
  deleteShipmentById,
  findById,
  findByOwnerId,
  findByTrackingNumber,
  getAllShipments,
  updateShipmentByTrackingNumber,
  updateShipmentStatus,
  updateShipmentWeight,
  type NewShipment,
} from "./_lib/shipments.js";

export const GET = handle(async (request) => {
  const id = queryParam(request, "id");
  const ownerId = queryParam(request, "ownerId");
  const tracking = queryParam(request, "tracking");

  if (id !== null) {
    const userId = await requireUser(request);
    const shipment = await findById(requirePositiveInt(id, "id"));
    if (!shipment) throw new HttpError(404, "Shipment not found");
    await requireOwnerOrAdmin(userId, shipment.ownerId);
    return json(shipment);
  }

  if (ownerId !== null) {
    const userId = await requireUser(request);
    await requireOwnerOrAdmin(userId, ownerId);
    return json(await findByOwnerId(ownerId));
  }

  await requireAdmin(request);
  if (tracking !== null) {
    return json(await findByTrackingNumber(requireString(tracking, "tracking", { max: 100 })));
  }
  return json(await getAllShipments());
});

const TEXT_FIELDS = [
  "ownerId",
  "fullName",
  "userName",
  "category",
  "emailAdress",
  "trackingNumber",
  "weight",
  "status",
  "destination",
  "estimatedDelivery",
] as const;

/** Known columns only (never id); every NOT NULL column when creating. */
function shipmentValues(source: unknown, { partial }: { partial: boolean }): Partial<NewShipment> {
  if (typeof source !== "object" || source === null || Array.isArray(source)) {
    throw new HttpError(400, "values must be an object");
  }
  const body = source as Record<string, unknown>;
  const values: Partial<NewShipment> = {};
  for (const field of TEXT_FIELDS) {
    if (body[field] === undefined) {
      if (!partial) throw new HttpError(400, `${field} is required`);
      continue;
    }
    values[field] = requireString(body[field], field, { max: field === "trackingNumber" ? 100 : 500 });
  }
  if (body.phone !== undefined) {
    values.phone = body.phone === null ? null : requireString(body.phone, "phone", { max: 100 });
  }
  if (body.statusDates !== undefined) values.statusDates = requireStatusDates(body.statusDates);
  if (Object.keys(values).length === 0) throw new HttpError(400, "Nothing to update");
  return values;
}

export const POST = handle(async (request) => {
  await requireAdmin(request);
  const body = await readJsonObject(request);
  const created = await createShipment(shipmentValues(body, { partial: false }) as NewShipment);
  return json(created, 201);
});

export const PATCH = handle(async (request) => {
  await requireAdmin(request);
  const body = await readJsonObject(request);

  switch (body.action) {
    case "status": {
      const entry = await updateShipmentStatus(
        requirePositiveInt(body.id, "id"),
        requireString(body.status, "status", { max: 200, allowEmpty: false }),
        requireString(body.location, "location", { max: 500 })
      );
      if (!entry) throw new HttpError(404, "Shipment not found");
      return json(entry);
    }
    case "weight": {
      const trackingNumber = requireString(body.trackingNumber, "trackingNumber", { max: 100, allowEmpty: false });
      if (typeof body.weight !== "number" || !Number.isFinite(body.weight) || body.weight <= 0) {
        throw new HttpError(400, "weight must be a positive number");
      }
      if (!(await updateShipmentWeight(trackingNumber, body.weight))) throw new HttpError(404, "Shipment not found");
      return json({ ok: true });
    }
    case "update": {
      const trackingNumber = requireString(body.trackingNumber, "trackingNumber", { max: 100, allowEmpty: false });
      const updated = await updateShipmentByTrackingNumber(trackingNumber, shipmentValues(body.values, { partial: true }));
      if (updated === 0) throw new HttpError(404, "Shipment not found");
      return json({ ok: true, updated });
    }
    default:
      throw new HttpError(400, 'action must be "status", "weight" or "update"');
  }
});

export const DELETE = handle(async (request) => {
  await requireAdmin(request);
  const id = requirePositiveInt(queryParam(request, "id"), "id");
  if (!(await deleteShipmentById(id))) throw new HttpError(404, "Shipment not found");
  return json({ ok: true });
});
