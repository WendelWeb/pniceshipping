import { BadgeCheck, MessageCircle, Plane, Receipt, Route, type LucideIcon } from "lucide-react";
import { useSettings } from "@/contexts/SettingsContext";
import { RevealGroup, RevealItem } from "@/components/ui/reveal";
import { rate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Section } from "./Section";

interface Reason {
  icon: LucideIcon;
  title: string;
  text: string;
  tile: string;
  accent: string;
}

export default function WhyPnice() {
  const { shippingRates } = useSettings();

  const reasons: Reason[] = [
    {
      icon: Receipt,
      title: "Des prix affichés à l'avance",
      text: `${rate(shippingRates.rateCapHaitien)} ou ${rate(shippingRates.ratePortAuPrince)} la livre selon la ville, des prix fixes pour les appareils, et un seul frais de service quand vous retirez plusieurs colis ensemble.`,
      tile: "bg-brand-600 text-white",
      accent: "group-hover:ring-brand-300",
    },
    {
      icon: Plane,
      title: "Des départs rapides",
      text: "Dès sa réception à Miami, votre colis part vers l'aéroport le soir même ou le lendemain soir.",
      tile: "bg-spark-500 text-night",
      accent: "group-hover:ring-spark-300",
    },
    {
      icon: Route,
      title: "Chaque étape visible",
      text: "Demande, réception, vol, disponibilité, remise : votre espace affiche où en est chaque colis.",
      tile: "bg-harbor-500 text-white",
      accent: "group-hover:ring-harbor-200",
    },
    {
      icon: MessageCircle,
      title: "Une équipe joignable",
      text: "Une question sur un colis ou un tarif ? Écrivez-nous sur WhatsApp ou par e-mail.",
      tile: "bg-ink text-white",
      accent: "group-hover:ring-ink-4",
    },
  ];

  return (
    <Section
      id="engagements"
      tone="surface"
      icon={BadgeCheck}
      label="Nos engagements"
      title="Pourquoi expédier avec P-nice"
      lead="Ce que vous trouvez à chaque envoi, sans surprise."
    >
      <RevealGroup as="ul" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {reasons.map(({ icon: Icon, title, text, tile, accent }) => (
          <RevealItem as="li" key={title}>
            <div
              className={cn(
                "group relative h-full overflow-hidden rounded-2xl bg-paper p-6 ring-1 ring-line transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lg",
                accent
              )}
            >
              <span className={cn("corner-p-sm flex size-12 items-center justify-center transition-transform duration-300 group-hover:scale-105", tile)}>
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <h3 className="mt-6 text-[18px] leading-snug font-bold tracking-[-0.02em]">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-3">{text}</p>
            </div>
          </RevealItem>
        ))}
      </RevealGroup>
    </Section>
  );
}
