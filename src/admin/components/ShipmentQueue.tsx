import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCheck, ExternalLink, Inbox, MapPin, Package, Scale, Search, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, StatCard } from "@/components/layout/PageHeader";
import { PipelineNav } from "./PipelineNav";
import { getStatusByKey, type StatusKey } from "@/lib/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { TrackingNumber } from "@/components/ui/copy";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { destinationCity } from "@/lib/contact";
import { hasWeight, number as fmtNumber, plural, weight as fmtWeight } from "@/lib/format";
import { queueItem } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface QueueShipment {
  id: number;
  trackingNumber: string;
  fullName: string;
  userName: string;
  emailAdress: string;
  weight: string;
  destination: string;
  category: string;
}

interface BulkAction<T> {
  /** "Passer en transit" */
  verb: string;
  confirmTitle: (count: number) => string;
  confirmDescription: string;
  /** Processes one parcel with the page's own logic; resolves true on success. */
  runOne: (item: T) => Promise<boolean>;
  isEligible?: (item: T) => boolean;
  successToast: (count: number) => string;
}

interface ShipmentQueueProps<T extends QueueShipment> {
  stage: StatusKey;
  title: string;
  description: string;
  items: T[];
  loading: boolean;
  error?: boolean;
  onRetry?: () => void;
  searchPlaceholder?: string;
  matches: (item: T, query: string) => boolean;
  emptyTitle: string;
  emptyDescription: string;
  /** Action cell (button) for a row. */
  renderAction: (item: T) => ReactNode;
  /** Replaces the default weight cell (pending parcels have an inline editor). */
  renderWeight?: (item: T) => ReactNode;
  bulk?: BulkAction<T>;
  headerActions?: ReactNode;
}

const STAGE_TONE: Record<StatusKey, "stone" | "harbor" | "spark" | "brand" | "ink"> = {
  pending: "stone",
  received: "harbor",
  transit: "spark",
  available: "brand",
  delivered: "ink",
};

