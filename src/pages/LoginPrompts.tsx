import { Link } from "react-router-dom";
import { LockKeyhole } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";

interface LoginPromptProps {
  /** "admin" hides the sign-up option: the back office is staff only. */
  audience?: "customer" | "admin";
  /** Rendered outside the public layout (adds a minimal header). */
  standalone?: boolean;
}

function withRedirect(path: string) {
  if (typeof window === "undefined") return path;
  return `${path}?redirect_url=${encodeURIComponent(window.location.href)}`;
}

const LoginPrompt = ({ audience = "customer", standalone = false }: LoginPromptProps) => {
  const isAdmin = audience === "admin";

  const body = (
    <div className="flex flex-1 items-center justify-center px-4 py-16 sm:py-24">
      <div className="w-full max-w-[440px] text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-surface text-brand-700 shadow-sm ring-1 ring-line">
          <LockKeyhole className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-[28px] leading-tight font-extrabold tracking-[-0.03em]">
          {isAdmin ? "Espace réservé à l'équipe" : "Connectez-vous pour voir vos colis"}
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-[15.5px] text-ink-3">
          {isAdmin
            ? "Connectez-vous avec un compte administrateur P-nice pour accéder à la gestion des colis."
            : "Votre espace client affiche chaque colis, son étape actuelle et les frais à régler au retrait."}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild size="lg" className="sm:min-w-40">
            <Link to={withRedirect("/connexion")}>Se connecter</Link>
          </Button>
          {!isAdmin && (
            <Button asChild size="lg" variant="secondary" className="sm:min-w-40">
              <Link to={withRedirect("/inscription")}>Créer un compte</Link>
            </Button>
          )}
        </div>
        {!isAdmin && <p className="mt-6 text-[13.5px] text-ink-3">La création de compte est gratuite.</p>}
      </div>
    </div>
  );

  if (!standalone) return body;

  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="shell flex h-16 items-center">
        <Link to="/" aria-label="P-nice, accueil">
          <Logo className="h-8" />
        </Link>
      </header>
      {body}
    </div>
  );
};

export default LoginPrompt;
