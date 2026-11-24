import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation } from "react-router-dom";
import { SignedIn, SignedOut, UserButton } from "@clerk/clerk-react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronRight,
  CircleHelp,
  Info,
  MapPin,
  Menu,
  PackageSearch,
  Receipt,
  Route,
  ShieldCheck,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useScrollLock, useScrolled } from "@/lib/hooks";
import { CONTACT, whatsappLink } from "@/lib/contact";
import { EASE_OUT } from "@/lib/motion";
import { useIsAdmin } from "@/admin/adminEmails";
import { Logo, WhatsAppIcon } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";

interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  /** Section id on the home page, for scroll-spy highlighting. */
  section?: string;
}

const NAV: NavItem[] = [
  { label: "Comment ça marche", to: "/#fonctionnement", icon: Route, section: "fonctionnement" },
  { label: "Tarifs", to: "/pricing", icon: Receipt, section: "tarifs" },
  { label: "Points de retrait", to: "/#retrait", icon: MapPin, section: "retrait" },
  { label: "À propos", to: "/about", icon: Info },
  { label: "Aide", to: "/#faq", icon: CircleHelp, section: "faq" },
];

const userButtonAppearance = {
  elements: {
    avatarBox: "size-9 ring-2 ring-surface shadow-sm",
    userButtonPopoverCard: "rounded-2xl shadow-lg ring-1 ring-line",
  },
};

