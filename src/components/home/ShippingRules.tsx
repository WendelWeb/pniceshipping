import { Ban, Check, Pill, Scale, ShieldCheck, SprayCan } from "lucide-react";
import { RevealGroup, RevealItem } from "@/components/ui/reveal";
import { Section } from "./Section";

const RULES = [
  {
    icon: Scale,
    title: "40 livres maximum par colis",
    text: "Au-delà, le colis doit être divisé. Un service de répartition est disponible.",
  },
  {
    icon: Pill,
    title: "Médicaments et produits pharmaceutiques",
    text: "Accord préalable obligatoire avant l'envoi.",
  },
  {
    icon: SprayCan,
    title: "Parfums et produits aromatiques",
    text: "Expédiés une fois par semaine.",
  },
  {
    icon: Ban,
    title: "Articles non autorisés",
    text: "Tout article interdit est considéré comme une fraude et n'est pas remboursé.",
  },
];

const PRACTICES = [
  "Vérifiez le poids et le contenu avant l'envoi.",
  "Prévenez-nous avant d'envoyer un article de valeur.",
  "Ajoutez chaque numéro de suivi à votre compte.",
  "En cas de doute, écrivez-nous avant d'expédier.",
];

const ACCEPTED = [
  "Vêtements et chaussures",
  "Téléphones",
  "Ordinateurs portables",
  "Accessoires de mode",
  "Cosmétiques",
  "Compléments alimentaires",
  "Médicaments (avec accord)",
  "Gadgets et électronique",
  "Starlink",
  "Télévisions (sur devis)",
];

export default function ShippingRules() {
  return (
    <Section
      id="regles"
      title="Avant d'envoyer"
      lead="Quelques règles simples pour que chaque colis arrive sans retard."
      tone="surface"
      icon={ShieldCheck}
      label="Règles d'envoi"
    >
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <RevealGroup as="ul" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
          {RULES.map(({ icon: Icon, title, text }, i) => {
            const tone =
              i === 3
                ? { bar: "bg-red-500", tile: "bg-red-50 text-red-600" }
                : i === 1
                  ? { bar: "bg-spark-500", tile: "bg-spark-50 text-spark-700" }
                  : { bar: "bg-brand-600", tile: "bg-brand-50 text-brand-700" };
            return (
              <RevealItem as="li" key={title}>
                <div className="relative h-full overflow-hidden rounded-2xl bg-paper p-5 ring-1 ring-line transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-md sm:p-6">
                  <span className={`absolute inset-y-0 left-0 w-1 ${tone.bar}`} aria-hidden="true" />
                  <span className={`flex size-11 items-center justify-center rounded-xl ${tone.tile}`}>
                    <Icon className="size-[22px]" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-[16.5px] leading-snug font-bold tracking-[-0.015em]">{title}</h3>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-3">{text}</p>
                </div>
              </RevealItem>
            );
          })}
        </RevealGroup>

        <div className="space-y-8 lg:col-span-5">
          <div>
            <h3 className="text-heading">Bonnes pratiques</h3>
            <ul className="mt-4 space-y-3">
              {PRACTICES.map((p) => (
                <li key={p} className="flex gap-3 text-[15.5px] text-ink-2">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
                    <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-heading">Ce que nous transportons</h3>
            <ul className="mt-4 flex flex-wrap gap-2">
              {ACCEPTED.map((item) => (
                <li
                  key={item}
                  className="rounded-full bg-paper px-3.5 py-1.5 text-[14px] font-medium text-ink-2 ring-1 ring-line"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Section>
  );
}
