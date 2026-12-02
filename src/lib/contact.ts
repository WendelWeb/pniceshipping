/**
 * Business facts shown across the app. Edit here, not in components.
 */

export const CUSTOMER_CODE = "PQ-067054";

export const WAREHOUSE = {
  street: "8298 Northwest 68th Street",
  city: "Miami",
  state: "Florida",
  stateCode: "FL",
  zip: "33195",
  country: "États-Unis",
  countryForForms: "United States",
  oneLine: "8298 Northwest 68th Street, Miami, FL 33195",
} as const;

export const CONTACT = {
  email: "pniceshipping@gmail.com",
  whatsapp: {
    /** P-nice line: every customer question, quote and contact link. */
    main: { display: "+509 31 97 0548", number: "50931970548" },
    /** Developer of the website: shown once, labelled, never as a customer contact. */
    developer: { display: "+509 48 81 2652", number: "50948812652" },
  },
  instagram:
    "https://www.instagram.com/invites/contact/?utm_source=ig_contact_invite&utm_medium=user_system_sheet",
} as const;

export function whatsappLink(number: string, message?: string): string {
  if (!message) return `https://wa.me/${number}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

/**
 * Pickup points. `value` must match the destination strings stored in the
 * database (see src/assets/shared/shipmentDetails.json).
 */
export const PICKUP_POINTS = [
  {
    id: "cap-rue-6",
    city: "Cap-Haïtien",
    airport: "CAP",
    name: "Rue 6 J-K",
    detail: null,
    value: "Cap-haitien, Rue 6 j-k",
  },
  {
    id: "cap-vertieres",
    city: "Cap-Haïtien",
    airport: "CAP",
    name: "Vertières, Village Christophe",
    detail: null,
    value: "Cap-Haitien, Vertiere Village Christophe",
  },
  {
    id: "pap-delmas-33",
    city: "Port-au-Prince",
    airport: "PAP",
    name: "Local Le Grand Nord, Delmas 33",
    detail: "À côté du parc Midoré",
    value: "Port-Au-Prince (Local Le Grand Nord) Delmas 33 a coté parc midoré",
  },
] as const;

/** Human label for a stored destination string. */
export function destinationLabel(value: string | null | undefined): string {
  if (!value) return "Non précisée";
  const match = PICKUP_POINTS.find((p) => p.value.toLowerCase() === value.toLowerCase());
  if (match) return `${match.city}, ${match.name}`;
  return value;
}

export function destinationCity(value: string | null | undefined): string {
  if (!value) return "—";
  const v = value.toLowerCase();
  if (v.includes("port") || v.includes("pap") || v.includes("delmas")) return "Port-au-Prince";
  if (v.includes("cap")) return "Cap-Haïtien";
  return value;
}
