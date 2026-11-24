import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CheckCheck, Inbox, Printer } from "lucide-react";
import { PipelineNav } from "@/admin/components/PipelineNav";
import { toast } from "sonner";
import { Shipment } from "@/types/shipment";
import { markMultipleShipmentsAsDelivered } from "../utils/shipmentQueries";
import { useSettings } from "@/contexts/SettingsContext";
import { sendDeliveredEmail } from "@/services/emailServices";
import { useAdminCounts } from "@/admin/AdminCounts";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TrackingNumber } from "@/components/ui/copy";
import { EmptyState } from "@/components/ui/feedback";
import { destinationCity } from "@/lib/contact";
import { money, plural, rate, weight as fmtWeight } from "@/lib/format";

const ConfirmDeliveryPage = () => {
  // Log pour utiliser sendDeliveredEmail (disponible pour usage futur)
  console.log("Email service available:", typeof sendDeliveredEmail);

  const { state } = useLocation();
  const { shippingRates, getRate, getSpecialItemPrice } = useSettings();
  const { refresh: refreshCounts } = useAdminCounts();
  // Ignorer totalCost de state car il pourrait contenir plusieurs frais de service
  const {
    selectedShipments,
    selectedUserId,
  }: {
    selectedShipments: Shipment[];
    selectedUserId: string;
    totalCost?: number;
  } = state || {};
  const navigate = useNavigate();
  const [isDelivering, setIsDelivering] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!selectedShipments || !selectedUserId) {
    return (
      <div className="space-y-6">
        <PageHeader meta="Étape 4 sur 5" title="Confirmer la livraison" />
        <div className="rounded-2xl bg-surface ring-1 ring-line">
          <EmptyState
            icon={Inbox}
            title="Aucune livraison en préparation"
            description="Choisissez d'abord un client et ses colis disponibles."
            action={
              <Button asChild>
                <Link to="/admin/available-shipments">Choisir des colis</Link>
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  // Calcul des coûts individuels pour chaque colis (STRICTEMENT sans le frais de service)
  const totalWeight = selectedShipments.reduce((sum, s) => sum + parseFloat(s.weight || "0"), 0);
  const shipmentCosts = selectedShipments.map((shipment) => {
    const poids = parseFloat(shipment.weight || "0");
    let cost = 0;
    let isFixedRate = false;
    let fixedRateCategory: string | undefined;

    const specialPrice = getSpecialItemPrice(shipment.category);
    if (specialPrice !== null) {
      cost = specialPrice;
      isFixedRate = true;
      fixedRateCategory = shipment.category;
    } else {
      const shippingRate = getRate(shipment.destination);
      cost = poids * shippingRate;
      isFixedRate = false;
    }
    return { cost, isFixedRate, fixedRateCategory };
  });

  // Somme des coûts d'expédition individuels de tous les colis (sans frais de service)
  const shippingCost = shipmentCosts.reduce((sum, { cost }) => sum + cost, 0);
  // Ajouter UN SEUL frais de service au total, peu importe le nombre de colis
  const calculatedTotalCost = shippingCost + shippingRates.serviceFee;
  const finalTotalCost = calculatedTotalCost;
  const client = selectedShipments[0];

  const handleConfirmDelivery = async () => {
    setIsDelivering(true);
    try {
      const shipmentIds = selectedShipments.map((s) => s.id);
      const { deliveredShipments } = await markMultipleShipmentsAsDelivered(shipmentIds, selectedUserId);
      console.log("Delivered shipments:", deliveredShipments.length);

      // 🚫 ENVOI D'EMAIL TEMPORAIREMENT DÉSACTIVÉ
      // for (const shipment of deliveredShipments) {
      //   try {
      //     await sendDeliveredEmail(shipment.fullName, shipment.emailAdress, shipment.trackingNumber);
      //   } catch (emailError: any) {
      //     console.error("⚠️ Erreur lors de l'envoi de l'email :", emailError.message);
      //   }
      // }
      console.log("📧 Emails désactivés temporairement - Migration en cours");

      void refreshCounts();
      navigate("/admin/available-shipments", { state: { success: true } });
    } catch (error) {
      console.error("Erreur lors de la confirmation:", error);
      toast.error("La livraison n'a pas été enregistrée", { description: "Aucun colis n'a été modifié. Réessayez." });
      setConfirmOpen(false);
    } finally {
      setIsDelivering(false);
    }
  };

  return (
    <div className="space-y-6">
      <PipelineNav current="available" />
      <PageHeader
        icon={CheckCheck}
        back={{ to: "/admin/available-shipments", label: "Modifier la sélection" }}
        meta="Étape 4 sur 5"
        title="Confirmer la livraison"
        description={`${client.fullName || client.userName} reçoit ${plural(selectedShipments.length, "colis")}. Vérifiez le montant avant de valider.`}
        actions={
          <Button variant="secondary" onClick={() => window.print()} className="print-hidden">
            <Printer />
            Imprimer
          </Button>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <section className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line lg:col-span-7 print-flat" aria-label="Colis remis">
          <h2 className="px-5 pt-5 pb-3 text-[17px] font-bold tracking-[-0.015em] sm:px-6">
            Colis remis ({selectedShipments.length})
          </h2>
          <ul className="divide-y divide-line border-t border-line">
            {selectedShipments.map((shipment, index) => {
              const { cost, isFixedRate, fixedRateCategory } = shipmentCosts[index];
              const shippingRate = getRate(shipment.destination);
              return (
                <li key={shipment.id} className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6">
                  <div className="min-w-0">
                    <TrackingNumber value={shipment.trackingNumber} />
                    <p className="mt-0.5 truncate text-[13px] text-ink-3">
                      {shipment.category}, {destinationCity(shipment.destination)}, {fmtWeight(shipment.weight)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="tnum text-[15px] font-semibold text-ink">{money(cost)}</p>
                    <p className="tnum text-[12.5px] text-ink-3">
                      {isFixedRate ? `Prix fixe (${fixedRateCategory})` : `${rate(shippingRate)} / lb`}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="corner-p-sm bg-surface ring-1 ring-line lg:sticky lg:top-6 lg:col-span-5 print-flat" aria-label="Montant à encaisser">
          <div className="px-5 pt-5 sm:px-6">
            <h2 className="text-[17px] font-bold tracking-[-0.015em]">Montant à encaisser</h2>
            <p className="mt-1 text-[13.5px] text-ink-3">Un seul frais de service pour l'ensemble des colis.</p>
          </div>
          <dl className="space-y-3 px-5 pt-5 pb-5 text-[14.5px] sm:px-6">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-3">Poids total</dt>
              <dd className="tnum font-semibold text-ink">{fmtWeight(totalWeight)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-3">Transport ({plural(selectedShipments.length, "colis")})</dt>
              <dd className="tnum font-semibold text-ink">{money(shippingCost)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-3">Frais de service</dt>
              <dd className="tnum font-semibold text-ink">{money(shippingRates.serviceFee)}</dd>
            </div>
            <div className="flex items-end justify-between gap-4 border-t border-line pt-4">
              <dt className="pb-1 font-semibold text-ink">Total</dt>
              <dd className="tnum text-[34px] leading-none font-extrabold tracking-[-0.03em] text-ink">{money(finalTotalCost)}</dd>
            </div>
          </dl>
          <div className="flex flex-col gap-2.5 border-t border-line p-5 sm:px-6 print-hidden">
            <Button size="lg" block onClick={() => setConfirmOpen(true)}>
              <CheckCheck />
              Confirmer la livraison
            </Button>
            <Button size="lg" block variant="ghost" onClick={() => navigate("/admin/available-shipments")}>
              Annuler
            </Button>
          </div>
        </section>
      </div>

      <Dialog
        open={confirmOpen}
        onClose={() => !isDelivering && setConfirmOpen(false)}
        dismissible={!isDelivering}
        icon={CheckCheck}
        tone="brand"
        title={`Marquer ${plural(selectedShipments.length, "colis")} comme livrés ?`}
        description={`Montant encaissé : ${money(finalTotalCost)}. Cette action enregistre la livraison et ne peut pas être annulée depuis l'interface.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)} disabled={isDelivering}>
              Retour
            </Button>
            <Button onClick={() => void handleConfirmDelivery()} loading={isDelivering} loadingText="Enregistrement…" data-autofocus>
              Confirmer la livraison
            </Button>
          </>
        }
      />
    </div>
  );
};

export default ConfirmDeliveryPage;
