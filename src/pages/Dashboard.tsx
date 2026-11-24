import { Shipment, StatusDates } from "@/types/shipment";
import { findByOwnerId } from "@/utils/shipmentQueries";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, MapPin, PackageCheck, PackagePlus, PackageSearch } from "lucide-react";
import AddShipmentByUser from "./AddShipmentByUser.tsx";
import LoginPrompt from "./LoginPrompts.tsx";
import { useSettings } from "@/contexts/SettingsContext";
import { STATUS, type StatusKey } from "@/lib/status";
import { destinationCity, CONTACT, whatsappLink } from "@/lib/contact";
import { hasWeight, money, rate, weight as fmtWeight } from "@/lib/format";
import { EASE_OUT } from "@/lib/motion";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { TrackingNumber } from "@/components/ui/copy";
import { Segmented } from "@/components/ui/segmented";
import { Callout, EmptyState, ErrorState, Skeleton, Spinner } from "@/components/ui/feedback";
import { MiniJourney } from "@/components/brand/Journey";
import { AddressLabel } from "@/components/brand/AddressLabel";
import { WhatsAppIcon } from "@/components/brand/Logo";
import { PageHeader } from "@/components/layout/PageHeader";

interface Colis {
  tracking: string;
  poids: number;
  frais: number;
  isFixedRate: boolean;
  fixedRateCategory?: string;
  destination: string;
  statut: string;
  dateCreation: string;
  dateEstimee: string;
  expediteur: string;
  description: string;
  historique: { date: string; statut: string; lieu: string }[];
  id?: string;
}

type Filter = "tous" | StatusKey;