export function ShipmentQueue<T extends QueueShipment>({
  stage,
  title,
  description,
  items,
  loading,
  error,
  onRetry,
  searchPlaceholder = "Rechercher : numéro, client, e-mail",
  matches,
  emptyTitle,
  emptyDescription,
  renderAction,
  renderWeight,
  bulk,
  headerActions,
}: ShipmentQueueProps<T>) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  const visible = useMemo(
    () => (query.trim() ? items.filter((it) => matches(it, query.trim().toLowerCase())) : items),
    [items, query, matches]
  );

  // forget selections for parcels that left the queue
  useEffect(() => {
    setSelected((prev) => {
      const ids = new Set(items.map((i) => i.id));
      const next = new Set([...prev].filter((id) => ids.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [items]);

  const eligible = bulk ? visible.filter((it) => (bulk.isEligible ? bulk.isEligible(it) : true)) : [];
  const selectedItems = items.filter((it) => selected.has(it.id));
  const allSelected = eligible.length > 0 && eligible.every((it) => selected.has(it.id));

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () =>
    setSelected(allSelected ? new Set() : new Set(eligible.map((it) => it.id)));

  const runBulk = async () => {
    if (!bulk) return;
    const batch = selectedItems;
    setProgress({ done: 0, total: batch.length });
    let ok = 0;
    for (const item of batch) {
      const success = await bulk.runOne(item);
      if (success) ok++;
      setProgress((p) => (p ? { ...p, done: p.done + 1 } : p));
    }
    setProgress(null);
    setConfirmOpen(false);
    setSelected(new Set());
    if (ok === batch.length) toast.success(bulk.successToast(ok));
    else toast.error(`${ok} sur ${batch.length} traités`, { description: "Les colis restants n'ont pas pu être mis à jour. Réessayez." });
  };

  const headerCell = "py-3 font-medium";
  const meta = getStatusByKey(stage);
  const totalWeight = items.reduce((sum, it) => sum + (parseFloat(it.weight) || 0), 0);
  const unweighed = items.filter((it) => !hasWeight(it.weight)).length;
  const toPap = items.filter((it) => destinationCity(it.destination) === "Port-au-Prince").length;
  const toCap = items.filter((it) => destinationCity(it.destination) === "Cap-Haïtien").length;

  return (
    <div className="space-y-6">
      <PipelineNav current={stage} />
      <PageHeader
        icon={meta.icon}
        tone={STAGE_TONE[stage]}
        meta={`Étape ${meta.step} sur 5`}
        title={title}
        description={description}
        actions={headerActions}
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Colis à traiter" value={loading ? "…" : items.length} icon={Package} tone="ink" />
        <StatCard
          label="Poids total"
          value={loading ? "…" : `${fmtNumber(Math.round(totalWeight * 10) / 10)} lbs`}
          hint={unweighed > 0 ? `${unweighed} sans poids` : "Tous pesés"}
          icon={Scale}
          tone={unweighed > 0 ? "spark" : "brand"}
        />
        <StatCard label="Vers Cap-Haïtien" value={loading ? "…" : toCap} icon={MapPin} tone="brand" />
        <StatCard label="Vers Port-au-Prince" value={loading ? "…" : toPap} icon={MapPin} tone="harbor" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-sm">
          <Input
            leading={<Search />}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label="Rechercher dans la liste"
            trailing={
              query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="flex size-8 items-center justify-center rounded-md text-ink-3 hover:bg-sunken hover:text-ink"
                  aria-label="Effacer la recherche"
                >
                  <X className="size-4" />
                </button>
              ) : null
            }
          />
        </div>
        <p className="text-[14px] text-ink-3" aria-live="polite">
          {loading ? "Chargement…" : query ? `${plural(visible.length, "résultat")} sur ${items.length}` : plural(items.length, "colis", "colis")}
        </p>
      </div>

      {/* Bulk bar */}
      <AnimatePresence>
        {bulk && selected.size > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="sticky top-16 z-20 flex flex-wrap items-center gap-3 rounded-xl bg-ink px-4 py-3 text-white shadow-lg lg:top-4"
          >
            <span className="text-[14.5px] font-semibold">{plural(selected.size, "colis sélectionné", "colis sélectionnés")}</span>
            <button type="button" onClick={() => setSelected(new Set())} className="text-[13.5px] text-white/70 underline-offset-4 hover:text-white hover:underline">
              Tout désélectionner
            </button>
            <Button size="sm" variant="spark" className="ml-auto" onClick={() => setConfirmOpen(true)}>
              <CheckCheck />
              {bulk.verb} ({selected.size})
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
        {loading ? (
          <ul className="divide-y divide-line">
            {Array.from({ length: 5 }).map((_, i) => (
              <li key={i} className="flex items-center gap-4 px-5 py-4">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="hidden h-4 w-36 md:block" />
                <Skeleton className="ml-auto h-9 w-36 rounded-lg" />
              </li>
            ))}
          </ul>
        ) : error ? (
          <ErrorState onRetry={onRetry} />
        ) : items.length === 0 ? (
          <EmptyState icon={Inbox} title={emptyTitle} description={emptyDescription} />
        ) : visible.length === 0 ? (
          <EmptyState
            compact
            icon={Search}
            title="Aucun résultat"
            description="Essayez un autre numéro, un nom ou une adresse e-mail."
            action={
              <Button size="sm" variant="secondary" onClick={() => setQuery("")}>
                Effacer la recherche
              </Button>
            }
          />
        ) : (
          <>
            {/* Desktop table */}
            <table className="hidden w-full text-left lg:table">
              <thead>
                <tr className="border-b border-line text-[12.5px] text-ink-3">
                  {bulk && (
                    <th scope="col" className="w-12 py-3 pl-5">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleAll}
                        aria-label="Tout sélectionner"
                        className="size-4 accent-brand-600"
                        disabled={eligible.length === 0}
                      />
                    </th>
                  )}
                  <th scope="col" className={cn(headerCell, bulk ? "pr-3 pl-2" : "pr-3 pl-5")}>Colis</th>
                  <th scope="col" className={cn(headerCell, "px-3")}>Client</th>
                  <th scope="col" className={cn(headerCell, "px-3")}>Poids</th>
                  <th scope="col" className={cn(headerCell, "px-3")}>Retrait</th>
                  <th scope="col" className={cn(headerCell, "pr-5 pl-3 text-right")}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <AnimatePresence initial={false}>
                  {visible.map((item) => {
                    const canSelect = bulk ? (bulk.isEligible ? bulk.isEligible(item) : true) : false;
                    return (
                      <motion.tr
                        key={item.id}
                        variants={queueItem}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        className={cn("transition-colors", selected.has(item.id) ? "bg-brand-50/60" : "hover:bg-paper/60")}
                      >
                        {bulk && (
                          <td className="py-3.5 pl-5">
                            <input
                              type="checkbox"
                              checked={selected.has(item.id)}
                              onChange={() => toggle(item.id)}
                              disabled={!canSelect}
                              aria-label={`Sélectionner ${item.trackingNumber}`}
                              className="size-4 accent-brand-600 disabled:opacity-30"
                            />
                          </td>
                        )}
                        <td className={cn("max-w-0 py-3.5 pr-3", bulk ? "pl-2" : "pl-5")}>
                          <div className="flex items-center gap-1.5">
                            <TrackingNumber value={item.trackingNumber} copyable />
                            <Link
                              to={`/shipment/${item.id}`}
                              className="flex size-7 shrink-0 items-center justify-center rounded-lg text-ink-4 hover:bg-sunken hover:text-ink"
                              aria-label={`Ouvrir la fiche ${item.trackingNumber}`}
                              title="Ouvrir la fiche"
                            >
                              <ExternalLink className="size-3.5" />
                            </Link>
                          </div>
                          <p className="truncate text-[12.5px] text-ink-3">
                            #{item.id}, {item.category || "Standard"}
                          </p>
                        </td>
                        <td className="max-w-0 px-3 py-3.5">
                          <p className="truncate text-[14px] font-medium text-ink">{item.fullName || item.userName || "—"}</p>
                          <p className="truncate text-[12.5px] text-ink-3">{item.emailAdress}</p>
                        </td>
                        <td className="px-3 py-3.5 text-[14px] text-ink-2">
                          {renderWeight ? renderWeight(item) : hasWeight(item.weight) ? fmtWeight(item.weight) : "—"}
                        </td>
                        <td className="px-3 py-3.5 text-[14px] text-ink-2">{destinationCity(item.destination)}</td>
                        <td className="py-3.5 pr-5 pl-3 text-right">{renderAction(item)}</td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>

            {/* Cards (phones, tablets) */}
            <ul className="divide-y divide-line lg:hidden">
              <AnimatePresence initial={false}>
                {visible.map((item) => {
                  const canSelect = bulk ? (bulk.isEligible ? bulk.isEligible(item) : true) : false;
                  return (
                    <motion.li
                      key={item.id}
                      variants={queueItem}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className={cn("space-y-3 px-4 py-4 sm:px-5", selected.has(item.id) && "bg-brand-50/60")}
                    >
                      <div className="flex items-start gap-3">
                        {bulk && (
                          <input
                            type="checkbox"
                            checked={selected.has(item.id)}
                            onChange={() => toggle(item.id)}
                            disabled={!canSelect}
                            aria-label={`Sélectionner ${item.trackingNumber}`}
                            className="mt-1 size-5 shrink-0 accent-brand-600 disabled:opacity-30"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <Link to={`/shipment/${item.id}`} className="block">
                            <TrackingNumber value={item.trackingNumber} />
                          </Link>
                          <p className="truncate text-[13.5px] text-ink-2">{item.fullName || item.userName}</p>
                          <p className="truncate text-[12.5px] text-ink-3">{item.emailAdress}</p>
                        </div>
                        <div className="text-right text-[13px] text-ink-3">
                          <p>{destinationCity(item.destination)}</p>
                          {!renderWeight && <p>{hasWeight(item.weight) ? fmtWeight(item.weight) : "—"}</p>}
                        </div>
                      </div>
                      {renderWeight && <div>{renderWeight(item)}</div>}
                      <div className="[&>*]:w-full">{renderAction(item)}</div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </>
        )}
      </div>

      {bulk && (
        <Dialog
          open={confirmOpen}
          onClose={() => !progress && setConfirmOpen(false)}
          dismissible={!progress}
          icon={CheckCheck}
          tone="brand"
          title={bulk.confirmTitle(selectedItems.length)}
          description={bulk.confirmDescription}
          footer={
            <>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)} disabled={!!progress}>
                Annuler
              </Button>
              <Button
                onClick={() => void runBulk()}
                loading={!!progress}
                loadingText={progress ? `${progress.done} / ${progress.total}…` : undefined}
                data-autofocus
              >
                {bulk.verb}
              </Button>
            </>
          }
        >
          <ul className="max-h-56 space-y-1.5 overflow-y-auto rounded-xl bg-paper p-3 ring-1 ring-line">
            {selectedItems.map((it) => (
              <li key={it.id} className="flex items-center justify-between gap-3 text-[13.5px]">
                <TrackingNumber value={it.trackingNumber} size="sm" />
                <span className="truncate text-ink-3">{it.fullName || it.userName}</span>
              </li>
            ))}
          </ul>
          {progress && (
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
              <motion.div
                className="h-full bg-brand-600"
                animate={{ width: `${(progress.done / Math.max(progress.total, 1)) * 100}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          )}
        </Dialog>
      )}
    </div>
  );
}
