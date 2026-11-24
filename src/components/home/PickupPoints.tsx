import { MapPin, MapPinned } from "lucide-react";
import { RevealGroup, RevealItem } from "@/components/ui/reveal";
import { PICKUP_POINTS } from "@/lib/contact";
import { RouteGraphic } from "@/components/brand/RouteGraphic";
import { Section } from "./Section";

export default function PickupPoints() {
  return (
    <Section
      id="retrait"
      title="Points de retrait"
      lead="Choisissez votre point de retrait quand vous ajoutez un colis à votre compte."
      icon={MapPinned}
      label="Retrait"
    >
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
        <RevealGroup as="ul" className="space-y-3 lg:col-span-6">
          {PICKUP_POINTS.map((p) => (
            <RevealItem as="li" key={p.id}>
            <div className="flex gap-4 rounded-2xl bg-surface p-5 ring-1 ring-line transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-md sm:p-6">
              <span
                className={`corner-p-sm flex size-14 shrink-0 items-center justify-center ${
                  p.airport === "CAP" ? "bg-brand-600 text-white" : "bg-spark-500 text-night"
                }`}
              >
                <span className="text-[15px] leading-none font-black tracking-[-0.02em]">{p.airport}</span>
              </span>
              <div className="min-w-0">
                <p className="text-[13.5px] font-semibold text-brand-700">{p.city}</p>
                <p className="mt-0.5 text-[17px] leading-snug font-bold tracking-[-0.015em] text-ink">{p.name}</p>
                {p.detail && (
                  <p className="mt-1 flex items-center gap-1.5 text-[14px] text-ink-3">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {p.detail}
                  </p>
                )}
              </div>
            </div>
            </RevealItem>
          ))}
        </RevealGroup>
        <div className="lg:col-span-6">
          <div className="corner-p overflow-hidden bg-surface p-4 ring-1 ring-line sm:p-8">
            <RouteGraphic />
          </div>
        </div>
      </div>
    </Section>
  );
}
