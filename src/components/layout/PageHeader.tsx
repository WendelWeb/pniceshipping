import * as React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ChevronLeft, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const TILE_TONES = {
  brand: "bg-brand-600 text-white",
  spark: "bg-spark-500 text-night",
  harbor: "bg-harbor-500 text-white",
  ink: "bg-ink text-white",
  stone: "bg-stone-500 text-white",
} as const;

export type HeaderTone = keyof typeof TILE_TONES;

interface PageHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { to: string; label: string } | { onClick: () => void; label: string };
  /** Small line above the title (step indicator, context). */
  meta?: React.ReactNode;
  /** Brand tile (P-shape) shown next to the title. */
  icon?: LucideIcon;
  tone?: HeaderTone;
  className?: string;
}

/** Title block shared by every app and admin screen. */
export function PageHeader({ title, description, actions, back, meta, icon: Icon, tone = "brand", className }: PageHeaderProps) {
  return (
    <div className={cn("flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0 space-y-2">
        {back &&
          ("to" in back ? (
            <Link
              to={back.to}
              className="-ml-1 inline-flex items-center gap-1 rounded-md px-1 text-[13.5px] font-semibold text-ink-3 transition-colors hover:text-ink"
            >
              <ChevronLeft className="size-4" />
              {back.label}
            </Link>
          ) : (
            <button
              type="button"
              onClick={back.onClick}
              className="-ml-1 inline-flex items-center gap-1 rounded-md px-1 text-[13.5px] font-semibold text-ink-3 transition-colors hover:text-ink"
            >
              <ChevronLeft className="size-4" />
              {back.label}
            </button>
          ))}
        <div className="flex items-start gap-4">
          {Icon && (
            <motion.span
              className={cn("corner-p-sm mt-0.5 hidden size-12 shrink-0 items-center justify-center shadow-sm sm:flex", TILE_TONES[tone])}
              initial={{ scale: 0.7, opacity: 0, rotate: -6 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 24 }}
              aria-hidden="true"
            >
              <Icon className="size-[22px]" />
            </motion.span>
          )}
          <div className="min-w-0 space-y-1.5">
            {meta && <div className="text-[13px] font-semibold text-spark-700">{meta}</div>}
            <h1 className="text-[28px] leading-[1.1] font-extrabold tracking-[-0.032em] sm:text-[32px]">{title}</h1>
            {description && <p className="max-w-2xl text-[15.5px] text-ink-3">{description}</p>}
          </div>
        </div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  tone?: "brand" | "spark" | "harbor" | "ink" | "danger" | "neutral";
  onClick?: () => void;
  active?: boolean;
}

const STAT_TONES = {
  brand: { tile: "bg-brand-50 text-brand-700 ring-brand-200", bar: "bg-brand-600" },
  spark: { tile: "bg-spark-50 text-spark-700 ring-spark-200", bar: "bg-spark-500" },
  harbor: { tile: "bg-harbor-50 text-harbor-700 ring-harbor-200", bar: "bg-harbor-500" },
  ink: { tile: "bg-sunken text-ink ring-line-strong", bar: "bg-ink" },
  danger: { tile: "bg-red-50 text-red-700 ring-red-200", bar: "bg-red-500" },
  neutral: { tile: "bg-sunken text-ink-3 ring-line", bar: "bg-line-strong" },
};

/** Key figure with a coloured accent. Clickable when it doubles as a filter. */
export function StatCard({ label, value, hint, icon: Icon, tone = "brand", onClick, active }: StatCardProps) {
  const t = STAT_TONES[tone];
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      aria-pressed={onClick ? active : undefined}
      className={cn(
        "group relative flex w-full items-start gap-3.5 overflow-hidden rounded-2xl bg-surface p-4 text-left ring-1 transition-[box-shadow,transform] duration-200 sm:p-5",
        onClick && "hover:-translate-y-0.5 hover:shadow-md",
        active ? "ring-2 ring-brand-600" : "ring-line"
      )}
    >
      <span className={cn("absolute inset-x-0 top-0 h-1", t.bar)} aria-hidden="true" />
      {Icon && (
        <span className={cn("mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset", t.tile)}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
      )}
      <span className="min-w-0">
        <span className="block text-[13px] font-medium text-ink-3">{label}</span>
        <span className="tnum mt-0.5 block text-[26px] leading-tight font-extrabold tracking-[-0.03em] text-ink">{value}</span>
        {hint && <span className="mt-0.5 block truncate text-[12.5px] text-ink-3">{hint}</span>}
      </span>
    </Comp>
  );
}
