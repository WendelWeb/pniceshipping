import { Check, Copy } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useCopy } from "@/lib/hooks";
import { CUSTOMER_CODE, WAREHOUSE } from "@/lib/contact";
import { EASE_OUT } from "@/lib/motion";
import { Barcode } from "./Barcode";
import { Logo } from "./Logo";

interface AddressLabelProps {
  /** When known (signed-in customer), the label shows the exact names to type. */
  firstName?: string | null;
  lastName?: string | null;
  variant?: "hero" | "compact";
  className?: string;
  /** Orchestrated entrance (home hero only). */
  animated?: boolean;
}

function Code() {
  return (
    <mark className="code-zero rounded-[5px] bg-spark-100 px-1.5 py-0.5 font-mono text-[0.92em] font-semibold text-spark-800 ring-1 ring-spark-200 ring-inset">
      {CUSTOMER_CODE}
    </mark>
  );
}

/**
 * The address customers type at checkout on US shops. It is the most useful
 * object of the whole product, so it is built like a real shipping label:
 * routing code, heavy rules, every line copyable, a scannable barcode.
 */
export function AddressLabel({ firstName, lastName, variant = "hero", className, animated = false }: AddressLabelProps) {
  const { copied, copy } = useCopy(1800);
  const compact = variant === "compact";
  const hasName = Boolean(firstName || lastName);
  const first = firstName?.trim() || "";
  const last = lastName?.trim() || "";

  const rows: { id: string; label: string; display: React.ReactNode; copyValue?: string }[] = [
    {
      id: "first",
      label: "Prénom",
      display: (
        <>
          {first ? <span>{first}</span> : <span className="font-normal text-ink-3 italic">Votre prénom</span>} <Code />
        </>
      ),
      copyValue: first ? `${first} ${CUSTOMER_CODE}` : CUSTOMER_CODE,
    },
    {
      id: "last",
      label: "Nom",
      display: last ? <span>{last}</span> : <span className="font-normal text-ink-3 italic">Votre nom</span>,
      copyValue: last || undefined,
    },
    { id: "street", label: "Adresse", display: WAREHOUSE.street, copyValue: WAREHOUSE.street },
    { id: "line2", label: "App. / Suite", display: <Code />, copyValue: CUSTOMER_CODE },
    { id: "city", label: "Ville", display: WAREHOUSE.city, copyValue: WAREHOUSE.city },
    {
      id: "state",
      label: "État",
      display: (
        <>
          {WAREHOUSE.state} <span className="font-normal text-ink-3">({WAREHOUSE.stateCode})</span>
        </>
      ),
      copyValue: WAREHOUSE.state,
    },
    { id: "zip", label: "Code postal", display: <span className="tnum">{WAREHOUSE.zip}</span>, copyValue: WAREHOUSE.zip },
  ];

  const fullAddress = [
    `${first || "[Votre prénom]"} ${CUSTOMER_CODE} ${last || "[Votre nom]"}`,
    WAREHOUSE.street,
    CUSTOMER_CODE,
    `${WAREHOUSE.city}, ${WAREHOUSE.stateCode} ${WAREHOUSE.zip}`,
    WAREHOUSE.countryForForms,
  ].join("\n");

  return (
    <motion.figure
      className={cn(
        "relative overflow-hidden bg-surface text-ink ring-1 ring-line",
        compact ? "corner-p-sm shadow-sm" : "corner-p shadow-xl",
        className
      )}
      initial={animated ? { opacity: 0, y: 36, rotate: 1.2 } : false}
      whileInView={{ opacity: 1, y: 0, rotate: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.9, ease: EASE_OUT, delay: animated ? 0.1 : 0 }}
      aria-label="Adresse de livraison à utiliser sur vos sites d'achat"
    >
      {/* Header: brand + routing code */}
      <div className={cn("flex items-start justify-between gap-4", compact ? "px-4 pt-4 pb-3" : "px-5 pt-5 pb-4 sm:px-7 sm:pt-6")}>
        <div className="flex min-w-0 items-center gap-3">
          <Logo variant="mark" className={compact ? "h-8" : "h-10"} />
          <div className="min-w-0">
            <p className={cn("leading-tight font-bold tracking-[-0.015em]", compact ? "text-[15px]" : "text-base")}>
              Votre adresse à Miami
            </p>
            <p className="text-[13px] text-ink-3">À recopier sur vos sites d'achat</p>
          </div>
        </div>
        {!compact && (
          <div className="text-right leading-none" aria-hidden="true">
            <span className="block text-[42px] font-black tracking-[-0.05em] sm:text-[52px]">MIA</span>
          </div>
        )}
      </div>

      <div className={cn("bg-ink", compact ? "mx-4 h-[2px]" : "mx-5 h-[3px] sm:mx-7")} aria-hidden="true" />

      {/* Address lines */}
      <dl className={cn(compact ? "px-4 py-1.5" : "px-5 py-2 sm:px-7")}>
        {rows.map((row) => {
          const isCopied = copied === row.id;
          return (
            <div
              key={row.id}
              className={cn(
                "group flex items-center gap-3 border-b border-dashed border-line last:border-0",
                compact ? "py-2" : "py-2.5"
              )}
            >
              <dt className={cn("shrink-0 text-ink-3", compact ? "w-[86px] text-[12.5px]" : "w-[104px] text-[13px] sm:w-[112px]")}>
                {row.label}
              </dt>
              <dd className={cn("min-w-0 flex-1 font-semibold", compact ? "text-[14px]" : "text-[15px]")}>{row.display}</dd>
              {row.copyValue ? (
                <button
                  type="button"
                  onClick={() => void copy(row.copyValue!, row.id)}
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-4 transition-colors hover:bg-brand-50 hover:text-brand-700",
                    isCopied && "text-brand-600"
                  )}
                  aria-label={isCopied ? `${row.label} copié` : `Copier : ${row.copyValue}`}
                >
                  {isCopied ? <Check className="size-4" /> : <Copy className="size-4" />}
                </button>
              ) : (
                <span className="size-8 shrink-0" aria-hidden="true" />
              )}
            </div>
          );
        })}
      </dl>

      {/* Barcode strip */}
      {!compact && (
        <div className="border-t border-line bg-paper/70 px-5 pt-4 pb-3 sm:px-7">
          <div className="px-3">
            <Barcode value={CUSTOMER_CODE} print={animated} delay={0.7} />
          </div>
          <p className="code-zero mt-1.5 text-center font-mono text-[13px] tracking-[0.32em] text-ink-2">{CUSTOMER_CODE}</p>
        </div>
      )}

      {/* Copy all */}
      <div className={cn("border-t border-line", compact ? "p-3" : "p-4 sm:px-7")}>
        <button
          type="button"
          onClick={() => void copy(fullAddress, "all")}
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-[10px] font-semibold transition-colors",
            compact ? "h-10 text-sm" : "h-11 text-[15px]",
            copied === "all"
              ? "bg-brand-600 text-white"
              : "bg-ink text-white hover:bg-night"
          )}
        >
          {copied === "all" ? <Check className="size-[18px]" /> : <Copy className="size-[18px]" />}
          {copied === "all" ? "Adresse copiée" : "Copier l'adresse complète"}
        </button>
        {!hasName && !compact && (
          <p className="mt-2.5 text-center text-[12.5px] text-ink-3">
            Remplacez « Votre prénom » et « Votre nom » par les vôtres.
          </p>
        )}
      </div>
      <span className="sr-only" aria-live="polite">
        {copied ? "Copié dans le presse-papiers" : ""}
      </span>
    </motion.figure>
  );
}
