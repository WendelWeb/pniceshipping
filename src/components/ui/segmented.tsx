import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { spring } from "@/lib/motion";

export interface SegmentOption<T extends string> {
  value: T;
  label: React.ReactNode;
  count?: number;
  icon?: React.ComponentType<{ className?: string }>;
}

interface SegmentedProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
  size?: "sm" | "md";
}

/**
 * Filter switch. The selected option is filled with the brand green and
 * the fill slides between options, so the current choice is unmistakable.
 * Scrolls horizontally on phones instead of wrapping.
 */
export function Segmented<T extends string>({ options, value, onChange, label, className, size = "md" }: SegmentedProps<T>) {
  const id = React.useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "scrollbar-none -mx-1 flex snap-x gap-1 overflow-x-auto rounded-[13px] bg-surface p-1 shadow-xs ring-1 ring-line sm:mx-0",
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative flex shrink-0 snap-start items-center gap-2 rounded-[10px] font-semibold whitespace-nowrap transition-colors duration-200",
              size === "sm" ? "h-8 px-3 text-[13px]" : "h-10 px-3.5 text-[14px]",
              active ? "text-white" : "text-ink-3 hover:bg-sunken hover:text-ink"
            )}
          >
            {active && (
              <motion.span
                layoutId={`segmented-${id}`}
                transition={spring}
                className="absolute inset-0 rounded-[10px] bg-brand-600 shadow-[inset_0_1px_0_rgb(255_255_255/0.15),0_2px_6px_-1px_rgb(5_113_61/0.45)]"
                aria-hidden="true"
              />
            )}
            <span className="relative flex items-center gap-2">
              {Icon && <Icon className="size-4" />}
              {opt.label}
              {typeof opt.count === "number" && (
                <span
                  className={cn(
                    "tnum min-w-5 rounded-full px-1.5 text-center text-xs leading-5 font-bold transition-colors",
                    active ? "bg-white/20 text-white" : "bg-sunken text-ink-3"
                  )}
                >
                  {opt.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
