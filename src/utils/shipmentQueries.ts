import type { InferSelectModel } from "drizzle-orm";
import type { shipmentListing } from "../../configs/schema";
import type { Shipment, StatusDates } from "@/types/shipment";
import { api, ApiError } from "@/services/api";
/**
 * Module de requêtes pour les expéditions.
 * Les requêtes tournent sur le serveur (Vercel Functions, dossier /api) : le navigateur
 * ne détient plus l'accès à la base. Mêmes fonctions, mêmes résultats qu'avant.
 */

/** A row of the shipmentListing table (type only: no database code reaches the browser). */
export type ShipmentRow = InferSelectModel<typeof shipmentListing>;

/** What the public tracking card receives (api/track.ts). ownerId only for the parcel's owner. */
export type TrackedShipmentRow = Pick<
  ShipmentRow,
  "id" | "trackingNumber" | "status" | "statusDates" | "destination" | "weight" | "estimatedDelivery"
> & { ownerId?: string };

const query = (params: Record<string, string>) => `?${new URLSearchParams(params)}`;

/** Parcels of one customer: the customer themself, or an admin. */
export const findByOwnerId = async (ownerId: string): Promise<Shipment[]> => {
  if (!ownerId || ownerId.trim() === "") {
    return [];
  }
  return api<Shipment[]>(`/api/shipments${query({ ownerId })}`);
};

/** Public tracking (landing page): same lookup, reduced fields. */
export const trackShipment = async (trackingNumber: string): Promise<TrackedShipmentRow[]> => {
  if (!trackingNumber || trackingNumber.trim() === "") {
    return [];
  }
  return api<TrackedShipmentRow[]>(`/api/track${query({ number: trackingNumber })}`, { auth: "optional" });
};

/** Admin: lookup by tracking number (prefix either way, at most 2 characters apart), full rows. */
export const findByTrackingNumber = async (trackingNumber: string): Promise<ShipmentRow[]> => {
  if (!trackingNumber || trackingNumber.trim() === "") {
    return [];
  }
  return api<ShipmentRow[]>(`/api/shipments${query({ tracking: trackingNumber })}`);
};

/**
 * Récupère une expédition par son identifiant (son propriétaire ou un admin).
 * @returns L'expédition trouvée ou null
 */
export const findById = async (id: number): Promise<ShipmentRow | null> => {
  try {
    return await api<ShipmentRow>(`/api/shipments${query({ id: String(id) })}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
};

export const getAllShipments = async (): Promise<ShipmentRow[]> => {
  return api<ShipmentRow[]>("/api/shipments");
};

/** Admin "add a parcel": new row. */
export const createShipment = async (values: Partial<ShipmentRow>): Promise<ShipmentRow> => {
  return api<ShipmentRow>("/api/shipments", { method: "POST", body: values });
};

/** Admin "add a parcel" confirming a customer request: updates the row with this tracking number. */
export const updateShipmentByTrackingNumber = async (
  trackingNumber: string,
  values: Partial<ShipmentRow>
): Promise<void> => {
  await api("/api/shipments", { method: "PATCH", body: { action: "update", trackingNumber, values } });
};

// UPDATE SHIPMENT

export const updateShipmentStatus = async (
  shipmentId: number,
  newStatus: string,
  location: string
): Promise<StatusDates> => {
  const entry = await api<StatusDates>("/api/shipments", {
    method: "PATCH",
    body: { action: "status", id: shipmentId, status: newStatus, location },
  });
  console.log("Statut du colis mis à jour avec succès");
  return entry;
};

export const updateShipmentWeight = async (trackingNumber: string, newWeight: number): Promise<void> => {
  if (!trackingNumber.trim()) {
    throw new Error("Le numéro de suivi est requis.");
  }
  if (newWeight <= 0) {
    throw new Error("Le poids doit être un nombre positif.");
  }
  try {
    await api("/api/shipments", { method: "PATCH", body: { action: "weight", trackingNumber, weight: newWeight } });
    console.log("Poids du colis mis à jour avec succès.");
  } catch (error) {
    // Unknown parcel: nothing to update, as before.
    if (error instanceof ApiError && error.status === 404) {
      console.log("Colis non trouvé.");
      return;
    }
    throw error;
  }
};

export const deleteShipmentById = async (shipmentId: number): Promise<void> => {
  if (!shipmentId || shipmentId <= 0) {
    throw new Error("L'ID du colis doit être un nombre positif.");
  }
  try {
    await api(`/api/shipments${query({ id: String(shipmentId) })}`, { method: "DELETE" });
    console.log("Colis supprimé avec succès.");
  } catch (error) {
    // Already gone: nothing to delete, as before.
    if (error instanceof ApiError && error.status === 404) {
      console.log("Colis non trouvé.");
      return;
    }
    throw error;
  }
};

export const markMultipleShipmentsAsDelivered = async (
  shipmentIds: number[],
  ownerId: string
): Promise<{ batchId: number; shippingCost: number; totalCost: number; deliveredShipments: Shipment[] }> => {
  return api<{ batchId: number; shippingCost: number; totalCost: number; deliveredShipments: Shipment[] }>("/api/deliveries", {
    method: "POST",
    body: { shipmentIds, ownerId },
  });
};

/**
 * Récupère tous les lots de livraisons avec leurs colis associés
 * @returns Liste des lots de livraisons avec détails
 */
export const getDeliveredShipments = async () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const batches = await api<any[]>("/api/deliveries");
  // JSON carries dates as text: the screen expects a Date, as the database driver returned.
  return batches.map((batch) => ({
    ...batch,
    deliveryDate: batch.deliveryDate ? new Date(batch.deliveryDate) : batch.deliveryDate,
  }));
};

export type ShipmentRequestOutcome = "transfer" | "request" | "delivered" | "claimed";

/**
 * Customer "add a parcel" (dashboard). The server applies the business rules with the
 * signed-in customer's Clerk account: see api/shipment-requests.ts.
 */
export const requestShipment = async (
  trackingNumber: string,
  destination: string
): Promise<ShipmentRequestOutcome> => {
  try {
    const { outcome } = await api<{ outcome: ShipmentRequestOutcome }>("/api/shipment-requests", {
      method: "POST",
      body: { trackingNumber, destination },
    });
    return outcome;
  } catch (error) {
    // 409: already delivered, or another customer's parcel.
    if (error instanceof ApiError && error.status === 409) {
      const outcome = (error.body as { outcome?: ShipmentRequestOutcome } | null)?.outcome;
      if (outcome) return outcome;
    }
    throw error;
  }
};
