import { Fragment, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Boxes, ChevronDown, ExternalLink, PackageX, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { getAllShipments, deleteShipmentById } from "@/utils/shipmentQueries";
import { Shipment, StatusDates } from "@/types/shipment";
import { useAdminCounts } from "@/admin/AdminCounts";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { StatusBadge } from "@/components/ui/badge";
import { TrackingNumber } from "@/components/ui/copy";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { STATUS, cleanStatusLabel, type StatusKey } from "@/lib/status";
import { destinationCity, destinationLabel } from "@/lib/contact";
import { dateShort, dateTime, hasWeight, plural, weight as fmtWeight } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE = 50;

// Fonction pour récupérer la date de réception
const getReceptionDate = (statusDates: StatusDates[]): string => {
  return statusDates?.length > 0 ? statusDates[0].date : "Non disponible";
};

type Filter = "" | StatusKey;

const AllShipments = () => {
  const { refresh: refreshCounts } = useAdminCounts();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<Filter>("");
  const [shipmentToDelete, setShipmentToDelete] = useState<Shipment | null>(null);
  const [isDeleting, setIsDeleting] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [limit, setLimit] = useState(PAGE);

  const fetchShipments = async () => {
    try {
      setIsLoading(true);
      setLoadError(false);
      const data = await getAllShipments();
      const formattedData: Shipment[] = data.map((item) => ({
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
      // most recent first
      setShipments(formattedData.sort((a, b) => b.id - a.id));
    } catch (err) {
      console.error("Erreur lors du chargement des colis", err);
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchShipments();
  }, []);

  useEffect(() => setLimit(PAGE), [searchTerm, filterStatus]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { "": shipments.length };
    (Object.keys(STATUS) as StatusKey[]).forEach((k) => (c[k] = shipments.filter((s) => s.status === STATUS[k]).length));
    return c;
  }, [shipments]);

  // Mise à jour de la logique de filtrage
  const q = searchTerm.toLowerCase();
  const filteredShipments = shipments.filter(
    (shipment) =>
      (shipment.fullName.toLowerCase().includes(q) ||
        shipment.userName.toLowerCase().includes(q) ||
        shipment.emailAdress.toLowerCase().includes(q) ||
        shipment.trackingNumber.toLowerCase().includes(q)) &&
      (filterStatus ? shipment.status === STATUS[filterStatus] : true)
  );
  const shown = filteredShipments.slice(0, limit);

  // Fonction pour gérer la suppression
  const handleDelete = async (id: number) => {
    try {
      setIsDeleting(id);
      await deleteShipmentById(id);
      setShipments((prev) => prev.filter((shipment) => shipment.id !== id));
      toast.success("Colis supprimé", { description: shipmentToDelete?.trackingNumber });
      setShipmentToDelete(null);
      void refreshCounts();
    } catch (err) {
      console.error("Erreur lors de la suppression", err);
      toast.error("Le colis n'a pas été supprimé", { description: "Réessayez dans un instant." });
    } finally {
      setIsDeleting(null);
    }
  };

  const History = ({ s }: { s: Shipment }) => (
    <ol className="space-y-2.5">
      {[...(s.statusDates ?? [])].reverse().map((entry, i) => (
        <li key={i} className="flex gap-3 text-[13.5px]">
          <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", i === 0 ? "bg-spark-500" : "bg-line-strong")} />
          <div className="min-w-0">
            <p className="font-semibold text-ink">
              {cleanStatusLabel(entry.status)}
              <span className="ml-2 font-normal text-ink-3">{dateTime(entry.date)}</span>
            </p>
            {entry.location && <p className="text-ink-3">{entry.location}</p>}
          </div>
        </li>
      ))}
    </ol>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Boxes}
        tone="ink"
        title="Tous les colis"
        description={isLoading ? "Chargement…" : `${plural(shipments.length, "colis", "colis")} enregistrés, du plus récent au plus ancien.`}
      />

      <div className="space-y-4">
        <div className="w-full lg:max-w-md">
          <Input
            leading={<Search />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Nom, e-mail ou numéro de suivi"
            aria-label="Rechercher un colis"
            disabled={isLoading}
            trailing={
              searchTerm ? (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="flex size-8 items-center justify-center rounded-md text-ink-3 hover:bg-sunken hover:text-ink"
                  aria-label="Effacer la recherche"
                >
                  <X className="size-4" />
                </button>
              ) : null
            }
          />
        </div>
        <Segmented<Filter>
          label="Filtrer par étape"
          value={filterStatus}
          onChange={setFilterStatus}
          options={[
            { value: "", label: "Tous", count: counts[""] },
            { value: "pending", label: "En attente", count: counts.pending },
            { value: "received", label: "Reçus", count: counts.received },
            { value: "transit", label: "En transit", count: counts.transit },
            { value: "available", label: "Disponibles", count: counts.available },
            { value: "delivered", label: "Livrés", count: counts.delivered },
          ]}
          className="w-fit max-w-full"
        />
      </div>

      <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
        {isLoading ? (
          <ul className="divide-y divide-line">
            {Array.from({ length: 8 }).map((_, i) => (
              <li key={i} className="flex items-center gap-4 px-5 py-4">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="hidden h-4 w-48 md:block" />
                <Skeleton className="ml-auto h-6 w-24 rounded-full" />
              </li>
            ))}
          </ul>
        ) : loadError ? (
          <ErrorState title="Impossible de charger les colis" onRetry={() => void fetchShipments()} />
        ) : filteredShipments.length === 0 ? (
          <EmptyState
            icon={PackageX}
            title="Aucun colis trouvé"
            description="Modifiez la recherche ou choisissez une autre étape."
            action={
              (searchTerm || filterStatus) && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchTerm("");
                    setFilterStatus("");
                  }}
                >
                  Réinitialiser les filtres
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-[980px] text-left">
                <thead>
                  <tr className="border-b border-line text-[12.5px] text-ink-3">
                    <th scope="col" className="w-10 py-3 pl-4"><span className="sr-only">Historique</span></th>
                    <th scope="col" className="py-3 pr-3 font-medium">Colis</th>
                    <th scope="col" className="px-3 py-3 font-medium">Client</th>
                    <th scope="col" className="px-3 py-3 font-medium">Étape</th>
                    <th scope="col" className="px-3 py-3 font-medium">Retrait</th>
                    <th scope="col" className="px-3 py-3 text-right font-medium">Poids</th>
                    <th scope="col" className="px-3 py-3 font-medium">Créé le</th>
                    <th scope="col" className="py-3 pr-5 pl-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {shown.map((shipment) => {
                    const open = expanded === shipment.id;
                    return (
                      <Fragment key={shipment.id}>
                        <tr className={cn("transition-colors", open ? "bg-paper/80" : "hover:bg-paper/60")}>
                          <td className="py-3 pl-4">
                            <button
                              type="button"
                              onClick={() => setExpanded(open ? null : shipment.id)}
                              aria-expanded={open}
                              aria-label={open ? "Masquer l'historique" : "Afficher l'historique"}
                              className="flex size-8 items-center justify-center rounded-lg text-ink-3 hover:bg-sunken hover:text-ink"
                            >
                              <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
                            </button>
                          </td>
                          <td className="max-w-[240px] py-3 pr-3">
                            <TrackingNumber value={shipment.trackingNumber} copyable />
                            <p className="truncate text-[12.5px] text-ink-3">
                              #{shipment.id}, {shipment.category || "Standard"}
                            </p>
                          </td>
                          <td className="max-w-[240px] px-3 py-3">
                            <p className="truncate text-[14px] font-medium text-ink">{shipment.fullName || "—"}</p>
                            <p className="truncate text-[12.5px] text-ink-3">{shipment.emailAdress}</p>
                          </td>
                          <td className="px-3 py-3">
                            <StatusBadge status={shipment.status} size="sm" />
                          </td>
                          <td className="px-3 py-3 text-[14px] text-ink-2">{destinationCity(shipment.destination)}</td>
                          <td className="tnum px-3 py-3 text-right text-[14px] text-ink-2">
                            {hasWeight(shipment.weight) ? fmtWeight(shipment.weight) : "—"}
                          </td>
                          <td className="px-3 py-3 text-[13.5px] whitespace-nowrap text-ink-3">
                            {dateShort(getReceptionDate(shipment.statusDates))}
                          </td>
                          <td className="py-3 pr-5 pl-3">
                            <div className="flex justify-end gap-1">
                              <Button asChild variant="ghost" size="icon-sm" title="Ouvrir la fiche">
                                <Link to={`/shipment/${shipment.id}`} aria-label={`Ouvrir la fiche ${shipment.trackingNumber}`}>
                                  <ExternalLink />
                                </Link>
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-red-600 hover:bg-red-50 hover:text-red-700"
                                onClick={() => setShipmentToDelete(shipment)}
                                disabled={isDeleting === shipment.id}
                                aria-label={`Supprimer ${shipment.trackingNumber}`}
                                title="Supprimer"
                              >
                                <Trash2 />
                              </Button>
                            </div>
                          </td>
                        </tr>
                        {open && (
                          <tr className="bg-paper/80">
                            <td />
                            <td colSpan={7} className="pr-5 pb-5">
                              <div className="grid gap-6 rounded-xl bg-surface p-4 ring-1 ring-line md:grid-cols-[1fr_auto]">
                                <History s={shipment} />
                                <dl className="space-y-1 text-[13px] text-ink-3 md:text-right">
                                  <div><dt className="inline">Utilisateur : </dt><dd className="inline text-ink-2">@{shipment.userName || "—"}</dd></div>
                                  <div><dt className="inline">Point de retrait : </dt><dd className="inline text-ink-2">{destinationLabel(shipment.destination)}</dd></div>
                                  <div><dt className="inline">Livraison estimée : </dt><dd className="inline text-ink-2">{dateShort(shipment.estimatedDelivery)}</dd></div>
                                </dl>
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

            {/* Cards below xl */}
            <ul className="divide-y divide-line xl:hidden">
              {shown.map((shipment) => {
                const open = expanded === shipment.id;
                return (
                  <li key={shipment.id} className="px-4 py-4 sm:px-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <TrackingNumber value={shipment.trackingNumber} copyable />
                        <p className="truncate text-[13.5px] text-ink-2">{shipment.fullName}</p>
                        <p className="truncate text-[12.5px] text-ink-3">{shipment.emailAdress}</p>
                      </div>
                      <StatusBadge status={shipment.status} size="sm" />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-3">
                      <span>{destinationCity(shipment.destination)}</span>
                      <span>{hasWeight(shipment.weight) ? fmtWeight(shipment.weight) : "Non pesé"}</span>
                      <span>Créé le {dateShort(getReceptionDate(shipment.statusDates))}</span>
                    </div>
                    {open && (
                      <div className="mt-3 rounded-xl bg-paper p-3 ring-1 ring-line">
                        <History s={shipment} />
                      </div>
                    )}
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => setExpanded(open ? null : shipment.id)} aria-expanded={open}>
                        <ChevronDown className={cn(open && "rotate-180")} />
                        Historique
                      </Button>
                      <Button asChild size="sm" variant="secondary">
                        <Link to={`/shipment/${shipment.id}`}>Ouvrir</Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="danger-soft"
                        className="ml-auto"
                        onClick={() => setShipmentToDelete(shipment)}
                        aria-label={`Supprimer ${shipment.trackingNumber}`}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>

            {filteredShipments.length > limit && (
              <div className="flex flex-col items-center gap-2 border-t border-line p-4">
                <p className="text-[13px] text-ink-3">
                  {shown.length} affichés sur {filteredShipments.length}
                </p>
                <Button variant="secondary" size="sm" onClick={() => setLimit((l) => l + PAGE)}>
                  Afficher {Math.min(PAGE, filteredShipments.length - limit)} de plus
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Confirmation Modal */}
      <Dialog
        open={!!shipmentToDelete}
        onClose={() => isDeleting === null && setShipmentToDelete(null)}
        dismissible={isDeleting === null}
        icon={Trash2}
        tone="danger"
        title="Supprimer ce colis ?"
        description="Le colis et son historique seront définitivement effacés. Cette action est irréversible."
        footer={
          <>
            <Button variant="secondary" onClick={() => setShipmentToDelete(null)} disabled={isDeleting !== null}>
              Annuler
            </Button>
            <Button
              variant="danger"
              onClick={() => shipmentToDelete && void handleDelete(shipmentToDelete.id)}
              loading={isDeleting !== null}
              loadingText="Suppression…"
            >
              Supprimer définitivement
            </Button>
          </>
        }
      >
        {shipmentToDelete && (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-paper p-4 text-[14px] ring-1 ring-line">
            <div className="col-span-2">
              <dt className="text-[12.5px] text-ink-3">Numéro de suivi</dt>
              <dd className="mt-0.5"><TrackingNumber value={shipmentToDelete.trackingNumber} /></dd>
            </div>
            <div>
              <dt className="text-[12.5px] text-ink-3">Client</dt>
              <dd className="mt-0.5 font-medium text-ink">{shipmentToDelete.fullName}</dd>
            </div>
            <div>
              <dt className="text-[12.5px] text-ink-3">Étape</dt>
              <dd className="mt-0.5"><StatusBadge status={shipmentToDelete.status} size="sm" /></dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[12.5px] text-ink-3">Point de retrait</dt>
              <dd className="mt-0.5 font-medium text-ink">{destinationLabel(shipmentToDelete.destination)}</dd>
            </div>
          </dl>
        )}
      </Dialog>
    </div>
  );
};

export default AllShipments;
