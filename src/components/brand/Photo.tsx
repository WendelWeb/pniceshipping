import { cn } from "@/lib/utils";
import { PHOTOS, type PhotoKey, type PhotoSlot } from "@/lib/images";

interface PhotoProps {
  slot: PhotoKey;
  className?: string;
  /** Rendered while no real photo is available for this slot. */
  fallback?: React.ReactNode;
  /** Layout width hint for the browser, e.g. "(min-width: 1024px) 480px, 90vw". */
  sizes?: string;
  priority?: boolean;
}

/**
 * A photo slot from the central manifest (src/lib/images.ts), served as
 * responsive WebP with a JPEG fallback. No photo yet → the designed
 * fallback, never a fake picture.
 */
export function Photo({ slot, className, fallback = null, sizes = "100vw", priority = false }: PhotoProps) {
  const photo: PhotoSlot = PHOTOS[slot];
  if (!photo.src) return <>{fallback}</>;
  const srcSet = (ext: string) =>
    photo.base && photo.widths ? photo.widths.map((w) => `${photo.base}-${w}.${ext} ${w}w`).join(", ") : undefined;
  return (
    <picture className="contents">
      {photo.base && <source type="image/webp" srcSet={srcSet("webp")} sizes={sizes} />}
      <img
        src={photo.src}
        srcSet={srcSet("jpg")}
        sizes={sizes}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        className={cn("size-full object-cover", className)}
        style={{ objectPosition: photo.position ?? "50% 50%" }}
      />
    </picture>
  );
}

export function hasPhoto(slot: PhotoKey): boolean {
  return Boolean((PHOTOS[slot] as PhotoSlot).src);
}
