// Integration tests for the /api functions: each handler is imported and called directly with a
// Web Request, Clerk is replaced by a fake verifier (no network, no account), and the queries
// run against a throwaway local Postgres.
//
// Run:
//   1. start a throwaway Postgres and create an empty database, for example on port 5499
//   2. apply the schema to it: drizzle-kit push with a config whose url is that local database
//   3. TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5499/pnice_test npm test
//
// The tests empty the tables, so they refuse any host other than localhost.
/* eslint-disable @typescript-eslint/no-explicit-any -- assertions read the JSON answers loosely */
import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { sql } from "drizzle-orm";

import * as deliveries from "../../api/deliveries.js";
import * as settingsApi from "../../api/settings.js";
import * as shipmentRequests from "../../api/shipment-requests.js";
import * as shipments from "../../api/shipments.js";
import * as track from "../../api/track.js";
import * as whatsappPhone from "../../api/whatsapp-phone.js";
import { setClerkForTests, type ClerkUser } from "../../api/_lib/auth.js";
import { closeDb, getDb } from "../../api/_lib/db.js";
import { COMPANY_USER_ID } from "../../api/_lib/shipments.js";
import { settings, shipmentListing, userWhatsappPhoneNumbers } from "../../configs/schema.js";

const TEST_URL = process.env.TEST_DATABASE_URL;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const skip = !TEST_URL
  ? "TEST_DATABASE_URL is not set (see the header of this file)"
  : !LOCAL_HOSTS.has(new URL(TEST_URL).hostname)
    ? "TEST_DATABASE_URL must point at a local throwaway database"
    : false;

if (!skip) {
  // Both names, so no database URL from the environment can win.
  process.env.VITE_DRIZZLE_DATABASE_URL = TEST_URL;
  process.env.DATABASE_URL = TEST_URL;
}

// ---- Fake Clerk ----

type Persona = "admin" | "customerA" | "customerB" | "adminUnverified" | "foreignOrigin";

const USERS: Record<string, ClerkUser> = {
  user_admin: account("user_admin", "StanleyWendelJoseph@gmail.com", "verified", "Admin", "Pnice"),
  user_a: account("user_a", "alice@example.com", "verified", "Alice", "Anse", "+50911111111"),
  user_b: account("user_b", "bob@example.com", "verified", "Bob", "Bord"),
  // An admin address that was never verified must not open the back office.
  user_unverified: account("user_unverified", "pniceshippingservices@gmail.com", "unverified", "Imposter", "X"),
};

const TOKENS: Record<string, { sub: string; azp: string }> = {
  "token-admin": { sub: "user_admin", azp: "https://www.pniceshipping.com" },
  "token-a": { sub: "user_a", azp: "https://www.pniceshipping.com" },
  "token-b": { sub: "user_b", azp: "https://pniceshipping.com" },
  "token-unverified": { sub: "user_unverified", azp: "https://www.pniceshipping.com" },
  "token-foreign": { sub: "user_a", azp: "https://evil.example" },
};

const TOKEN_OF: Record<Persona, string> = {
  admin: "token-admin",
  customerA: "token-a",
  customerB: "token-b",
  adminUnverified: "token-unverified",
  foreignOrigin: "token-foreign",
};

function account(
  id: string,
  email: string,
  status: string,
  firstName: string,
  lastName: string,
  phone?: string
): ClerkUser {
  return {
    id,
    firstName,
    lastName,
    username: firstName.toLowerCase(),
    emailAddresses: [{ emailAddress: email, verification: { status } }],
    phoneNumbers: phone ? [{ phoneNumber: phone }] : [],
  };
}

// ---- Requests ----

type Handler = (request: Request) => Promise<Response>;

