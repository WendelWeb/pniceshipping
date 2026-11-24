import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CalendarPlus,
  ChevronRight,
  LayoutGrid,
  Mail,
  PackageCheck,
  PackagePlus,
  PackageSearch,
  Rows3,
  Search,
  ShieldCheck,
  Truck,
  UserRound,
  Users,
  UserX,
  X,
} from "lucide-react";
import { UserType } from "@/types/user";
import { useUserContext } from "@/contexts/UserContext";
import { useAdminCounts } from "@/admin/AdminCounts";
import { PageHeader, StatCard } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Segmented } from "@/components/ui/segmented";
import { CopyButton, TrackingNumber } from "@/components/ui/copy";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { STATUS, STATUS_FLOW, type StatusKey } from "@/lib/status";
import { date, dateShort, plural } from "@/lib/format";
import { destinationCity } from "@/lib/contact";
import { cn } from "@/lib/utils";

type ClientUser = UserType & { hasImage?: boolean };

const SORT_OPTIONS = [
  { label: "Nom (A-Z)", value: "name_asc" },
  { label: "Nom (Z-A)", value: "name_desc" },
  { label: "Inscription (plus récents)", value: "date_newest" },
  { label: "Inscription (plus anciens)", value: "date_oldest" },
  { label: "Dernière connexion (plus récents)", value: "last_active_newest" },
  { label: "Dernière connexion (plus anciens)", value: "last_active_oldest" },
  { label: "Nom d'utilisateur (A-Z)", value: "username_asc" },
  { label: "Nom d'utilisateur (Z-A)", value: "username_desc" },
  { label: "Nombre de colis", value: "parcels_desc" },
];

type Segment = "all" | "active" | "ready" | "new" | "none";

const PAGE = 36;
const DAY = 24 * 60 * 60 * 1000;

interface OwnerStats {
  total: number;
  active: number;
  byStatus: Record<StatusKey, number>;
  recent: { id: number; trackingNumber: string; status: string; destination: string; date: string | null }[];
}

const emptyStats = (): OwnerStats => ({
  total: 0,
  active: 0,
  byStatus: { pending: 0, received: 0, transit: 0, available: 0, delivered: 0 },
  recent: [],
});

const KEY_BY_VALUE = new Map(STATUS_FLOW.map((s) => [s.value, s.key]));

/** Parcel mix of a client as one segmented bar. */
function ParcelBar({ stats }: { stats: OwnerStats | undefined }) {
  if (!stats || stats.total === 0) {
    return <div className="h-1.5 rounded-full bg-sunken" aria-label="Aucun colis" />;
  }
  return (
    <div className="flex h-1.5 gap-[2px] overflow-hidden rounded-full" role="img" aria-label={`${stats.total} colis`}>
      {STATUS_FLOW.map((s) =>
        stats.byStatus[s.key] > 0 ? (
          <span key={s.key} className={cn("h-full", s.dot)} style={{ flexGrow: stats.byStatus[s.key] }} />
        ) : null
      )}
    </div>
  );
}

