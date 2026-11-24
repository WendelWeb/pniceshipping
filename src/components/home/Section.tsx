import * as React from "react";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { EASE_OUT } from "@/lib/motion";

export type SectionTone = "paper" | "surface" | "night" | "spark" | "brand";

const TONES: Record<SectionTone, { bg: string; color: string }> = {
  paper: { bg: "bg-paper", color: "var(--color-paper)" },
  surface: { bg: "bg-surface", color: "var(--color-surface)" },
  night: { bg: "bg-night text-white", color: "var(--color-night)" },
  spark: { bg: "bg-spark-50", color: "var(--color-spark-50)" },
  brand: { bg: "bg-brand-700 text-white", color: "var(--color-brand-700)" },
};

const DARK: SectionTone[] = ["night", "brand"];

/**
 * Stamp-like perforation: half-circle "bites" in the neighbouring colour,
 * so the eye reads the edge as a cut between two pieces of paper.
 */
export function Perforation({ side, color }: { side: "top" | "bottom"; color: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-x-0 z-[1] h-3", side === "top" ? "top-0" : "bottom-0")}
      style={{
        backgroundImage: `radial-gradient(circle at 12px ${side === "top" ? "0" : "100%"}, ${color} 7px, transparent 7.5px)`,
        backgroundSize: "24px 12px",
        backgroundRepeat: "repeat-x",
      }}
    />
  );
}

/** The section marker: the logo's P-shape tile with the section icon, and an orange cut line. */
export function SectionMarker({ icon: Icon, dark, label }: { icon: LucideIcon; dark?: boolean; label?: string }) {
  return (
    <div className="mb-6 flex items-center gap-3">
      <motion.span
        className={cn(
          "corner-p-sm flex size-11 items-center justify-center shadow-sm",
          dark ? "bg-spark-500 text-night" : "bg-brand-600 text-white"
        )}
        initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
        whileInView={{ scale: 1, opacity: 1, rotate: 0 }}
        viewport={{ once: true, amount: 0.8 }}
        transition={{ type: "spring", stiffness: 380, damping: 22 }}
      >
        <Icon className="size-5" aria-hidden="true" />
      </motion.span>
      <motion.span
        className={cn("h-[3px] origin-left rounded-full", dark ? "bg-white/25" : "bg-spark-500")}
        style={{ width: 48 }}
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 0.8 }}
        transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.15 }}
        aria-hidden="true"
      />
      {label && (
        <span className={cn("text-[14px] font-semibold", dark ? "text-white/70" : "text-ink-3")}>{label}</span>
      )}
    </div>
  );
}

interface SectionProps {
  id?: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  aside?: React.ReactNode;
  tone?: SectionTone;
  icon?: LucideIcon;
  /** Short name shown next to the marker. */
  label?: string;
  /** Colours of the neighbouring sections: draws perforated edges. */
  edges?: { top?: SectionTone; bottom?: SectionTone };
}

/** Landing section: marker, left-aligned heading, revealed on scroll. */
export function Section({ id, title, lead, children, className, aside, tone = "paper", icon, label, edges }: SectionProps) {
  const dark = DARK.includes(tone);
  return (
    <section
      id={id}
      className={cn("relative scroll-mt-16 py-20 sm:py-24 lg:py-32", TONES[tone].bg, className)}
    >
      {edges?.top && <Perforation side="top" color={TONES[edges.top].color} />}
      {edges?.bottom && <Perforation side="bottom" color={TONES[edges.bottom].color} />}
      <div className="shell relative">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            {icon && <SectionMarker icon={icon} dark={dark} label={label} />}
            <motion.h2
              className={cn("text-title", dark && "text-white")}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.7, ease: EASE_OUT }}
            >
              {title}
            </motion.h2>
            {lead && (
              <motion.p
                className={cn("text-lead mt-4", dark ? "text-white/75" : "text-ink-3")}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.08 }}
              >
                {lead}
              </motion.p>
            )}
          </div>
          {aside && <div className="shrink-0">{aside}</div>}
        </div>
        <div className="mt-10 sm:mt-12 lg:mt-16">{children}</div>
      </div>
    </section>
  );
}
