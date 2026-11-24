import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Shipment, StatusDates } from "@/types/shipment";
import { findById } from "@/utils/shipmentQueries";
import { useSettings } from "@/contexts/SettingsContext";
import { ChevronLeft, PackageX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { TrackingNumber } from "@/components/ui/copy";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import { Journey } from "@/components/brand/Journey";
import { WhatsAppIcon } from "@/components/brand/Logo";
import { cleanStatusLabel, getStatusMeta } from "@/lib/status";
import { CONTACT, destinationLabel, whatsappLink } from "@/lib/contact";
import { date, dateTime, hasWeight, money, rate, weight as fmtWeight } from "@/lib/format";

const ShipmentView = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Get settings from global context
  const { shippingRates, specialItems } = useSettings();

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const shipmentResult = await findById(parseInt(id));
        if (!shipmentResult) throw new Error("Colis non trouvé");
        setShipment({
          ...shipmentResult,
          statusDates: (shipmentResult.statusDates as StatusDates[]) || [],
          phone: shipmentResult.phone || "Non disponible",
        });
      } catch (err) {
        setError("Erreur lors de la récupération du colis");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const goBack = () => {
    if (window.history.state && window.history.state.idx > 0) navigate(-1);
    else navigate("/dashboard");
  };

  const back = (
    <button
      type="button"
      onClick={goBack}
      className="-ml-1 inline-flex items-center gap-1 rounded-md px-1 text-[13.5px] font-semibold text-ink-3 transition-colors hover:text-ink"
    >
      <ChevronLeft className="size-4" />
      Retour
    </button>
  );

  if (loading) {
    return (
      <div className="shell pt-8 pb-20 sm:pt-10 lg:pt-12" aria-busy="true">
        {back}
        <Skeleton className="mt-5 h-9 w-72 max-w-full" />
        <Skeleton className="mt-3 h-5 w-96 max-w-full" />
        <Skeleton className="mt-8 h-36 w-full rounded-2xl" />
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-80 rounded-2xl lg:col-span-7" />
          <Skeleton className="h-80 rounded-2xl lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (error || !shipment) {
    return (
      <div className="shell pt-8 pb-20 sm:pt-10 lg:pt-12">
        {back}
        <div className="mt-6 rounded-2xl bg-surface ring-1 ring-line">
          <EmptyState
            icon={PackageX}
            title="Ce colis est introuvable"
            description="Le lien est peut-être incorrect, ou le colis a été supprimé."
            action={<Button onClick={() => navigate("/dashboard")}>Retour à mes colis</Button>}
          />
        </div>
      </div>
    );
  }

  // Calcul des frais dynamiques
  const poids = parseFloat(shipment.weight || "0");

  // Déterminer le tarif par lb selon la destination
  const destination = shipment.destination?.toLowerCase() || "";
  const perLbRate = destination.includes("port-au-prince") ? shippingRates.ratePortAuPrince : shippingRates.rateCapHaitien;

  let shippingCost = 0;
  let totalCost = 0;
  let isFixedRate = false;
  let fixedRateCategory: string | undefined;

  // Normalisation de la catégorie
  const normalizedCategory = shipment.category
    ?.toLowerCase()
    .replace(/[\s-]/g, "")
    .replace("portbable", "portables")
    .replace(/[éèê]/g, "e");

  // Chercher si la catégorie correspond à un article spécial
  const matchingSpecialItem = specialItems.items.find((item) => {
    const itemId = item.id.toLowerCase();
    const itemName = item.name.toLowerCase();
    return (
      normalizedCategory &&
      (itemId.includes(normalizedCategory) ||
        normalizedCategory.includes(itemId) ||
        itemName.includes(normalizedCategory) ||
        normalizedCategory.includes(itemName))
    );
  });

  if (matchingSpecialItem) {
    // Item spécial : tarif fixe + frais de service
    shippingCost = matchingSpecialItem.price;
    totalCost = shippingCost + shippingRates.serviceFee;
    isFixedRate = true;
    fixedRateCategory = matchingSpecialItem.name;
  } else {
    // Standard : tarif par livre + frais de service
    shippingCost = poids * perLbRate;
    totalCost = shippingCost + shippingRates.serviceFee;
    isFixedRate = false;
  }

  const awaitingWeight = !isFixedRate && !hasWeight(shipment.weight);
  const meta = getStatusMeta(shipment.status);
  const history = Array.isArray(shipment.statusDates) ? [...shipment.statusDates].reverse() : [];
  const supportMessage = `Bonjour, j'ai une question sur mon colis ${shipment.trackingNumber}.`;

  return (
    <div className="shell pt-8 pb-20 sm:pt-10 lg:pt-12">
      {back}

      <header className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="sr-only">Colis {shipment.trackingNumber}</h1>
            <TrackingNumber value={shipment.trackingNumber} size="lg" copyable className="text-[22px]" />
            <StatusBadge status={shipment.status} />
          </div>
          <p className="max-w-2xl text-[16px] text-ink-2">{meta?.explanation ?? "Le statut de ce colis sera mis à jour à la prochaine étape."}</p>
        </div>
        <Button asChild variant="secondary" className="shrink-0">
          <a href={whatsappLink(CONTACT.whatsapp.support.number, supportMessage)} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon className="text-brand-600" />
            Poser une question
          </a>
        </Button>
      </header>

      <section aria-label="Étapes" className="mt-8 rounded-2xl bg-surface px-5 py-6 ring-1 ring-line sm:px-8 sm:py-8">
        <Journey status={shipment.status} history={shipment.statusDates} />
      </section>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-12">
        {/* History */}
        <section className="rounded-2xl bg-surface ring-1 ring-line lg:col-span-7">
          <h2 className="px-5 pt-5 text-[17px] font-bold tracking-[-0.015em] sm:px-6 sm:pt-6">Historique</h2>
          {history.length === 0 ? (
            <p className="px-5 py-6 text-[15px] text-ink-3 sm:px-6">Aucun événement enregistré pour ce colis.</p>
          ) : (
            <ol className="px-5 pt-4 pb-6 sm:px-6">
              {history.map((stage, index) => {
                const isLatest = index === 0;
                return (
                  <li key={index} className="relative flex gap-4 pb-6 last:pb-0">
                    {index < history.length - 1 && (
                      <span className="absolute top-4 bottom-0 left-[5px] w-px bg-line-strong" aria-hidden="true" />
                    )}
                    <span
                      className={`relative mt-1.5 size-[11px] shrink-0 rounded-full ring-4 ring-surface ${
                        isLatest ? "bg-spark-500" : "bg-line-strong"
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                        <p className={`text-[15px] font-semibold ${isLatest ? "text-ink" : "text-ink-2"}`}>
                          {cleanStatusLabel(stage.status)}
                        </p>
                        <time className="tnum text-[13px] text-ink-3">{dateTime(stage.date)}</time>
                      </div>
                      {stage.location && <p className="mt-0.5 text-[14px] text-ink-3">{stage.location}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <div className="space-y-6 lg:sticky lg:top-24 lg:col-span-5">
          {/* Receipt */}
          <section className="corner-p-sm relative bg-surface ring-1 ring-line" aria-label="Frais">
            <div className="px-5 pt-5 pb-4 sm:px-6">
              <h2 className="text-[17px] font-bold tracking-[-0.015em]">Frais</h2>
              <p className="mt-1 text-[13.5px] text-ink-3">
                {awaitingWeight
                  ? "Le montant sera calculé après la pesée à Miami."
                  : isFixedRate
                    ? `Prix fixe pour ${fixedRateCategory}, plus les frais de service.`
                    : `${fmtWeight(poids)} à ${rate(perLbRate)} la livre, plus les frais de service.`}
              </p>
            </div>
            <div className="relative h-0" aria-hidden="true">
              <span className="absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full bg-paper ring-1 ring-line [clip-path:inset(0_0_0_50%)]" />
              <span className="absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full bg-paper ring-1 ring-line [clip-path:inset(0_50%_0_0)]" />
              <div className="mx-5 border-t-2 border-dashed border-line-strong sm:mx-6" />
            </div>
            <dl className="space-y-3 px-5 pt-5 pb-5 text-[14.5px] sm:px-6">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-3">{isFixedRate ? `Prix fixe (${fixedRateCategory})` : "Transport"}</dt>
                <dd className="tnum font-semibold text-ink">{awaitingWeight ? "À calculer" : money(shippingCost)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-3">Frais de service</dt>
                <dd className="tnum font-semibold text-ink">{money(shippingRates.serviceFee)}</dd>
              </div>
              <div className="flex items-end justify-between gap-4 border-t border-line pt-4">
                <dt className="pb-0.5 font-semibold text-ink">Total</dt>
                <dd className="tnum text-[28px] leading-none font-extrabold tracking-[-0.03em] text-ink">
                  {awaitingWeight ? "—" : money(totalCost)}
                </dd>
              </div>
            </dl>
          </section>

          {/* Details */}
          <section className="rounded-2xl bg-surface ring-1 ring-line" aria-label="Détails">
            <h2 className="px-5 pt-5 text-[17px] font-bold tracking-[-0.015em] sm:px-6">Détails</h2>
            <dl className="divide-y divide-line px-5 py-2 text-[14.5px] sm:px-6">
              {[
                { label: "Destinataire", value: shipment.fullName || shipment.userName || "—" },
                { label: "Point de retrait", value: destinationLabel(shipment.destination) },
                { label: "Poids", value: hasWeight(shipment.weight) ? fmtWeight(shipment.weight) : "Pesée à venir" },
                { label: "Catégorie", value: shipment.category || "Non précisée" },
                { label: "Arrivée estimée", value: date(shipment.estimatedDelivery, "Bientôt") },
                { label: "Téléphone", value: shipment.phone && shipment.phone !== "inconnu" ? shipment.phone : "Non renseigné" },
              ].map((row) => (
                <div key={row.label} className="flex justify-between gap-6 py-3">
                  <dt className="shrink-0 text-ink-3">{row.label}</dt>
                  <dd className="min-w-0 text-right font-medium break-words text-ink">{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
};

export default ShipmentView;