const UserList = () => {
  const navigate = useNavigate();
  const { setUser } = useUserContext();
  const { rows } = useAdminCounts();
  const [users, setUsers] = useState<ClientUser[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [sortOption, setSortOption] = useState<string>("name_asc");
  const [segment, setSegment] = useState<Segment>("all");
  const [view, setView] = useState<"cards" | "list">("cards");
  const [limit, setLimit] = useState(PAGE);
  const [selected, setSelected] = useState<ClientUser | null>(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch("https://pniceshippingbackend-2.onrender.com/api/users");
      if (!response.ok) {
        throw new Error("Échec de la récupération des utilisateurs");
      }
      const data = await response.json();
      setUsers(data.data);
    } catch (err) {
      console.log(err);
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchUsers();
  }, []);

  // The users API sleeps when idle; tell the admin why it takes time.
  useEffect(() => {
    if (!loading) {
      setSlow(false);
      return;
    }
    const id = window.setTimeout(() => setSlow(true), 4000);
    return () => window.clearTimeout(id);
  }, [loading]);

  useEffect(() => setLimit(PAGE), [searchTerm, sortOption, segment]);

  // Parcels per customer, from the snapshot already loaded by the admin shell
  const perOwner = useMemo(() => {
    const map = new Map<string, OwnerStats>();
    [...(rows ?? [])]
      .sort((a, b) => b.id - a.id)
      .forEach((s) => {
        const entry = map.get(s.ownerId) ?? emptyStats();
        entry.total++;
        const key = KEY_BY_VALUE.get(s.status);
        if (key) entry.byStatus[key]++;
        if (s.status !== STATUS.delivered) entry.active++;
        if (entry.recent.length < 6) {
          const history = Array.isArray(s.statusDates) ? (s.statusDates as { date: string }[]) : [];
          entry.recent.push({
            id: s.id,
            trackingNumber: s.trackingNumber,
            status: s.status,
            destination: s.destination,
            date: history.length ? history[history.length - 1].date : null,
          });
        }
        map.set(s.ownerId, entry);
      });
    return map;
  }, [rows]);

  const now = Date.now();
  const isNew = (u: ClientUser) => now - new Date(u.createdAt).getTime() < 30 * DAY;

  const segmentCounts = useMemo(
    () => ({
      all: users.length,
      active: users.filter((u) => (perOwner.get(u.id)?.active ?? 0) > 0).length,
      ready: users.filter((u) => (perOwner.get(u.id)?.byStatus.available ?? 0) > 0).length,
      new: users.filter((u) => now - new Date(u.createdAt).getTime() < 30 * DAY).length,
      none: users.filter((u) => !perOwner.get(u.id)).length,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [users, perOwner]
  );

  // Fonction de tri
  const sortUsers = (list: ClientUser[]) => {
    return [...list].sort((a, b) => {
      switch (sortOption) {
        case "name_asc":
          return (a.firstName ?? "").localeCompare(b.firstName ?? "");
        case "name_desc":
          return (b.firstName ?? "").localeCompare(a.firstName ?? "");
        case "date_newest":
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case "date_oldest":
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case "last_active_newest":
          return new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime();
        case "last_active_oldest":
          return new Date(a.lastActiveAt).getTime() - new Date(b.lastActiveAt).getTime();
        case "username_asc":
          return (a.username ?? "").localeCompare(b.username ?? "");
        case "username_desc":
          return (b.username ?? "").localeCompare(a.username ?? "");
        case "parcels_desc":
          return (perOwner.get(b.id)?.total ?? 0) - (perOwner.get(a.id)?.total ?? 0);
        default:
          return 0;
      }
    });
  };

  const q = searchTerm.toLowerCase();
  const filteredUsers = sortUsers(
    users.filter((user) => {
      const matches = [user.firstName, user.lastName, user.username, ...(user.emailAddresses ?? []).map((e) => e.emailAddress)].some(
        (field) => (field ?? "").toLowerCase().includes(q)
      );
      if (!matches) return false;
      const stats = perOwner.get(user.id);
      switch (segment) {
        case "active":
          return (stats?.active ?? 0) > 0;
        case "ready":
          return (stats?.byStatus.available ?? 0) > 0;
        case "new":
          return isNew(user);
        case "none":
          return !stats;
        default:
          return true;
      }
    })
  );
  const shown = filteredUsers.slice(0, limit);

  const addParcelFor = (user: ClientUser) => {
    setUser(user);
    navigate("/admin/add-shipment", { state: { user } });
  };

  const email = (u: ClientUser) => u.emailAddresses?.[0]?.emailAddress ?? "";

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Users}
        title="Clients"
        description={
          loading
            ? "Chargement des comptes…"
            : `${plural(users.length, "compte")} client${users.length > 1 ? "s" : ""}. Cliquez sur un client pour voir sa fiche.`
        }
        actions={
          <Button asChild variant="secondary">
            <Link to="/admin/available-shipments">
              <Truck />
              Livrer des colis
            </Link>
          </Button>
        }
      />

      {/* Key figures, also used as filters */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Comptes clients"
          value={loading ? "…" : segmentCounts.all}
          icon={Users}
          tone="ink"
          onClick={() => setSegment("all")}
          active={segment === "all"}
        />
        <StatCard
          label="Avec des colis en cours"
          value={loading || !rows ? "…" : segmentCounts.active}
          icon={PackageSearch}
          tone="harbor"
          onClick={() => setSegment("active")}
          active={segment === "active"}
        />
        <StatCard
          label="Colis prêts au retrait"
          value={loading || !rows ? "…" : segmentCounts.ready}
          hint="Clients à prévenir"
          icon={PackageCheck}
          tone="brand"
          onClick={() => setSegment("ready")}
          active={segment === "ready"}
        />
        <StatCard
          label="Nouveaux (30 jours)"
          value={loading ? "…" : segmentCounts.new}
          icon={CalendarPlus}
          tone="spark"
          onClick={() => setSegment("new")}
          active={segment === "new"}
        />
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex-1 lg:max-w-md">
          <Input
            leading={<Search />}
            placeholder="Nom, e-mail ou nom d'utilisateur"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Rechercher un client"
            trailing={
              searchTerm ? (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="flex size-8 items-center justify-center rounded-md text-ink-3 hover:bg-sunken hover:text-ink"
                  aria-label="Effacer la recherche"
                >
                  <X className="size-4" />
                </button>
              ) : null
            }
          />
        </div>
        <div className="flex flex-1 flex-wrap items-center gap-2 lg:justify-end">
          <Segmented<Segment>
            size="sm"
            label="Filtrer les clients"
            value={segment}
            onChange={setSegment}
            options={[
              { value: "all", label: "Tous" },
              { value: "active", label: "En cours" },
              { value: "ready", label: "À livrer" },
              { value: "new", label: "Nouveaux" },
              { value: "none", label: "Sans colis" },
            ]}
            className="w-fit max-w-full"
          />
          <div className="w-full sm:w-60">
            <NativeSelect value={sortOption} onChange={(e) => setSortOption(e.target.value)} aria-label="Trier les clients" selectSize="sm">
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  Trier : {option.label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <Segmented<"cards" | "list">
            size="sm"
            label="Affichage"
            value={view}
            onChange={setView}
            options={[
              { value: "cards", label: <span className="sr-only sm:not-sr-only">Cartes</span>, icon: LayoutGrid },
              { value: "list", label: <span className="sr-only sm:not-sr-only">Liste</span>, icon: Rows3 },
            ]}
          />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-3">
          {slow && (
            <p className="rounded-xl bg-spark-50 px-4 py-3 text-[14px] text-spark-800 ring-1 ring-spark-200" role="status">
              Le serveur des comptes se réveille, cela peut prendre jusqu'à une minute.
            </p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="space-y-4 rounded-2xl bg-surface p-5 ring-1 ring-line">
                <div className="flex items-center gap-3">
                  <Skeleton className="size-12 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                </div>
                <Skeleton className="h-1.5 w-full rounded-full" />
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-surface ring-1 ring-line">
          <ErrorState title="La liste des clients n'a pas pu être chargée" description={error} onRetry={() => void fetchUsers()} />
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="rounded-2xl bg-surface ring-1 ring-line">
          <EmptyState
            icon={UserX}
            title="Aucun client ne correspond"
            description="Vérifiez l'orthographe, cherchez par e-mail ou changez de filtre."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearchTerm("");
                  setSegment("all");
                  setSortOption("name_asc");
                }}
              >
                Réinitialiser
              </Button>
            }
          />
        </div>
      ) : view === "cards" ? (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4">
          {shown.map((user) => {
            const stats = perOwner.get(user.id);
            return (
              <li key={user.id} className="min-w-0">
                <article className="group flex h-full flex-col rounded-2xl bg-surface ring-1 ring-line transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-lg">
                  <button
                    type="button"
                    onClick={() => setSelected(user)}
                    className="flex flex-1 flex-col gap-4 rounded-t-2xl p-5 text-left"
                    aria-label={`Ouvrir la fiche de ${user.firstName} ${user.lastName}`}
                  >
                    <div className="flex items-center gap-3.5">
                      <Avatar
                        src={user.imageUrl}
                        hasImage={user.hasImage}
                        firstName={user.firstName}
                        lastName={user.lastName}
                        seed={user.id}
                        size="lg"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 truncate text-[16px] font-bold tracking-[-0.015em] text-ink">
                          <span className="truncate">
                            {user.firstName} {user.lastName}
                          </span>
                          {user.twoFactorEnabled && <ShieldCheck className="size-3.5 shrink-0 text-brand-600" aria-label="Double authentification" />}
                        </p>
                        <p className="truncate text-[13px] text-ink-3">{email(user)}</p>
                        <p className="truncate text-[12px] text-ink-4">Client depuis {date(user.createdAt)}</p>
                      </div>
                      <ChevronRight className="size-5 shrink-0 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:text-ink-2" />
                    </div>
                    <div className="space-y-2">
                      <ParcelBar stats={stats} />
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-3">
                        {rows === null ? (
                          <Skeleton className="h-3 w-32" />
                        ) : stats ? (
                          <>
                            <span className="font-semibold text-ink">{plural(stats.total, "colis", "colis")}</span>
                            {stats.active > 0 && <span>{stats.active} en cours</span>}
                            {stats.byStatus.available > 0 && (
                              <span className="font-semibold text-brand-700">{stats.byStatus.available} à retirer</span>
                            )}
                          </>
                        ) : (
                          <span>Aucun colis pour l'instant</span>
                        )}
                        {isNew(user) && (
                          <Badge tone="spark" size="sm" className="ml-auto">
                            Nouveau
                          </Badge>
                        )}
                        {user.banned && (
                          <Badge tone="danger" size="sm">
                            Banni
                          </Badge>
                        )}
                      </div>
                    </div>
                  </button>
                  <div className="flex gap-2 border-t border-line p-3">
                    <Button asChild size="sm" variant="secondary" className="flex-1">
                      <Link to={`/client-shipments/${user.id}`}>
                        <PackageSearch />
                        Colis
                      </Link>
                    </Button>
                    <Button size="sm" variant="soft" className="flex-1" onClick={() => addParcelFor(user)}>
                      <PackagePlus />
                      Ajouter
                    </Button>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
          <ul className="divide-y divide-line">
            {shown.map((user) => {
              const stats = perOwner.get(user.id);
              return (
                <li key={user.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(user)}
                    className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3 text-left transition-colors hover:bg-paper/70 sm:px-5 lg:grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_9rem_9rem_auto]"
                  >
                    <Avatar src={user.imageUrl} hasImage={user.hasImage} firstName={user.firstName} lastName={user.lastName} seed={user.id} />
                    <span className="min-w-0">
                      <span className="block truncate text-[14.5px] font-semibold text-ink">
                        {user.firstName} {user.lastName}
                      </span>
                      <span className="block truncate text-[12.5px] text-ink-3">{email(user)}</span>
                    </span>
                    <span className="hidden lg:block">
                      <ParcelBar stats={stats} />
                      <span className="mt-1 block text-[12px] text-ink-3">
                        {stats ? `${plural(stats.total, "colis", "colis")}, ${stats.active} en cours` : "Aucun colis"}
                      </span>
                    </span>
                    <span className="hidden text-[13px] text-ink-3 lg:block">Inscrit le {dateShort(user.createdAt)}</span>
                    <span className="hidden text-[13px] text-ink-3 lg:block">Actif le {dateShort(user.lastActiveAt)}</span>
                    <ChevronRight className="size-4 text-ink-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {!loading && !error && filteredUsers.length > limit && (
        <div className="flex flex-col items-center gap-2 pt-2">
          <p className="text-[13px] text-ink-3">
            {shown.length} affichés sur {filteredUsers.length}
          </p>
          <Button variant="secondary" onClick={() => setLimit((l) => l + PAGE)}>
            Afficher {Math.min(PAGE, filteredUsers.length - limit)} de plus
          </Button>
        </div>
      )}

      {/* Client profile */}
      <Dialog
        open={!!selected}
        onClose={() => setSelected(null)}
        variant="side"
        title={selected ? `${selected.firstName} ${selected.lastName}` : ""}
        description={selected ? `@${selected.username || "—"}, client depuis ${date(selected.createdAt)}` : undefined}
        icon={UserRound}
        tone="brand"
        footer={
          selected && (
            <>
              <Button variant="secondary" onClick={() => addParcelFor(selected)}>
                <PackagePlus />
                Ajouter un colis
              </Button>
              <Button asChild>
                <Link to={`/client-shipments/${selected.id}`}>
                  <PackageSearch />
                  Tous ses colis
                </Link>
              </Button>
            </>
          )
        }
      >
        {selected &&
          (() => {
            const stats = perOwner.get(selected.id);
            return (
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <Avatar
                    src={selected.imageUrl}
                    hasImage={selected.hasImage}
                    firstName={selected.firstName}
                    lastName={selected.lastName}
                    seed={selected.id}
                    size="xl"
                  />
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap gap-1.5">
                      {isNew(selected) && <Badge tone="spark" size="sm">Nouveau</Badge>}
                      {selected.twoFactorEnabled ? (
                        <Badge tone="brand" size="sm">
                          <ShieldCheck />
                          Double authentification
                        </Badge>
                      ) : (
                        <Badge size="sm">Sans double authentification</Badge>
                      )}
                      {selected.banned && <Badge tone="danger" size="sm">Banni</Badge>}
                    </div>
                    <p className="text-[13px] text-ink-3">Dernière activité le {date(selected.lastActiveAt)}</p>
                  </div>
                </div>

                <dl className="divide-y divide-line rounded-xl bg-paper px-4 ring-1 ring-line">
                  <div className="flex items-center justify-between gap-3 py-3">
                    <dt className="text-[13px] text-ink-3">E-mail</dt>
                    <dd className="flex min-w-0 items-center gap-1">
                      <a href={`mailto:${email(selected)}`} className="truncate text-[14px] font-medium text-ink hover:text-brand-700 hover:underline">
                        {email(selected)}
                      </a>
                      <CopyButton value={email(selected)} size="sm" label="Copier l'e-mail" />
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-3">
                    <dt className="text-[13px] text-ink-3">Téléphone</dt>
                    <dd className="text-[14px] font-medium text-ink">
                      {selected.phoneNumbers?.length ? String(selected.phoneNumbers[0]) : <span className="text-ink-4">Non renseigné</span>}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-3">
                    <dt className="text-[13px] text-ink-3">Identifiant</dt>
                    <dd className="flex min-w-0 items-center gap-1">
                      <span className="code-zero truncate font-mono text-[12.5px] text-ink-2">{selected.id}</span>
                      <CopyButton value={selected.id} size="sm" label="Copier l'identifiant" />
                    </dd>
                  </div>
                </dl>

                <div>
                  <h3 className="text-[15px] font-bold text-ink">Colis par étape</h3>
                  <ul className="mt-3 grid grid-cols-5 gap-1.5">
                    {STATUS_FLOW.map((s) => {
                      const Icon = s.icon;
                      const n = stats?.byStatus[s.key] ?? 0;
                      return (
                        <li
                          key={s.key}
                          className={cn(
                            "flex flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-center ring-1 ring-inset",
                            n > 0 ? s.badge : "bg-surface text-ink-4 ring-line"
                          )}
                          title={s.label}
                        >
                          <Icon className="size-4" aria-hidden="true" />
                          <span className="tnum text-[17px] leading-none font-extrabold">{n}</span>
                          <span className="w-full truncate text-[10.5px] font-semibold">{s.label}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div>
                  <h3 className="text-[15px] font-bold text-ink">Derniers colis</h3>
                  {!stats ? (
                    <p className="mt-2 text-[14px] text-ink-3">Ce client n'a encore aucun colis.</p>
                  ) : (
                    <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl ring-1 ring-line">
                      {stats.recent.map((p) => (
                        <li key={p.id}>
                          <Link to={`/shipment/${p.id}`} className="flex items-center gap-3 px-3.5 py-3 transition-colors hover:bg-paper/70">
                            <span className="min-w-0 flex-1">
                              <TrackingNumber value={p.trackingNumber} size="sm" />
                              <span className="block text-[12px] text-ink-3">
                                {destinationCity(p.destination)}
                                {p.date ? `, ${dateShort(p.date)}` : ""}
                              </span>
                            </span>
                            <StatusBadge status={p.status} size="sm" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <a
                  href={`mailto:${email(selected)}`}
                  className="flex items-center justify-center gap-2 rounded-xl py-3 text-[14px] font-semibold text-brand-700 ring-1 ring-line transition-colors hover:bg-paper"
                >
                  <Mail className="size-4" />
                  Écrire à ce client
                </a>
              </div>
            );
          })()}
      </Dialog>
    </div>
  );
};

export default UserList;