/** Which home section is on screen (drives the nav underline while scrolling). */
function useActiveSection(enabled: boolean) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) {
      setActive(null);
      return;
    }
    const ids = NAV.map((n) => n.section).filter(Boolean) as string[];
    const seen = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => seen.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0));
        let best: string | null = null;
        let bestRatio = 0;
        seen.forEach((ratio, id) => {
          if (ratio > bestRatio) {
            best = id;
            bestRatio = ratio;
          }
        });
        setActive(bestRatio > 0.12 ? best : null);
      },
      { threshold: [0, 0.12, 0.25, 0.5, 0.75], rootMargin: "-72px 0px -35% 0px" }
    );
    const attach = () => ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    const t = window.setTimeout(attach, 300);
    return () => {
      window.clearTimeout(t);
      observer.disconnect();
    };
  }, [enabled]);
  return active;
}

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const scrolled = useScrolled(4);
  const { pathname, hash } = useLocation();
  const isAdmin = useIsAdmin();
  const activeSection = useActiveSection(pathname === "/" || pathname === "/home");
  useScrollLock(open);

  // close the menu on navigation
  useEffect(() => setOpen(false), [pathname, hash]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (item: NavItem) => {
    if (item.section && activeSection) return activeSection === item.section;
    if (item.to.startsWith("/#")) return false;
    return pathname === item.to;
  };

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-50 border-b transition-[background-color,box-shadow,border-color] duration-300",
          scrolled ? "border-line bg-paper/85 shadow-[0_1px_0_rgb(15_26_20/0.02),0_8px_24px_-16px_rgb(15_26_20/0.18)] backdrop-blur-md" : "border-transparent bg-paper"
        )}
      >
        <div className="shell flex h-16 items-center gap-4 lg:h-[72px]">
          <Link to="/" className="-ml-1 flex shrink-0 items-center rounded-lg p-1" aria-label="P-nice, accueil">
            <Logo className="h-8 lg:h-9" />
          </Link>

          <nav aria-label="Navigation principale" className="ml-6 hidden flex-1 items-center gap-0.5 xl:flex 2xl:ml-10">
            {NAV.map((item) => {
              const active = isActive(item);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "relative rounded-lg px-3 py-2 text-[14.5px] font-medium whitespace-nowrap transition-colors",
                    active ? "text-ink" : "text-ink-3 hover:bg-ink/[0.04] hover:text-ink"
                  )}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute inset-x-3 -bottom-[17px] h-[3px] rounded-t-full bg-spark-500"
                      transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    />
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden 2xl:inline-flex">
              <Link to="/#suivi">
                <PackageSearch />
                Suivre un colis
              </Link>
            </Button>

            <SignedOut>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link to="/connexion">Se connecter</Link>
              </Button>
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link to="/inscription">Créer un compte</Link>
              </Button>
            </SignedOut>

            <SignedIn>
              {isAdmin && (
                <Button asChild variant="ghost" size="sm" className="hidden xl:inline-flex">
                  <Link to="/admin/dashboard">
                    <ShieldCheck />
                    Administration
                  </Link>
                </Button>
              )}
              <Button
                asChild
                size="sm"
                variant={pathname === "/dashboard" ? "soft" : "primary"}
                className="hidden sm:inline-flex"
              >
                <Link to="/dashboard">Mes colis</Link>
              </Button>
              <div className="ml-1 flex items-center">
                <UserButton appearance={userButtonAppearance} />
              </div>
            </SignedIn>

            <button
              type="button"
              onClick={() => setOpen(true)}
              className="-mr-2 flex size-11 items-center justify-center rounded-xl text-ink transition-colors hover:bg-ink/[0.05] active:scale-95 xl:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label="Ouvrir le menu"
            >
              <Menu className="size-6" />
            </button>
          </div>
        </div>
      </header>

      {createPortal(
        <AnimatePresence>
          {open && <MobileMenu isAdmin={isAdmin} onClose={() => setOpen(false)} pathname={pathname} />}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
};

/**
 * Full-screen menu for phones and tablets. Rendered in a portal: the header's
 * backdrop blur would otherwise trap this fixed panel inside the header box.
 */
function MobileMenu({ isAdmin, onClose, pathname }: { isAdmin: boolean; onClose: () => void; pathname: string }) {
  const items: NavItem[] = [{ label: "Suivre un colis", to: "/#suivi", icon: PackageSearch }, ...NAV];

  return (
    <div className="fixed inset-0 z-[70] xl:hidden" id="mobile-menu">
      <motion.div
        className="absolute inset-0 bg-ink/50 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.2 } }}
        exit={{ opacity: 0, transition: { duration: 0.18 } }}
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className="absolute inset-y-0 right-0 flex w-full max-w-[420px] flex-col overflow-hidden bg-paper shadow-xl sm:rounded-l-[28px]"
        initial={{ x: "100%" }}
        animate={{ x: 0, transition: { duration: 0.42, ease: EASE_OUT } }}
        exit={{ x: "100%", transition: { duration: 0.24, ease: "easeIn" } }}
      >
        {/* Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4 sm:px-6">
          <Link to="/" onClick={onClose} aria-label="P-nice, accueil">
            <Logo className="h-8" />
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="-mr-1 flex size-11 items-center justify-center rounded-xl bg-surface text-ink ring-1 ring-line transition-colors hover:bg-sunken active:scale-95"
            aria-label="Fermer le menu"
            autoFocus
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Links */}
        <nav aria-label="Navigation mobile" className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          <ul className="space-y-1.5">
            {items.map((item, i) => {
              const Icon = item.icon;
              const highlight = i === 0;
              const current = !item.to.startsWith("/#") && pathname === item.to;
              return (
                <motion.li
                  key={item.to}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0, transition: { delay: 0.08 + 0.045 * i, duration: 0.4, ease: EASE_OUT } }}
                >
                  <Link
                    to={item.to}
                    onClick={onClose}
                    className={cn(
                      "group flex items-center gap-4 rounded-2xl px-3 py-3 transition-colors",
                      highlight
                        ? "bg-spark-50 ring-1 ring-spark-200 ring-inset"
                        : current
                          ? "bg-surface ring-1 ring-line"
                          : "hover:bg-surface active:bg-surface"
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors",
                        highlight ? "bg-spark-500 text-white" : "bg-surface text-brand-700 ring-1 ring-line group-hover:bg-brand-600 group-hover:text-white"
                      )}
                    >
                      <Icon className="size-5" />
                    </span>
                    <span className="flex-1 text-[19px] font-bold tracking-[-0.02em] text-ink">{item.label}</span>
                    <ChevronRight className="size-5 text-ink-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </motion.li>
              );
            })}
          </ul>
        </nav>

        {/* Actions */}
        <motion.div
          className="shrink-0 space-y-2.5 border-t border-line bg-surface px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0, transition: { delay: 0.25, duration: 0.4, ease: EASE_OUT } }}
        >
          <SignedOut>
            <Button asChild size="lg" block>
              <Link to="/inscription" onClick={onClose}>
                Créer un compte gratuit
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary" block>
              <Link to="/connexion" onClick={onClose}>
                Se connecter
              </Link>
            </Button>
          </SignedOut>
          <SignedIn>
            <Button asChild size="lg" block>
              <Link to="/dashboard" onClick={onClose}>
                Mes colis
              </Link>
            </Button>
            {isAdmin && (
              <Button asChild size="lg" variant="secondary" block>
                <Link to="/admin/dashboard" onClick={onClose}>
                  <ShieldCheck />
                  Administration
                </Link>
              </Button>
            )}
          </SignedIn>
          <a
            href={whatsappLink(CONTACT.whatsapp.main.number)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 py-2 text-[15px] font-semibold text-brand-700"
          >
            <WhatsAppIcon />
            WhatsApp {CONTACT.whatsapp.main.display}
          </a>
        </motion.div>
      </motion.div>
    </div>
  );
}

export default Navbar;
