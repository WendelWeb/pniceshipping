import { Link } from "react-router-dom";
import { SignedIn, SignedOut, useUser } from "@clerk/clerk-react";
import { motion } from "framer-motion";
import { ArrowRight, ChevronDown, PackageX, X } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { TrackingNumber } from "@/components/ui/copy";
import { Callout } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Journey } from "@/components/brand/Journey";
import { cleanStatusLabel, getStatusMeta } from "@/lib/status";
import { date, dateTime, hasWeight, weight } from "@/lib/format";
import { destinationLabel } from "@/lib/contact";
import { EASE_OUT } from "@/lib/motion";
import type { TrackingState } from "./useParcelTracking";

interface TrackingResultProps {
  state: TrackingState;
  onClose: () => void;
}

const panel = {
  initial: { opacity: 0, height: 0, y: -6 },
  animate: { opacity: 1, height: "auto", y: 0, transition: { duration: 0.42, ease: EASE_OUT } },
  exit: { opacity: 0, height: 0, transition: { duration: 0.2, ease: "easeIn" } },
};

export function TrackingResult({ state, onClose }: TrackingResultProps) {
  const { user } = useUser();

  if (state.status === "not-found") {
    return (
      <motion.div {...panel} className="overflow-hidden">
        <div className="pt-4">
          <Callout
            tone="spark"
            icon={PackageX}
            title={
              <>
                Aucun colis ne correspond à <span className="code-zero font-mono">« {state.number} »</span>
              </>
            }
            action={
              <Button asChild size="sm" variant="secondary">
                <Link to="/dashboard">Ajouter ce colis à mon compte</Link>
              </Button>
            }
          >
            Vérifiez le numéro. Un colis tout juste expédié par le vendeur n'est pas encore enregistré chez nous :
            ajoutez-le depuis votre espace pour que nous le reconnaissions à son arrivée à Miami.
          </Callout>
        </div>
      </motion.div>
    );
  }

  if (state.status === "error" && state.number === "") {
    return (
      <motion.div {...panel} className="overflow-hidden">
        <p className="pt-3 text-sm font-medium text-red-700" role="alert">
          {state.message}
        </p>
      </motion.div>
    );
  }

  if (state.status === "error") {
    return (
      <motion.div {...panel} className="overflow-hidden">
        <div className="pt-4">
          <Callout tone="danger" title="Recherche impossible pour le moment">
            {state.message}
          </Callout>
        </div>
      </motion.div>
    );
  }

  if (state.status !== "found") return null;

  const s = state.shipment;
  const meta = getStatusMeta(s.status);
  const history = Array.isArray(s.statusDates) ? [...s.statusDates].reverse() : [];
  const last = history[0];
  const isOwner = user?.id && s.ownerId === user.id;

  return (
    <motion.div {...panel} className="overflow-hidden">
      <section aria-label="Résultat du suivi" className="mt-4 rounded-2xl bg-surface shadow-md ring-1 ring-line">
        <header className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-6">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
            <TrackingNumber value={s.trackingNumber} size="lg" copyable />
            <StatusBadge status={s.status} />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-mt-1 -mr-2 flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-3 hover:bg-sunken hover:text-ink"
            aria-label="Fermer le résultat"
          >
            <X className="size-5" />
          </button>
        </header>

        {meta && <p className="px-5 pt-3 text-[15px] text-ink-2 sm:px-6">{meta.explanation}</p>}

        <div className="px-5 pt-6 pb-2 sm:px-6">
          <Journey status={s.status} history={s.statusDates} />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line px-5 py-5 sm:grid-cols-4 sm:px-6">
          <div className="col-span-2 sm:col-span-2">
            <dt className="text-[12.5px] text-ink-3">Destination</dt>
            <dd className="mt-0.5 text-[14.5px] font-semibold text-ink">{destinationLabel(s.destination)}</dd>
          </div>
          <div>
            <dt className="text-[12.5px] text-ink-3">Poids</dt>
            <dd className="mt-0.5 text-[14.5px] font-semibold text-ink">
              {hasWeight(s.weight) ? weight(s.weight) : "Pesée à venir"}
            </dd>
          </div>
          <div>
            <dt className="text-[12.5px] text-ink-3">Arrivée estimée</dt>
            <dd className="mt-0.5 text-[14.5px] font-semibold text-ink">{date(s.estimatedDelivery, "Bientôt")}</dd>
          </div>
        </dl>

        {history.length > 0 && (
          <details className="group border-t border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-[14.5px] font-semibold text-ink sm:px-6 [&::-webkit-details-marker]:hidden">
              <span>
                Historique
                {last && <span className="ml-2 font-normal text-ink-3">mis à jour le {dateTime(last.date)}</span>}
              </span>
              <ChevronDown className="size-4 text-ink-3 transition-transform group-open:rotate-180" />
            </summary>
            <ol className="space-y-4 px-5 pb-5 sm:px-6">
              {history.map((h, i) => (
                <li key={i} className="flex gap-3">
                  <span className={`mt-1.5 size-2 shrink-0 rounded-full ${i === 0 ? "bg-spark-500" : "bg-line-strong"}`} />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-ink">{cleanStatusLabel(h.status)}</p>
                    <p className="text-[13px] text-ink-3">
                      {dateTime(h.date)}
                      {h.location ? `, ${h.location}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </details>
        )}

        <footer className="flex flex-col gap-3 rounded-b-2xl border-t border-line bg-paper/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <SignedOut>
            <p className="text-[14px] text-ink-3">C'est votre colis ? Créez un compte pour suivre tous vos envois.</p>
            <Button asChild size="sm" variant="secondary">
              <Link to="/inscription">Créer un compte</Link>
            </Button>
          </SignedOut>
          <SignedIn>
            <p className="text-[14px] text-ink-3">
              {isOwner ? "Ce colis est dans votre espace." : "Retrouvez tous vos colis dans votre espace."}
            </p>
            <Button asChild size="sm" variant="secondary">
              <Link to={isOwner ? `/shipment/${s.id}` : "/dashboard"}>
                {isOwner ? "Voir le détail" : "Mes colis"}
                <ArrowRight />
              </Link>
            </Button>
          </SignedIn>
        </footer>
      </section>
    </motion.div>
  );
}
