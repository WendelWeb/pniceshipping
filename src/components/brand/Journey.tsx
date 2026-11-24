import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { STATUS_FLOW, getStatusMeta } from "@/lib/status";
import { dateShort } from "@/lib/format";
import { EASE_OUT } from "@/lib/motion";

interface HistoryEntry {
  status: string;
  date: string;
}

function lastDateFor(history: HistoryEntry[] | null | undefined, value: string): string | null {
  if (!Array.isArray(history)) return null;
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i]?.status === value) return history[i].date;
  }
  return null;
}

interface JourneyProps {
  status: string | null | undefined;
  history?: HistoryEntry[] | null;
  className?: string;
  /** Draw the progress line on mount. */
  animate?: boolean;
}

/**
 * The parcel's route from request to hand-over. One component, used by the
 * public tracking, the customer area and the admin views.
 */
export function Journey({ status, history, className, animate = true }: JourneyProps) {
  const current = getStatusMeta(status)?.step ?? 0;
  const total = STATUS_FLOW.length;
  const progress = current <= 1 ? 0 : (current - 1) / (total - 1);

  return (
    <div className={cn("relative", className)}>
      {/* Horizontal (tablet and up) */}
      <div className="relative hidden sm:block">
        <div className="absolute top-4 right-[10%] left-[10%] h-[2px] bg-line" aria-hidden="true" />
        <motion.div
          className="absolute top-4 left-[10%] h-[2px] origin-left bg-brand-600"
          style={{ width: "80%" }}
          initial={animate ? { scaleX: 0 } : false}
          animate={{ scaleX: progress }}
          transition={{ duration: 0.9, ease: EASE_OUT, delay: 0.15 }}
          aria-hidden="true"
        />
        <ol className="relative grid grid-cols-5">
          {STATUS_FLOW.map((stop) => (
            <Stop key={stop.key} stop={stop} current={current} date={lastDateFor(history, stop.value)} layout="column" />
          ))}
        </ol>
      </div>

      {/* Vertical (phones) */}
      <ol className="relative space-y-0 sm:hidden">
        {STATUS_FLOW.map((stop, i) => (
          <Stop
            key={stop.key}
            stop={stop}
            current={current}
            date={lastDateFor(history, stop.value)}
            layout="row"
            isLast={i === total - 1}
          />
        ))}
      </ol>
    </div>
  );
}

interface StopProps {
  stop: (typeof STATUS_FLOW)[number];
  current: number;
  date: string | null;
  layout: "column" | "row";
  isLast?: boolean;
}

function Stop({ stop, current, date, layout, isLast }: StopProps) {
  const reached = current >= stop.step;
  const isCurrent = current === stop.step;
  const done = reached && !isCurrent;
  const finished = isCurrent && stop.key === "delivered";
  const Icon = stop.icon;

  const node = (
    <span className="relative flex size-8 shrink-0 items-center justify-center">
      {isCurrent && !finished && (
        <span className="absolute inset-0 rounded-full bg-spark-400 animate-ping-soft" aria-hidden="true" />
      )}
      <span
        className={cn(
          "relative flex size-8 items-center justify-center rounded-full transition-colors",
          done || finished
            ? "bg-brand-600 text-white"
            : isCurrent
              ? "bg-spark-500 text-white shadow-[0_0_0_4px_var(--color-spark-100)]"
              : "bg-surface text-ink-4 ring-1 ring-line-strong"
        )}
      >
        {done || finished ? <Check className="size-4" strokeWidth={2.5} /> : <Icon className="size-4" />}
      </span>
    </span>
  );

  const text = (
    <span className={cn("flex min-w-0 flex-col", layout === "column" ? "items-center text-center" : "")}>
      <span
        className={cn(
          "text-[13.5px] leading-tight font-semibold",
          isCurrent ? "text-ink" : reached ? "text-ink-2" : "text-ink-4"
        )}
      >
        {stop.label}
      </span>
      <span className={cn("mt-0.5 text-[12.5px] leading-tight", reached ? "text-ink-3" : "text-ink-4")}>
        {reached && date ? dateShort(date) : stop.place}
      </span>
    </span>
  );

  const srText = isCurrent ? " (étape actuelle)" : reached ? " (terminée)" : " (à venir)";

  if (layout === "column") {
    return (
      <li className="flex flex-col items-center gap-2.5 px-1">
        {node}
        {text}
        <span className="sr-only">{srText}</span>
      </li>
    );
  }

  return (
    <li className="relative flex gap-3.5 pb-5 last:pb-0">
      {!isLast && (
        <span
          className={cn(
            "absolute top-9 bottom-1 left-[15px] w-[2px] rounded-full",
            current > stop.step ? "bg-brand-600" : "bg-line"
          )}
          aria-hidden="true"
        />
      )}
      {node}
      <span className="pt-1">{text}</span>
      <span className="sr-only">{srText}</span>
    </li>
  );
}

/** Five-segment progress for dense lists and tables. */
export function MiniJourney({ status, className }: { status: string | null | undefined; className?: string }) {
  const meta = getStatusMeta(status);
  const current = meta?.step ?? 0;
  return (
    <span
      className={cn("inline-flex items-center gap-[3px]", className)}
      role="img"
      aria-label={meta ? `Étape ${current} sur 5 : ${meta.label}` : "Statut inconnu"}
    >
      {STATUS_FLOW.map((stop) => (
        <span
          key={stop.key}
          className={cn(
            "h-1.5 w-3.5 rounded-full",
            current > stop.step || (current === stop.step && stop.key === "delivered")
              ? "bg-brand-600"
              : current === stop.step
                ? "bg-spark-500"
                : "bg-line-strong/70"
          )}
        />
      ))}
    </span>
  );
}
