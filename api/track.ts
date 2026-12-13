// /api/track?number=… — public parcel tracking (the search box on the landing page).
// Same lookup as before, but visitors only get what the tracking card shows: no name,
// email, phone or account id. The owner id comes back only to its owner (signed in),
// so the card can still offer "Voir le détail".
import { optionalUser } from "./_lib/auth.js";
import { handle, HttpError, json, queryParam } from "./_lib/http.js";
import { findByTrackingNumber, type ShipmentRow } from "./_lib/shipments.js";

function publicView(row: ShipmentRow, viewerId: string | null) {
  return {
    id: row.id,
    trackingNumber: row.trackingNumber,
    status: row.status,
    statusDates: row.statusDates,
    destination: row.destination,
    weight: row.weight,
    estimatedDelivery: row.estimatedDelivery,
    ...(viewerId && row.ownerId === viewerId ? { ownerId: row.ownerId } : {}),
  };
}

export const GET = handle(async (request) => {
  const number = queryParam(request, "number") ?? "";
  if (number.trim() === "") throw new HttpError(400, "number is required");
  if (number.length > 100) throw new HttpError(400, "number is too long");

  const [viewerId, rows] = await Promise.all([optionalUser(request), findByTrackingNumber(number)]);
  return json(rows.map((row) => publicView(row, viewerId)));
});
