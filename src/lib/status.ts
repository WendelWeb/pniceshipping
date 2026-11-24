import {
  CheckCheck,
  Clock3,
  PackageCheck,
  Plane,
  Warehouse,
  type LucideIcon,
} from "lucide-react";

/**
 * Raw status values stored in the database. They contain emojis and must
 * stay byte-for-byte identical: every query and filter compares on them.
 */
export const STATUS = {
  pending: "En attente⏳",
  received: "Recu📦",
  transit: "En Transit✈️",
  available: "Disponible🟢",
  delivered: "Livré✅",
} as const;

export type StatusKey = keyof typeof STATUS;

export interface StatusMeta {
  key: StatusKey;
  value: string;
  label: string;
  /** Where the parcel physically is, for the journey component. */
  place: string;
  /** Client-facing explanation of what this status means. */
  explanation: string;
  icon: LucideIcon;
  /** Pill classes (background + text + ring). */
  badge: string;
  /** Solid dot / accent color class. */
  dot: string;
  step: number;
}

export const STATUS_FLOW: StatusMeta[] = [
  {
    key: "pending",
    value: STATUS.pending,
    label: "En attente",
    place: "Demande enregistrée",
    explanation:
      "Votre demande est enregistrée. Nous attendons l'arrivée du colis à notre entrepôt de Miami.",
    icon: Clock3,
    badge: "bg-stone-100 text-stone-700 ring-stone-300/70",
    dot: "bg-stone-400",
    step: 1,
  },
  {
    key: "received",
    value: STATUS.received,
    label: "Reçu à Miami",
    place: "Entrepôt de Miami",
    explanation:
      "Votre colis est arrivé à notre entrepôt de Miami. Il est pesé pour calculer les frais, puis envoyé vers Haïti.",
    icon: Warehouse,
    badge: "bg-harbor-50 text-harbor-700 ring-harbor-200",
    dot: "bg-harbor-500",
    step: 2,
  },
  {
    key: "transit",
    value: STATUS.transit,
    label: "En transit",
    place: "En vol vers Haïti",
    explanation: "Votre colis est en route vers Haïti.",
    icon: Plane,
    badge: "bg-spark-50 text-spark-700 ring-spark-200",
    dot: "bg-spark-500",
    step: 3,
  },
  {
    key: "available",
    value: STATUS.available,
    label: "Disponible",
    place: "Au point de retrait",
    explanation:
      "Votre colis est prêt. Vous pouvez venir le récupérer à votre point de retrait.",
    icon: PackageCheck,
    badge: "bg-brand-50 text-brand-700 ring-brand-200",
    dot: "bg-brand-500",
    step: 4,
  },
  {
    key: "delivered",
    value: STATUS.delivered,
    label: "Livré",
    place: "Remis au client",
    explanation: "Votre colis vous a été remis. Merci de votre confiance.",
    icon: CheckCheck,
    badge: "bg-sunken text-ink-2 ring-line-strong",
    dot: "bg-ink-2",
    step: 5,
  },
];

const BY_VALUE = new Map(STATUS_FLOW.map((s) => [s.value, s]));
const BY_KEY = new Map(STATUS_FLOW.map((s) => [s.key, s]));

export function getStatusMeta(raw: string | null | undefined): StatusMeta | null {
  if (!raw) return null;
  return BY_VALUE.get(raw) ?? null;
}

export function getStatusByKey(key: StatusKey): StatusMeta {
  return BY_KEY.get(key)!;
}

const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu;

/** Readable label for any status text found in a shipment's history. */
export function cleanStatusLabel(raw: string | null | undefined): string {
  if (!raw) return "Statut inconnu";
  const meta = getStatusMeta(raw);
  if (meta) return meta.label;
  const stripped = raw.replace(EMOJI, "").trim();
  if (/^conf[i]?m[ée]e$/i.test(stripped)) return "Confirmée";
  if (/^requ[êe]te par l'utilisateur en ligne$/i.test(stripped)) return "Demande envoyée en ligne";
  return stripped.charAt(0).toUpperCase() + stripped.slice(1);
}
