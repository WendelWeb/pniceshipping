import { MessageCircle } from "lucide-react";
import { motion } from "framer-motion";
import { useSettings } from "@/contexts/SettingsContext";
import PricingCalculator from "@/components/PricingCalculator";
import { WhatsAppIcon } from "@/components/brand/Logo";
import { Skeleton } from "@/components/ui/feedback";
import { CountUp, RevealGroup, RevealItem } from "@/components/ui/reveal";
import { CONTACT, whatsappLink } from "@/lib/contact";
import { money, rate } from "@/lib/format";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { FixedPrices } from "./FixedPrices";

const PRICING_MESSAGE =
  "Bonjour, je souhaite obtenir plus d'informations sur vos services de livraison. Pouvez-vous m'aider ?";

/** Price formula, shown with a live example: weight × rate + fee = total. */
function Formula() {
  const { shippingRates } = useSettings();
  const example = 3;
  const parts = [
    { value: `${example} lbs`, label: "poids pesé à Miami", tone: "bg-surface text-ink ring-line" },
    { op: "×" },
    { value: rate(shippingRates.rateCapHaitien), label: "tarif Cap-Haïtien", tone: "bg-brand-50 text-brand-800 ring-brand-200" },
    { op: "+" },
    { value: rate(shippingRates.serviceFee), label: "frais de service", tone: "bg-spark-50 text-spark-800 ring-spark-200" },
    { op: "=" },
    {
      value: money(example * shippingRates.rateCapHaitien + shippingRates.serviceFee),
      label: "à payer au retrait",
      tone: "bg-night text-white ring-night",
    },
  ];
  return (
    <div className="rounded-2xl bg-sunken/60 p-4 ring-1 ring-line sm:p-5">
      <p className="text-[13.5px] font-semibold text-ink-2">Comment le prix est calculé, par exemple pour 3 livres :</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {parts.map((p, i) =>
          "op" in p ? (
            <span key={i} className="text-[20px] font-bold text-ink-4" aria-hidden="true">
              {p.op}
            </span>
          ) : (
            <motion.span
              key={i}
              className={cn("flex flex-col rounded-xl px-3.5 py-2 ring-1 ring-inset", p.tone)}
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.8 }}
              transition={{ duration: 0.45, ease: EASE_OUT, delay: i * 0.06 }}
            >
              <span className="tnum text-[17px] leading-tight font-extrabold tracking-[-0.02em]">{p.value}</span>
              <span className="text-[11.5px] leading-tight opacity-75">{p.label}</span>
            </motion.span>
          )
        )}
      </div>
    </div>
  );
}

/** Rates (from the admin settings), the estimator, then the fixed-price counter. */
export function PricingContent() {
  const { shippingRates, isLoading } = useSettings();

  const destinations = [
    { code: "CAP", city: "Cap-Haïtien", value: shippingRates.rateCapHaitien },
    { code: "PAP", city: "Port-au-Prince", value: shippingRates.ratePortAuPrince },
  ];

  return (
    <div className="space-y-10 lg:space-y-14">
      <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-4 lg:col-span-7">
          <RevealGroup className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {destinations.map((d, i) => (
              <RevealItem
                key={d.code}
                className={cn(
                  "group relative overflow-hidden rounded-2xl p-5 ring-1 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-6",
                  i === 0 ? "bg-surface ring-line" : "bg-night text-white ring-night"
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none absolute -right-3 -bottom-7 text-[92px] leading-none font-black tracking-[-0.06em] select-none",
                    i === 0 ? "text-sunken" : "text-white/[0.06]"
                  )}
                  aria-hidden="true"
                >
                  {d.code}
                </span>
                <div className="relative flex items-center justify-between">
                  <p className={cn("text-[15px] font-semibold", i === 0 ? "text-ink" : "text-white")}>{d.city}</p>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[12px] font-bold",
                      i === 0 ? "bg-brand-50 text-brand-700" : "bg-spark-500 text-night"
                    )}
                  >
                    {d.code}
                  </span>
                </div>
                <p className="relative mt-6 flex items-baseline gap-1.5">
                  {isLoading ? (
                    <Skeleton className="h-11 w-28" />
                  ) : (
                    <CountUp
                      value={d.value}
                      format={(n) => rate(Math.round(n * 100) / 100)}
                      className={cn(
                        "tnum text-[48px] leading-none font-extrabold tracking-[-0.045em]",
                        i === 0 ? "text-ink" : "text-white"
                      )}
                    />
                  )}
                  <span className={cn("text-[15px] font-medium", i === 0 ? "text-ink-3" : "text-white/70")}>par livre</span>
                </p>
              </RevealItem>
            ))}
          </RevealGroup>
          <p className="flex flex-wrap items-baseline gap-x-2 rounded-xl bg-surface px-4 py-3 text-[14.5px] text-ink-2 ring-1 ring-line">
            <span className="font-semibold text-ink">+ {rate(shippingRates.serviceFee)} de frais de service.</span>
            <span className="text-ink-3">Un seul frais quand vous retirez plusieurs colis ensemble.</span>
          </p>
          <Formula />
        </div>

        <div className="lg:sticky lg:top-24 lg:col-span-5">
          <PricingCalculator />
          <a
            href={whatsappLink(CONTACT.whatsapp.support.number, PRICING_MESSAGE)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex items-center gap-3 rounded-xl px-4 py-3.5 text-[14.5px] text-ink-2 ring-1 ring-line transition-colors hover:bg-surface"
          >
            <WhatsAppIcon className="text-brand-600" />
            <span className="flex-1">Une question sur un tarif ? Écrivez-nous.</span>
            <MessageCircle className="size-4 text-ink-4" aria-hidden="true" />
          </a>
        </div>
      </div>

      <FixedPrices />
    </div>
  );
}
