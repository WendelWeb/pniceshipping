import { useCallback, useEffect, useState } from "react";
import { Plane } from "lucide-react";
import { toast } from "sonner";
import { getAllShipments, updateShipmentStatus } from "../utils/shipmentQueries";
import { sendTransitEmail } from "../services/emailServices";
import { Shipment } from "@/types/shipment";
import { ShipmentQueue } from "@/admin/components/ShipmentQueue";
import { useAdminCounts } from "@/admin/AdminCounts";
import { Button } from "@/components/ui/button";

const MarkShipmentAsTransit = () => {
  // Log pour utiliser sendTransitEmail (disponible pour usage futur)
  console.log("Email service available:", typeof sendTransitEmail);

  const { refresh: refreshCounts } = useAdminCounts();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [updatingShipments, setUpdatingShipments] = useState<Record<number, boolean>>({});

  const fetchReceivedShipments = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(false);
      const results = await getAllShipments();
      const receivedShipments = results
        .filter((shipment) => shipment.status === "Recu📦")
        .map((shipment) => ({
          ...shipment,
          statusDates: Array.isArray(shipment.statusDates) ? shipment.statusDates : [],
        })) as Shipment[];

      const initialUpdatingState = receivedShipments.reduce<Record<number, boolean>>((acc, shipment) => {
        acc[shipment.id] = false;
        return acc;
      }, {});
      setUpdatingShipments(initialUpdatingState);
      setShipments(receivedShipments);
    } catch (error) {
      console.error("Erreur lors de la récupération des colis reçus:", error);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchReceivedShipments();
  }, [fetchReceivedShipments]);

  const transitShipment = async (shipment: Shipment): Promise<boolean> => {
    const id = shipment.id;
    try {
      setUpdatingShipments((prev) => ({ ...prev, [id]: true }));
      await updateShipmentStatus(shipment.id, "En Transit✈️", "En route vers Haiti");

      // 🚫 ENVOI D'EMAIL TEMPORAIREMENT DÉSACTIVÉ
      // try {
      //   await sendTransitEmail(`${shipment.fullName}`, `${shipment.emailAdress}`, `${shipment.trackingNumber}`);
      // } catch (emailError: any) {
      //   console.error("⚠️ Erreur lors de l'envoi de l'email :", emailError.message);
      // }
      console.log("📧 Email désactivé temporairement - Migration en cours");
      setShipments((prev) => prev.filter((s) => s.id !== id));
      void refreshCounts();
      return true;
    } catch (error) {
      console.error("Erreur lors du passage en transit:", error);
      return false;
    } finally {
      setUpdatingShipments((prev) => ({ ...prev, [id]: false }));
    }
  };

  return (
    <ShipmentQueue
      stage="received"
      title="Reçus à Miami"
      description="Colis pesés et confirmés dans l'entrepôt. Passez-les en transit au moment du départ vers Haïti."
      items={shipments}
      loading={loading}
      error={loadError}
      onRetry={() => void fetchReceivedShipments()}
      searchPlaceholder="Rechercher : numéro, nom d'utilisateur, e-mail"
      matches={(s, q) =>
        s.id.toString().includes(q) ||
        s.trackingNumber.toLowerCase().includes(q) ||
        s.userName.toLowerCase().includes(q) ||
        s.emailAdress.toLowerCase().includes(q)
      }
      emptyTitle="Aucun colis à expédier"
      emptyDescription="Les colis confirmés à l'étape 1 apparaîtront ici, prêts à partir vers Haïti."
      renderAction={(s) => (
        <Button
          size="sm"
          loading={updatingShipments[s.id]}
          loadingText="Envoi…"
          onClick={async () => {
            const ok = await transitShipment(s);
            if (ok) toast.success("Colis passé en transit", { description: s.trackingNumber });
            else toast.error("Le changement de statut a échoué", { description: "Réessayez dans un instant." });
          }}
        >
          <Plane />
          Passer en transit
        </Button>
      )}
      bulk={{
        verb: "Passer en transit",
        confirmTitle: (n) => `Passer ${n} colis en transit ?`,
        confirmDescription: "Ils partent vers Haïti : les clients verront l'étape « En transit » dans leur espace.",
        runOne: transitShipment,
        successToast: (n) => `${n} colis passé${n > 1 ? "s" : ""} en transit`,
      }}
    />
  );
};

export default MarkShipmentAsTransit;
