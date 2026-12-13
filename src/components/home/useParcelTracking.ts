import { useCallback, useState } from "react";
import { trackShipment } from "@/utils/shipmentQueries";

/**
 * What the tracking card shows (api/track.ts). Visitors no longer receive the name,
 * email or phone; ownerId comes back only when the signed-in visitor owns the parcel.
 */
export interface TrackedShipment {
  id: number;
  ownerId?: string;
  trackingNumber: string;
  weight: string;
  status: string;
  destination: string;
  estimatedDelivery: string;
  statusDates: { status: string; date: string; location: string }[] | null;
}

export type TrackingState =
  | { status: "idle" }
  | { status: "loading"; number: string }
  | { status: "found"; number: string; shipment: TrackedShipment }
  | { status: "not-found"; number: string }
  | { status: "error"; number: string; message: string };

/** Public tracking by number (same lookup as before, run by the server). */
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
      const results = (await trackShipment(number)) as TrackedShipment[];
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
