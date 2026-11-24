import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Minus, Plus } from "lucide-react";
import { useSettings } from "@/contexts/SettingsContext";
import { NativeSelect } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { CountUp } from "@/components/ui/reveal";
import { money, number as fmtNumber, rate as fmtRate } from "@/lib/format";
import { cn } from "@/lib/utils";

type Destination = "cap-haitien" | "port-au-prince";

/**
 * Cost estimate, presented as a receipt.
 * Same rule as before: service fee + (fixed price OR weight × rate).
 */
export default function PricingCalculator({ className }: { className?: string }) {
  const [weightInput, setWeightInput] = useState("1");
  const [itemType, setItemType] = useState("standard");
  const [destination, setDestination] = useState<Destination>("cap-haitien");

  const { shippingRates, specialItems, isLoading: loading, getRate } = useSettings();

  const weight = Math.max(0, parseFloat(weightInput.replace(",", ".")) || 0);
  const serviceFee = shippingRates.serviceFee;
  const perLbsRate = getRate(destination);
  const isSpecialItem = itemType !== "standard";
  const selectedSpecialItem = specialItems.items.find((item) => item.id === itemType);
  const specialFee = isSpecialItem && selectedSpecialItem ? selectedSpecialItem.price : 0;
  const weightCost = isSpecialItem ? 0 : weight * perLbsRate;
  const totalCost = serviceFee + weightCost + specialFee;

  const step = (delta: number) => {
    const next = Math.max(0, Math.round((weight + delta) * 10) / 10);
    setWeightInput(String(next));
  };

  return (
    <div id="calculator" className={cn("scroll-mt-24", className)}>
      <div className="corner-p-sm relative overflow-hidden bg-surface shadow-lg ring-1 ring-line">
        <div className="h-1.5 bg-[repeating-linear-gradient(135deg,var(--color-brand-600)_0_14px,var(--color-spark-500)_14px_28px)]" aria-hidden="true" />
        <div className="space-y-5 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-[19px] font-extrabold tracking-[-0.02em]">Estimer mes frais</h3>
              <p className="mt-1 text-[14px] text-ink-3">Le poids exact est mesuré à Miami, à la réception.</p>
            </div>
            <span className="shrink-0 rounded-full bg-spark-100 px-2.5 py-1 text-[12px] font-bold text-spark-800">Gratuit</span>
          </div>

          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold text-ink">Destination</legend>
            <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Destination">
              {(
                [
                  { value: "cap-haitien", code: "CAP", city: "Cap-Haïtien", r: shippingRates.rateCapHaitien },
                  { value: "port-au-prince", code: "PAP", city: "Port-au-Prince", r: shippingRates.ratePortAuPrince },
                ] as const
              ).map((d) => {
                const active = destination === d.value;
                return (
                  <button
                    key={d.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setDestination(d.value)}
                    className={cn(
                      "relative flex flex-col items-start rounded-xl px-3.5 pt-3 pb-3 text-left ring-inset transition-[background-color,box-shadow,transform] duration-200 active:scale-[0.98]",
                      active
                        ? "bg-brand-50 ring-2 ring-brand-600 shadow-[0_6px_16px_-8px_rgb(5_113_61/0.5)]"
                        : "bg-surface ring-1 ring-line-strong hover:bg-sunken/60 hover:ring-ink-4/50"
                    )}
                  >
                    <span
                      className={cn(
                        "text-[22px] leading-none font-black tracking-[-0.04em] transition-colors",
                        active ? "text-brand-700" : "text-ink-4"
                      )}
                    >
                      {d.code}
                    </span>
                    <span className={cn("mt-1.5 text-[14px] font-semibold", active ? "text-ink" : "text-ink-2")}>{d.city}</span>
                    <span className="tnum text-[12.5px] text-ink-3">{fmtRate(d.r)} / lb</span>
                    <span
                      className={cn(
                        "absolute top-2.5 right-2.5 flex size-5 items-center justify-center rounded-full transition-all duration-200",
                        active ? "scale-100 bg-brand-600 text-white" : "scale-90 bg-transparent ring-1 ring-line-strong"
                      )}
                      aria-hidden="true"
                    >
                      {active && <Check className="size-3" strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <Field label="Type d'objet" htmlFor="calc-type">
            <NativeSelect id="calc-type" value={itemType} onChange={(e) => setItemType(e.target.value)} disabled={loading}>
              <option value="standard">Colis standard (au poids)</option>
              {specialItems.items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                  {item.price > 0 ? ` (prix fixe ${fmtRate(item.price)})` : ""}
                </option>
              ))}
            </NativeSelect>
          </Field>

          <AnimatePresence initial={false} mode="wait">
            {!isSpecialItem ? (
              <motion.div
                key="weight"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <Field label="Poids estimé" htmlFor="calc-weight">
                  <div className="flex items-stretch gap-2">
                    <button
                      type="button"
                      onClick={() => step(-1)}
                      className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-surface text-ink ring-1 ring-line-strong ring-inset hover:bg-sunken"
                      aria-label="Retirer une livre"
                    >
                      <Minus className="size-4" />
                    </button>
                    <div className="relative flex-1">
                      <input
                        id="calc-weight"
                        inputMode="decimal"
                        value={weightInput}
                        onChange={(e) => setWeightInput(e.target.value.replace(/[^\d.,]/g, ""))}
                        className="tnum h-11 w-full rounded-[10px] bg-surface pr-12 pl-3.5 text-center text-base font-semibold text-ink ring-1 ring-line-strong ring-inset outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                      />
                      <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-ink-3">
                        lbs
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => step(1)}
                      className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-surface text-ink ring-1 ring-line-strong ring-inset hover:bg-sunken"
                      aria-label="Ajouter une livre"
                    >
                      <Plus className="size-4" />
                    </button>
                  </div>
                </Field>
              </motion.div>
            ) : (
              <motion.p
                key="fixed"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden rounded-xl bg-brand-50 px-4 py-3 text-[14px] text-brand-800 ring-1 ring-brand-200 ring-inset"
              >
                Prix fixe : le poids n'entre pas dans le calcul.
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* tear line */}
        <div className="relative h-0" aria-hidden="true">
          <span className="absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full bg-paper ring-1 ring-line [clip-path:inset(0_0_0_50%)]" />
          <span className="absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full bg-paper ring-1 ring-line [clip-path:inset(0_50%_0_0)]" />
          <div className="mx-5 border-t-2 border-dashed border-line-strong sm:mx-6" />
        </div>

        <dl className="space-y-3 p-5 text-[14.5px] sm:p-6" aria-live="polite">
          {!isSpecialItem ? (
            <div className="flex justify-between gap-4">
              <dt className="text-ink-3">
                Transport <span className="tnum">({fmtNumber(weight)} lbs × {fmtRate(perLbsRate)})</span>
              </dt>
              <dd className="tnum font-semibold text-ink">{money(weightCost)}</dd>
            </div>
          ) : (
            <div className="flex justify-between gap-4">
              <dt className="text-ink-3">{selectedSpecialItem?.name ?? "Prix fixe"}</dt>
              <dd className="tnum font-semibold text-ink">{money(specialFee)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-4">
            <dt className="text-ink-3">Frais de service</dt>
            <dd className="tnum font-semibold text-ink">{money(serviceFee)}</dd>
          </div>
          <div className="flex items-end justify-between gap-4 border-t border-line pt-4">
            <dt className="pb-1 font-semibold text-ink">Total estimé</dt>
            <dd className="tnum text-[36px] leading-none font-extrabold tracking-[-0.035em] text-brand-700">
              <CountUp value={totalCost} format={money} duration={0.5} />
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
