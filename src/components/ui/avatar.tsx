import { useState } from "react";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";

interface AvatarProps {
  src?: string | null;
  /**
   * Clerk always returns an imageUrl, even when it is only a generated
   * placeholder. Pass `hasImage` so placeholders are replaced by initials.
   */
  hasImage?: boolean;
  firstName?: string | null;
  lastName?: string | null;
  /** Stable seed for the colour (user id or e-mail). */
  seed?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizes = {
  xs: "size-7 text-[11px]",
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-14 text-lg",
  xl: "size-20 text-2xl",
};

// Brand-compatible pairs; every customer keeps the same colour everywhere.
const PALETTE = [
  "bg-brand-100 text-brand-800",
  "bg-spark-100 text-spark-800",
  "bg-harbor-100 text-harbor-700",
  "bg-amber-100 text-amber-800",
  "bg-rose-100 text-rose-700",
  "bg-teal-100 text-teal-800",
  "bg-lime-100 text-lime-800",
  "bg-sky-100 text-sky-800",
];

function colorFor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

function isPlaceholder(src: string) {
  // img.clerk.com/<base64 {"type":"default"...}> and Gravatar "mystery person"
  if (src.includes("gravatar.com/avatar?d=mp")) return true;
  const part = src.split("img.clerk.com/")[1];
  if (!part) return false;
  try {
    return JSON.parse(atob(part.split("?")[0].replace(/-/g, "+").replace(/_/g, "/"))).type === "default";
  } catch {
    return false;
  }
}

export function Avatar({ src, hasImage, firstName, lastName, seed, size = "md", className }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const name = `${firstName ?? ""} ${lastName ?? ""}`.trim();
  const real = Boolean(src) && hasImage !== false && !isPlaceholder(src!) && !failed;
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold tracking-[-0.02em] ring-2 ring-surface",
        real ? "bg-sunken" : colorFor(seed || name || "?"),
        sizes[size],
        className
      )}
    >
      {real ? (
        <img
          src={src!}
          alt={name || "Photo de profil"}
          className="size-full object-cover"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <span aria-hidden="true">{initials(firstName, lastName)}</span>
      )}
    </span>
  );
}
