import { motion } from "framer-motion";
import { MonitorSmartphone, PackageCheck, PackagePlus, Plane, Route, ShoppingCart, type LucideIcon } from "lucide-react";
import { CUSTOMER_CODE } from "@/lib/contact";
import { EASE_OUT } from "@/lib/motion";
import { Section } from "./Section";

const STEPS: { title: string; text: React.ReactNode; icon: LucideIcon }[] = [
  {
    title: "Créez votre compte",
    text: "C'est gratuit. Votre espace affiche vos colis, leur étape et les frais.",
    icon: MonitorSmartphone,
  },
  {
    title: "Commandez avec l'adresse de Miami",
    text: (
      <>
        Sur n'importe quel site, partout dans le monde, indiquez notre adresse de Miami avec le code{" "}
        <span className="code-zero rounded bg-spark-500/20 px-1 font-mono text-[0.92em] font-semibold text-spark-300">
          {CUSTOMER_CODE}
        </span>
        .
      </>
    ),
    icon: ShoppingCart,
  },
  {
    title: "Ajoutez le numéro de suivi",
    text: "Indiquez-le dans votre espace : nous reconnaîtrons votre colis dès son arrivée.",
    icon: PackagePlus,
  },
  {
    title: "Nous le recevons et l'envoyons",
    text: "Pesé à Miami, il part vers l'aéroport le soir même ou le lendemain.",
    icon: Plane,
  },
  {
    title: "Vous le récupérez en Haïti",
    text: "En 3 à 5 jours, au point de retrait choisi à Cap-Haïtien ou Port-au-Prince.",
    icon: PackageCheck,
  },
];

export default function HowItWorks() {
  return (
    <Section
      id="fonctionnement"
      tone="night"
      edges={{ top: "surface", bottom: "surface" }}
      icon={Route}
      label="Fonctionnement"
      title="Comment ça marche"
      lead="Cinq étapes, de votre panier en ligne jusqu'au point de retrait."
    >
      <ol className="relative grid gap-0 lg:grid-cols-5 lg:gap-5">
        {/* route line + plane (desktop) */}
        <div className="pointer-events-none absolute top-[27px] right-[10%] left-[10%] hidden lg:block" aria-hidden="true">
          <div className="h-[2px] w-full bg-[repeating-linear-gradient(90deg,rgb(255_255_255/0.22)_0_6px,transparent_6px_14px)]" />
          <motion.div
            className="absolute top-0 left-0 h-[2px] origin-left bg-spark-500"
            style={{ width: "100%" }}
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 2.2, ease: EASE_OUT, delay: 0.3 }}
          />
          <motion.span
            className="absolute -top-[11px] flex size-6 items-center justify-center rounded-full bg-spark-500 text-night shadow-[0_0_0_5px_rgb(225_118_46/0.2)]"
            initial={{ left: "0%" }}
            whileInView={{ left: "100%" }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 2.2, ease: EASE_OUT, delay: 0.3 }}
            style={{ marginLeft: -12 }}
          >
            <Plane className="size-3.5 rotate-45" />
          </motion.span>
        </div>

        {STEPS.map((step, i) => {
          const Icon = step.icon;
          return (
            <motion.li
              key={step.title}
              className="relative flex gap-4 pb-9 last:pb-0 lg:flex-col lg:gap-6 lg:pb-0"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.12 * i }}
            >
              {/* vertical connector (phones, tablets) */}
              {i < STEPS.length - 1 && (
                <span
                  className="absolute top-14 bottom-1 left-[27px] w-[2px] bg-[repeating-linear-gradient(to_bottom,rgb(225_118_46/0.7)_0_6px,transparent_6px_12px)] lg:hidden"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10 flex size-14 shrink-0 items-center justify-center rounded-2xl bg-night-2 ring-1 ring-white/12">
                <Icon className="size-6 text-white" aria-hidden="true" />
                <span className="tnum absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-spark-500 text-[12px] font-extrabold text-night ring-4 ring-night">
                  {i + 1}
                </span>
              </span>
              <div className="pt-1 lg:pt-0">
                <h3 className="text-[17.5px] leading-snug font-bold tracking-[-0.015em] text-white">{step.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-white/70">{step.text}</p>
              </div>
            </motion.li>
          );
        })}
      </ol>
    </Section>
  );
}
