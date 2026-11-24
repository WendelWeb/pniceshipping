import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMediaQuery, useScrollLock } from "@/lib/hooks";
import { EASE_OUT } from "@/lib/motion";

const sizes = {
  sm: "sm:max-w-[420px]",
  md: "sm:max-w-[520px]",
  lg: "sm:max-w-[680px]",
  xl: "sm:max-w-[880px]",
} as const;

const tones = {
  neutral: "bg-sunken text-ink-2 ring-line",
  brand: "bg-brand-50 text-brand-700 ring-brand-200",
  spark: "bg-spark-50 text-spark-700 ring-spark-200",
  danger: "bg-red-50 text-red-600 ring-red-200",
  warning: "bg-amber-50 text-amber-700 ring-amber-200",
} as const;

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  tone?: keyof typeof tones;
  size?: keyof typeof sizes;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  /** When false, Escape and overlay clicks don't close (e.g. while saving). */
  dismissible?: boolean;
  initialFocus?: React.RefObject<HTMLElement | null>;
  className?: string;
  /** "side": panel docked to the right on tablets and desktops (details, profiles). */
  variant?: "center" | "side";
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal. Centered on tablets and desktops, bottom sheet on phones.
 */
export function Dialog(props: DialogProps) {
  return createPortal(
    <AnimatePresence>{props.open && <DialogPanel key="dialog" {...props} />}</AnimatePresence>,
    document.body
  );
}

function DialogPanel({
  onClose,
  title,
  description,
  icon: Icon,
  tone = "neutral",
  size = "md",
  children,
  footer,
  dismissible = true,
  initialFocus,
  className,
  variant = "center",
}: DialogProps) {
  const panelRef = React.useRef<HTMLDivElement>(null);
  const isSheet = !useMediaQuery("(min-width: 640px)");
  const isSide = variant === "side" && !isSheet;
  const titleId = React.useId();
  const descId = React.useId();
  useScrollLock(true);

  const dismissRef = React.useRef({ dismissible, onClose });
  dismissRef.current = { dismissible, onClose };

  React.useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const target =
      initialFocus?.current ??
      panel?.querySelector<HTMLElement>("[data-autofocus]") ??
      panel?.querySelector<HTMLElement>(FOCUSABLE) ??
      panel;
    window.requestAnimationFrame(() => target?.focus({ preventScroll: true }));

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && dismissRef.current.dismissible) {
        e.stopPropagation();
        dismissRef.current.onClose();
      }
      if (e.key === "Tab" && panel) {
        const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
          (el) => el.offsetParent !== null
        );
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [initialFocus]);

  return (
    <div
      className={cn(
        "fixed inset-0 z-[60] flex items-end justify-center",
        isSide ? "sm:items-stretch sm:justify-end" : "sm:items-center sm:p-6"
      )}
    >
      <motion.div
        className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.2 } }}
        exit={{ opacity: 0, transition: { duration: 0.16 } }}
        onClick={() => dismissible && onClose()}
        aria-hidden="true"
      />
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          "relative flex w-full flex-col overflow-hidden bg-surface shadow-xl outline-none",
          isSide
            ? "h-full sm:max-w-[520px] sm:rounded-l-[24px] sm:ring-1 sm:ring-line"
            : cn("max-h-[92dvh] rounded-t-[22px] sm:rounded-2xl sm:ring-1 sm:ring-line", sizes[size]),
          className
        )}
        initial={isSheet ? { y: "100%" } : isSide ? { x: "100%" } : { opacity: 0, scale: 0.97, y: 8 }}
        animate={
          isSheet
            ? { y: 0, transition: { duration: 0.38, ease: EASE_OUT } }
            : isSide
              ? { x: 0, transition: { duration: 0.42, ease: EASE_OUT } }
              : { opacity: 1, scale: 1, y: 0, transition: { duration: 0.26, ease: EASE_OUT } }
        }
        exit={
          isSheet
            ? { y: "100%", transition: { duration: 0.22, ease: "easeIn" } }
            : isSide
              ? { x: "100%", transition: { duration: 0.24, ease: "easeIn" } }
              : { opacity: 0, scale: 0.98, y: 4, transition: { duration: 0.14, ease: "easeIn" } }
        }
      >
        {isSheet && <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-line-strong" aria-hidden="true" />}

        <div className="flex shrink-0 items-start gap-3.5 px-5 pt-4 pb-1 sm:px-6 sm:pt-6">
          {Icon && (
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset",
                tones[tone]
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 flex-1 pt-0.5">
            <h2 id={titleId} className="text-lg leading-snug font-bold tracking-[-0.02em] text-ink">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 text-[15px] leading-relaxed text-ink-3">
                {description}
              </p>
            )}
          </div>
          {dismissible && (
            <button
              type="button"
              onClick={onClose}
              className="-mt-1 -mr-2 flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-sunken hover:text-ink"
              aria-label="Fermer"
            >
              <X className="size-5" />
            </button>
          )}
        </div>

        {children && <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-5 sm:px-6">{children}</div>}

        {footer && (
          <div
            className={cn(
              "flex shrink-0 flex-col-reverse gap-2.5 border-t border-line bg-paper/60 px-5 py-4 sm:flex-row sm:justify-end sm:px-6",
              "pb-[max(1rem,env(safe-area-inset-bottom))]"
            )}
          >
            {footer}
          </div>
        )}
      </motion.div>
    </div>
  );
}
