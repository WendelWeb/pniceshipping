import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SignedIn, SignedOut, useUser } from "@clerk/clerk-react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Clock3, Copy, MapPin, PackageSearch, Plane, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Photo } from "@/components/brand/Photo";
import { useSettings } from "@/contexts/SettingsContext";
import { useCopy } from "@/lib/hooks";
import { CUSTOMER_CODE, WAREHOUSE } from "@/lib/contact";
import { rate } from "@/lib/format";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { TrackingResult } from "./TrackingResult";
import { useParcelTracking } from "./useParcelTracking";

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.75, ease: EASE_OUT, delay },
});

/** Compact, copyable version of the Miami address, floating over the photo. */
function AddressPeek({ firstName, lastName, className }: { firstName?: string | null; lastName?: string | null; className?: string }) {
  const { copied, copy } = useCopy(1800);
  const first = firstName?.trim();
  const full = [
    `${first || "[Votre prénom]"} ${CUSTOMER_CODE} ${lastName?.trim() || "[Votre nom]"}`,
    WAREHOUSE.street,
    CUSTOMER_CODE,
    `${WAREHOUSE.city}, ${WAREHOUSE.stateCode} ${WAREHOUSE.zip}`,
    WAREHOUSE.countryForForms,
  ].join("\n");
  return (
    <div className={cn("w-[272px] rounded-2xl bg-surface p-4 shadow-xl ring-1 ring-line", className)}>
      <div className="flex items-center justify-between">
        <p className="text-[12.5px] font-semibold text-ink-3">Votre adresse à Miami</p>
        <span className="text-[13px] font-black tracking-[-0.04em] text-ink">MIA</span>
      </div>
      <p className="mt-2 text-[14px] leading-snug font-semibold text-ink">
        {first || "Votre prénom"}{" "}
        <span className="code-zero rounded bg-spark-100 px-1 font-mono text-[12.5px] text-spark-800">{CUSTOMER_CODE}</span>
      </p>
      <p className="text-[13.5px] leading-snug text-ink-2">{WAREHOUSE.street}</p>
      <p className="text-[13.5px] leading-snug text-ink-2">
        {WAREHOUSE.city}, {WAREHOUSE.stateCode} {WAREHOUSE.zip}
      </p>
      <button
        type="button"
        onClick={() => void copy(full, "peek")}
        className={cn(
          "mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-[10px] text-[13px] font-semibold transition-colors",
          copied ? "bg-brand-600 text-white" : "bg-ink text-white hover:bg-night"
        )}
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copied ? "Adresse copiée" : "Copier l'adresse"}
      </button>
    </div>
  );
}

