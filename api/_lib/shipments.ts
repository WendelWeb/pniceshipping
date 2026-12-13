// Parcel queries, moved from src/utils/shipmentQueries.ts (browser) to the server.
// Same queries and same business rules; who may call each one is decided in /api.
import { eq, inArray, sql, type InferSelectModel } from "drizzle-orm";
import { deliveryBatch, shipmentListing, shipmentToDelivery, userWhatsappPhoneNumbers } from "../../configs/schema.js";
import { getShippingRate, SERVICE_FEE } from "../../src/constants/shippingRates.js";
import type { Shipment } from "../../src/types/shipment.js";
import { getDb } from "./db.js";
import { HttpError } from "./http.js";

export type ShipmentRow = InferSelectModel<typeof shipmentListing>;
export type NewShipment = typeof shipmentListing.$inferInsert;

interface StatusDates {
  date: string;
  status: string;
  location: string;
}

/** The company account: parcels it holds can be claimed by the customer who bought them. */
export const COMPANY_USER_ID = "user_2v0TyYr3oFSH1ZqHhlas0sPkEyq";

/**
 * The browser wrote status dates as "<UTC date> <local time>". Servers run in UTC, so the
 * local time is taken in the business time zone (Haiti; Miami has the same clock).
 */
const BUSINESS_TIME_ZONE = "America/Port-au-Prince";

function addDays(date: Date, days: number): string {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result.toISOString().split("T")[0];
}

function localTime(now: Date, options: Intl.DateTimeFormatOptions = {}): string {
  return now.toLocaleTimeString("fr-FR", { ...options, hour12: false, timeZone: BUSINESS_TIME_ZONE });
}

/** LIKE treats % and _ as wildcards: typed or stored ones must only match themselves. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export const findByOwnerId = async (ownerId: string): Promise<Shipment[]> => {
  if (!ownerId || ownerId.trim() === "") {
    return [];
  }
  const db = await getDb();
  const results = await db.select().from(shipmentListing).where(eq(shipmentListing.ownerId, ownerId));

  // Map results to ensure statusDates is StatusDates[]
  return results.map((item) => ({
    ...item,
    statusDates: Array.isArray(item.statusDates)
      ? item.statusDates
      : typeof item.statusDates === "string"
      ? JSON.parse(item.statusDates)
      : [],
  })) as Shipment[];
};

/**
 * Tracking number lookup, matching both ways (prefix in either direction), at most
 * 2 characters apart. LIKE wildcards in the input and in stored numbers are escaped,
 * so a number made of "%" no longer lists every parcel.
 */
export const findByTrackingNumber = async (trackingNumber: string): Promise<ShipmentRow[]> => {
  if (!trackingNumber || trackingNumber.trim() === "") {
    return [];
  }
  const db = await getDb();
  const trackingLength = trackingNumber.length;
  const storedAsPattern = sql`replace(replace(replace(${shipmentListing.trackingNumber}, ${"\\"}, ${"\\\\"}), ${"%"}, ${"\\%"}), ${"_"}, ${"\\_"})`;

  return db
    .select()
    .from(shipmentListing)
    .where(sql`
      (
        ${shipmentListing.trackingNumber} LIKE ${escapeLike(trackingNumber) + "%"}
        OR ${trackingNumber} LIKE ${storedAsPattern} || '%'
      )
      AND ABS(LENGTH(${shipmentListing.trackingNumber}) - ${trackingLength}) <= 2
    `);
};

export const findById = async (id: number): Promise<ShipmentRow | null> => {
  const db = await getDb();
  const results = await db.select().from(shipmentListing).where(eq(shipmentListing.id, id));
  return results.length > 0 ? results[0] : null;
};

export const getAllShipments = async (): Promise<ShipmentRow[]> => {
  const db = await getDb();
  return db.select().from(shipmentListing);
};

export const createShipment = async (values: NewShipment): Promise<ShipmentRow> => {
  const db = await getDb();
  const [row] = await db.insert(shipmentListing).values(values).returning();
  return row;
};