const Dashboard = () => {
  const { user, isSignedIn, isLoaded } = useUser();
  const { shippingRates, getRate, getSpecialItemPrice } = useSettings();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Filter>("tous");
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [asToRefreshShipments, setAsToRefreshShipments] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Récupérer les colis
  useEffect(() => {
    if (!isSignedIn || !user?.id) return;
    setAsToRefreshShipments(false);
    const fetchUserShipments = async () => {
      try {
        setLoadError(false);
        const response = await findByOwnerId(user.id);
        const formattedShipments: Shipment[] = response.map((item) => ({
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
          statusDates: (item.statusDates as StatusDates[]) || null,
          phone: item.phone || "Non disponible",
        }));
        setShipments(formattedShipments);
      } catch (err) {
        console.error("Erreur lors de la récupération des colis:", err);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    };
    fetchUserShipments();
  }, [user, isSignedIn, asToRefreshShipments, attempt]);

  const colis: Colis[] = useMemo(
    () =>
      shipments
        .map((shipment: Shipment) => {
          const dateCreation =
            shipment.statusDates?.find((statusDate) => statusDate.status === "Recu📦")?.date || "Non spécifiée";
          const poids = shipment.weight ? parseFloat(shipment.weight) : 0;
          let frais = 0;
          let isFixedRate = false;
          let fixedRateCategory: string | undefined;

          // Try to get special item price first (dynamique)
          const specialPrice = getSpecialItemPrice(shipment.category);

          if (specialPrice !== null) {
            frais = specialPrice + shippingRates.serviceFee;
            isFixedRate = true;
            fixedRateCategory = shipment.category;
          } else {
            const r = getRate(shipment.destination);
            frais = poids * r + shippingRates.serviceFee;
            isFixedRate = false;
          }

          return {
            tracking: shipment.trackingNumber ?? "Inconnu",
            poids,
            frais,
            isFixedRate,
            fixedRateCategory,
            destination: shipment.destination ?? "Non spécifiée",
            statut: shipment.status ?? "Statut inconnu",
            dateCreation,
            dateEstimee: shipment.estimatedDelivery ?? "Non estimée",
            expediteur: shipment.userName ?? "Inconnu",
            description: shipment.category ?? "Non spécifiée",
            historique: Array.isArray(shipment.statusDates)
              ? shipment.statusDates.map((stage: StatusDates) => ({
                  statut: stage.status ?? "Inconnu",
                  date: stage.date ?? "Non spécifiée",
                  lieu: stage.location ?? "Non spécifié",
                }))
              : [],
            id: shipment.id.toString(),
          };
        })
        // most recent first
        .sort((a, b) => Number(b.id) - Number(a.id)),
    [shipments, getRate, getSpecialItemPrice, shippingRates.serviceFee]
  );

  const stats = useMemo(() => {
    const count = (key: StatusKey) => colis.filter((c) => c.statut === STATUS[key]).length;
    return {
      total: colis.length,
      pending: count("pending"),
      received: count("received"),
      transit: count("transit"),
      available: count("available"),
      delivered: count("delivered"),
    };
  }, [colis]);

  const filtered = activeTab === "tous" ? colis : colis.filter((c) => c.statut === STATUS[activeTab]);
  const inProgress = stats.pending + stats.received + stats.transit;

  const refresh = useCallback((value: boolean) => setAsToRefreshShipments(value), []);

  if (!isLoaded) {
    return (
      <div className="flex flex-1 items-center justify-center py-32">
        <Spinner label="Chargement de votre espace…" />
      </div>
    );
  }

  if (!isSignedIn) {
    return <LoginPrompt />;
  }

  const summary =
    stats.total === 0
      ? "Ajoutez le numéro de suivi de vos commandes pour les suivre ici."
      : [
          inProgress > 0 ? `${inProgress} colis en route` : null,
          stats.available > 0 ? `${stats.available} prêt${stats.available > 1 ? "s" : ""} à récupérer` : null,
          `${stats.delivered} livré${stats.delivered > 1 ? "s" : ""}`,
        ]
          .filter(Boolean)
          .join(", ") + ".";

  const fees = (c: Colis) => {
    if (!c.isFixedRate && !hasWeight(c.poids)) {
      return { amount: "À calculer", detail: "Après la pesée à Miami" };
    }
    return {
      amount: money(c.frais),
      detail: c.isFixedRate
        ? "Prix fixe + frais de service"
        : `${fmtWeight(c.poids)} × ${rate(getRate(c.destination))} + ${rate(shippingRates.serviceFee)}`,
    };
  };

  return (
    <div className="shell pt-8 pb-28 sm:pt-10 lg:pt-12 lg:pb-20">
      <PageHeader
        title={user?.firstName ? `Bonjour ${user.firstName}` : "Mes colis"}
        description={loading ? "Chargement de vos colis…" : summary}
        actions={
          <Button onClick={() => setAddOpen(true)} className="hidden sm:inline-flex">
            <PackagePlus />
            Ajouter un colis
          </Button>
        }
      />

      <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 space-y-5 lg:col-span-8">
          {stats.available > 0 && (
            <Callout
              tone="brand"
              icon={PackageCheck}
              title={`${stats.available} colis ${stats.available > 1 ? "vous attendent" : "vous attend"} au point de retrait`}
              action={
                activeTab !== "available" && (
                  <Button size="xs" variant="secondary" onClick={() => setActiveTab("available")}>
                    Afficher
                  </Button>
                )
              }
            >
              Présentez-vous au point de retrait choisi pour le récupérer.
            </Callout>
          )}

          <Segmented<Filter>
            label="Filtrer les colis par étape"
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { value: "tous", label: "Tous", count: stats.total },
              { value: "pending", label: "En attente", count: stats.pending },
              { value: "received", label: "Reçus", count: stats.received },
              { value: "transit", label: "En transit", count: stats.transit },
              { value: "available", label: "Disponibles", count: stats.available },
              { value: "delivered", label: "Livrés", count: stats.delivered },
            ]}
          />

          <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
            {loading ? (
              <ul className="divide-y divide-line" aria-label="Chargement">
                {Array.from({ length: 4 }).map((_, i) => (
                  <li key={i} className="flex items-center gap-4 px-5 py-4">
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                    <Skeleton className="h-7 w-24 rounded-full" />
                    <Skeleton className="hidden h-4 w-16 sm:block" />
                  </li>
                ))}
              </ul>
            ) : loadError ? (
              <ErrorState
                title="Vos colis n'ont pas pu être chargés"
                onRetry={() => {
                  setLoading(true);
                  setAttempt((n) => n + 1);
                }}
              />
            ) : colis.length === 0 ? (
              <EmptyState
                icon={PackageSearch}
                title="Aucun colis pour l'instant"
                description="Commandez avec votre adresse de Miami, puis ajoutez ici le numéro de suivi donné par le vendeur."
                action={
                  <Button onClick={() => setAddOpen(true)}>
                    <PackagePlus />
                    Ajouter mon premier colis
                  </Button>
                }
              />
            ) : filtered.length === 0 ? (
              <EmptyState
                compact
                icon={PackageSearch}
                title="Aucun colis à cette étape"
                action={
                  <Button variant="secondary" size="sm" onClick={() => setActiveTab("tous")}>
                    Voir tous les colis
                  </Button>
                }
              />
            ) : (
              <>
                {/* Table (tablet and up) */}
                <table className="hidden w-full text-left md:table">
                  <thead>
                    <tr className="border-b border-line text-[12.5px] text-ink-3">
                      <th scope="col" className="py-3 pr-3 pl-5 font-medium">Colis</th>
                      <th scope="col" className="px-3 py-3 font-medium">Étape</th>
                      <th scope="col" className="px-3 py-3 font-medium">Retrait</th>
                      <th scope="col" className="px-3 py-3 text-right font-medium">Frais</th>
                      <th scope="col" className="w-10 py-3 pr-4"><span className="sr-only">Ouvrir</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    <AnimatePresence initial={false}>
                      {filtered.map((c) => {
                        const f = fees(c);
                        return (
                          <motion.tr
                            key={c.id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1, transition: { duration: 0.25, ease: EASE_OUT } }}
                            exit={{ opacity: 0, transition: { duration: 0.12 } }}
                            onClick={() => navigate(`/shipment/${c.id}`)}
                            className="group cursor-pointer transition-colors hover:bg-paper/70"
                          >
                            <td className="max-w-0 py-3.5 pr-3 pl-5">
                              <Link
                                to={`/shipment/${c.id}`}
                                onClick={(e) => e.stopPropagation()}
                                className="block rounded focus-visible:outline-offset-4"
                              >
                                <TrackingNumber value={c.tracking} />
                              </Link>
                              <p className="mt-0.5 truncate text-[13px] text-ink-3">{c.description}</p>
                            </td>
                            <td className="px-3 py-3.5">
                              <div className="flex flex-col items-start gap-1.5">
                                <StatusBadge status={c.statut} size="sm" />
                                <MiniJourney status={c.statut} />
                              </div>
                            </td>
                            <td className="px-3 py-3.5 text-[14px] text-ink-2">{destinationCity(c.destination)}</td>
                            <td className="px-3 py-3.5 text-right">
                              <p className="tnum text-[14.5px] font-semibold text-ink">{f.amount}</p>
                              <p className="tnum text-[12.5px] text-ink-3">{f.detail}</p>
                            </td>
                            <td className="py-3.5 pr-4">
                              <ChevronRight className="size-4 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:text-ink-2" />
                            </td>
                          </motion.tr>
                        );
                      })}
                    </AnimatePresence>
                  </tbody>
                </table>

                {/* Cards (phones) */}
                <ul className="divide-y divide-line md:hidden">
                  {filtered.map((c) => {
                    const f = fees(c);
                    return (
                      <li key={c.id}>
                        <Link to={`/shipment/${c.id}`} className="block px-4 py-4 active:bg-paper">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <TrackingNumber value={c.tracking} />
                              <p className="mt-0.5 text-[13px] text-ink-3">{c.description}</p>
                            </div>
                            <StatusBadge status={c.statut} size="sm" />
                          </div>
                          <div className="mt-3 flex items-end justify-between gap-3">
                            <div className="space-y-2">
                              <MiniJourney status={c.statut} />
                              <p className="flex items-center gap-1.5 text-[13px] text-ink-3">
                                <MapPin className="size-3.5" aria-hidden="true" />
                                {destinationCity(c.destination)}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="tnum text-[15px] font-semibold text-ink">{f.amount}</p>
                              <p className="tnum text-[12px] text-ink-3">{f.detail}</p>
                            </div>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        </div>

        <aside className="space-y-5 lg:col-span-4">
          <AddressLabel variant="compact" firstName={user?.firstName} lastName={user?.lastName} />
          <div className="rounded-2xl bg-surface p-5 ring-1 ring-line">
            <p className="text-[15.5px] font-bold tracking-[-0.01em] text-ink">Une question sur un colis ?</p>
            <p className="mt-1 text-[14px] text-ink-3">Envoyez-nous le numéro de suivi sur WhatsApp.</p>
            <Button asChild variant="secondary" block className="mt-4">
              <a href={whatsappLink(CONTACT.whatsapp.main.number)} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon className="text-brand-600" />
                {CONTACT.whatsapp.main.display}
              </a>
            </Button>
          </div>
        </aside>
      </div>

      {/* Phones: primary action stays within thumb reach */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden">
        <Button block size="lg" onClick={() => setAddOpen(true)}>
          <PackagePlus />
          Ajouter un colis
        </Button>
      </div>

      <AddShipmentByUser setRefreshShipments={refresh} open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  );
};

export default Dashboard;
