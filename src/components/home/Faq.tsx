import { useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CircleHelp, Plus } from "lucide-react";
import { useSettings } from "@/contexts/SettingsContext";
import { CONTACT, CUSTOMER_CODE, whatsappLink } from "@/lib/contact";
import { rate } from "@/lib/format";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Section } from "./Section";

export default function Faq() {
  const { shippingRates } = useSettings();
  const [open, setOpen] = useState<number | null>(0);
  const baseId = useId();

  const items = [
    {
      q: "Quand mon colis arrivera-t-il en Haïti ?",
      a: "Dès sa réception à notre entrepôt de Miami, votre colis part vers l'aéroport le soir même ou le lendemain soir. Il est ensuite disponible en Haïti en 3 à 5 jours.",
    },
    {
      q: `Pourquoi le code ${CUSTOMER_CODE} est-il obligatoire ?`,
      a: "C'est lui qui permet d'identifier votre colis à son arrivée à Miami. Sans ce code dans le nom ou l'adresse, le colis peut être retardé ou perdu.",
    },
    {
      q: "Comment sont calculés les frais ?",
      a: `Au poids, selon la destination : ${rate(shippingRates.rateCapHaitien)} la livre pour Cap-Haïtien, ${rate(
        shippingRates.ratePortAuPrince
      )} pour Port-au-Prince, plus ${rate(shippingRates.serviceFee)} de frais de service. Certains appareils (téléphones, ordinateurs portables, Starlink) ont un prix fixe.`,
    },
    {
      q: "Comment suivre mon colis ?",
      a: "Entrez le numéro de suivi en haut de cette page, ou connectez-vous : votre espace affiche tous vos colis, leur étape et l'historique complet.",
    },
    {
      q: "Que faire si mon colis est retardé ?",
      a: (
        <>
          Écrivez-nous sur WhatsApp au{" "}
          <a
            href={whatsappLink(CONTACT.whatsapp.main.number)}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-brand-700 underline decoration-brand-700/30 underline-offset-4"
          >
            {CONTACT.whatsapp.main.display}
          </a>{" "}
          avec votre numéro de suivi. Nous vous dirons où il se trouve.
        </>
      ),
    },
    {
      q: "Puis-je changer de point de retrait ?",
      a: "Oui, contactez-nous le plus tôt possible. Des frais supplémentaires peuvent s'appliquer si le colis est déjà en route.",
    },
  ];

  return (
    <Section id="faq" title="Questions fréquentes" tone="surface" icon={CircleHelp} label="Aide">
      <div className="grid gap-10 lg:grid-cols-12">
        <ul className="divide-y divide-line border-y border-line lg:col-span-8">
          {items.map((item, i) => {
            const isOpen = open === i;
            const panelId = `${baseId}-panel-${i}`;
            return (
              <li key={i}>
                <h3>
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className="flex w-full items-center justify-between gap-6 py-5 text-left text-[17px] font-semibold tracking-[-0.01em] text-ink transition-colors hover:text-brand-700"
                  >
                    {item.q}
                    <Plus
                      className={cn("size-5 shrink-0 text-ink-3 transition-transform duration-300", isOpen && "rotate-45")}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1, transition: { duration: 0.32, ease: EASE_OUT } }}
                      exit={{ height: 0, opacity: 0, transition: { duration: 0.2 } }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-[62ch] pr-10 pb-6 text-[15.5px] leading-relaxed text-ink-3">{item.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
        <aside className="lg:col-span-4">
          <div className="rounded-2xl bg-paper p-6 ring-1 ring-line">
            <p className="text-[16.5px] font-bold tracking-[-0.015em] text-ink">Vous ne trouvez pas votre réponse ?</p>
            <p className="mt-2 text-[15px] text-ink-3">Notre équipe répond sur WhatsApp et par e-mail.</p>
            <div className="mt-5 space-y-2.5 text-[15px]">
              <a
                href={whatsappLink(CONTACT.whatsapp.main.number)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 items-center justify-center gap-2 rounded-[10px] bg-brand-600 font-semibold text-white transition-colors hover:bg-brand-700"
              >
                WhatsApp {CONTACT.whatsapp.main.display}
              </a>
              <a
                href={`mailto:${CONTACT.email}`}
                className="flex h-11 items-center justify-center rounded-[10px] font-semibold text-ink ring-1 ring-line-strong ring-inset transition-colors hover:bg-sunken"
              >
                {CONTACT.email}
              </a>
            </div>
          </div>
        </aside>
      </div>
    </Section>
  );
}
