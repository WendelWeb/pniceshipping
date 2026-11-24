import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  FileText,
  Laptop,
  Package,
  Satellite,
  Search,
  Smartphone,
  Tablet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useSettings } from "@/contexts/SettingsContext";
import { WhatsAppIcon } from "@/components/brand/Logo";
import { CONTACT, whatsappLink } from "@/lib/contact";
import { rate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { spring } from "@/lib/motion";
import type { SpecialItem } from "@/utils/settingsQueries";

export type GroupKey = "phones" | "computers" | "tablets" | "starlink" | "parcels" | "documents" | "other";

interface Group {
  key: GroupKey;
  label: string;
  icon: LucideIcon;
  /** Tag accent: hole ring, icon tile, price colour. */
  tone: { tile: string; price: string; chip: string };
}

export const GROUPS: Group[] = [
  { key: "phones", label: "Téléphones", icon: Smartphone, tone: { tile: "bg-brand-50 text-brand-700", price: "text-brand-700", chip: "bg-brand-600" } },
  { key: "computers", label: "Ordinateurs", icon: Laptop, tone: { tile: "bg-harbor-50 text-harbor-700", price: "text-harbor-700", chip: "bg-harbor-500" } },
  { key: "tablets", label: "Tablettes", icon: Tablet, tone: { tile: "bg-spark-50 text-spark-700", price: "text-spark-700", chip: "bg-spark-500" } },
  { key: "starlink", label: "Starlink", icon: Satellite, tone: { tile: "bg-sunken text-ink", price: "text-ink", chip: "bg-ink" } },
  { key: "parcels", label: "Colis spéciaux", icon: Package, tone: { tile: "bg-amber-50 text-amber-700", price: "text-amber-700", chip: "bg-amber-500" } },
  { key: "documents", label: "Documents", icon: FileText, tone: { tile: "bg-rose-50 text-rose-700", price: "text-rose-700", chip: "bg-rose-500" } },
  { key: "other", label: "Autres", icon: Package, tone: { tile: "bg-sunken text-ink-2", price: "text-ink", chip: "bg-ink-3" } },
];

const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu;

/** Groups come from the item names, so new items added in the settings sort themselves. */
export function groupOf(item: SpecialItem): GroupKey {
  const n = item.name.toLowerCase();
  if (/starlink/.test(n)) return "starlink";
  if (/ipad|tablet|tablette/.test(n)) return "tablets";
  if (/macbook|laptop|ordinateur|computer|pc\b/.test(n)) return "computers";
  if (/iphone|samsung|phone|t[ée]l[ée]phone|pixel/.test(n)) return "phones";
  if (/document|card|carte|passport|passeport/.test(n)) return "documents";
  if (/package|colis|lbs|parfum|wig|hair|cheveu/.test(n)) return "parcels";
  if (item.category === "phone") return "phones";
  if (item.category === "computer") return "computers";
  return "other";
}

function cleanName(name: string) {
  return name.replace(EMOJI, "").replace(/\s{2,}/g, " ").trim();
}

/** "15" matches "iPhone 14s à 15 Pro Max"; "macbook air" matches "MacBook Air to M5". */
function matches(name: string, query: string) {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  const hay = name.toLowerCase();
  return tokens.every((t) => hay.includes(t));
}

/**
 * Fixed prices as luggage tags on a counter: filter by family, search your
 * device, tags swing on hover.
 */
export function FixedPrices() {
  const { specialItems, isLoading } = useSettings();
  const items = useMemo(
    () =>
      specialItems.items
        .filter((i) => i.price > 0)
        .map((i) => ({ ...i, label: cleanName(i.name), group: groupOf(i) })),
    [specialItems]
  );
  const groups = GROUPS.filter((g) => items.some((i) => i.group === g.key));
  const [active, setActive] = useState<GroupKey | "all" | null>(null);
  const [query, setQuery] = useState("");

  const current = active ?? groups[0]?.key ?? "all";
  const searching = query.trim().length > 0;
  const visible = searching
    ? items.filter((i) => matches(i.label, query))
    : current === "all"
      ? items
      : items.filter((i) => i.group === current);

  const quoteLink = whatsappLink(
    CONTACT.whatsapp.support.number,
    "Bonjour, je souhaite un devis pour envoyer un appareil en Haïti."
  );

  return (
    <div className="corner-p relative overflow-hidden bg-night p-5 text-white sm:p-7 lg:p-8">
      {/* counter texture: faint airmail stripes in the corner */}
      <div
        className="pointer-events-none absolute -top-10 -right-10 h-40 w-64 rotate-12 bg-[repeating-linear-gradient(135deg,rgb(225_118_46/0.22)_0_12px,transparent_12px_24px,rgb(255_255_255/0.08)_24px_36px,transparent_36px_48px)]"
        aria-hidden="true"
      />

      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h3 className="text-[22px] leading-tight font-extrabold tracking-[-0.025em] text-white sm:text-[26px]">
            Prix fixes, sans pesée
          </h3>
          <p className="mt-1.5 max-w-md text-[14.5px] text-white/70">
            Ces articles voyagent au même prix quel que soit leur poids. Frais de service en plus.
          </p>
        </div>
        <label className="relative block w-full lg:max-w-xs">
          <span className="sr-only">Chercher un appareil</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-white/50" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Votre appareil : iPhone 15, iPad…"
            className="h-11 w-full rounded-xl bg-white/10 pr-10 pl-10 text-[15px] text-white ring-1 ring-white/15 outline-none placeholder:text-white/45 focus-visible:bg-white/15 focus-visible:ring-2 focus-visible:ring-spark-500"
          />
          {searching && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-white/60 hover:bg-white/10 hover:text-white"
              aria-label="Effacer la recherche"
            >
              <X className="size-4" />
            </button>
          )}
        </label>
      </div>

      {/* Families */}
      {!searching && (
        <div role="tablist" aria-label="Familles d'articles" className="scrollbar-none relative -mx-1 mt-6 flex gap-2 overflow-x-auto px-1 pb-1">
          {[...groups, { key: "all" as const, label: "Tout voir", icon: Package }].map((g) => {
            const on = current === g.key;
            const Icon = g.icon;
            const count = g.key === "all" ? items.length : items.filter((i) => i.group === g.key).length;
            return (
              <button
                key={g.key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setActive(g.key)}
                className={cn(
                  "relative flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition-colors",
                  on ? "text-night" : "text-white/75 hover:bg-white/10 hover:text-white"
                )}
              >
                {on && (
                  <motion.span layoutId="fixed-prices-tab" transition={spring} className="absolute inset-0 rounded-full bg-spark-500" aria-hidden="true" />
                )}
                <Icon className="relative size-4" aria-hidden="true" />
                <span className="relative">{g.label}</span>
                <span className={cn("tnum relative rounded-full px-1.5 text-[11.5px] leading-5", on ? "bg-night/15" : "bg-white/10")}>{count}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Tags */}
      <motion.ul layout className="relative mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          {isLoading
            ? Array.from({ length: 6 }).map((_, i) => (
                <li key={`s${i}`} className="h-[76px] animate-pulse rounded-xl bg-white/10" />
              ))
            : visible.map((item, i) => {
                const g = GROUPS.find((x) => x.key === item.group)!;
                const Icon = g.icon;
                return (
                  <motion.li
                    key={item.id}
                    layout
                    initial={{ opacity: 0, rotate: -7, y: 12, scale: 0.96 }}
                    animate={{ opacity: 1, rotate: 0, y: 0, scale: 1, transition: { type: "spring", stiffness: 260, damping: 18, delay: Math.min(i, 8) * 0.035 } }}
                    exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.15 } }}
                    whileHover={{ rotate: -2.5, y: -2, transition: { type: "spring", stiffness: 300, damping: 12 } }}
                    style={{ transformOrigin: "14px 50%" }}
                    className="group"
                  >
                    {/* Luggage tag: pointed left edge, punched hole */}
                    <div
                      className="relative flex h-[76px] items-center gap-3 bg-surface pr-4 pl-9 text-ink shadow-[0_10px_24px_-12px_rgb(0_0_0/0.6)]"
                      style={{ clipPath: "polygon(18px 0, 100% 0, 100% 100%, 18px 100%, 0 50%)", borderRadius: "0 12px 12px 0" }}
                    >
                      <span className="absolute top-1/2 left-[13px] size-3 -translate-y-1/2 rounded-full bg-night ring-[3px] ring-spark-500/90" aria-hidden="true" />
                      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", g.tone.tile)}>
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1 text-[14px] leading-snug font-semibold text-ink-2">{item.label}</span>
                      <span className={cn("tnum shrink-0 text-[22px] leading-none font-black tracking-[-0.03em]", g.tone.price)}>
                        {rate(item.price)}
                      </span>
                    </div>
                  </motion.li>
                );
              })}
        </AnimatePresence>
      </motion.ul>

      {searching && visible.length === 0 && (
        <div className="relative mt-2 rounded-xl bg-white/[0.06] p-5 ring-1 ring-white/10">
          <p className="text-[15px] font-semibold text-white">Pas de prix fixe pour « {query.trim()} ».</p>
          <p className="mt-1 text-[14px] text-white/70">
            L'envoi est alors calculé au poids, ou sur devis pour les appareils volumineux.
          </p>
        </div>
      )}

      {/* On quote */}
      <div className="relative mt-5 flex flex-col gap-3 rounded-xl border border-dashed border-white/25 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14.5px] text-white/80">
          <span className="font-semibold text-white">Sur devis :</span> ordinateurs de bureau, télévisions, autres appareils.
        </p>
        <a
          href={quoteLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-white px-4 text-[14px] font-semibold text-night transition-colors hover:bg-brand-50"
        >
          <WhatsAppIcon className="text-brand-600" />
          Demander un devis
        </a>
      </div>
    </div>
  );
}
