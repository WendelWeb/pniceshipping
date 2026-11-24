import { useCallback, useEffect, useState } from "react";
import { PackageCheck } from "lucide-react";
import { toast } from "sonner";
import { getAllShipments, updateShipmentStatus } from "../utils/shipmentQueries";
import { sendAvailableEmail } from "../services/emailServices";
import { Shipment, StatusDates } from "@/types/shipment";
import { ShipmentQueue } from "@/admin/components/ShipmentQueue";
import { useAdminCounts } from "@/admin/AdminCounts";
import { Button } from "@/components/ui/button";

const MarkShipmentAsAvailable = () => {
  // Log pour utiliser sendAvailableEmail (disponible pour usage futur)
  console.log("Email service available:", typeof sendAvailableEmail);

  const { refresh: refreshCounts } = useAdminCounts();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [updatingShipments, setUpdatingShipments] = useState<Record<string, boolean>>({});

  const fetchTransitShipments = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(false);
      const results = await getAllShipments();
      const transitShipments = results.filter((shipment) => shipment.status === "En Transit✈️");

      const formattedShipments: Shipment[] = transitShipments.map((item) => ({
        id: item.id,
        ownerId: item.ownerId,
        fullName: item.fullName,
        userName: item.userName,
        category: item.category,
        emailAdress: item.emailAdress,
        trackingNumber: item.trackingNumber,
        weight: item.weight,
        status: item.status,
        destination: item.destination,
        estimatedDelivery: item.estimatedDelivery,
        statusDates: (item.statusDates as StatusDates[]) || [],
        phone: item.phone || "Non disponible",
      }));

      const updatingState = formattedShipments.reduce<Record<string, boolean>>((acc, shipment) => {
        acc[shipment.id] = false;
        return acc;
      }, {});
      setUpdatingShipments(updatingState);
      setShipments(formattedShipments);
    } catch (error) {
      console.error("Erreur lors de la récupération des colis en transit:", error);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchTransitShipments();
  }, [fetchTransitShipments]);

  const makeAvailable = async (shipment: Shipment): Promise<boolean> => {
    const shipmentId = shipment.id.toString();
    try {
      setUpdatingShipments((prev) => ({ ...prev, [shipmentId]: true }));

      await updateShipmentStatus(
        parseInt(shipmentId),
        "Disponible🟢",
        "Colis disponible dans notre entrepôt et prêt pour la récupération"
      );

      setShipments((prev) => prev.filter((s) => s.id !== parseInt(shipmentId)));

      // 🚫 ENVOI D'EMAIL TEMPORAIREMENT DÉSACTIVÉ
      // try {
      //   await sendAvailableEmail(shipment.fullName, shipment.emailAdress, shipment.trackingNumber);
      // } catch (emailError: any) {
      //   console.error("⚠️ Erreur lors de l'envoi de l'email :", emailError.message);
      // }
      console.log("📧 Email désactivé temporairement - Migration en cours");
      void refreshCounts();
      return true;
    } catch (error) {
      console.error("Erreur lors du passage à disponible:", error);
      return false;
    } finally {
      setUpdatingShipments((prev) => ({ ...prev, [shipmentId]: false }));
    }
  };

  return (
    <ShipmentQueue
      stage="transit"
      title="En transit"
      description="Colis en route vers Haïti. Rendez-les disponibles dès leur arrivée au point de retrait."
      items={shipments}
      loading={loading}
      error={loadError}
      onRetry={() => void fetchTransitShipments()}
      matches={(s, q) =>
        s.trackingNumber.toLowerCase().includes(q) ||
        s.userName.toLowerCase().includes(q) ||
        s.emailAdress.toLowerCase().includes(q)
      }
      emptyTitle="Aucun colis en transit"
      emptyDescription="Les colis passés en transit à l'étape 2 apparaîtront ici jusqu'à leur arrivée en Haïti."
      renderAction={(s) => (
        <Button
          size="sm"
          loading={updatingShipments[s.id]}
          loadingText="Mise à jour…"
          onClick={async () => {
            const ok = await makeAvailable(s);
            if (ok) toast.success("Colis disponible au retrait", { description: s.trackingNumber });
            else toast.error("Le changement de statut a échoué", { description: "Réessayez dans un instant." });
          }}
        >
          <PackageCheck />
          Rendre disponible
        </Button>
      )}
      bulk={{
        verb: "Rendre disponibles",
        confirmTitle: (n) => `Rendre ${n} colis disponibles ?`,
        confirmDescription: "Les clients verront que leur colis les attend au point de retrait.",
        runOne: makeAvailable,
        successToast: (n) => `${n} colis disponible${n > 1 ? "s" : ""} au retrait`,
      }}
    />
  );
};

export default MarkShipmentAsAvailable;
