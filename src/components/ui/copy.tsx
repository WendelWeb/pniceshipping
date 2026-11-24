import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCopy } from "@/lib/hooks";

interface CopyButtonProps {
  value: string;
  label?: string;
  className?: string;
  size?: "sm" | "md";
}

/** Icon button that copies a value and confirms with a check mark. */
export function CopyButton({ value, label = "Copier", className, size = "md" }: CopyButtonProps) {
  const { copied, copy } = useCopy();
  const done = copied === value;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        void copy(value);
      }}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-ink/[0.06] hover:text-ink",
        size === "sm" ? "size-7" : "size-9",
        done && "text-brand-600 hover:text-brand-600",
        className
      )}
      aria-label={done ? "Copié" : `${label} : ${value}`}
      title={done ? "Copié" : label}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={done ? "done" : "idle"}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.6 }}
          transition={{ duration: 0.15 }}
          className="flex"
        >
          {done ? <Check className={size === "sm" ? "size-3.5" : "size-4"} /> : <Copy className={size === "sm" ? "size-3.5" : "size-4"} />}
        </motion.span>
      </AnimatePresence>
      <span className="sr-only" aria-live="polite">
        {done ? "Copié dans le presse-papiers" : ""}
      </span>
    </button>
  );
}

interface TrackingNumberProps {
  value: string | null | undefined;
  className?: string;
  copyable?: boolean;
  size?: "sm" | "md" | "lg";
}

/** Tracking numbers use a monospaced face with a slashed zero: O vs 0 matters. */
export function TrackingNumber({ value, className, copyable = false, size = "md" }: TrackingNumberProps) {
  const text = value || "—";
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1", className)}>
      <span
        className={cn(
          "code-zero truncate font-mono font-medium tracking-[-0.01em] text-ink",
          size === "sm" && "text-[13px]",
          size === "md" && "text-[14px]",
          size === "lg" && "text-lg sm:text-xl"
        )}
        title={text}
      >
        {text}
      </span>
      {copyable && value && <CopyButton value={value} label="Copier le numéro" size="sm" />}
    </span>
  );
}
