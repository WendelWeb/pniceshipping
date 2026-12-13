import { api } from "@/services/api";

// WhatsApp number of the signed-in customer (api/whatsapp-phone.ts): the server
// reads and writes only the caller's own row.

export async function getWhatsappPhone(): Promise<string | null> {
  const { phone } = await api<{ phone: string | null }>("/api/whatsapp-phone");
  return phone;
}

/** fullPhone: "+509" followed by 8 digits. Updates the number, or creates it. */
export async function saveWhatsappPhone(fullPhone: string): Promise<void> {
  await api("/api/whatsapp-phone", { method: "PUT", body: { phone: fullPhone } });
}
