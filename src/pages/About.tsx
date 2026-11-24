import { Link } from "react-router-dom";
import { MapPin, MessageCircle, PackageCheck, Plane, Receipt, Route, Warehouse } from "lucide-react";
import { Photo, hasPhoto } from "@/components/brand/Photo";
import { RouteGraphic } from "@/components/brand/RouteGraphic";
import { WhatsAppIcon } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { CONTACT, PICKUP_POINTS, WAREHOUSE, whatsappLink } from "@/lib/contact";

const STAGES = [
  {
    icon: Warehouse,
    title: "Recevoir",
    text: `Votre colis arrive à notre entrepôt de Miami, au ${WAREHOUSE.street}. Il y est identifié grâce à votre code, puis pesé.`,
  },
  {
    icon: Plane,
    title: "Acheminer",
    text: "Il part vers l'aéroport le soir même ou le lendemain soir, puis voyage par avion jusqu'en Haïti.",
  },
  {
    icon: PackageCheck,
    title: "Remettre",
    text: "En 3 à 5 jours, il vous attend à Cap-Haïtien ou à Port-au-Prince, au point de retrait choisi.",
  },
];

const COMMITMENTS = [
  {
    icon: Receipt,
    title: "Des tarifs publiés",
    text: "Le prix à la livre, les frais de service et les prix fixes sont affichés sur le site et calculés automatiquement.",
  },
  {
    icon: Route,
    title: "Un suivi à chaque étape",
    text: "De la demande à la remise, chaque changement d'étape est enregistré et visible dans votre espace.",
  },
  {
    icon: MessageCircle,
    title: "Une équipe joignable",
    text: "Une question sur un colis ou un tarif ? Écrivez-nous sur WhatsApp ou par e-mail.",
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="shell pt-10 pb-14 sm:pt-14 lg:pt-20 lg:pb-20">
        <div className="grid items-end gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="text-display text-ink">Le trait d'union entre Miami et Haïti.</h1>
          </div>
          <p className="text-lead text-ink-3 lg:col-span-5">
            P-nice Store & Shipping Services reçoit vos achats du monde entier à Miami, les envoie par avion et vous les
            remet à Cap-Haïtien ou à Port-au-Prince.
          </p>
        </div>

        <div className="corner-p mt-12 overflow-hidden bg-surface ring-1 ring-line lg:mt-16">
          {hasPhoto("warehouseMiami") ? (
            <div className="aspect-[16/7] w-full">
              <Photo slot="warehouseMiami" priority />
            </div>
          ) : (
            <div className="grid items-center gap-6 p-6 sm:p-10 lg:grid-cols-2">
              <div className="max-w-md">
                <p className="text-[26px] leading-tight font-extrabold tracking-[-0.03em] text-ink sm:text-[32px]">
                  Miami, puis Cap-Haïtien et Port-au-Prince.
                </p>
                <p className="mt-4 text-[15.5px] text-ink-3">
                  Chaque colis suit le même chemin, de notre entrepôt de Floride jusqu'à nos points de retrait en Haïti.
                </p>
              </div>
              <RouteGraphic className="mx-auto max-w-[520px]" />
            </div>
          )}
        </div>
      </section>

      <section className="bg-surface py-16 sm:py-20 lg:py-24">
        <div className="shell">
          <h2 className="text-title max-w-xl">Ce que nous faisons</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6 lg:mt-14">
            {STAGES.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="border-t-2 border-ink pt-5">
                <div className="flex items-center justify-between">
                  <Icon className="size-6 text-brand-600" aria-hidden="true" />
                  <span className="tnum text-[13px] font-bold text-ink-4">0{i + 1}</span>
                </div>
                <h3 className="mt-5 text-[22px] font-extrabold tracking-[-0.025em]">{title}</h3>
                <p className="mt-2 text-[15.5px] leading-relaxed text-ink-3">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {(hasPhoto("teamAtWork") || hasPhoto("pickupCounter")) && (
        <section className="shell grid gap-4 pt-16 sm:grid-cols-5 lg:pt-24">
          {hasPhoto("teamAtWork") && (
            <div className="corner-p-sm aspect-[4/3] overflow-hidden ring-1 ring-line sm:col-span-3">
              <Photo slot="teamAtWork" />
            </div>
          )}
          {hasPhoto("pickupCounter") && (
            <div className="corner-p-sm aspect-[4/5] overflow-hidden ring-1 ring-line sm:col-span-2">
              <Photo slot="pickupCounter" />
            </div>
          )}
        </section>
      )}

      <section className="shell py-16 sm:py-20 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="text-title">Nos engagements</h2>
            <p className="text-lead mt-4 text-ink-3">Ce sur quoi vous pouvez compter pour chaque envoi.</p>
          </div>
          <ul className="space-y-6 lg:col-span-7">
            {COMMITMENTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4 rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-200 ring-inset">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-[17px] font-bold tracking-[-0.015em]">{title}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink-3">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="pb-16 sm:pb-20 lg:pb-28">
        <div className="shell">
          <div className="grid gap-8 rounded-2xl bg-night p-6 text-white sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-12">
            <div className="lg:col-span-5">
              <h2 className="text-[28px] leading-tight font-extrabold tracking-[-0.03em] text-white sm:text-[34px]">
                Nous trouver
              </h2>
              <p className="mt-3 text-[15.5px] text-white/75">
                Entrepôt de réception à Miami, points de retrait en Haïti.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild variant="inverse" size="lg">
                  <a href={whatsappLink(CONTACT.whatsapp.main.number)} target="_blank" rel="noopener noreferrer">
                    <WhatsAppIcon className="text-brand-600" />
                    WhatsApp
                  </a>
                </Button>
                <Button asChild variant="on-dark" size="lg">
                  <Link to="/pricing">Voir les tarifs</Link>
                </Button>
              </div>
            </div>
            <ul className="grid gap-px overflow-hidden rounded-xl bg-white/10 sm:grid-cols-2 lg:col-span-7">
              <li className="bg-night-2 p-5">
                <p className="text-[13px] font-semibold text-spark-400">Miami, FL</p>
                <p className="mt-1.5 text-[15px] leading-snug text-white">{WAREHOUSE.oneLine}</p>
              </li>
              {PICKUP_POINTS.map((p) => (
                <li key={p.id} className="bg-night-2 p-5">
                  <p className="text-[13px] font-semibold text-spark-400">{p.city}</p>
                  <p className="mt-1.5 flex items-start gap-1.5 text-[15px] leading-snug text-white">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-white/50" aria-hidden="true" />
                    <span>
                      {p.name}
                      {p.detail ? `, ${p.detail.toLowerCase()}` : ""}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
