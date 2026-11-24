import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { cleanStatusLabel, getStatusMeta } from "@/lib/status";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold ring-1 ring-inset",
  {
    variants: {
      tone: {
        neutral: "bg-sunken text-ink-2 ring-line-strong",
        brand: "bg-brand-50 text-brand-700 ring-brand-200",
        spark: "bg-spark-50 text-spark-700 ring-spark-200",
        harbor: "bg-harbor-50 text-harbor-700 ring-harbor-200",
        danger: "bg-red-50 text-red-700 ring-red-200",
        warning: "bg-amber-50 text-amber-800 ring-amber-200",
        dark: "bg-white/10 text-white ring-white/15",
      },
      size: {
        sm: "h-6 px-2 text-xs [&_svg]:size-3",
        md: "h-7 px-2.5 text-[13px] [&_svg]:size-3.5",
      },
    },
    defaultVariants: { tone: "neutral", size: "md" },
  }
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, size, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone, size }), className)} {...props} />;
}

interface StatusBadgeProps {
  status: string | null | undefined;
  size?: "sm" | "md";
  className?: string;
  /** Hide the icon (dense tables). */
  iconless?: boolean;
}

/** The one way to show a shipment status anywhere in the app. */
export function StatusBadge({ status, size = "md", className, iconless }: StatusBadgeProps) {
  const meta = getStatusMeta(status);
  if (!meta) {
    return (
      <span className={cn(badgeVariants({ tone: "neutral", size }), className)}>
        {cleanStatusLabel(status)}
      </span>
    );
  }
  const Icon = meta.icon;
  return (
    <span className={cn(badgeVariants({ size }), meta.badge, className)}>
      {!iconless && <Icon aria-hidden="true" />}
      {meta.label}
    </span>
  );
}
