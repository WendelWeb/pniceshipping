import React, { Fragment, useState, useEffect, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ChevronDown,
  CircleDollarSign,
  Download,
  ExternalLink,
  PackageCheck,
  PackagePlus,
  PackageSearch,
  RefreshCw,
  Search,
  Truck,
} from "lucide-react";
import { findByOwnerId } from "@/utils/shipmentQueries";
import { Shipment } from "@/types/shipment";
import { useSettings } from "@/contexts/SettingsContext";
import { useUserContext } from "@/contexts/UserContext";
import { PageHeader, StatCard } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { CopyButton, TrackingNumber } from "@/components/ui/copy";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { MiniJourney } from "@/components/brand/Journey";
import { STATUS, cleanStatusLabel } from "@/lib/status";
import { destinationCity, destinationLabel } from "@/lib/contact";
import { date, dateTime, hasWeight, money, plural, weight as fmtWeight } from "@/lib/format";
import { cn } from "@/lib/utils";

// Interface pour les options de tri
interface SortOption {
  label: string;
  value: string;
  sortFn: (a: Shipment, b: Shipment) => number;
}

// Options de tri disponibles
const SORT_OPTIONS: SortOption[] = [
  { label: "Plus récents", value: "recent", sortFn: (a, b) => b.id - a.id },
  { label: "Numéro de suivi (A-Z)", value: "tracking_asc", sortFn: (a, b) => a.trackingNumber.localeCompare(b.trackingNumber) },
  { label: "Numéro de suivi (Z-A)", value: "tracking_desc", sortFn: (a, b) => b.trackingNumber.localeCompare(a.trackingNumber) },
  { label: "Poids (croissant)", value: "weight_asc", sortFn: (a, b) => parseFloat(a.weight || "0") - parseFloat(b.weight || "0") },
  { label: "Poids (décroissant)", value: "weight_desc", sortFn: (a, b) => parseFloat(b.weight || "0") - parseFloat(a.weight || "0") },
  {
    label: "Date estimée (plus récente)",
    value: "delivery_newest",
    sortFn: (a, b) => new Date(b.estimatedDelivery).getTime() - new Date(a.estimatedDelivery).getTime(),
  },
  {
    label: "Date estimée (plus ancienne)",
    value: "delivery_oldest",
    sortFn: (a, b) => new Date(a.estimatedDelivery).getTime() - new Date(b.estimatedDelivery).getTime(),
  },
];

