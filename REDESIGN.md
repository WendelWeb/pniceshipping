# Refonte de l'interface P-nice (novembre 2026)

Ce document sert de référence à quiconque modifie l'interface web : où se trouvent les briques, quelles règles suivre, ce qui reste à faire.

## 1. Identité

**Deux encres sur papier.** Le vert du logo porte l'interface, l'orange du logo signale ce qui compte (statut en cours, code client, action principale secondaire). Tout repose sur un fond papier clair.

| Rôle | Jeton Tailwind | Valeur |
|---|---|---|
| Vert marque (boutons, liens, sélection) | `brand-600` | `#05713D` |
| Orange signal | `spark-500` | `#E1762E` |
| Papier (fond des pages) | `paper` | `#F4F5F1` |
| Encre (titres) | `ink` | `#0F1A14` |
| Nuit (sections sombres, barre admin) | `night` | `#072A1C` |
| Bleu port (statut « Reçu » uniquement) | `harbor-500` | `#2F66C9` |

- **Typographies** : Figtree pour tout le texte ; IBM Plex Mono uniquement pour les numéros de suivi et le code client (zéro barré).
- **Motifs de marque** : l'angle arrondi unique du « P » du logo (`corner-p`, `corner-p-sm`), les bords perforés façon timbre entre sections (`Perforation`), les étiquettes de bagage des prix fixes, le vrai code-barres Code 39 du code client.
- **Échelle typographique** : `text-display`, `text-title`, `text-heading`, `text-lead` (définies dans `src/app.css`, fluides, agrandies au-delà de 1920 px).
- **Mouvement** : Framer Motion, toujours sous `MotionConfig reducedMotion="user"` ; les réglages communs sont dans `src/lib/motion.ts`.

Tous les jetons sont dans le bloc `@theme` de [src/app.css](src/app.css).

## 2. Où se trouvent les briques

