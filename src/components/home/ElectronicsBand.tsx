import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Zap } from "lucide-react";
import { useSettings } from "@/contexts/SettingsContext";
import { Photo } from "@/components/brand/Photo";
import { WhatsAppIcon } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { RevealGroup, RevealItem } from "@/components/ui/reveal";
import { CONTACT, whatsappLink } from "@/lib/contact";
import { rate } from "@/lib/format";
import { EASE_OUT } from "@/lib/motion";
import { Section } from "./Section";
import { GROUPS, groupOf, type GroupKey } from "./FixedPrices";

/** Electronics: the client's own poster + live fixed prices from the settings. */
export default function ElectronicsBand() {
  const { specialItems } = useSettings();
  // One line per device family, with its starting price
  const families = (["phones", "computers", "tablets", "starlink"] as GroupKey[])
    .map((key) => {
      const prices = specialItems.items.filter((i) => i.price > 0 && groupOf(i) === key).map((i) => i.price);
      const group = GROUPS.find((g) => g.key === key)!;
      return { key, group, count: prices.length, min: prices.length ? Math.min(...prices) : null };
    })
    .filter((f) => f.min !== null);

  return (
    <Section
      id="electronique"
      tone="night"
      edges={{ top: "surface", bottom: "paper" }}
      icon={Zap}
      label="Électronique"
      title="Téléphones, laptops, Starlink : envoyés en toute sécurité."
      lead="Les appareils voyagent à prix fixe, quel que soit leur poids. Vous savez exactement combien vous paierez."
    >
      <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
        <motion.div
          className="relative mx-auto w-full max-w-[520px] lg:col-span-6 xl:col-span-5"
          initial={{ opacity: 0, rotate: -4, y: 30 }}
          whileInView={{ opacity: 1, rotate: -2, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 1, ease: EASE_OUT }}
        >
          <div className="corner-p absolute inset-0 translate-x-4 translate-y-4 bg-spark-500" aria-hidden="true" />
          <div className="corner-p relative aspect-square overflow-hidden bg-surface shadow-xl ring-1 ring-white/10">
            <Photo slot="electronicsPoster" sizes="(min-width: 1024px) 520px, 90vw" />
          </div>
        </motion.div>

        <div className="lg:col-span-6 xl:col-span-7">
          <RevealGroup as="ul" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {families.map(({ key, group, count, min }) => {
              const Icon = group.icon;
              return (
                <RevealItem as="li" key={key}>
                  <div className="group flex items-center gap-4 rounded-2xl bg-white/[0.06] px-4 py-4 ring-1 ring-white/10 transition-[background-color,transform] duration-300 hover:-translate-y-0.5 hover:bg-white/[0.1]">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-spark-300 transition-colors group-hover:bg-spark-500 group-hover:text-night">
                      <Icon className="size-6" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[16px] font-bold text-white">{group.label}</span>
                      <span className="block text-[13px] text-white/60">{count} prix fixe{count > 1 ? "s" : ""}</span>
                    </span>
                    <span className="text-right">
                      <span className="block text-[11.5px] font-semibold text-white/55">dès</span>
                      <span className="tnum block text-[22px] leading-none font-black tracking-[-0.03em] text-white">{rate(min)}</span>
                    </span>
                  </div>
                </RevealItem>
              );
            })}
          </RevealGroup>
          <p className="mt-4 text-[14px] text-white/60">
            Le détail par modèle est dans les tarifs. Ordinateurs de bureau, télévisions, consoles&nbsp;: sur devis.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="spark">
              <a
                href={whatsappLink(
                  CONTACT.whatsapp.support.number,
                  "Bonjour, je souhaite un devis pour envoyer un appareil électronique en Haïti."
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsAppIcon />
                Demander un devis
              </a>
            </Button>
            <Button asChild size="lg" variant="on-dark">
              <Link to="/pricing">Tous les tarifs</Link>
            </Button>
          </div>
        </div>
      </div>
    </Section>
  );
}
