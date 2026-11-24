import * as React from "react";
import { AlertTriangle, CircleAlert, Info, RotateCw, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <span role="status" className={cn("inline-flex items-center gap-2.5 text-ink-3", className)}>
      <svg className="size-5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" />
        <path d="M21 12a9 9 0 0 0-9-9" className="stroke-brand-600" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      {label ? <span className="text-sm font-medium">{label}</span> : <span className="sr-only">Chargement…</span>}
    </span>
  );
}

/** Content-shaped placeholder. Prefer it over spinners for lists and cards. */
export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-md bg-[linear-gradient(90deg,var(--color-sunken)_0%,#f6f7f4_50%,var(--color-sunken)_100%)] bg-[length:200%_100%] animate-shimmer",
        className
      )}
      {...props}
    />
  );
}

interface EmptyStateProps {
  icon?: LucideIcon;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}

/** An empty screen is an invitation to act: say what's missing, offer the next step. */
export function EmptyState({ icon: Icon, title, description, action, className, compact }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center text-center",
        compact ? "gap-3 px-6 py-10" : "gap-4 px-6 py-16 sm:py-20",
        className
      )}
    >
      {Icon && (
        <span className="flex size-12 items-center justify-center rounded-2xl bg-sunken text-ink-3 ring-1 ring-line">
          <Icon className="size-6" aria-hidden="true" />
        </span>
      )}
      <div className="max-w-sm space-y-1.5">
        <h3 className="text-lg font-bold tracking-[-0.015em] text-ink">{title}</h3>
        {description && <p className="text-[15px] text-ink-3">{description}</p>}
      </div>
      {action && <div className="mt-1 flex flex-wrap justify-center gap-2.5">{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
}

export function ErrorState({
  title = "Le chargement a échoué",
  description = "Vérifiez votre connexion internet, puis réessayez.",
  onRetry,
  retrying,
  className,
}: ErrorStateProps) {
  return (
    <div className={cn("flex flex-col items-center gap-4 px-6 py-14 text-center", className)} role="alert">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-red-200">
        <AlertTriangle className="size-6" aria-hidden="true" />
      </span>
      <div className="max-w-sm space-y-1.5">
        <h3 className="text-lg font-bold tracking-[-0.015em] text-ink">{title}</h3>
        <p className="text-[15px] text-ink-3">{description}</p>
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} loading={retrying} loadingText="Nouvel essai…">
          <RotateCw />
          Réessayer
        </Button>
      )}
    </div>
  );
}

const calloutTones = {
  info: { box: "bg-harbor-50/70 ring-harbor-200 text-harbor-700", icon: Info },
  brand: { box: "bg-brand-50 ring-brand-200 text-brand-800", icon: Info },
  spark: { box: "bg-spark-50 ring-spark-200 text-spark-800", icon: CircleAlert },
  warning: { box: "bg-amber-50 ring-amber-200 text-amber-900", icon: CircleAlert },
  danger: { box: "bg-red-50 ring-red-200 text-red-800", icon: AlertTriangle },
} as const;

interface CalloutProps {
  tone?: keyof typeof calloutTones;
  title?: React.ReactNode;
  children?: React.ReactNode;
  icon?: LucideIcon | null;
  className?: string;
  action?: React.ReactNode;
}

export function Callout({ tone = "info", title, children, icon, className, action }: CalloutProps) {
  const t = calloutTones[tone];
  const Icon = icon === null ? null : icon ?? t.icon;
  return (
    <div className={cn("flex gap-3 rounded-xl px-4 py-3.5 ring-1 ring-inset", t.box, className)}>
      {Icon && <Icon className="mt-0.5 size-[18px] shrink-0" aria-hidden="true" />}
      <div className="min-w-0 flex-1 space-y-0.5 text-[14px] leading-relaxed">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="opacity-90">{children}</div>}
        {action && <div className="pt-2">{action}</div>}
      </div>
    </div>
  );
}
