import { Link, useNavigate } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { ArrowRight, BarChart3, Boxes, LayoutDashboard, PackagePlus, Settings, Truck, Users } from "lucide-react";
import { useUserContext } from "@/contexts/UserContext";
import { useAdminCounts } from "./AdminCounts";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { TrackingNumber } from "@/components/ui/copy";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { STATUS_FLOW, type StatusKey } from "@/lib/status";
import { destinationCity } from "@/lib/contact";
import { cn } from "@/lib/utils";

const STAGE_LINKS: Record<StatusKey, { to: string; hint: string }> = {
  pending: { to: "/admin/pending-shipments", hint: "à peser et confirmer" },
  received: { to: "/admin/received-shipments", hint: "à expédier vers Haïti" },
  transit: { to: "/admin/transit-shipments", hint: "à rendre disponibles" },
  available: { to: "/admin/available-shipments", hint: "à remettre aux clients" },
  delivered: { to: "/admin/delivered-shipments", hint: "livrés au total" },
};

const SHORTCUTS = [
  { to: "/admin/all-users", label: "Clients", text: "Comptes, colis par client", icon: Users },
  { to: "/admin/all-shipments", label: "Tous les colis", text: "Recherche et suppression", icon: Boxes },
  { to: "/admin/delivered-shipments", label: "Revenus", text: "Livraisons du mois, exports", icon: BarChart3 },
  { to: "/admin/settings", label: "Paramètres", text: "Tarifs et prix fixes", icon: Settings },
];

const AdminPage = () => {
  const { setUser } = useUserContext();
  const { user } = useUser();
  const { counts, rows, error, refresh } = useAdminCounts();
  const navigate = useNavigate();

  const resetUserToBlank = {
    id: "",
    imageUrl: "",
    emailAddresses: [],
    firstName: "",
    lastName: "",
    username: "",
    createdAt: "",
    lastActiveAt: "",
    phoneNumbers: [],
    banned: false,
    twoFactorEnabled: false,
  };

  const today = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(
    new Date()
  );
  const recent = rows ? [...rows].sort((a, b) => b.id - a.id).slice(0, 8) : null;

  return (
    <div className="space-y-8 lg:space-y-10">
      <PageHeader
        icon={LayoutDashboard}
        meta={<span className="capitalize">{today}</span>}
        title={user?.firstName ? `Bonjour ${user.firstName}` : "Vue d'ensemble"}
        description="Où en sont les colis, étape par étape."
        actions={
          <>
            <Button asChild variant="secondary">
              <Link to="/admin/available-shipments">
                <Truck />
                Livrer des colis
              </Link>
            </Button>
            <Button asChild>
              <Link to="/admin/add-shipment" onClick={() => setUser(resetUserToBlank)}>
                <PackagePlus />
                Ajouter un colis
              </Link>
            </Button>
          </>
        }
      />

      {/* Pipeline */}
      <section aria-label="Colis par étape">
        {error && !counts ? (
          <div className="rounded-2xl bg-surface ring-1 ring-line">
            <ErrorState title="Les compteurs n'ont pas pu être chargés" onRetry={() => void refresh()} />
          </div>
        ) : (
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {STATUS_FLOW.map((stage) => {
              const link = STAGE_LINKS[stage.key];
              const value = counts?.[stage.key];
              const Icon = stage.icon;
              const actionable = stage.key !== "delivered" && (value ?? 0) > 0;
              return (
                <li key={stage.key}>
                  <Link
                    to={link.to}
                    className={cn(
                      "group flex h-full flex-col rounded-2xl p-5 ring-1 transition-[box-shadow,background-color] duration-200 hover:shadow-md",
                      actionable ? "bg-surface ring-line" : "bg-surface/60 ring-line"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "tnum flex size-6 items-center justify-center rounded-full text-[12px] font-bold",
                          actionable ? "bg-ink text-white" : "bg-sunken text-ink-3"
                        )}
                      >
                        {stage.step}
                      </span>
                      <Icon className="size-[18px] text-ink-4 transition-colors group-hover:text-ink-2" aria-hidden="true" />
                    </div>
                    <p className="mt-5 text-[14.5px] font-semibold text-ink-2">{stage.label}</p>
                    {value === undefined ? (
                      <Skeleton className="mt-2 h-10 w-16" />
                    ) : (
                      <p className="tnum mt-1 text-[40px] leading-none font-extrabold tracking-[-0.04em] text-ink">{value}</p>
                    )}
                    <p className="mt-2 text-[13px] text-ink-3">{link.hint}</p>
                    <span className="mt-auto flex items-center gap-1 pt-4 text-[13.5px] font-semibold text-brand-700 opacity-80 transition-opacity group-hover:opacity-100">
                      Ouvrir
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-12">
        {/* Recent */}
        <section className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line xl:col-span-8">
          <div className="flex items-center justify-between gap-4 px-5 pt-5 pb-3 sm:px-6">
            <h2 className="text-[17px] font-bold tracking-[-0.015em]">Derniers colis enregistrés</h2>
            <Link to="/admin/all-shipments" className="text-[13.5px] font-semibold text-brand-700 hover:underline">
              Tout voir
            </Link>
          </div>
          {!recent ? (
            <ul className="divide-y divide-line">
              {Array.from({ length: 5 }).map((_, i) => (
                <li key={i} className="flex items-center gap-4 px-5 py-3.5 sm:px-6">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="ml-auto h-6 w-24 rounded-full" />
                </li>
              ))}
            </ul>
          ) : recent.length === 0 ? (
            <p className="px-6 pb-6 text-[15px] text-ink-3">Aucun colis enregistré pour l'instant.</p>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/shipment/${s.id}`)}
                    className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 text-left transition-colors hover:bg-paper/70 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_7rem_auto] sm:px-6"
                  >
                    <div className="min-w-0">
                      <TrackingNumber value={s.trackingNumber} />
                      <p className="truncate text-[13px] text-ink-3">{s.fullName || s.userName}</p>
                    </div>
                    <p className="hidden truncate text-[14px] text-ink-2 sm:block">{destinationCity(s.destination)}</p>
                    <p className="hidden text-[13px] text-ink-3 sm:block">#{s.id}</p>
                    <StatusBadge status={s.status} size="sm" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Shortcuts */}
        <section className="grid gap-3 sm:grid-cols-2 xl:col-span-4 xl:grid-cols-1" aria-label="Raccourcis">
          {SHORTCUTS.map(({ to, label, text, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="group flex items-center gap-4 rounded-2xl bg-surface p-4 ring-1 ring-line transition-shadow hover:shadow-md"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-paper text-ink-2 ring-1 ring-line">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold text-ink">{label}</span>
                <span className="block truncate text-[13.5px] text-ink-3">{text}</span>
              </span>
              <ArrowRight className="size-4 text-ink-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
};

export default AdminPage;