/** Admin "add a parcel" confirming a customer request: updates the row with that tracking number. */
export const updateShipmentByTrackingNumber = async (
  trackingNumber: string,
  values: Partial<NewShipment>
): Promise<number> => {
  const db = await getDb();
  const updated = await db
    .update(shipmentListing)
    .set(values)
    .where(eq(shipmentListing.trackingNumber, trackingNumber))
    .returning({ id: shipmentListing.id });
  return updated.length;
};

/** Appends a status to the history and moves the estimated delivery to +7 days. Null if not found. */
export const updateShipmentStatus = async (
  shipmentId: number,
  newStatus: string,
  location: string
): Promise<StatusDates | null> => {
  const db = await getDb();
  const shipments = await db.select().from(shipmentListing).where(eq(shipmentListing.id, shipmentId));
  if (shipments.length === 0) {
    return null;
  }
  const shipment = shipments[0];

  const currentStatusDates: StatusDates[] = Array.isArray(shipment.statusDates) ? shipment.statusDates : [];

  const now = new Date();
  const formattedDate = now.toISOString().split("T")[0];
  const formattedTime = localTime(now, { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  const newStatusEntry: StatusDates = {
    date: `${formattedDate} ${formattedTime}`,
    status: newStatus,
    location: location,
  };

  await db
    .update(shipmentListing)
    .set({
      status: newStatus,
      statusDates: [...currentStatusDates, newStatusEntry],
      estimatedDelivery: addDays(new Date(), 7),
    })
    .where(eq(shipmentListing.id, shipmentId));

  return newStatusEntry;
};

/** False when no parcel has this tracking number (the screen treated that as done). */
export const updateShipmentWeight = async (trackingNumber: string, newWeight: number): Promise<boolean> => {
  const db = await getDb();
  const shipments = await db.select().from(shipmentListing).where(eq(shipmentListing.trackingNumber, trackingNumber));
  if (shipments.length === 0) {
    return false;
  }
  await db
    .update(shipmentListing)
    .set({ weight: newWeight.toString() })
    .where(eq(shipmentListing.trackingNumber, trackingNumber));
  return true;
};

/** False when the parcel does not exist. Fails (409) while a delivery still references it. */
export const deleteShipmentById = async (shipmentId: number): Promise<boolean> => {
  const db = await getDb();
  const shipments = await db.select().from(shipmentListing).where(eq(shipmentListing.id, shipmentId));
  if (shipments.length === 0) {
    return false;
  }
  await db.delete(shipmentListing).where(eq(shipmentListing.id, shipmentId));
  return true;
};

export const markMultipleShipmentsAsDelivered = async (
  shipmentIds: number[],
  ownerId: string
): Promise<{ batchId: number; shippingCost: number; totalCost: number; deliveredShipments: Shipment[] }> => {
  const db = await getDb();
  const shipments = await db.select().from(shipmentListing).where(inArray(shipmentListing.id, shipmentIds));

  if (shipments.length !== shipmentIds.length) {
    throw new HttpError(404, "Certains colis n'ont pas été trouvés.");
  }

  let totalWeight = 0;
  let shippingCost = 0;

  const deliveredShipments: (Shipment & { cost: number })[] = shipments.map((shipment) => {
    const weight = parseFloat(shipment.weight || "0");
    totalWeight += weight;

    const rate = getShippingRate(shipment.destination || "");
    const cost = weight * rate;

    shippingCost += cost;

    const statusDates: StatusDates[] = Array.isArray(shipment.statusDates)
      ? (shipment.statusDates as StatusDates[])
      : [];

    return {
      id: shipment.id,
      ownerId: shipment.ownerId,
      fullName: shipment.fullName,
      userName: shipment.userName,
      category: shipment.category,
      emailAdress: shipment.emailAdress,
      trackingNumber: shipment.trackingNumber,
      weight: shipment.weight,
      status: shipment.status,
      destination: shipment.destination,
      estimatedDelivery: shipment.estimatedDelivery,
      phone: shipment.phone,
      statusDates,
      cost,
    };
  });

  const totalCost = shippingCost + SERVICE_FEE;

  const [newBatch] = await db
    .insert(deliveryBatch)
    .values({
      ownerId,
      totalWeight: totalWeight.toString(),
      serviceFee: SERVICE_FEE,
      shippingCost: Math.round(shippingCost),
      totalCost: Math.round(totalCost),
    })
    .returning();

  const now = new Date();
  const formattedDate = `${now.toISOString().split("T")[0]} ${localTime(now)}`;

  for (const shipment of deliveredShipments) {
    const currentStatusDates: StatusDates[] = shipment.statusDates || [];
    const newStatusDates: StatusDates[] = [
      ...currentStatusDates,
      {
        date: formattedDate,
        status: "Livré✅",
        location: "Colis récupéré avec succès chez Pnice Shipping Services",
      },
    ];

    await db
      .update(shipmentListing)
      .set({
        status: "Livré✅",
        statusDates: newStatusDates,
      })
      .where(eq(shipmentListing.id, shipment.id));

    const shipmentDetails: Shipment & { cost: number } = {
      ...shipment,
      status: "Livré✅",
      statusDates: newStatusDates,
      cost: shipment.cost,
    };

    await db.insert(shipmentToDelivery).values({
      shipmentId: shipment.id,
      deliveryBatchId: newBatch.id,
      shipmentDetails,
    });
  }

  return {
    batchId: newBatch.id,
    shippingCost: Math.round(shippingCost),
    totalCost: Math.round(totalCost),
    deliveredShipments: deliveredShipments.map((shipment) => ({ ...shipment, cost: shipment.cost })),
  };
};

/** Delivery batches with their parcels (revenue screen). */
export const getDeliveredShipments = async () => {
  const db = await getDb();
  const results = await db
    .select({
      deliveryBatchId: deliveryBatch.id,
      ownerId: deliveryBatch.ownerId,
      deliveryDate: deliveryBatch.deliveryDate,
      totalWeight: deliveryBatch.totalWeight,
      serviceFee: deliveryBatch.serviceFee,
      shippingCost: deliveryBatch.shippingCost,
      totalCost: deliveryBatch.totalCost,
      shipmentId: shipmentToDelivery.shipmentId,
      shipmentDetails: shipmentToDelivery.shipmentDetails,
      shipmentTrackingNumber: shipmentListing.trackingNumber,
      shipmentFullName: shipmentListing.fullName,
      shipmentUserName: shipmentListing.userName,
      shipmentEmailAdress: shipmentListing.emailAdress,
      shipmentDestination: shipmentListing.destination,
      shipmentCategory: shipmentListing.category,
    })
    .from(deliveryBatch)
    .leftJoin(shipmentToDelivery, eq(deliveryBatch.id, shipmentToDelivery.deliveryBatchId))
    .leftJoin(shipmentListing, eq(shipmentToDelivery.shipmentId, shipmentListing.id));

  // Regrouper les résultats par lot
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const batchesMap = new Map<number, any>();
  results.forEach((row) => {
    if (!batchesMap.has(row.deliveryBatchId)) {
      batchesMap.set(row.deliveryBatchId, {
        id: row.deliveryBatchId,
        ownerId: row.ownerId,
        deliveryDate: row.deliveryDate,
        totalWeight: parseFloat(row.totalWeight),
        serviceFee: row.serviceFee,
        shippingCost: row.shippingCost,
        totalCost: row.totalCost,
        shipments: [],
      });
    }
    if (row.shipmentId) {
      batchesMap.get(row.deliveryBatchId).shipments.push({
        id: row.shipmentId,
        trackingNumber: row.shipmentTrackingNumber,
        fullName: row.shipmentFullName,
        userName: row.shipmentUserName,
        emailAdress: row.shipmentEmailAdress,
        destination: row.shipmentDestination,
        category: row.shipmentCategory,
        details: row.shipmentDetails, // JSON contenant poids, coût, etc.
      });
    }
  });

  return Array.from(batchesMap.values());
};

export type RequestOutcome = "transfer" | "request" | "delivered" | "claimed";

/**
 * Customer "add a parcel" (src/pages/AddShipmentByUser.tsx), same business rules:
 *  - tracking number already delivered → refused
 *  - already owned by another customer → refused
 *  - owned by the company account → transferred to this customer
 *  - unknown → new "En attente⏳" request
 * The customer's id, name, email and phone come from Clerk on the server, not from the browser.
 */
export async function requestShipment(
  customer: { id: string; firstName: string | null; lastName: string | null; username: string | null; email: string; phone: string | null },
  trackingNumber: string,
  destination: string
): Promise<RequestOutcome> {
  const db = await getDb();
  const userName = `${customer.firstName ?? ""} ${customer.lastName ?? ""}`.trim();
  const now = new Date();
  const formattedDate = now.toISOString().split("T")[0];
  const formattedTime = localTime(now);
  const requestStatusEntry = {
    date: `${formattedDate} ${formattedTime}`,
    status: "Requête par l'utilisateur en ligne",
    location: `Soumise en ligne par ${userName}`,
  };

  const existingShipments = await findByTrackingNumber(trackingNumber);

  if (existingShipments.length > 0) {
    const shipment = existingShipments[0];

    if (shipment.status === "Livré✅") {
      return "delivered";
    }

    if (shipment.ownerId !== COMPANY_USER_ID) {
      return "claimed";
    }

    const updatedData = {
      ownerId: customer.id,
      fullName: userName,
      userName: customer.username ?? "",
      emailAdress: customer.email,
      phone: customer.phone || "inconnu",
      destination: destination || shipment.destination,
    };

    const currentStatusDates = Array.isArray(shipment.statusDates) ? shipment.statusDates : [];
    const updatedStatusDates = [...currentStatusDates, requestStatusEntry];

    await db
      .update(shipmentListing)
      .set({ ...updatedData, statusDates: updatedStatusDates })
      .where(sql`${shipmentListing.trackingNumber} = ${shipment.trackingNumber}`);

    await updateShipmentStatus(shipment.id, shipment.status, `Transféré à l'utilisateur ${updatedData.fullName}`);
    return "transfer";
  }

  const statusDates = [
    requestStatusEntry,
    {
      date: `${formattedDate} ${formattedTime}`,
      status: "En attente⏳",
      location: "En attente de réception",
    },
  ];

  await db.insert(shipmentListing).values({
    fullName: userName,
    userName: customer.username ?? "",
    emailAdress: customer.email,
    trackingNumber,
    category: "Standard",
    weight: "",
    status: "En attente⏳",
    ownerId: customer.id,
    destination: destination || "non spécifié",
    estimatedDelivery: addDays(new Date(), 7),
    phone: customer.phone || "inconnu",
    statusDates,
  });
  return "request";
}

// WhatsApp number (src/components/AddPhoneNumber.tsx, not mounted at the moment).

export async function getWhatsappPhone(ownerId: string): Promise<string | null> {
  const db = await getDb();
  const result = await db
    .select({ phone: userWhatsappPhoneNumbers.phone })
    .from(userWhatsappPhoneNumbers)
    .where(eq(userWhatsappPhoneNumbers.ownerId, ownerId));
  return result.length > 0 ? result[0].phone : null;
}

/** Updates the customer's number, or creates it. True when created. */
export async function saveWhatsappPhone(ownerId: string, phone: string): Promise<boolean> {
  const db = await getDb();
  const existing = await db
    .select({ id: userWhatsappPhoneNumbers.id })
    .from(userWhatsappPhoneNumbers)
    .where(eq(userWhatsappPhoneNumbers.ownerId, ownerId));
  if (existing.length > 0) {
    await db
      .update(userWhatsappPhoneNumbers)
      .set({ phone, updatedAt: new Date() })
      .where(eq(userWhatsappPhoneNumbers.ownerId, ownerId));
    return false;
  }
  await db.insert(userWhatsappPhoneNumbers).values({ phone, ownerId, createdAt: new Date(), updatedAt: new Date() });
  return true;
}