export default function Hero() {
  const { user } = useUser();
  const { shippingRates } = useSettings();
  const { state, track, reset } = useParcelTracking();
  const [number, setNumber] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const loading = state.status === "loading";
  const minRate = Math.min(shippingRates.rateCapHaitien, shippingRates.ratePortAuPrince);

  const facts = [
    { icon: Plane, title: "Départ dès le soir même", text: "Ou le lendemain soir, vers l'aéroport de Miami", tone: "text-spark-600" },
    { icon: Clock3, title: "3 à 5 jours", text: "Entre la réception à Miami et la disponibilité en Haïti", tone: "text-brand-600" },
    { icon: Scale, title: `Dès ${rate(minRate)} la livre`, text: `Plus ${rate(shippingRates.serviceFee)} de frais de service`, tone: "text-harbor-600" },
    { icon: MapPin, title: "3 points de retrait", text: "Deux à Cap-Haïtien, un à Port-au-Prince", tone: "text-brand-600" },
  ];

  return (
    <section className="relative overflow-hidden">
      {/* soft brand wash behind the photo, desktop only */}
      <div
        className="pointer-events-none absolute top-0 right-0 hidden h-[78%] w-[42%] bg-[radial-gradient(ellipse_at_70%_30%,var(--color-brand-50)_0%,transparent_65%)] lg:block"
        aria-hidden="true"
      />
      <div className="shell relative grid items-center gap-14 pt-8 pb-16 sm:pt-12 lg:grid-cols-12 lg:gap-10 lg:pt-14 lg:pb-24 xl:gap-16">
        <div className="lg:col-span-7">
          <motion.div {...rise(0)} className="mb-6 inline-flex items-center gap-2 rounded-full bg-surface py-1.5 pr-3.5 pl-1.5 shadow-xs ring-1 ring-line">
            <span className="flex h-6 items-center gap-1 rounded-full bg-night px-2.5 text-[12px] font-bold tracking-[0.02em] text-white">
              MIA <Plane className="size-3 rotate-45 text-spark-400" /> CAP · PAP
            </span>
            <span className="text-[13px] font-medium text-ink-2">Miami vers Haïti, par avion</span>
          </motion.div>
          <motion.h1 className="text-display max-w-[14ch] text-ink" {...rise(0.05)}>
            Achetez partout dans le monde. <span className="text-brand-600">Récupérez en Haïti.</span>
          </motion.h1>
          <motion.p className="text-lead mt-6 max-w-[34rem] text-ink-2" {...rise(0.15)}>
            Faites livrer vos commandes en ligne à notre entrepôt de Miami. Nous les envoyons par avion jusqu'à
            Cap-Haïtien et Port-au-Prince, en général en 3 à 5 jours.
          </motion.p>

          <motion.form
            id="suivi"
            className="mt-9 max-w-[36rem] scroll-mt-28"
            onSubmit={(e) => {
              e.preventDefault();
              void track(number);
            }}
            {...rise(0.25)}
          >
            <label htmlFor="tracking-number" className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              <span className="flex size-6 items-center justify-center rounded-md bg-spark-500 text-night">
                <PackageSearch className="size-3.5" aria-hidden="true" />
              </span>
              Suivre un colis
            </label>
            <div
              className={cn(
                "mt-2.5 flex flex-col gap-2 rounded-2xl bg-surface p-2 shadow-md ring-1 ring-line transition-shadow sm:flex-row sm:items-center",
                "focus-within:shadow-lg focus-within:ring-2 focus-within:ring-brand-600"
              )}
            >
              <div className="relative flex-1">
                <PackageSearch
                  className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-4"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  id="tracking-number"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  placeholder="Numéro de suivi du vendeur"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  className="code-zero h-12 w-full rounded-xl bg-transparent pr-3 pl-11 font-mono text-base text-ink outline-none placeholder:font-sans placeholder:text-ink-4"
                  aria-describedby="tracking-hint"
                />
              </div>
              <Button type="submit" size="lg" loading={loading} loadingText="Recherche…" className="sm:px-7">
                Suivre
              </Button>
            </div>
            <p id="tracking-hint" className="mt-2.5 text-[13.5px] text-ink-3">
              Le numéro fourni par le site où vous avez commandé (Amazon, Shein, eBay…).
            </p>

            <AnimatePresence mode="wait">
              {state.status !== "idle" && state.status !== "loading" && (
                <TrackingResult
                  key={`${state.status}-${"number" in state ? state.number : ""}`}
                  state={state}
                  onClose={() => {
                    reset();
                    inputRef.current?.focus();
                  }}
                />
              )}
            </AnimatePresence>
          </motion.form>

          <motion.div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3" {...rise(0.35)}>
            <SignedOut>
              <Button asChild size="lg" variant="secondary">
                <Link to="/inscription">Créer mon compte gratuit</Link>
              </Button>
              <Link
                to="/pricing"
                className="text-[15px] font-semibold text-brand-700 underline decoration-brand-700/30 underline-offset-4 hover:decoration-brand-700"
              >
                Voir les tarifs
              </Link>
            </SignedOut>
            <SignedIn>
              <Button asChild size="lg" variant="secondary">
                <Link to="/dashboard">{user?.firstName ? `${user.firstName}, voir mes colis` : "Voir mes colis"}</Link>
              </Button>
            </SignedIn>
          </motion.div>
        </div>

        {/* Photo composition */}
        <motion.div
          className="relative mx-auto w-full max-w-[440px] pb-10 lg:col-span-5 lg:mr-0 lg:ml-auto lg:pb-0"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: EASE_OUT, delay: 0.15 }}
        >
          {/* offset colour block */}
          <motion.div
            className="corner-p absolute inset-0 translate-x-3 translate-y-3 bg-brand-600 sm:translate-x-5 sm:translate-y-5"
            initial={{ opacity: 0, x: 0, y: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.35 }}
            aria-hidden="true"
          />
          <div className="corner-p relative aspect-[4/5] overflow-hidden bg-[#8a8f98] shadow-xl ring-1 ring-ink/5">
            <Photo slot="heroAgent" priority sizes="(min-width: 1024px) 440px, 92vw" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/35 to-transparent" aria-hidden="true" />
          </div>

          {/* floating chip */}
          <motion.div
            className="absolute top-6 -left-3 flex items-center gap-2.5 rounded-2xl bg-surface py-2.5 pr-4 pl-2.5 shadow-lg ring-1 ring-line sm:-left-8"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.7 }}
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-spark-500 text-night">
              <Plane className="size-[18px] rotate-45" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[12px] font-medium text-ink-3">Après réception à Miami</span>
              <span className="block text-[14px] font-bold text-ink">Départ le soir même</span>
            </span>
          </motion.div>

          {/* floating address */}
          <motion.div
            className="absolute -bottom-2 left-1/2 -translate-x-1/2 sm:-left-10 sm:translate-x-0 lg:-bottom-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.85 }}
          >
            <AddressPeek firstName={user?.firstName} lastName={user?.lastName} />
          </motion.div>
        </motion.div>
      </div>

      {/* Facts */}
      <div className="relative border-y border-line bg-surface">
        <ul className="shell grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map(({ icon: Icon, title, text, tone }, i) => (
            <motion.li
              key={title}
              className={cn(
                "flex gap-3.5 py-5 sm:py-6 lg:px-6",
                i > 0 && "border-t border-line sm:border-t-0",
                i % 2 === 1 && "sm:border-l sm:pl-6",
                i >= 2 && "sm:border-t lg:border-t-0",
                i > 0 && "lg:border-l",
                i === 0 && "lg:pl-0",
                i === 2 && "lg:pl-6"
              )}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.8 }}
              transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.08 * i }}
            >
              <Icon className={cn("mt-0.5 size-5 shrink-0", tone)} aria-hidden="true" />
              <div>
                <p className="text-[15.5px] font-bold tracking-[-0.01em] text-ink">{title}</p>
                <p className="mt-0.5 text-[14px] leading-snug text-ink-3">{text}</p>
              </div>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