| Dossier | Contenu |
|---|---|
| `src/components/ui/` | Bouton, champ, select, dialogue (bas d'écran sur mobile, panneau latéral en option), badges de statut, sélecteur segmenté, avatar, toasts, états vides et erreurs |
| `src/components/brand/` | Logo, étiquette d'adresse Miami, code-barres, parcours du colis, graphique de route MIA → CAP/PAP, `Photo` (WebP + JPEG responsive) |
| `src/components/layout/` | Gabarit public (navigation, pied de page, transitions), en-tête de page et cartes de chiffres (`PageHeader`, `StatCard`) |
| `src/components/home/` | Sections de l'accueil, dans l'ordre d'affichage de `src/pages/Home.tsx` |
| `src/admin/` | Garde admin, barre latérale, compteurs partagés (`AdminCounts`), file de traitement commune aux étapes (`components/ShipmentQueue.tsx`) |
| `src/lib/` | Statuts (`status.ts`), formats fr-FR (`format.ts`), contacts et points de retrait (`contact.ts`), manifeste des photos (`images.ts`), thème Clerk (`clerk.ts`) |

**Règle** : une couleur, un rayon ou une ombre ne s'écrit pas en dur dans un composant ; on passe par les jetons. Les libellés de statut affichés passent par `getStatusMeta()` ; les valeurs brutes de la base (`"Recu📦"`, etc.) ne changent pas.

`cn()` (`src/lib/utils.ts`) utilise un `tailwind-merge` étendu : sans cette extension, `text-title` était supprimé dès qu'on lui ajoutait une couleur `text-*`. Toute nouvelle classe `text-<taille>` personnalisée doit y être ajoutée.

## 3. Pages : état de la refonte

Toutes les pages ci-dessous ont été refaites et vérifiées sans débordement horizontal à 390 px et 1440 px. L'accueil, les tarifs, À propos, l'espace client et cinq pages admin (vue d'ensemble, livrés, paramètres, tous les colis, clients) ont aussi été contrôlés à des largeurs comprises entre 768 et 2560 px.

**Site public et espace client**

- [x] `/` et `/home` : accueil
- [x] `/pricing` : tarifs, calculateur, prix fixes
- [x] `/about`
- [x] `/connexion`, `/inscription` : Clerk intégré dans la page (nouvelles URL)
- [x] `/dashboard` : mes colis, adresse Miami, ajout d'un colis
- [x] `/shipment/:id` : détail, parcours, frais
- [x] page introuvable (`*` et `/admin/*`)

**Administration** (garde par liste d'e-mails, `src/admin/adminEmails.ts`)

- [x] `/admin/dashboard` : vue d'ensemble
- [x] `/admin/pending-shipments` → `received-shipments` → `transit-shipments` → `available-shipments` : les quatre étapes du flux
- [x] `/admin/confirm-delivery` : confirmation avant livraison
- [x] `/admin/delivered-shipments` : livrés et revenus (graphiques, export CSV, impression)
- [x] `/admin/all-shipments` : tous les colis
- [x] `/admin/all-users` : clients (fiches, filtres, panneau de profil)
- [x] `/admin/add-shipment` : ajout d'un colis pour un client
- [x] `/admin/settings` : tarifs et prix fixes
- [x] `/client-shipments/:id` : colis d'un client

**Composants non routés** : `AddPhoneNumber` et `InitializeSettingsPage` ont été restylés. `AccountSuspended` n'a **pas** été touché (voir § 6).

Les anciennes URL restent valides : `/admin` et `/admin/dashboard/add-shipment` redirigent.

## 4. Changements de comportement à connaître

- **`/client-shipments/:id` est désormais réservé aux admins** (il était accessible sans garde). Ses frais sont calculés avec les tarifs de la page Paramètres, comme dans l'espace client.
- **Connexion et inscription** se font sur `/connexion` et `/inscription` (composants Clerk intégrés). `vercel.json` renvoie toutes les URL vers l'application pour que ces pages fonctionnent en accès direct.
- **Rapport des livraisons** : le bouton « PDF » qui ne produisait rien a été remplacé par l'impression du navigateur (qui permet d'enregistrer en PDF), plus un export CSV.
- **Découpage du code** : l'accueil se charge en premier ; l'espace client, les pages de connexion et tout l'admin se chargent à la demande.
- **Fichiers supprimés** : les copies `.js` compilées qui masquaient les sources `.tsx` (Vite résout `.js` en premier), et les anciens composants qui n'étaient plus utilisés (`GetAQuote`, `ServiceCard`, `HaitiShippingInfo`, `ShippingModel`, `ShippingGuide`, `ContactForConditions`, `HeroSection`, `ParcelTrackerComponent`, `Loader`, `UserCard`, `IconField`, `indexIcon`, `navbar.css`, `components/Button.tsx`).

## 5. Photos

Règle : **uniquement de vraies photos**, aucune image générée par IA.

Toutes les photos sont déclarées dans [src/lib/images.ts](src/lib/images.ts). Chaque emplacement contient le texte alternatif, le cadrage et un brief pour le photographe.

En place :

- `heroAgent` : portrait de l'équipe (accueil)
- `electronicsPoster` : affiche électronique (section électronique de l'accueil)

À photographier (emplacements prêts, pas encore affichés) : `warehouseMiami`, `teamAtWork`, `pickupCounter`, `pickupCapHaitien`, `pickupPortAuPrince`.

Pour ajouter une photo :

1. Exporter plusieurs largeurs en WebP et en JPEG, nommées `<nom>-<largeur>.webp|jpg` (ex. `pnice-agent-480.webp`), dans `public/images/<dossier>/`.
2. Renseigner `src`, `base` et `widths` dans l'emplacement correspondant.
3. Afficher l'image avec le composant `Photo` (`src/components/brand/Photo.tsx`), qui gère `srcset`, `sizes` et le chargement prioritaire.

## 6. Points ouverts

1. **Sécurité (critique, antérieur à la refonte)** : `VITE_DRIZZLE_DATABASE_URL` est inclus dans le JavaScript envoyé au navigateur. N'importe qui peut lire l'adresse de connexion et lire, modifier ou supprimer toute la base. Correction : déplacer les requêtes dans une API côté serveur (fonctions Vercel, par exemple), puis changer le mot de passe de la base Neon.
2. **Photos de profil des clients** : les 123 comptes ont été créés par code e-mail ; Clerk n'a donc aucune photo (`hasImage: false` partout). L'admin affiche la vraie photo quand elle existe, sinon des initiales colorées. Activer « Continuer avec Google » dans le tableau de bord Clerk permettra de récupérer les photos des nouveaux comptes Google.
3. **Contacts à confirmer** : l'affiche promotionnelle indique `+509 3197 9548`, `+509 4100 4913` et `@p_nice_store.ht`, alors que le code utilise `+509 31 97 0548`, `+509 48 81 2652` et un lien d'invitation Instagram (`src/lib/contact.ts`). Rien n'a été modifié en attendant confirmation.
4. **`AccountSuspended.tsx`** imite l'interface d'un autre produit (n8n). Il n'a pas été restylé ; le remplacer par une page de maintenance neutre aux couleurs P-nice si cet interrupteur doit encore servir.
5. **Dépendances inutilisées** : le paquet principal fait environ 940 Ko (286 Ko compressé), surtout à cause de Clerk, Framer Motion et du client de base de données. Ces paquets figurent encore dans `package.json` mais ne sont plus importés par `src/` ni `configs/` : `antd`, `@heroicons/react`, `react-icons`, `leaflet`, `react-leaflet`, `i18next`, `react-i18next`, `react-select`, `axios`, `@tanstack/react-query`, `next-themes`, `styled-jsx`, `node-schedule`, `express`, `cors`, `@clerk/clerk-sdk-node`. Avant de les retirer, vérifier qu'aucun script à la racine ne s'en sert (les services Express et l'application mobile ont leurs propres dossiers).
