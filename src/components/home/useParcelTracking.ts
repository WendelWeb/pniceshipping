import { useCallback, useState } from "react";
import { findByTrackingNumber } from "@/utils/shipmentQueries";

export interface TrackedShipment {
  id: number;
  ownerId: string;
  fullName: string;
  userName: string;
  category: string;
  emailAdress: string;
  trackingNumber: string;
  weight: string;
  status: string;
  destination: string;
  estimatedDelivery: string;
  phone: string | null;
  statusDates: { status: string; date: string; location: string }[] | null;
}

export type TrackingState =
  | { status: "idle" }
  | { status: "loading"; number: string }
  | { status: "found"; number: string; shipment: TrackedShipment }
  | { status: "not-found"; number: string }
  | { status: "error"; number: string; message: string };

/** Public tracking by number (same query as before: findByTrackingNumber). */
export function useParcelTracking() {
  const [state, setState] = useState<TrackingState>({ status: "idle" });

  const track = useCallback(async (raw: string) => {
    const number = raw.trim();
    if (!number) {
      setState({ status: "error", number, message: "Entrez un numéro de suivi pour lancer la recherche." });
      return;
    }
    setState({ status: "loading", number });
    try {
      const results = (await findByTrackingNumber(number)) as TrackedShipment[];
      if (results && results.length > 0) {
        setState({ status: "found", number, shipment: results[0] });
      } else {
        setState({ status: "not-found", number });
      }
    } catch (err) {
      console.error("Erreur lors du suivi du colis:", err);
      setState({
        status: "error",
        number,
        message: "La recherche n'a pas abouti. Vérifiez votre connexion internet, puis réessayez.",
      });
    }
  }, []);

  const reset = useCallback(() => setState({ status: "idle" }), []);

  return { state, track, reset };
}