async function call(
  handler: Handler | undefined,
  method: string,
  path: string,
  { as, body, rawBody }: { as?: Persona; body?: unknown; rawBody?: string } = {}
): Promise<{ status: number; body: any }> {
  assert.ok(handler, `${method} ${path} has no handler`);
  const headers: Record<string, string> = {};
  if (as) headers.authorization = `Bearer ${TOKEN_OF[as]}`;
  if (body !== undefined) headers["content-type"] = "application/json";
  const request = new Request(`https://www.pniceshipping.com${path}`, {
    method,
    headers,
    body: rawBody ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  const response = await handler(request);
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

// ---- Fixtures ----

const ids: Record<string, number> = {};

const history = (status: string) => [{ date: "2026-12-01 10:00:00", status, location: "Seed" }];

function parcel(key: string, ownerId: string, trackingNumber: string, status: string, extra: Partial<typeof shipmentListing.$inferInsert> = {}) {
  return {
    key,
    row: {
      ownerId,
      fullName: `Owner of ${key}`,
      userName: key.toLowerCase(),
      category: "Standard",
      emailAdress: `${key.toLowerCase()}@private.example`,
      trackingNumber,
      weight: "2",
      status,
      destination: "Cap-haitien, Rue 6 j-k",
      estimatedDelivery: "2000-01-01",
      phone: "+50900000000",
      statusDates: history(status),
      ...extra,
    },
  };
}

const PARCELS = [
  parcel("A1", "user_a", "TBA100000000001", "En attente⏳"),
  parcel("A2", "user_a", "1Z999AA10123456784", "Recu📦", { weight: "3" }),
  parcel("B1", "user_b", "TBA200000000002", "En Transit✈️"),
  parcel("B2", "user_b", "TBA400000000004", "Livré✅"),
  parcel("C1", COMPANY_USER_ID, "TBA300000000003", "Recu📦"),
];

async function reset(): Promise<void> {
  const db = await getDb();
  await db.execute(
    sql`TRUNCATE "shipmentToDelivery", "deliveryBatch", "shipmentListing", "settings", "user_whatsapp_phone_numbers", "push_tokens" RESTART IDENTITY CASCADE`
  );
  for (const { key, row } of PARCELS) {
    const [inserted] = await db.insert(shipmentListing).values(row).returning({ id: shipmentListing.id });
    ids[key] = inserted.id;
  }
  await db.insert(settings).values([
    { key: "shipping_rates", value: { serviceFee: 12, rateCapHaitien: 4.75, ratePortAuPrince: 5.25 } },
    { key: "special_items", value: { items: [{ id: "laptop", name: "Ordinateurs Portables", price: 90, category: "computer" }] } },
  ]);
  await db.insert(userWhatsappPhoneNumbers).values({ ownerId: "user_a", phone: "+50922222222" });
}

async function rowById(id: number) {
  const db = await getDb();
  const [row] = await db.select().from(shipmentListing).where(sql`${shipmentListing.id} = ${id}`);
  return row;
}

describe("API /api/*", { skip }, () => {
  before(() => {
    setClerkForTests({
      async verifySessionToken(token: string) {
        const claims = TOKENS[token];
        if (!claims) throw new Error("invalid token");
        return claims;
      },
      async getUser(userId: string) {
        const user = USERS[userId];
        if (!user) throw new Error("no such user");
        return user;
      },
    });
  });

  beforeEach(reset);

  after(closeDb);

  describe("anonymous visitor", () => {
    test("public: rates and fixed prices", async () => {
      const res = await call(settingsApi.GET, "GET", "/api/settings");
      assert.equal(res.status, 200);
      assert.deepEqual(res.body.shippingRates, { serviceFee: 12, rateCapHaitien: 4.75, ratePortAuPrince: 5.25 });
      assert.equal(res.body.specialItems.items[0].id, "laptop");
    });

    test("public: settings missing from the database come back as null (the site keeps its defaults)", async () => {
      const db = await getDb();
      await db.execute(sql`TRUNCATE "settings"`);
      const res = await call(settingsApi.GET, "GET", "/api/settings");
      assert.equal(res.status, 200);
      assert.deepEqual(res.body, { shippingRates: null, specialItems: null });
    });

    test("public: tracking returns the card fields only, no personal data", async () => {
      const res = await call(track.GET, "GET", "/api/track?number=TBA100000000001");
      assert.equal(res.status, 200);
      assert.equal(res.body.length, 1);
      const [card] = res.body;
      assert.deepEqual(Object.keys(card).sort(), [
        "destination",
        "estimatedDelivery",
        "id",
        "status",
        "statusDates",
        "trackingNumber",
        "weight",
      ]);
      assert.equal(card.trackingNumber, "TBA100000000001");
      assert.equal(card.status, "En attente⏳");
    });

    test("public: tracking keeps the two-way prefix match (up to 2 characters apart)", async () => {
      const shorter = await call(track.GET, "GET", "/api/track?number=TBA1000000000");
      assert.deepEqual(shorter.body.map((s: any) => s.trackingNumber), ["TBA100000000001"]);
      const longer = await call(track.GET, "GET", "/api/track?number=TBA10000000000199");
      assert.deepEqual(longer.body.map((s: any) => s.trackingNumber), ["TBA100000000001"]);
      const tooShort = await call(track.GET, "GET", "/api/track?number=TBA10000000");
      assert.deepEqual(tooShort.body, []);
    });

    test("public: LIKE wildcards cannot list other parcels", async () => {
      for (const number of ["%%%%%%%%%%%%%%%", "_______________", "TBA%", "%"]) {
        const res = await call(track.GET, "GET", `/api/track?number=${encodeURIComponent(number)}`);
        assert.equal(res.status, 200);
        assert.deepEqual(res.body, [], `"${number}" must not match anything`);
      }
    });

    test("public: a stored tracking number made of wildcards only matches itself", async () => {
      const db = await getDb();
      await db.insert(shipmentListing).values({ ...PARCELS[0].row, trackingNumber: "%%%%%%%%%%%%%%%" });
      const res = await call(track.GET, "GET", "/api/track?number=TBA100000000001");
      assert.deepEqual(res.body.map((s: any) => s.trackingNumber), ["TBA100000000001"]);
    });

    test("public: tracking validates its input", async () => {
      assert.equal((await call(track.GET, "GET", "/api/track")).status, 400);
      assert.equal((await call(track.GET, "GET", `/api/track?number=${"9".repeat(101)}`)).status, 400);
    });

    test("401 on every non-public endpoint", async () => {
      const id = ids.A1;
      const cases: [Handler | undefined, string, string, unknown?][] = [
        [shipments.GET, "GET", "/api/shipments"],
        [shipments.GET, "GET", `/api/shipments?id=${id}`],
        [shipments.GET, "GET", "/api/shipments?ownerId=user_a"],
        [shipments.GET, "GET", "/api/shipments?tracking=TBA100000000001"],
        [shipments.POST, "POST", "/api/shipments", PARCELS[0].row],
        [shipments.PATCH, "PATCH", "/api/shipments", { action: "status", id, status: "Recu📦", location: "x" }],
        [shipments.DELETE, "DELETE", `/api/shipments?id=${id}`],
        [shipmentRequests.POST, "POST", "/api/shipment-requests", { trackingNumber: "NEW1234567", destination: "" }],
        [deliveries.GET, "GET", "/api/deliveries"],
        [deliveries.POST, "POST", "/api/deliveries", { shipmentIds: [id], ownerId: "user_a" }],
        [whatsappPhone.GET, "GET", "/api/whatsapp-phone"],
        [whatsappPhone.PUT, "PUT", "/api/whatsapp-phone", { phone: "+50933333333" }],
        [settingsApi.PUT, "PUT", "/api/settings", { key: "shipping_rates", value: { serviceFee: 1, rateCapHaitien: 1, ratePortAuPrince: 1 } }],
        [settingsApi.POST, "POST", "/api/settings", {}],
      ];
      for (const [handler, method, path, body] of cases) {
        const res = await call(handler, method, path, { body });
        assert.equal(res.status, 401, `${method} ${path}`);
      }
      // Nothing was written.
      assert.equal((await rowById(id)).status, "En attente⏳");
    });

    test("401 for an invalid token, and for a token minted by another site", async () => {
      const bad = await shipments.GET(
        new Request("https://www.pniceshipping.com/api/shipments?ownerId=user_a", {
          headers: { authorization: "Bearer not-a-real-token" },
        })
      );
      assert.equal(bad.status, 401);
      const foreign = await call(shipments.GET, "GET", "/api/shipments?ownerId=user_a", { as: "foreignOrigin" });
      assert.equal(foreign.status, 401);
    });

    test("tracking with a bad token still answers, as an anonymous visitor", async () => {
      const res = await track.GET(
        new Request("https://www.pniceshipping.com/api/track?number=TBA100000000001", {
          headers: { authorization: "Bearer not-a-real-token" },
        })
      );
      assert.equal(res.status, 200);
      const cards = (await res.json()) as { trackingNumber: string; ownerId?: string }[];
      assert.equal(cards[0].trackingNumber, "TBA100000000001");
      assert.equal(cards[0].ownerId, undefined);
    });
  });

  describe("customers", () => {
    test("each customer lists only their own parcels", async () => {
      const a = await call(shipments.GET, "GET", "/api/shipments?ownerId=user_a", { as: "customerA" });
      assert.equal(a.status, 200);
      assert.deepEqual(a.body.map((s: any) => s.trackingNumber).sort(), ["1Z999AA10123456784", "TBA100000000001"]);
      assert.ok(a.body.every((s: any) => s.ownerId === "user_a"));

      const b = await call(shipments.GET, "GET", "/api/shipments?ownerId=user_b", { as: "customerB" });
      assert.equal(b.status, 200);
      assert.deepEqual(b.body.map((s: any) => s.trackingNumber).sort(), ["TBA200000000002", "TBA400000000004"]);
    });

    test("a customer cannot list or open another customer's parcels", async () => {
      assert.equal((await call(shipments.GET, "GET", "/api/shipments?ownerId=user_b", { as: "customerA" })).status, 403);
      assert.equal((await call(shipments.GET, "GET", "/api/shipments?ownerId=user_a", { as: "customerB" })).status, 403);
      assert.equal((await call(shipments.GET, "GET", `/api/shipments?id=${ids.B1}`, { as: "customerA" })).status, 403);
      assert.equal((await call(shipments.GET, "GET", `/api/shipments?id=${ids.A1}`, { as: "customerB" })).status, 403);
      assert.equal((await call(shipments.GET, "GET", `/api/shipments?id=${ids.C1}`, { as: "customerA" })).status, 403);
    });

    test("a customer opens their own parcel page", async () => {
      const res = await call(shipments.GET, "GET", `/api/shipments?id=${ids.A2}`, { as: "customerA" });
      assert.equal(res.status, 200);
      assert.equal(res.body.trackingNumber, "1Z999AA10123456784");
      assert.equal((await call(shipments.GET, "GET", "/api/shipments?id=999999", { as: "customerA" })).status, 404);
      assert.equal((await call(shipments.GET, "GET", "/api/shipments?id=abc", { as: "customerA" })).status, 400);
    });

    test("tracking shows the owner id to its owner only", async () => {
      const owner = await call(track.GET, "GET", "/api/track?number=TBA100000000001", { as: "customerA" });
      assert.equal(owner.body[0].ownerId, "user_a");
      const other = await call(track.GET, "GET", "/api/track?number=TBA100000000001", { as: "customerB" });
      assert.equal(other.body[0].ownerId, undefined);
    });

    test("403 on every admin operation", async () => {
      const id = ids.A1;
      for (const as of ["customerA", "customerB", "adminUnverified"] as Persona[]) {
        const cases: [Handler | undefined, string, string, unknown?][] = [
          [shipments.GET, "GET", "/api/shipments"],
          [shipments.GET, "GET", "/api/shipments?tracking=TBA200000000002"],
          [shipments.POST, "POST", "/api/shipments", PARCELS[0].row],
          [shipments.PATCH, "PATCH", "/api/shipments", { action: "status", id, status: "Livré✅", location: "x" }],
          [shipments.PATCH, "PATCH", "/api/shipments", { action: "weight", trackingNumber: "TBA100000000001", weight: 9 }],
          [shipments.DELETE, "DELETE", `/api/shipments?id=${id}`],
          [deliveries.GET, "GET", "/api/deliveries"],
          [deliveries.POST, "POST", "/api/deliveries", { shipmentIds: [id], ownerId: "user_a" }],
          [settingsApi.PUT, "PUT", "/api/settings", { key: "shipping_rates", value: { serviceFee: 0, rateCapHaitien: 0, ratePortAuPrince: 0 } }],
          [settingsApi.POST, "POST", "/api/settings", {}],
        ];
        for (const [handler, method, path, body] of cases) {
          const res = await call(handler, method, path, { as, body });
          assert.equal(res.status, 403, `${as}: ${method} ${path}`);
        }
      }
      const row = await rowById(id);
      assert.equal(row.status, "En attente⏳");
      assert.equal(row.weight, "2");
      const rates = await call(settingsApi.GET, "GET", "/api/settings");
      assert.equal(rates.body.shippingRates.serviceFee, 12);
    });

    test("add a parcel: unknown number → new request owned by the caller, with the Clerk profile", async () => {
      const res = await call(shipmentRequests.POST, "POST", "/api/shipment-requests", {
        as: "customerA",
        // Extra fields are ignored: the owner and the contact details come from Clerk.
        body: { trackingNumber: "  NEW123456789  ", destination: "Port-au-Prince, Delmas 33", ownerId: "user_b", emailAdress: "x@evil.example" },
      });
      assert.equal(res.status, 201);
      assert.deepEqual(res.body, { outcome: "request" });

      const mine = await call(shipments.GET, "GET", "/api/shipments?ownerId=user_a", { as: "customerA" });
      const created = mine.body.find((s: any) => s.trackingNumber === "NEW123456789");
      assert.ok(created, "the request is in the customer's list");
      assert.equal(created.ownerId, "user_a");
      assert.equal(created.emailAdress, "alice@example.com");
      assert.equal(created.fullName, "Alice Anse");
      assert.equal(created.userName, "alice");
      assert.equal(created.phone, "+50911111111");
      assert.equal(created.status, "En attente⏳");
      assert.equal(created.category, "Standard");
      assert.equal(created.destination, "Port-au-Prince, Delmas 33");
      assert.deepEqual(created.statusDates.map((s: any) => s.status), ["Requête par l'utilisateur en ligne", "En attente⏳"]);
      assert.match(created.statusDates[0].date, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
      assert.equal(created.statusDates[0].location, "Soumise en ligne par Alice Anse");

      const theirs = await call(shipments.GET, "GET", "/api/shipments?ownerId=user_b", { as: "customerB" });
      assert.ok(!theirs.body.some((s: any) => s.trackingNumber === "NEW123456789"));
    });

    test("add a parcel: a parcel held by the company account is transferred to the caller", async () => {
      const res = await call(shipmentRequests.POST, "POST", "/api/shipment-requests", {
        as: "customerB",
        body: { trackingNumber: "TBA300000000003", destination: "" },
      });
      assert.equal(res.status, 200);
      assert.deepEqual(res.body, { outcome: "transfer" });
      const row = await rowById(ids.C1);
      assert.equal(row.ownerId, "user_b");
      assert.equal(row.emailAdress, "bob@example.com");
      assert.equal(row.phone, "inconnu");
      assert.equal(row.destination, "Cap-haitien, Rue 6 j-k");
      assert.equal(row.status, "Recu📦");
      assert.deepEqual(
        (row.statusDates as any[]).map((s) => s.status),
        ["Recu📦", "Requête par l'utilisateur en ligne", "Recu📦"]
      );
      assert.equal((row.statusDates as any[])[2].location, "Transféré à l'utilisateur Bob Bord");
    });

    test("add a parcel: another customer's parcel or a delivered one is refused, nothing changes", async () => {
      const claimed = await call(shipmentRequests.POST, "POST", "/api/shipment-requests", {
        as: "customerB",
        body: { trackingNumber: "1Z999AA10123456784", destination: "" },
      });
      assert.equal(claimed.status, 409);
      assert.deepEqual(claimed.body, { outcome: "claimed" });
      assert.equal((await rowById(ids.A2)).ownerId, "user_a");

      const delivered = await call(shipmentRequests.POST, "POST", "/api/shipment-requests", {
        as: "customerA",
        body: { trackingNumber: "TBA400000000004", destination: "" },
      });
      assert.equal(delivered.status, 409);
      assert.deepEqual(delivered.body, { outcome: "delivered" });
      assert.equal((await rowById(ids.B2)).ownerId, "user_b");
    });

    test("add a parcel validates its input", async () => {
      const empty = await call(shipmentRequests.POST, "POST", "/api/shipment-requests", {
        as: "customerA",
        body: { trackingNumber: "   ", destination: "" },
      });
      assert.equal(empty.status, 400);
      const notJson = await call(shipmentRequests.POST, "POST", "/api/shipment-requests", {
        as: "customerA",
        rawBody: "trackingNumber=1",
      });
      assert.equal(notJson.status, 415);
    });

    test("WhatsApp number: each customer reads and writes only their own", async () => {
      assert.deepEqual((await call(whatsappPhone.GET, "GET", "/api/whatsapp-phone", { as: "customerA" })).body, {
        phone: "+50922222222",
      });
      assert.deepEqual((await call(whatsappPhone.GET, "GET", "/api/whatsapp-phone", { as: "customerB" })).body, {
        phone: null,
      });

      const created = await call(whatsappPhone.PUT, "PUT", "/api/whatsapp-phone", { as: "customerB", body: { phone: "+50944444444" } });
      assert.equal(created.status, 201);
      const updated = await call(whatsappPhone.PUT, "PUT", "/api/whatsapp-phone", { as: "customerB", body: { phone: "+50955555555" } });
      assert.equal(updated.status, 200);
      assert.equal((await call(whatsappPhone.PUT, "PUT", "/api/whatsapp-phone", { as: "customerB", body: { phone: "12345" } })).status, 400);

      assert.equal((await call(whatsappPhone.GET, "GET", "/api/whatsapp-phone", { as: "customerB" })).body.phone, "+50955555555");
      assert.equal((await call(whatsappPhone.GET, "GET", "/api/whatsapp-phone", { as: "customerA" })).body.phone, "+50922222222");
    });
  });

  describe("admin", () => {
    test("reads every parcel, any customer's parcels, any parcel page, full rows by tracking number", async () => {
      const all = await call(shipments.GET, "GET", "/api/shipments", { as: "admin" });
      assert.equal(all.status, 200);
      assert.equal(all.body.length, PARCELS.length);

      const a = await call(shipments.GET, "GET", "/api/shipments?ownerId=user_a", { as: "admin" });
      assert.equal(a.body.length, 2);

      const one = await call(shipments.GET, "GET", `/api/shipments?id=${ids.B1}`, { as: "admin" });
      assert.equal(one.status, 200);
      assert.equal(one.body.emailAdress, "b1@private.example");

      const byTracking = await call(shipments.GET, "GET", "/api/shipments?tracking=TBA20000000000", { as: "admin" });
      assert.equal(byTracking.body.length, 1);
      assert.equal(byTracking.body[0].ownerId, "user_b");
      assert.equal(byTracking.body[0].emailAdress, "b1@private.example");
    });

    test("moves a parcel to the next status (history + estimated delivery)", async () => {
      const res = await call(shipments.PATCH, "PATCH", "/api/shipments", {
        as: "admin",
        body: { action: "status", id: ids.A2, status: "En Transit✈️", location: "En route vers Haiti" },
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.status, "En Transit✈️");
      assert.match(res.body.date, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
      const row = await rowById(ids.A2);
      assert.equal(row.status, "En Transit✈️");
      assert.equal((row.statusDates as any[]).length, 2);
      assert.notEqual(row.estimatedDelivery, "2000-01-01");

      const missing = await call(shipments.PATCH, "PATCH", "/api/shipments", {
        as: "admin",
        body: { action: "status", id: 999999, status: "Recu📦", location: "x" },
      });
      assert.equal(missing.status, 404);
    });

    test("sets a weight", async () => {
      const res = await call(shipments.PATCH, "PATCH", "/api/shipments", {
        as: "admin",
        body: { action: "weight", trackingNumber: "TBA100000000001", weight: 4.5 },
      });
      assert.equal(res.status, 200);
      assert.equal((await rowById(ids.A1)).weight, "4.5");
      const bad = await call(shipments.PATCH, "PATCH", "/api/shipments", {
        as: "admin",
        body: { action: "weight", trackingNumber: "TBA100000000001", weight: 0 },
      });
      assert.equal(bad.status, 400);
      const unknown = await call(shipments.PATCH, "PATCH", "/api/shipments", {
        as: "admin",
        body: { action: "weight", trackingNumber: "NOPE", weight: 1 },
      });
      assert.equal(unknown.status, 404);
    });

    test("creates a parcel, then confirms a customer request by tracking number", async () => {
      const created = await call(shipments.POST, "POST", "/api/shipments", {
        as: "admin",
        body: { ...PARCELS[0].row, trackingNumber: "ADMIN0000000001", ownerId: "user_b", id: 1 },
      });
      assert.equal(created.status, 201);
      assert.equal(created.body.trackingNumber, "ADMIN0000000001");
      assert.notEqual(created.body.id, 1, "the id is chosen by the database");

      const missingField = await call(shipments.POST, "POST", "/api/shipments", {
        as: "admin",
        body: { trackingNumber: "X" },
      });
      assert.equal(missingField.status, 400);

      const confirmed = await call(shipments.PATCH, "PATCH", "/api/shipments", {
        as: "admin",
        body: {
          action: "update",
          trackingNumber: "TBA100000000001",
          values: { status: "Recu📦", weight: "6", statusDates: [...history("En attente⏳"), { date: "d", status: "Recu📦", location: "Miami" }] },
        },
      });
      assert.equal(confirmed.status, 200);
      const row = await rowById(ids.A1);
      assert.equal(row.status, "Recu📦");
      assert.equal(row.weight, "6");
      assert.equal(row.ownerId, "user_a");

      const badAction = await call(shipments.PATCH, "PATCH", "/api/shipments", { as: "admin", body: { action: "drop" } });
      assert.equal(badAction.status, 400);
    });

    test("delivers parcels in one batch, lists batches, and keeps delivered parcels from being deleted", async () => {
      const res = await call(deliveries.POST, "POST", "/api/deliveries", {
        as: "admin",
        body: { shipmentIds: [ids.A1, ids.A2], ownerId: "user_a" },
      });
      assert.equal(res.status, 201);
      assert.equal(res.body.deliveredShipments.length, 2);
      // Same price rule as before (constants file): 2 lb + 3 lb to Cap-Haïtien at 4.5 $/lb, plus 10 $.
      assert.equal(res.body.shippingCost, 23);
      assert.equal(res.body.totalCost, 33);
      assert.equal((await rowById(ids.A1)).status, "Livré✅");

      const list = await call(deliveries.GET, "GET", "/api/deliveries", { as: "admin" });
      assert.equal(list.status, 200);
      assert.equal(list.body.length, 1);
      assert.equal(list.body[0].shipments.length, 2);
      assert.ok(!Number.isNaN(Date.parse(list.body[0].deliveryDate)));

      const blocked = await call(shipments.DELETE, "DELETE", `/api/shipments?id=${ids.A1}`, { as: "admin" });
      assert.equal(blocked.status, 409);

      const unknownIds = await call(deliveries.POST, "POST", "/api/deliveries", {
        as: "admin",
        body: { shipmentIds: [999999], ownerId: "user_a" },
      });
      assert.equal(unknownIds.status, 404);
    });

    test("deletes a parcel", async () => {
      const res = await call(shipments.DELETE, "DELETE", `/api/shipments?id=${ids.B1}`, { as: "admin" });
      assert.equal(res.status, 200);
      assert.equal(await rowById(ids.B1), undefined);
      const again = await call(shipments.DELETE, "DELETE", `/api/shipments?id=${ids.B1}`, { as: "admin" });
      assert.equal(again.status, 404);
    });

    test("updates the settings, signed with the admin's id", async () => {
      const rates = { serviceFee: 11, rateCapHaitien: 4, ratePortAuPrince: 5.5 };
      const res = await call(settingsApi.PUT, "PUT", "/api/settings", { as: "admin", body: { key: "shipping_rates", value: rates } });
      assert.equal(res.status, 200);
      assert.deepEqual((await call(settingsApi.GET, "GET", "/api/settings")).body.shippingRates, rates);
      const db = await getDb();
      const [row] = await db.select().from(settings).where(sql`${settings.key} = 'shipping_rates'`);
      assert.equal(row.updatedBy, "user_admin");

      // An item typed half-way (empty name) and an older stored item without a category.
      const items = { items: [{ id: "starlink", name: "", price: 120, category: "other" }, { id: "legacy", name: "Ancien", price: 40 }] };
      const saved = await call(settingsApi.PUT, "PUT", "/api/settings", { as: "admin", body: { key: "special_items", value: items } });
      assert.equal(saved.status, 200);
      assert.deepEqual((await call(settingsApi.GET, "GET", "/api/settings")).body.specialItems, items);

      const invalid = [
        { key: "shipping_rates", value: { serviceFee: -1, rateCapHaitien: 4, ratePortAuPrince: 5 } },
        { key: "shipping_rates", value: "cheap" },
        { key: "special_items", value: { items: [{ id: "x", name: "x", price: "free", category: "other" }] } },
        { key: "special_items", value: { items: [{ name: "no id", price: 1, category: "other" }] } },
        { key: "special_items", value: { items: [{ id: "x", name: 42, price: 1 }] } },
        { key: "special_items", value: [] },
        { key: "admins", value: {} },
      ];
      for (const body of invalid) {
        assert.equal((await call(settingsApi.PUT, "PUT", "/api/settings", { as: "admin", body })).status, 400, JSON.stringify(body));
      }
    });

    test("initializes missing settings without overwriting existing ones", async () => {
      const db = await getDb();
      await db.execute(sql`DELETE FROM "settings" WHERE "key" = 'special_items'`);
      const defaults = {
        shipping_rates: { serviceFee: 10, rateCapHaitien: 4.5, ratePortAuPrince: 5 },
        special_items: { items: [] },
      };
      const res = await call(settingsApi.POST, "POST", "/api/settings", { as: "admin", body: defaults });
      assert.equal(res.status, 200);
      assert.deepEqual(res.body.created, ["special_items"]);
      const now = await call(settingsApi.GET, "GET", "/api/settings");
      assert.equal(now.body.shippingRates.serviceFee, 12, "existing rates are kept");
      assert.deepEqual(now.body.specialItems, { items: [] });
    });

    test("the admin check uses the first email address, case-insensitive, and needs it verified", async () => {
      // user_admin's address is stored with capitals: still an admin.
      assert.equal((await call(shipments.GET, "GET", "/api/shipments", { as: "admin" })).status, 200);
      // An admin address that is not verified: refused (covered for every admin route above).
      assert.equal((await call(shipments.GET, "GET", "/api/shipments", { as: "adminUnverified" })).status, 403);
    });
  });

  test("route files export only the methods they serve (Vercel answers 405 to the others)", () => {
    assert.deepEqual(Object.keys(settingsApi).sort(), ["GET", "POST", "PUT"]);
    assert.deepEqual(Object.keys(track).sort(), ["GET"]);
    assert.deepEqual(Object.keys(shipments).sort(), ["DELETE", "GET", "PATCH", "POST"]);
    assert.deepEqual(Object.keys(shipmentRequests).sort(), ["POST"]);
    assert.deepEqual(Object.keys(deliveries).sort(), ["GET", "POST"]);
    assert.deepEqual(Object.keys(whatsappPhone).sort(), ["GET", "PUT"]);
  });
});
