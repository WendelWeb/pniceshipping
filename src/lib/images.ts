/**
 * Central photo manifest.
 *
 * The previous images in /public (hero.png, worker.png, testimony-*.png…)
 * were AI-generated and are no longer used anywhere. Every place that can
 * hold a photograph is declared here as a "slot". While `src` is null the
 * interface shows a designed graphic instead of a fake picture.
 *
 * To add a real photo:
 *   1. Export it at several widths (see scripts in the redesign notes) into
 *      /public/images/<folder>/<name>-<width>.webp and .jpg
 *   2. Fill `src` (fallback JPEG), `srcSet` widths and `base` below
 *   3. Adjust `position` if the subject is not centred (CSS object-position)
 */

export interface PhotoSlot {
  /** Fallback image (JPEG), or null while the photo is still missing. */
  src: string | null;
  /** Path prefix of the responsive files: `${base}-${w}.webp|jpg`. */
  base?: string;
  widths?: number[];
  width?: number;
  height?: number;
  alt: string;
  /** CSS object-position, used for responsive crops. */
  position?: string;
  /** What the photographer should capture. */
  brief: string;
}

export const PHOTOS = {
  heroAgent: {
    src: "/images/team/pnice-agent-1080.jpg",
    base: "/images/team/pnice-agent",
    widths: [480, 768, 1080, 1440],
    width: 1080,
    height: 1440,
    alt: "Une conseillère P-nice, en chemise brodée au logo, tient une tablette et sourit",
    position: "50% 18%",
    brief: "Portrait studio d'une membre de l'équipe (fourni le 23/11/2026).",
  },
  electronicsPoster: {
    src: "/images/promo/pnice-electronique-1080.jpg",
    base: "/images/promo/pnice-electronique",
    widths: [640, 1080, 1600],
    width: 1080,
    height: 1080,
    alt: "Affiche P-nice Shipping : envoyez vos appareils électroniques en Haïti (téléphones, laptops, tablettes, caméras, Starlink)",
    position: "50% 50%",
    brief: "Affiche promotionnelle électronique (fournie le 23/11/2026).",
  },
  warehouseMiami: {
    src: null,
    alt: "L'entrepôt P-nice à Miami, avec des colis prêts au départ",
    position: "50% 50%",
    brief:
      "Intérieur de l'entrepôt de Miami : étagères de colis étiquetés, lumière naturelle, une personne de l'équipe en action (pesée ou scan). Horizontal 3:2.",
  },
  teamAtWork: {
    src: null,
    alt: "L'équipe P-nice prépare les colis",
    position: "50% 40%",
    brief:
      "Deux ou trois membres de l'équipe, vrais visages, en train de trier ou d'emballer. Pas de pose figée. Horizontal 4:3.",
  },
  pickupCounter: {
    src: null,
    alt: "Remise d'un colis à un client au point de retrait",
    position: "50% 50%",
    brief:
      "Au comptoir de Cap-Haïtien ou de Port-au-Prince : un client reçoit son colis. Cadrage serré sur les mains et le colis si le client ne souhaite pas apparaître. Vertical 4:5.",
  },
  pickupCapHaitien: {
    src: null,
    alt: "Le point de retrait P-nice à Cap-Haïtien",
    position: "50% 50%",
    brief: "Façade ou enseigne du local de Cap-Haïtien, de jour, pour que les clients le reconnaissent. Horizontal 3:2.",
  },
  pickupPortAuPrince: {
    src: null,
    alt: "Le point de retrait P-nice à Port-au-Prince (Delmas 33)",
    position: "50% 50%",
    brief: "Façade du local Le Grand Nord à Delmas 33, de jour. Horizontal 3:2.",
  },
} satisfies Record<string, PhotoSlot>;

export type PhotoKey = keyof typeof PHOTOS;
