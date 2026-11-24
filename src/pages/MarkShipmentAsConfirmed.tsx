import { useCallback, useEffect, useState } from "react";
import { Check, Scale } from "lucide-react";
import { toast } from "sonner";
import { getAllShipments, updateShipmentStatus, updateShipmentWeight } from "../utils/shipmentQueries";
import { sendConfirmedEmail } from "../services/emailServices";
import { Shipment } from "@/types/shipment";
import { ShipmentQueue } from "@/admin/components/ShipmentQueue";
import { useAdminCounts } from "@/admin/AdminCounts";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Inline weight entry: type, press Enter (or Enregistrer), done. */
function WeightEditor({
  shipment,
  saving,
  invalid,
  onSave,
}: {
  shipment: Shipment;
  saving: boolean;
  invalid: boolean;
  onSave: (value: string) => void;
}) {
  const [value, setValue] = useState(shipment.weight || "");
  const dirty = value.trim() !== (shipment.weight || "").trim();

  useEffect(() => setValue(shipment.weight || ""), [shipment.weight]);

  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(value);
      }}
    >
      <div className="relative w-28 lg:w-24">
        <input
          inputMode="decimal"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(",", ".").replace(/[^\d.]/g, ""))}
          placeholder="0.0"
          aria-label={`Poids du colis ${shipment.trackingNumber} en livres`}
          aria-invalid={invalid || undefined}
          disabled={saving}
          className={cn(
            "tnum h-9 w-full rounded-lg bg-surface pr-9 pl-2.5 text-[14px] font-semibold text-ink ring-1 ring-inset outline-none focus-visible:ring-2 focus-visible:ring-brand-600",
            invalid ? "ring-red-400 bg-red-50/50" : "ring-line-strong"
          )}
        />
        <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[12px] text-ink-3">lbs</span>
      </div>
      {dirty ? (
        <Button type="submit" size="xs" variant="soft" loading={saving} loadingText="…">
          Enregistrer
        </Button>
      ) : shipment.weight ? (
        <Check className="size-4 text-brand-600" aria-label="Poids enregistré" />
      ) : (
        <Scale className="size-4 text-ink-4" aria-hidden="true" />
      )}
    </form>
  );
}

