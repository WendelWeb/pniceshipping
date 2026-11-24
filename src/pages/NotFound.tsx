import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Home, PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shown for any unknown URL, inside the public or the admin layout. */
const NotFound = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const inAdmin = pathname.startsWith("/admin");

  return (
    <div className="flex flex-1 items-center">
      <div className="shell-narrow py-20 sm:py-28">
        <p className="tnum text-[88px] leading-none font-black tracking-[-0.06em] text-line-strong sm:text-[120px]" aria-hidden="true">
          404
        </p>
        <h1 className="mt-6 text-[30px] leading-tight font-extrabold tracking-[-0.03em] sm:text-[40px]">
          Cette page n'existe pas.
        </h1>
        <p className="mt-4 max-w-lg text-[16.5px] text-ink-3">
          Le lien est peut-être incorrect, ou la page a été déplacée. L'adresse demandée était{" "}
          <span className="code-zero rounded bg-sunken px-1.5 py-0.5 font-mono text-[14px] break-all text-ink-2">{pathname}</span>.
        </p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link to={inAdmin ? "/admin/dashboard" : "/"}>
              <Home />
              {inAdmin ? "Vue d'ensemble" : "Retour à l'accueil"}
            </Link>
          </Button>
          {!inAdmin && (
            <Button asChild size="lg" variant="secondary">
              <Link to="/#suivi">
                <PackageSearch />
                Suivre un colis
              </Link>
            </Button>
          )}
          <Button size="lg" variant="ghost" onClick={() => navigate(-1)}>
            <ArrowLeft />
            Page précédente
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
