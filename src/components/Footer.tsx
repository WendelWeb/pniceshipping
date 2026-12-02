import { Link } from "react-router-dom";
import { ArrowUpRight, Mail, MapPin } from "lucide-react";
import { CONTACT, WAREHOUSE, whatsappLink } from "@/lib/contact";
import { InstagramIcon, Logo, WhatsAppIcon } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";

const columns = [
  {
    title: "Service",
    links: [
      { label: "Comment ça marche", to: "/#fonctionnement" },
      { label: "Tarifs", to: "/pricing" },
      { label: "Suivre un colis", to: "/#suivi" },
      { label: "Points de retrait", to: "/#retrait" },
      { label: "Questions fréquentes", to: "/#faq" },
    ],
  },
  {
    title: "Compte",
    links: [
      { label: "Créer un compte", to: "/inscription" },
      { label: "Se connecter", to: "/connexion" },
      { label: "Mes colis", to: "/dashboard" },
      { label: "À propos", to: "/about" },
    ],
  },
];

const Footer = ({ compact = false }: { compact?: boolean }) => {
  const year = new Date().getFullYear();

  if (compact) {
    return (
      <footer className="border-t border-line bg-paper">
        <div className="shell flex flex-col gap-3 py-6 text-[13px] text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} P-nice Store & Shipping Services</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <a href={whatsappLink(CONTACT.whatsapp.main.number)} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
              WhatsApp {CONTACT.whatsapp.main.display}
            </a>
            <a href={`mailto:${CONTACT.email}`} className="hover:text-ink">
              {CONTACT.email}
            </a>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="relative overflow-hidden bg-night text-white/75">
      <div className="shell pt-16 pb-10 sm:pt-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <Logo tone="reverse" className="h-10" />
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-white/70">
              Vos achats du monde entier, reçus à Miami et livrés par avion à Cap-Haïtien et Port-au-Prince.
            </p>
            <a
              href={whatsappLink(CONTACT.whatsapp.main.number)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-7 inline-flex h-11 items-center gap-2.5 rounded-[10px] bg-white px-4 text-[15px] font-semibold text-night transition-colors hover:bg-brand-50"
            >
              <WhatsAppIcon className="text-brand-600" />
              Écrire sur WhatsApp
            </a>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            {columns.map((col) => (
              <div key={col.title}>
                <h2 className="text-[13px] font-semibold text-white">{col.title}</h2>
                <ul className="mt-4 space-y-3">
                  {col.links.map((link) => (
                    <li key={link.to}>
                      <Link to={link.to} className="text-[15px] transition-colors hover:text-white">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <div className="col-span-2 sm:col-span-1">
              <h2 className="text-[13px] font-semibold text-white">Contact</h2>
              <ul className="mt-4 space-y-3 text-[15px]">
                <li>
                  <a
                    href={whatsappLink(CONTACT.whatsapp.main.number)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tnum transition-colors hover:text-white"
                  >
                    {CONTACT.whatsapp.main.display}
                  </a>
                </li>
                <li>
                  <a
                    href={whatsappLink(CONTACT.whatsapp.developer.number)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    <span className="tnum">{CONTACT.whatsapp.developer.display}</span>
                    <span className="block text-[12.5px] text-white/50">Développeur du site</span>
                  </a>
                </li>
                <li>
                  <a href={`mailto:${CONTACT.email}`} className="inline-flex items-center gap-2 break-all transition-colors hover:text-white">
                    <Mail className="size-4 shrink-0" aria-hidden="true" />
                    {CONTACT.email}
                  </a>
                </li>
                <li>
                  <a
                    href={CONTACT.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 transition-colors hover:text-white"
                  >
                    <InstagramIcon className="size-4 shrink-0" />
                    Instagram
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex items-start gap-3 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10 sm:items-center sm:p-5">
          <MapPin className="mt-0.5 size-5 shrink-0 text-spark-400 sm:mt-0" aria-hidden="true" />
          <p className="text-[14.5px] text-white/75">
            <span className="font-semibold text-white">Entrepôt de réception :</span> {WAREHOUSE.oneLine}
          </p>
        </div>

        <div className={cn("mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-[13px] text-white/50 sm:flex-row sm:justify-between")}>
          <p>© {year} P-nice Store & Shipping Services</p>
          <p>
            Conçu et développé par{" "}
            <a
              href="https://stanleywendel.netlify.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-white/70 underline decoration-white/20 underline-offset-4 transition-colors hover:text-white"
            >
              Stanley Wendel
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
