import { useUser } from "@clerk/clerk-react";

// Liste des emails des administrateurs
export const adminEmails: string[] = [
  "stanleywendeljoseph@gmail.com",
  "pniceshippingservices@gmail.com",
  "dadlyndaceus481@gmail.com",

  // Ajoutez d'autres emails d'administrateurs ici
];

// Fonction pour vérifier si un email appartient à un administrateur
export const isAdminEmail = (email: string): boolean => {
  return adminEmails.includes(email.toLowerCase());
};

/** Same rule as the admin guard: the primary email must be in the list. */
export function useIsAdmin(): boolean {
  const { user, isSignedIn } = useUser();
  if (!isSignedIn) return false;
  return isAdminEmail(user?.emailAddresses?.[0]?.emailAddress || "");
}
