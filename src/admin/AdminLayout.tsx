import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useOutlet } from "react-router-dom";
import { UserButton, useUser } from "@clerk/clerk-react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Boxes,
  Clock3,
  ExternalLink,
  LayoutDashboard,
  Menu,
  PackageCheck,
  PackagePlus,
  Plane,
  Settings,
  Users,
  Warehouse,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useScrollLock } from "@/lib/hooks";
import { EASE_OUT, pageTransition } from "@/lib/motion";
import type { StatusKey } from "@/lib/status";
import { Logo } from "@/components/brand/Logo";
import { useAdminCounts } from "./AdminCounts";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  count?: StatusKey;
  step?: number;
  /** Other paths that belong to this entry (detail pages, sub-steps). */
  match?: string[];
}

const SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: "Pilotage",
    items: [
      { to: "/admin/dashboard", label: "Vue d'ensemble", icon: LayoutDashboard },
      { to: "/admin/add-shipment", label: "Ajouter un colis", icon: PackagePlus },
    ],
  },
  {
    title: "Flux des colis",
    items: [
      { to: "/admin/pending-shipments", label: "En attente", icon: Clock3, count: "pending", step: 1 },
      { to: "/admin/received-shipments", label: "Reçus à Miami", icon: Warehouse, count: "received", step: 2 },
      { to: "/admin/transit-shipments", label: "En transit", icon: Plane, count: "transit", step: 3 },
      {
        to: "/admin/available-shipments",
        label: "Disponibles",
        icon: PackageCheck,
        count: "available",
        step: 4,
        match: ["/admin/confirm-delivery"],
      },
      { to: "/admin/delivered-shipments", label: "Livrés et revenus", icon: BarChart3, step: 5 },
    ],
  },
  {
    title: "Données",
    items: [
      { to: "/admin/all-shipments", label: "Tous les colis", icon: Boxes },
      { to: "/admin/all-users", label: "Clients", icon: Users, match: ["/client-shipments"] },
    ],
  },
  {
    title: "Configuration",
    items: [{ to: "/admin/settings", label: "Paramètres", icon: Settings }],
  },
];

const ALL_ITEMS = SECTIONS.flatMap((s) => s.items);

