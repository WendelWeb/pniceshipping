// /api/shipment-requests — a signed-in customer adds a parcel from the dashboard.
//   POST { trackingNumber, destination } → { outcome }
//     201 "request"   new parcel request, owned by the caller
//     200 "transfer"  a parcel held by the company account now belongs to the caller
//     409 "delivered" | "claimed"  refused, nothing written
// The owner, name, email and phone come from the caller's Clerk account, read server-side.
import { loadProfile, requireUser } from "./_lib/auth.js";
import { handle, HttpError, json, optionalString, readJsonObject, requireString } from "./_lib/http.js";
import { requestShipment } from "./_lib/shipments.js";

export const POST = handle(async (request) => {
  const userId = await requireUser(request);
  const body = await readJsonObject(request);
  const trackingNumber = requireString(body.trackingNumber, "trackingNumber", { max: 100, allowEmpty: false }).trim();
  const destination = optionalString(body.destination, "destination", 200) ?? "";

  const profile = await loadProfile(userId);
  const email = profile.emailAddresses?.[0]?.emailAddress;
  if (!email) throw new HttpError(422, "The account has no email address");

  const outcome = await requestShipment(
    {
      id: userId,
      firstName: profile.firstName,
      lastName: profile.lastName,
      username: profile.username,
      email,
      phone: profile.phoneNumbers?.[0]?.phoneNumber ?? null,
    },
    trackingNumber,
    destination
  );

  const status = outcome === "request" ? 201 : outcome === "transfer" ? 200 : 409;
  return json({ outcome }, status);
});
