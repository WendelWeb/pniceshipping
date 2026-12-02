import { Link } from "react-router-dom";
import { SignedIn, SignedOut } from "@clerk/clerk-react";
import { ArrowUpRight, Mail, MapPin, MessagesSquare } from "lucide-react";
import { InstagramIcon, WhatsAppIcon } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { RevealGroup, RevealItem } from "@/components/ui/reveal";
import { CONTACT, WAREHOUSE, whatsappLink } from "@/lib/contact";
import { Section } from "./Section";

const CHANNELS = [
  {
    href: whatsappLink(CONTACT.whatsapp.main.number),
    icon: <WhatsAppIcon className="size-5" />,
    title: "WhatsApp",
    value: CONTACT.whatsapp.main.display,
    text: "Questions sur un colis, un retard, un retrait",
    external: true,
  },
  {
    href: whatsappLink(
      CONTACT.whatsapp.main.number,
      "Bonjour, je souhaite un devis pour l'envoi d'un appareil. Pouvez-vous m'aider ?"
    ),
    icon: <WhatsAppIcon className="size-5" />,
    title: "WhatsApp devis",
    value: CONTACT.whatsapp.main.display,
    text: "Devis pour un appareil, un envoi volumineux",
    external: true,
  },
  {
    href: `mailto:${CONTACT.email}`,
    icon: <Mail className="size-5" />,
    title: "E-mail",
    value: CONTACT.email,
    text: "Pour les demandes détaillées",
    external: false,
  },
  {
    href: CONTACT.instagram,
    icon: <InstagramIcon className="size-5" />,
    title: "Instagram",
    value: "P-nice Shipping",
    text: "Actualités et annonces",
    external: true,
  },
];

export default function ContactBand() {
  return (
    <Section
      id="contact"
      tone="brand"
      edges={{ top: "surface", bottom: "night" }}
      icon={MessagesSquare}
      label="Contact"
      title="Une question avant d'envoyer ?"
      lead="Écrivez-nous sur le canal de votre choix. Gardez votre numéro de suivi à portée de main."
      aside={
        <div className="flex flex-wrap gap-3">
          <SignedOut>
            <Button asChild size="lg" variant="spark">
              <Link to="/inscription">Créer mon compte</Link>
            </Button>
          </SignedOut>
          <SignedIn>
            <Button asChild size="lg" variant="spark">
              <Link to="/dashboard">Ajouter un colis</Link>
            </Button>
          </SignedIn>
        </div>
      }
    >
      <RevealGroup as="ul" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {CHANNELS.map((c) => (
          <RevealItem as="li" key={c.title}>
            <a
              href={c.href}
              target={c.external ? "_blank" : undefined}
              rel={c.external ? "noopener noreferrer" : undefined}
              className="group flex h-full flex-col rounded-2xl bg-white/[0.07] p-5 ring-1 ring-white/15 transition-[background-color,transform] duration-300 hover:-translate-y-1 hover:bg-white/[0.12]"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-xl bg-white text-brand-700">{c.icon}</span>
                <ArrowUpRight className="size-5 text-white/50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
              </div>
              <p className="mt-5 text-[13.5px] font-semibold text-spark-300">{c.title}</p>
              <p className="mt-0.5 text-[17px] font-bold tracking-[-0.015em] break-all text-white">{c.value}</p>
              <p className="mt-1 text-[14px] text-white/65">{c.text}</p>
            </a>
          </RevealItem>
        ))}
      </RevealGroup>

      <div className="mt-4 flex items-start gap-3 rounded-2xl bg-night/40 p-5 ring-1 ring-white/10 sm:items-center">
        <MapPin className="mt-0.5 size-5 shrink-0 text-spark-400 sm:mt-0" aria-hidden="true" />
        <p className="text-[15px] text-white/80">
          <span className="font-semibold text-white">Entrepôt de réception :</span> {WAREHOUSE.oneLine}
        </p>
      </div>

      <p className="mt-4 text-[13.5px] text-white/60">
        Numéro du développeur du site (questions techniques uniquement) :{" "}
        <a
          href={whatsappLink(CONTACT.whatsapp.developer.number)}
          target="_blank"
          rel="noopener noreferrer"
          className="tnum font-semibold whitespace-nowrap text-white/80 underline-offset-2 hover:text-white hover:underline"
        >
          {CONTACT.whatsapp.developer.display}
        </a>
      </p>
    </Section>
  );
}