function isItemActive(item: NavItem, pathname: string) {
  return pathname === item.to || (item.match ?? []).some((m) => pathname.startsWith(m));
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const { counts } = useAdminCounts();

  return (
    <nav aria-label="Navigation administration" className="space-y-7">
      {SECTIONS.map((section) => (
        <div key={section.title}>
          <h2 className="px-3 text-[12px] font-semibold text-white/40">{section.title}</h2>
          <ul className="mt-2 space-y-0.5">
            {section.items.map((item) => {
              const active = isItemActive(item, pathname);
              const Icon = item.icon;
              const value = item.count && counts ? counts[item.count] : null;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    onClick={onNavigate}
                    className={cn(
                      "group relative flex h-10 items-center gap-3 rounded-[10px] px-3 text-[14.5px] font-medium transition-colors",
                      active ? "bg-white/[0.11] text-white" : "text-white/65 hover:bg-white/[0.05] hover:text-white"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="admin-nav-active"
                        className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-spark-500"
                        transition={{ type: "spring", stiffness: 500, damping: 40 }}
                      />
                    )}
                    {item.step ? (
                      <span
                        className={cn(
                          "tnum flex size-[22px] shrink-0 items-center justify-center rounded-full text-[11.5px] font-bold",
                          active ? "bg-spark-500 text-night" : "bg-white/10 text-white/70 group-hover:text-white"
                        )}
                        aria-hidden="true"
                      >
                        {item.step}
                      </span>
                    ) : (
                      <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                    )}
                    <span className="flex-1 truncate">{item.label}</span>
                    {value !== null && value > 0 && (
                      <span
                        className={cn(
                          "tnum min-w-6 rounded-full px-1.5 text-center text-[12px] leading-5 font-semibold",
                          active ? "bg-white/20 text-white" : "bg-white/[0.08] text-white/75"
                        )}
                        aria-label={`${value} colis`}
                      >
                        {value}
                      </span>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter() {
  const { user } = useUser();
  return (
    <div className="space-y-3 border-t border-white/10 pt-4">
      <Link
        to="/"
        className="flex h-10 items-center gap-3 rounded-[10px] px-3 text-[14.5px] font-medium text-white/65 transition-colors hover:bg-white/[0.05] hover:text-white"
      >
        <ExternalLink className="size-[18px]" aria-hidden="true" />
        Voir le site
      </Link>
      <div className="flex items-center gap-3 rounded-xl bg-white/[0.04] px-3 py-2.5 ring-1 ring-white/10">
        <UserButton appearance={{ elements: { avatarBox: "size-8" } }} />
        <div className="min-w-0">
          <p className="truncate text-[13.5px] font-semibold text-white">
            {user?.firstName} {user?.lastName}
          </p>
          <p className="truncate text-[12px] text-white/50">{user?.emailAddresses?.[0]?.emailAddress}</p>
        </div>
      </div>
    </div>
  );
}

/** Back-office shell: persistent sidebar on desktop, drawer on smaller screens. */
export default function AdminLayout() {
  const location = useLocation();
  const outlet = useOutlet();
  const [open, setOpen] = useState(false);
  useScrollLock(open);

  useEffect(() => setOpen(false), [location.pathname]);

  const current = ALL_ITEMS.find((item) => isItemActive(item, location.pathname));

  return (
    <div className="min-h-dvh bg-paper">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col bg-night px-3 pt-5 pb-4 lg:flex print-hidden">
        <Link to="/admin/dashboard" className="mb-8 flex items-center gap-3 px-3" aria-label="Administration, vue d'ensemble">
          <Logo tone="reverse" className="h-8" />
        </Link>
        <div className="scrollbar-none -mx-1 flex-1 overflow-y-auto px-1">
          <SidebarNav />
        </div>
        <SidebarFooter />
      </aside>

      {/* Mobile / tablet top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-white/10 bg-night px-3 text-white lg:hidden print-hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex size-10 items-center justify-center rounded-lg hover:bg-white/10"
          aria-label="Ouvrir la navigation"
          aria-expanded={open}
        >
          <Menu className="size-[22px]" />
        </button>
        <Logo variant="mark" tone="reverse" className="h-7" />
        <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{current?.label ?? "Administration"}</span>
        <UserButton appearance={{ elements: { avatarBox: "size-8" } }} />
      </header>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              className="absolute inset-0 bg-ink/50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              className="absolute inset-y-0 left-0 flex w-[min(300px,86vw)] flex-col bg-night px-3 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl"
              initial={{ x: "-100%" }}
              animate={{ x: 0, transition: { duration: 0.32, ease: EASE_OUT } }}
              exit={{ x: "-100%", transition: { duration: 0.2, ease: "easeIn" } }}
              role="dialog"
              aria-modal="true"
              aria-label="Navigation administration"
            >
              <div className="mb-6 flex items-center justify-between px-3">
                <Logo tone="reverse" className="h-7" />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex size-9 items-center justify-center rounded-lg text-white/80 hover:bg-white/10"
                  aria-label="Fermer la navigation"
                >
                  <X className="size-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                <SidebarNav onNavigate={() => setOpen(false)} />
              </div>
              <SidebarFooter />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="lg:pl-[264px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.main
            key={location.pathname}
            className="mx-auto w-full max-w-[1480px] px-4 pt-6 pb-16 sm:px-6 sm:pt-8 lg:px-10 lg:pt-10 3xl:max-w-[1840px]"
            variants={pageTransition}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {outlet}
          </motion.main>
        </AnimatePresence>
      </div>
    </div>
  );
}
