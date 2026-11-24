import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SignedIn, SignedOut } from "@clerk/clerk-react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { Check, Copy, LayoutDashboard, MapPin } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { MiniJourney } from "@/components/brand/Journey";
import { Logo } from "@/components/brand/Logo";
import { STATUS } from "@/lib/status";
import { CUSTOMER_CODE } from "@/lib/contact";
import { EASE_OUT } from "@/lib/motion";
import { Section } from "./Section";

const CYCLE = [STATUS.pending, STATUS.received, STATUS.transit, STATUS.available];

const POINTS = [
  "Ajoutez un colis avec son numéro de suivi, en quelques secondes.",
  "Voyez l'étape exacte : reçu à Miami, en vol, disponible.",
  "Retrouvez les frais calculés et votre adresse de Miami, prête à copier.",
];

/** Illustration built from the real interface components. */
function DashboardPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % CYCLE.length), 2200);
    return () => window.clearInterval(id);
  }, [inView]);

  const rows = [
    { tracking: "TBA309281446700", category: "Vêtements", city: "Cap-Haïtien", fee: "$32.50", status: CYCLE[step], live: true },
    { tracking: "1Z84A9W90316552", category: "Téléphone", city: "Port-au-Prince", fee: "$80.00", status: STATUS.transit },
    { tracking: "9400111899223", category: "Cosmétiques", city: "Cap-Haïtien", fee: "$19.00", status: STATUS.delivered },
  ];

  return (
    <div ref={ref} className="relative">
      <motion.div
        className="overflow-hidden rounded-2xl bg-surface shadow-xl ring-1 ring-line"
        initial={{ opacity: 0, y: 30, rotate: -1 }}
        whileInView={{ opacity: 1, y: 0, rotate: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.9, ease: EASE_OUT }}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <Logo className="h-6" />
          <span className="rounded-full bg-sunken px-2.5 py-1 text-[11.5px] font-semibold text-ink-3">Aperçu</span>
        </div>
        <div className="px-5 pt-5">
          <p className="text-[20px] font-extrabold tracking-[-0.03em] text-ink">Bonjour Marie</p>
          <p className="text-[13.5px] text-ink-3">2 colis en route, 1 livré.</p>
          <div className="mt-4 flex gap-1 rounded-[11px] bg-surface p-1 ring-1 ring-line" aria-hidden="true">
            {["Tous 3", "En transit 1", "Livrés 1"].map((t, i) => (
              <span
                key={t}
                className={`rounded-[8px] px-2.5 py-1.5 text-[12px] font-semibold ${i === 0 ? "bg-brand-600 text-white" : "text-ink-3"}`}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
        <ul className="mt-4 divide-y divide-line border-t border-line">
          {rows.map((r) => (
            <li key={r.tracking} className={`flex items-center gap-3 px-5 py-3.5 ${r.live ? "bg-spark-50/50" : ""}`}>
              <div className="min-w-0 flex-1">
                <p className="code-zero truncate font-mono text-[13px] font-medium text-ink">{r.tracking}</p>
                <p className="flex items-center gap-1 text-[12px] text-ink-3">
                  <MapPin className="size-3" aria-hidden="true" />
                  {r.city}, {r.category}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={r.status}
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.96 }}
                    transition={{ duration: 0.25 }}
                  >
                    <StatusBadge status={r.status} size="sm" />
                  </motion.span>
                </AnimatePresence>
                <MiniJourney status={r.status} className="[&>span]:transition-colors [&>span]:duration-500" />
              </div>
              <p className="tnum hidden w-16 text-right text-[13.5px] font-semibold text-ink sm:block">{r.fee}</p>
            </li>
          ))}
        </ul>
      </motion.div>

      {/* Floating address peek */}
      <motion.div
        className="absolute -bottom-8 -left-4 hidden w-[260px] rounded-xl bg-surface p-4 shadow-lg ring-1 ring-line sm:block lg:-left-10"
        initial={{ opacity: 0, y: 20, x: -10 }}
        whileInView={{ opacity: 1, y: 0, x: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.5 }}
        aria-hidden="true"
      >
        <p className="text-[12px] font-semibold text-ink-3">Votre adresse à Miami</p>
        <p className="mt-1 text-[13.5px] font-semibold text-ink">
          Marie <span className="rounded bg-spark-100 px-1 font-mono text-[12px] text-spark-800">{CUSTOMER_CODE}</span>
        </p>
        <p className="text-[13px] text-ink-2">8298 Northwest 68th Street</p>
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-brand-600 px-3 py-2 text-[12.5px] font-semibold text-white">
          <Check className="size-3.5" />
          Adresse copiée
          <Copy className="ml-auto size-3.5 opacity-60" />
        </div>
      </motion.div>
    </div>
  );
}

export default function ClientSpace() {
  return (
    <Section
      id="espace"
      tone="spark"
      edges={{ top: "paper", bottom: "surface" }}
      icon={LayoutDashboard}
      label="Votre espace"
      title="Tous vos colis, au même endroit."
      lead="Votre espace client suit chaque colis de Miami jusqu'au point de retrait."
    >
      <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <ul className="space-y-4">
            {POINTS.map((p, i) => (
              <motion.li
                key={p}
                className="flex gap-3.5"
                initial={{ opacity: 0, x: -14 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.1 * i }}
              >
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
                  <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                </span>
                <span className="text-[16.5px] leading-relaxed text-ink-2">{p}</span>
              </motion.li>
            ))}
          </ul>
          <div className="mt-9 flex flex-wrap gap-3">
            <SignedOut>
              <Button asChild size="lg">
                <Link to="/inscription">Créer mon espace gratuit</Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link to="/connexion">J'ai déjà un compte</Link>
              </Button>
            </SignedOut>
            <SignedIn>
              <Button asChild size="lg">
                <Link to="/dashboard">Ouvrir mon espace</Link>
              </Button>
            </SignedIn>
          </div>
        </div>
        <div className="pb-6 lg:col-span-7 lg:pb-0">
          <DashboardPreview />
        </div>
      </div>
    </Section>
  );
}