const MarkShipmentAsConfirmed = () => {
  // Log pour utiliser sendConfirmedEmail (disponible pour usage futur)
  console.log("Email service available:", typeof sendConfirmedEmail);

  const { refresh: refreshCounts } = useAdminCounts();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [weightErrors, setWeightErrors] = useState<Record<string, boolean>>({});
  const [updatingShipments, setUpdatingShipments] = useState<Record<string, boolean>>({});

  const fetchPendingShipments = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(false);
      const results = await getAllShipments();
      const pendingShipments = results.filter((shipment) => shipment.status === "En attente⏳");

      const errors: Record<string, boolean> = {};
      const updatingState: Record<string, boolean> = {};
      pendingShipments.forEach((shipment) => {
        errors[shipment.trackingNumber] = false;
        updatingState[shipment.trackingNumber] = false;
      });
      setWeightErrors(errors);
      setUpdatingShipments(updatingState);
      setShipments(pendingShipments as Shipment[]);
    } catch (error) {
      console.error("Erreur lors de la récupération des colis en attente:", error);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPendingShipments();
  }, [fetchPendingShipments]);

  /** Same rule as before: a parcel can only be confirmed once it has a weight. */
  const confirmShipment = async (shipment: Shipment): Promise<boolean> => {
    const trackingNumber = shipment.trackingNumber;
    if (!shipment?.weight) {
      setWeightErrors((prev) => ({ ...prev, [trackingNumber]: true }));
      toast.error("Ajoutez le poids avant de confirmer", { description: trackingNumber });
      return false;
    }

    try {
      setUpdatingShipments((prev) => ({ ...prev, [trackingNumber]: true }));
      await updateShipmentStatus(
        shipment.id,
        "Recu📦",
        "Confirmation de reception du colis dans notre entrepot a Pnice Miami, FL Warehouse"
      );
      setShipments((prev) => prev.filter((s) => s.trackingNumber !== trackingNumber));
      // 🚫 ENVOI D'EMAIL TEMPORAIREMENT DÉSACTIVÉ
      // try {
      //   await sendConfirmedEmail(`${shipment.fullName},`, `${shipment.emailAdress}`, `${shipment.trackingNumber}`);
      // } catch (emailError: any) {
      //   console.error("⚠️ Erreur lors de l'envoi de l'email :", emailError.message);
      // }
      console.log("📧 Email désactivé temporairement - Migration en cours");
      void refreshCounts();
      return true;
    } catch (error) {
      console.error("Erreur lors de la confirmation du colis:", error);
      return false;
    } finally {
      setUpdatingShipments((prev) => ({ ...prev, [trackingNumber]: false }));
    }
  };

  const handleUpdateShipment = async (shipment: Shipment, weight: string) => {
    if (!weight || isNaN(parseFloat(weight)) || parseFloat(weight) <= 0) {
      setWeightErrors((prev) => ({ ...prev, [shipment.trackingNumber]: true }));
      toast.error("Poids invalide", { description: "Entrez un poids supérieur à 0, en livres." });
      return;
    }

    try {
      setUpdatingShipments((prev) => ({ ...prev, [shipment.trackingNumber]: true }));
      await updateShipmentWeight(shipment.trackingNumber, parseFloat(weight));

      const updatedShipment = { ...shipment, weight: parseFloat(weight).toString() };
      setShipments((prev) => prev.map((s) => (s.trackingNumber === shipment.trackingNumber ? updatedShipment : s)));
      setWeightErrors((prev) => ({ ...prev, [shipment.trackingNumber]: false }));
      toast.success("Poids enregistré", { description: `${shipment.trackingNumber} : ${parseFloat(weight)} lbs` });
    } catch (error) {
      console.error("Erreur lors de la mise à jour du poids du colis:", error);
      toast.error("Le poids n'a pas été enregistré", { description: "Vérifiez la connexion, puis réessayez." });
    } finally {
      setUpdatingShipments((prev) => ({ ...prev, [shipment.trackingNumber]: false }));
    }
  };

  return (
    <ShipmentQueue
      stage="pending"
      title="Colis en attente"
      description="Demandes envoyées par les clients. Pesez chaque colis à son arrivée à Miami, puis confirmez la réception."
      items={shipments}
      loading={loading}
      error={loadError}
      onRetry={() => void fetchPendingShipments()}
      searchPlaceholder="Rechercher : numéro, nom d'utilisateur, e-mail"
      matches={(s, q) =>
        s.trackingNumber.toLowerCase().includes(q) ||
        s.userName.toLowerCase().includes(q) ||
        s.emailAdress.toLowerCase().includes(q)
      }
      emptyTitle="Aucun colis en attente"
      emptyDescription="Toutes les demandes ont été confirmées. Les nouvelles demandes des clients apparaîtront ici."
      renderWeight={(s) => (
        <WeightEditor
          shipment={s}
          saving={!!updatingShipments[s.trackingNumber]}
          invalid={!!weightErrors[s.trackingNumber]}
          onSave={(value) => void handleUpdateShipment(s, value)}
        />
      )}
      renderAction={(s) => (
        <Button
          size="sm"
          variant={s.weight ? "primary" : "secondary"}
          disabled={!s.weight || updatingShipments[s.trackingNumber]}
          loading={updatingShipments[s.trackingNumber] && !!s.weight}
          loadingText="Confirmation…"
          onClick={async () => {
            const ok = await confirmShipment(s);
            if (ok) toast.success("Réception confirmée", { description: s.trackingNumber });
            else if (s.weight) toast.error("La confirmation a échoué", { description: "Réessayez dans un instant." });
          }}
          title={s.weight ? undefined : "Ajoutez d'abord le poids"}
        >
          <Check />
          Confirmer la réception
        </Button>
      )}
      bulk={{
        verb: "Confirmer la réception",
        confirmTitle: (n) => `Confirmer la réception de ${n} colis ?`,
        confirmDescription: "Ils passeront à l'étape « Reçu à Miami ». Seuls les colis pesés peuvent être sélectionnés.",
        isEligible: (s) => !!s.weight,
        runOne: confirmShipment,
        successToast: (n) => `${n} colis confirmé${n > 1 ? "s" : ""}`,
      }}
    />
  );
};

export default MarkShipmentAsConfirmed;