const ClientShipments: React.FC = () => {
  const { id: userId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { setUser } = useUserContext();
  const { shippingRates, getRate, getSpecialItemPrice } = useSettings();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [sortOption, setSortOption] = useState<string>("recent");
  const [expandedShipment, setExpandedShipment] = useState<number | null>(null);

  const load = async () => {
    if (!userId || userId.trim() === "") {
      setError("Identifiant client manquant ou invalide. Revenez à la liste des clients.");
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const data = await findByOwnerId(userId);
      if (!Array.isArray(data)) {
        throw new Error("La réponse de la base de données n'est pas un tableau de colis.");
      }
      setShipments(data);
      setError(null);
    } catch (err: unknown) {
      console.error("Error fetching shipments:", err);
      const message = err instanceof Error ? err.message : "";
      setError(
        message.includes("Failed to fetch")
          ? "Impossible de se connecter au serveur. Vérifiez votre connexion, puis réessayez."
          : message || "Erreur lors du chargement des colis. Veuillez réessayer."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // Same rule as the customer's own space: fixed price or weight × rate, plus the service fee
  const calculateCost = (shipment: Shipment): { total: number; pending: boolean } => {
    const special = getSpecialItemPrice(shipment.category);
    if (special !== null) return { total: special + shippingRates.serviceFee, pending: false };
    const weight = parseFloat(shipment.weight) || 0;
    if (weight <= 0) return { total: 0, pending: true };
    return { total: shippingRates.serviceFee + weight * getRate(shipment.destination), pending: false };
  };

  const client = shipments[0];
  const stats = useMemo(
    () => ({
      total: shipments.length,
      active: shipments.filter((s) => s.status !== STATUS.delivered).length,
      available: shipments.filter((s) => s.status === STATUS.available).length,
      delivered: shipments.filter((s) => s.status === STATUS.delivered).length,
      totalCost: shipments.reduce((sum, s) => sum + calculateCost(s).total, 0),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shipments, shippingRates]
  );

  // Filtrer et trier les colis
  const filteredShipments = useMemo(() => {
    const q = searchTerm.toLowerCase();
    const filtered = shipments.filter((shipment) =>
      [shipment.trackingNumber, shipment.fullName, shipment.destination].some((field) => (field ?? "").toLowerCase().includes(q))
    );
    const sortFn = SORT_OPTIONS.find((opt) => opt.value === sortOption)?.sortFn;
    return sortFn ? [...filtered].sort(sortFn) : filtered;
  }, [shipments, searchTerm, sortOption]);

  // Exporter les colis en CSV
  const exportToCSV = () => {
    const headers = ["Numéro de suivi", "Poids", "Statut", "Destination", "Coût", "Date estimée"];
    const rows = filteredShipments.map((s) => [
      s.trackingNumber,
      s.weight,
      cleanStatusLabel(s.status),
      `"${s.destination}"`,
      calculateCost(s).total.toFixed(2),
      new Date(s.estimatedDelivery).toLocaleDateString("fr-FR"),
    ]);
    const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `colis_${client?.fullName || userId || "client"}.csv`;
    link.click();
  };

  const addParcel = () => {
    if (!client) return;
    const [firstName, ...rest] = (client.fullName || "").split(" ");
    setUser({
      id: userId ?? "",
      imageUrl: "",
      emailAddresses: [{ emailAddress: client.emailAdress }],
      firstName: firstName ?? "",
      lastName: rest.join(" "),
      username: client.userName ?? "",
      createdAt: "",
      lastActiveAt: "",
      phoneNumbers: [],
      banned: false,
      twoFactorEnabled: false,
    });
    navigate("/admin/add-shipment");
  };

  const names = (client?.fullName || "").split(" ");

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ to: "/admin/all-users", label: "Clients" }}
        title={loading ? "Chargement…" : client?.fullName || "Client sans colis"}
        description={
          client ? (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>{client.emailAdress}</span>
              {client.userName && <span className="text-ink-4">@{client.userName}</span>}
            </span>
          ) : (
            "Visualisez et gérez les colis associés à ce client."
          )
        }
        actions={
          <>
            <Button variant="secondary" onClick={() => void load()} disabled={loading || !userId}>
              <RefreshCw className={cn(loading && "animate-spin")} />
              Actualiser
            </Button>
            <Button variant="secondary" onClick={exportToCSV} disabled={shipments.length === 0 || !!error}>
              <Download />
              Export CSV
            </Button>
            {client && (
              <Button onClick={addParcel}>
                <PackagePlus />
                Ajouter un colis
              </Button>
            )}
          </>
        }
      />

      {!loading && client && (
        <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-surface p-4 ring-1 ring-line sm:p-5">
          <Avatar firstName={names[0]} lastName={names.slice(1).join(" ")} seed={userId} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] text-ink-3">Identifiant du compte</p>
            <p className="flex items-center gap-1">
              <span className="code-zero truncate font-mono text-[13.5px] text-ink-2">{userId}</span>
              {userId && <CopyButton value={userId} size="sm" label="Copier l'identifiant" />}
            </p>
          </div>
        </div>
      )}

      {/* Résumé des statistiques */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Colis" value={loading ? "…" : stats.total} icon={PackageSearch} tone="ink" />
        <StatCard label="En cours" value={loading ? "…" : stats.active} icon={Truck} tone="harbor" />
        <StatCard
          label="Prêts au retrait"
          value={loading ? "…" : stats.available}
          hint={stats.available > 0 ? "À remettre au client" : undefined}
          icon={PackageCheck}
          tone="brand"
        />
        <StatCard
          label="Total des frais"
          value={loading ? "…" : money(stats.totalCost)}
          hint="Tarifs actuels"
          icon={CircleDollarSign}
          tone="spark"
        />
      </div>

      {/* Barre de recherche et tri */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex-1 sm:max-w-md">
          <Input
            leading={<Search />}
            placeholder="Numéro de suivi, nom ou destination"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Rechercher un colis"
          />
        </div>
        <div className="sm:w-64">
          <NativeSelect value={sortOption} onChange={(e) => setSortOption(e.target.value)} aria-label="Trier">
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                Trier : {option.label}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      {/* Liste des colis */}
      <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
        {loading ? (
          <ul className="divide-y divide-line">
            {Array.from({ length: 5 }).map((_, i) => (
              <li key={i} className="flex items-center gap-4 px-5 py-4">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="hidden h-4 w-32 md:block" />
                <Skeleton className="ml-auto h-6 w-24 rounded-full" />
              </li>
            ))}
          </ul>
        ) : error ? (
          <ErrorState title="Les colis de ce client n'ont pas pu être chargés" description={error} onRetry={() => void load()} />
        ) : filteredShipments.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title={shipments.length === 0 ? "Ce client n'a aucun colis" : "Aucun colis ne correspond"}
            description={shipments.length === 0 ? "Ses colis apparaîtront ici dès qu'ils seront enregistrés." : "Modifiez la recherche."}
            action={
              <Button asChild variant="secondary" size="sm">
                <Link to="/admin/all-users">Retour aux clients</Link>
              </Button>
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[880px] text-left">
                <thead>
                  <tr className="border-b border-line text-[12.5px] text-ink-3">
                    <th scope="col" className="w-10 py-3 pl-4"><span className="sr-only">Historique</span></th>
                    <th scope="col" className="py-3 pr-3 font-medium">Colis</th>
                    <th scope="col" className="px-3 py-3 font-medium">Étape</th>
                    <th scope="col" className="px-3 py-3 font-medium">Retrait</th>
                    <th scope="col" className="px-3 py-3 text-right font-medium">Poids</th>
                    <th scope="col" className="px-3 py-3 text-right font-medium">Frais</th>
                    <th scope="col" className="px-3 py-3 font-medium">Arrivée estimée</th>
                    <th scope="col" className="w-12 py-3 pr-5"><span className="sr-only">Ouvrir</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredShipments.map((shipment) => {
                    const open = expandedShipment === shipment.id;
                    const cost = calculateCost(shipment);
                    return (
                      <Fragment key={shipment.id}>
                        <tr className={cn("transition-colors", open ? "bg-paper/80" : "hover:bg-paper/60")}>
                          <td className="py-3 pl-4">
                            <button
                              type="button"
                              onClick={() => setExpandedShipment(open ? null : shipment.id)}
                              aria-expanded={open}
                              aria-label={open ? "Masquer l'historique" : "Afficher l'historique"}
                              className="flex size-8 items-center justify-center rounded-lg text-ink-3 hover:bg-sunken hover:text-ink"
                            >
                              <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
                            </button>
                          </td>
                          <td className="py-3 pr-3">
                            <TrackingNumber value={shipment.trackingNumber} copyable />
                            <p className="text-[12.5px] text-ink-3">{shipment.category || "Standard"}</p>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex flex-col items-start gap-1.5">
                              <StatusBadge status={shipment.status} size="sm" />
                              <MiniJourney status={shipment.status} />
                            </div>
                          </td>
                          <td className="px-3 py-3 text-[14px] text-ink-2">{destinationCity(shipment.destination)}</td>
                          <td className="tnum px-3 py-3 text-right text-[14px] text-ink-2">
                            {hasWeight(shipment.weight) ? fmtWeight(shipment.weight) : "—"}
                          </td>
                          <td className="tnum px-3 py-3 text-right text-[14px] font-semibold text-ink">
                            {cost.pending ? <span className="font-normal text-ink-4">À calculer</span> : money(cost.total)}
                          </td>
                          <td className="px-3 py-3 text-[13.5px] whitespace-nowrap text-ink-3">{date(shipment.estimatedDelivery)}</td>
                          <td className="py-3 pr-5">
                            <Button asChild variant="ghost" size="icon-sm" title="Ouvrir la fiche">
                              <Link to={`/shipment/${shipment.id}`} aria-label={`Ouvrir la fiche ${shipment.trackingNumber}`}>
                                <ExternalLink />
                              </Link>
                            </Button>
                          </td>
                        </tr>
                        {open && (
                          <tr className="bg-paper/80">
                            <td />
                            <td colSpan={7} className="pr-5 pb-5">
                              <div className="rounded-xl bg-surface p-4 ring-1 ring-line">
                                <p className="mb-3 text-[13px] text-ink-3">{destinationLabel(shipment.destination)}</p>
                                <ol className="space-y-2.5">
                                  {[...(shipment.statusDates ?? [])].reverse().map((status, index) => (
                                    <li key={index} className="flex gap-3 text-[13.5px]">
                                      <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", index === 0 ? "bg-spark-500" : "bg-line-strong")} />
                                      <div>
                                        <p className="font-semibold text-ink">
                                          {cleanStatusLabel(status.status)}
                                          <span className="ml-2 font-normal text-ink-3">{dateTime(status.date)}</span>
                                        </p>
                                        {status.location && <p className="text-ink-3">{status.location}</p>}
                                      </div>
                                    </li>
                                  ))}
                                </ol>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line lg:hidden">
              {filteredShipments.map((shipment) => {
                const cost = calculateCost(shipment);
                return (
                  <li key={shipment.id}>
                    <Link to={`/shipment/${shipment.id}`} className="block px-4 py-4 active:bg-paper sm:px-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <TrackingNumber value={shipment.trackingNumber} />
                          <p className="text-[12.5px] text-ink-3">
                            {shipment.category || "Standard"}, {destinationCity(shipment.destination)}
                          </p>
                        </div>
                        <StatusBadge status={shipment.status} size="sm" />
                      </div>
                      <div className="mt-3 flex items-end justify-between gap-3">
                        <MiniJourney status={shipment.status} />
                        <p className="tnum text-right text-[14.5px] font-semibold text-ink">
                          {cost.pending ? <span className="font-normal text-ink-4">À calculer</span> : money(cost.total)}
                          <span className="block text-[12px] font-normal text-ink-3">
                            {hasWeight(shipment.weight) ? fmtWeight(shipment.weight) : "Non pesé"}
                          </span>
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="border-t border-line px-5 py-3 text-[12.5px] text-ink-3">
              {plural(filteredShipments.length, "colis", "colis")} affichés. Frais calculés avec les tarifs actuels des paramètres.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default ClientShipments;
