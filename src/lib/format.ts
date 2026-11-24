const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const decimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

/** $12.50 */
export function money(value: number | null | undefined): string {
  return usd.format(Number.isFinite(value as number) ? (value as number) : 0);
}

/** Rate without forced decimals: $4.5 → "$4.50", $10 → "$10" */
export function rate(value: number | null | undefined): string {
  const n = Number.isFinite(value as number) ? (value as number) : 0;
  return Number.isInteger(n) ? `$${n}` : usd.format(n);
}

/** "12.3 lbs" — accepts the string weights stored in the database. */
export function weight(value: number | string | null | undefined): string {
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return `${decimal.format(n)} lbs`;
}

export function hasWeight(value: number | string | null | undefined): boolean {
  const n = typeof value === "string" ? parseFloat(value) : value;
  return n !== null && n !== undefined && Number.isFinite(n) && n > 0;
}

export function number(value: number): string {
  return decimal.format(value);
}

/**
 * Parses the date strings found in the database:
 * "2025-03-01", "2025-03-01 14:22:10", ISO strings, Date objects.
 */
export function parseDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const normalized = /^\d{4}-\d{2}-\d{2} \d/.test(value) ? value.replace(" ", "T") : value;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

const dateFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const dateShortFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });
const dateTimeFmt = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** "8 mars 2025" — falls back to the raw value if it can't be parsed. */
export function date(value: string | Date | null | undefined, fallback = "—"): string {
  const d = parseDate(value);
  if (!d) return typeof value === "string" && value ? value : fallback;
  return dateFmt.format(d);
}

/** "8 mars" */
export function dateShort(value: string | Date | null | undefined, fallback = "—"): string {
  const d = parseDate(value);
  if (!d) return typeof value === "string" && value ? value : fallback;
  return dateShortFmt.format(d);
}

/** "8 mars 2025, 14:22" — time only when the source had one. */
export function dateTime(value: string | Date | null | undefined, fallback = "—"): string {
  if (!value) return fallback;
  const hasTime = value instanceof Date || /\d{1,2}:\d{2}/.test(value);
  const d = parseDate(value);
  if (!d) return typeof value === "string" ? value : fallback;
  return hasTime ? dateTimeFmt.format(d) : dateFmt.format(d);
}

export function initials(first?: string | null, last?: string | null): string {
  const a = (first ?? "").trim().charAt(0);
  const b = (last ?? "").trim().charAt(0);
  return (a + b).toUpperCase() || "?";
}

export function plural(count: number, singular: string, pluralForm?: string): string {
  return `${count} ${count > 1 ? pluralForm ?? `${singular}s` : singular}`;
}
