/**
 * Clerk theme: sign-in, sign-up, password recovery, the account menu and
 * the account settings modal all inherit the P-nice design tokens.
 */
export const clerkAppearance = {
  layout: {
    socialButtonsVariant: "blockButton" as const,
    socialButtonsPlacement: "top" as const,
    shimmer: false,
  },
  variables: {
    colorPrimary: "#05713d",
    colorDanger: "#dc2626",
    colorSuccess: "#05713d",
    colorWarning: "#d97706",
    colorText: "#0f1a14",
    colorTextSecondary: "#5d6862",
    colorTextOnPrimaryBackground: "#ffffff",
    colorBackground: "#ffffff",
    colorInputBackground: "#ffffff",
    colorInputText: "#0f1a14",
    colorNeutral: "#0f1a14",
    fontFamily: '"Figtree", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    fontFamilyButtons: '"Figtree", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    fontSize: "15px",
    borderRadius: "0.625rem",
  },
  elements: {
    formButtonPrimary: "font-semibold normal-case text-[15px] h-11",
    footerActionLink: "font-semibold",
    userButtonPopoverActionButton: "text-[14.5px]",
  },
};

/**
 * Embedded pages (/connexion, /inscription): no card chrome, full width.
 * The page already carries the P-nice logo, so Clerk's own application logo
 * (set in the Clerk dashboard) is hidden here.
 */
export const embeddedAuthAppearance = {
  elements: {
    rootBox: "w-full",
    logoBox: "hidden!",
    cardBox: "w-full max-w-none shadow-none! ring-0! border-0!",
    card: "shadow-none! bg-transparent! px-0! py-0! border-0!",
    footer: "bg-transparent! bg-none! px-0!",
    headerTitle: "text-[26px]! font-extrabold! tracking-[-0.03em]!",
    headerSubtitle: "text-[15px]!",
  },
};
