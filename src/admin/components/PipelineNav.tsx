import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { STATUS_FLOW, type StatusKey } from "@/lib/status";
import { spring } from "@/lib/motion";
import { useAdminCounts } from "../AdminCounts";

const LINKS: Record<StatusKey, string> = {
  pending: "/admin/pending-shipments",
  received: "/admin/received-shipments",
  transit: "/admin/transit-shipments",
  available: "/admin/available-shipments",
  delivered: "/admin/delivered-shipments",
};

const LABELS: Record<StatusKey, string> = {
  pending: "En attente",
  received: "Reçus",
  transit: "En transit",
  available: "Disponibles",
  delivered: "Livrés",
};

/**
 * The five stages as a route: where this page sits in the flow, how many
 * parcels wait at each stop. Every stop is a link.
 */
export function PipelineNav({ current }: { current: StatusKey }) {
  const { counts } = useAdminCounts();
  const currentStep = STATUS_FLOW.find((s) => s.key === current)!.step;

  return (
    <nav aria-label="Étapes du flux des colis" className="scrollbar-none -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ol className="flex min-w-[640px] items-stretch gap-1.5 rounded-2xl bg-surface p-1.5 ring-1 ring-line">
        {STATUS_FLOW.map((stage) => {
          const active = stage.key === current;
          const done = stage.step < currentStep;
          const Icon = stage.icon;
          const count = counts?.[stage.key];
          return (
            <li key={stage.key} className="relative flex-1">
              <Link
                to={LINKS[stage.key]}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-full items-center gap-2.5 rounded-xl px-3 py-2.5 transition-colors",
                  active ? "text-white" : "text-ink-2 hover:bg-sunken"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="pipeline-active"
                    transition={spring}
                    className="absolute inset-0 rounded-xl bg-night shadow-md"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={cn(
                    "relative flex size-8 shrink-0 items-center justify-center rounded-lg",
                    active ? "bg-spark-500 text-night" : done ? "bg-brand-50 text-brand-700" : "bg-sunken text-ink-3"
                  )}
                >
                  {done ? <Check className="size-4" strokeWidth={2.5} /> : <Icon className="size-4" />}
                </span>
                <span className="relative min-w-0">
                  <span className={cn("block text-[11.5px] font-semibold", active ? "text-white/60" : "text-ink-4")}>
                    Étape {stage.step}
                  </span>
                  <span className="block truncate text-[13.5px] font-bold">{LABELS[stage.key]}</span>
                </span>
                {stage.key !== "delivered" && typeof count === "number" && (
                  <span
                    className={cn(
                      "tnum relative ml-auto rounded-full px-2 text-[12px] leading-6 font-bold",
                      active ? "bg-white/15 text-white" : count > 0 ? "bg-spark-100 text-spark-800" : "bg-sunken text-ink-4"
                    )}
                  >
                    {count}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
