// Liste des emails des administrateurs.
// Pure module (no React): shared by the admin guard (adminEmails.ts) and the API (api/_lib/auth.ts).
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
