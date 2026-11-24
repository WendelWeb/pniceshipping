import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Inbox, PackageCheck, RotateCw, Search, UserRound, Users, X } from "lucide-react";
import { PipelineNav } from "@/admin/components/PipelineNav";
import { toast } from "sonner";
import { getAllShipments } from "../utils/shipmentQueries";
import { Shipment } from "@/types/shipment";
import { useSettings } from "@/contexts/SettingsContext";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { TrackingNumber } from "@/components/ui/copy";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { destinationCity } from "@/lib/contact";
import { money, plural, rate, weight as fmtWeight } from "@/lib/format";
import { cn } from "@/lib/utils";

interface User {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  emailAddresses: { emailAddress: string }[];
  imageUrl?: string;
  phoneNumbers: string[];
  createdAt: string;
  lastActiveAt: string;
  banned: boolean;
  twoFactorEnabled: boolean;
}

const CATEGORIES = ["Telephone", "Ordinateur Portbable", "Starlink", "Standard", "Other"];

interface ClientEntry {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  imageUrl?: string;
  available: number;
}

const MarkShipmentAsDelivered = () => {
  const { shippingRates, getRate, getSpecialItemPrice } = useSettings();
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState(false);
  const [allShipments, setAllShipments] = useState<Shipment[]>([]);
  const [shipmentsLoading, setShipmentsLoading] = useState(true);
  const [shipmentsError, setShipmentsError] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedShipmentIds, setSelectedShipmentIds] = useState<number[]>([]);
  const [searchTermUsers, setSearchTermUsers] = useState<string>("");
  const [searchTermShipments, setSearchTermShipments] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const packagesRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Feedback after a confirmed delivery
  useEffect(() => {
    if ((location.state as { success?: boolean } | null)?.success) {
      toast.success("Livraison confirmée", { description: "Les colis sont maintenant marqués comme livrés." });
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);

  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      setUsersError(false);
      const response = await fetch("https://pniceshippingbackend-2.onrender.com/api/users");
      if (!response.ok) throw new Error("Échec de la récupération des utilisateurs");
      const data = await response.json();
      setUsers(data.data);
    } catch (err) {
      console.error(err);
      setUsersError(true);
    } finally {
      setUsersLoading(false);
    }
  };

  const fetchAvailableShipments = async () => {
    try {
      setShipmentsLoading(true);
      setShipmentsError(false);
      const results = await getAllShipments();
      const available = results
        .filter((shipment) => shipment.status === "Disponible🟢")
        .map((shipment) => ({
          ...shipment,
          statusDates: Array.isArray(shipment.statusDates) ? shipment.statusDates : [],
        })) as Shipment[];
      setAllShipments(available);
    } catch (error) {
      console.error("Erreur lors de la récupération des colis disponibles:", error);
      setShipmentsError(true);
    } finally {
      setShipmentsLoading(false);
    }
  };

  useEffect(() => {
    void fetchUsers();
    void fetchAvailableShipments();
  }, []);

  // Clients: everyone with parcels waiting, first; any user can still be found by search.
  const clients: ClientEntry[] = useMemo(() => {
    const byOwner = new Map<string, number>();
    allShipments.forEach((s) => byOwner.set(s.ownerId, (byOwner.get(s.ownerId) ?? 0) + 1));
    const entries = new Map<string, ClientEntry>();
    users.forEach((u) =>
      entries.set(u.id, {
        id: u.id,
        firstName: u.firstName,
        lastName: u.lastName,
        username: u.username,
        email: u.emailAddresses?.[0]?.emailAddress ?? "",
        imageUrl: u.imageUrl,
        available: byOwner.get(u.id) ?? 0,
      })
    );
    // owners missing from the user list (e.g. company account)
    allShipments.forEach((s) => {
      if (!entries.has(s.ownerId)) {
        entries.set(s.ownerId, {
          id: s.ownerId,
          firstName: s.fullName || s.userName,
          lastName: "",
          username: s.userName,
          email: s.emailAdress,
          available: byOwner.get(s.ownerId) ?? 0,
        });
      }
    });
    return [...entries.values()].sort(
      (a, b) => b.available - a.available || `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`)
    );
  }, [users, allShipments]);

  const q = searchTermUsers.trim().toLowerCase();
  const visibleClients = q
    ? clients.filter(
        (c) =>
          `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
          (c.username ?? "").toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q)
      )
    : clients.filter((c) => c.available > 0);

  const selectedClient = clients.find((c) => c.id === selectedUserId) ?? null;
  const shipments = useMemo(
    () => (selectedUserId ? allShipments.filter((s) => s.ownerId === selectedUserId) : []),
    [allShipments, selectedUserId]
  );

  const selectClient = (id: string) => {
    setSelectedUserId(id);
    setSelectedShipmentIds([]);
    setSearchTermShipments("");
    setSelectedCategory("");
    if (window.matchMedia("(max-width: 1023px)").matches) {
      window.setTimeout(() => packagesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }
  };

  const handleSelectShipment = (id: number) => {
    setSelectedShipmentIds((prev) => (prev.includes(id) ? prev.filter((sId) => sId !== id) : [...prev, id]));
  };

  const shipmentCost = (shipment: Shipment) => {
    const poids = parseFloat(shipment.weight || "0");
    const specialPrice = getSpecialItemPrice(shipment.category);
    if (specialPrice !== null) {
      return { cost: specialPrice, isFixedRate: true, shippingRate: 0 };
    }
    const shippingRate = getRate(shipment.destination);
    return { cost: poids * shippingRate, isFixedRate: false, shippingRate };
  };

  // Nouvelle fonction pour calculer le coût total avec un seul SERVICE_FEE (dynamique)
  const calculateTotalCost = (selectedShipments: Shipment[]) => {
    let totalCost = 0;
    selectedShipments.forEach((shipment) => {
      const poids = parseFloat(shipment.weight || "0");
      const specialPrice = getSpecialItemPrice(shipment.category);
      if (specialPrice !== null) {
        totalCost += specialPrice; // Sans SERVICE_FEE
      } else {
        const shippingRate = getRate(shipment.destination);
        totalCost += poids * shippingRate; // Sans SERVICE_FEE
      }
    });
    totalCost += shippingRates.serviceFee; // Ajouter un seul SERVICE_FEE (dynamique)
    return totalCost;
  };

  const handleDeliver = () => {
    if (selectedShipmentIds.length === 0 || !selectedUserId) return;
    const selectedShipments = shipments.filter((s) => selectedShipmentIds.includes(s.id));
    const totalCost = calculateTotalCost(selectedShipments);
    navigate("/admin/confirm-delivery", {
      state: { selectedShipments, selectedUserId, totalCost },
    });
  };

  const filteredShipments = shipments.filter(
    (shipment) =>
      (shipment.trackingNumber.toLowerCase().includes(searchTermShipments.toLowerCase()) ||
        shipment.fullName.toLowerCase().includes(searchTermShipments.toLowerCase()) ||
        shipment.userName.toLowerCase().includes(searchTermShipments.toLowerCase()) ||
        shipment.emailAdress.toLowerCase().includes(searchTermShipments.toLowerCase())) &&
      (selectedCategory ? shipment.category === selectedCategory : true)
  );

  const selectedShipments = shipments.filter((s) => selectedShipmentIds.includes(s.id));
  const selectedWeight = selectedShipments.reduce((sum, s) => sum + (parseFloat(s.weight || "0") || 0), 0);
  const allVisibleSelected = filteredShipments.length > 0 && filteredShipments.every((s) => selectedShipmentIds.includes(s.id));

  const loadingAny = usersLoading || shipmentsLoading;

  return (
    <div className="space-y-6 pb-24 lg:pb-0">
      <PipelineNav current="available" />
      <PageHeader
        icon={PackageCheck}
        meta="Étape 4 sur 5"
        title="Livrer des colis"
        description="Choisissez le client présent au point de retrait, sélectionnez ses colis, puis confirmez la remise."
        actions={
          <Button
            variant="secondary"
            onClick={() => {
              void fetchUsers();
              void fetchAvailableShipments();
            }}
            disabled={loadingAny}
          >
            <RotateCw className={cn(loadingAny && "animate-spin")} />
            Actualiser
          </Button>
        }
      />

      <ol className="flex flex-wrap items-center gap-2 text-[13.5px] font-semibold" aria-label="Progression">
        {["Client", "Colis", "Confirmation"].map((label, i) => {
          const current = i === (selectedUserId ? 1 : 0);
          const done = i < (selectedUserId ? 1 : 0);
          return (
            <li key={label} className="flex items-center gap-2">
              {i > 0 && <span className="h-px w-6 bg-line-strong" aria-hidden="true" />}
              <span
                className={cn(
                  "flex items-center gap-2 rounded-full px-3 py-1.5 ring-1 ring-inset",
                  current ? "bg-ink text-white ring-ink" : done ? "bg-brand-50 text-brand-700 ring-brand-200" : "bg-surface text-ink-3 ring-line"
                )}
                aria-current={current ? "step" : undefined}
              >
                <span className="tnum">{i + 1}</span>
                {label}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Clients */}
        <section className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line lg:sticky lg:top-6 lg:col-span-4" aria-label="Clients">
          <div className="space-y-3 border-b border-line p-4">
            <h2 className="flex items-center gap-2 text-[15.5px] font-bold">
              <Users className="size-[18px] text-ink-3" aria-hidden="true" />
              {q ? "Tous les clients" : "Clients avec des colis disponibles"}
            </h2>
            <Input
              leading={<Search />}
              placeholder="Nom, nom d'utilisateur ou e-mail"
              value={searchTermUsers}
              onChange={(e) => setSearchTermUsers(e.target.value)}
              aria-label="Rechercher un client"
            />
          </div>
          <div className="max-h-[min(60vh,560px)] overflow-y-auto">
            {loadingAny && clients.length === 0 ? (
              <ul className="divide-y divide-line">
                {Array.from({ length: 6 }).map((_, i) => (
                  <li key={i} className="flex items-center gap-3 px-4 py-3">
                    <Skeleton className="size-10 rounded-full" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-40" />
                    </div>
                  </li>
                ))}
              </ul>
            ) : shipmentsError ? (
              <ErrorState title="Les colis n'ont pas pu être chargés" onRetry={() => void fetchAvailableShipments()} />
            ) : visibleClients.length === 0 ? (
              <EmptyState
                compact
                icon={q ? Search : Inbox}
                title={q ? "Aucun client trouvé" : "Aucun colis disponible"}
                description={
                  q
                    ? usersError
                      ? "La liste des clients n'a pas pu être chargée. Réessayez avec Actualiser."
                      : "Vérifiez l'orthographe du nom ou de l'e-mail."
                    : "Les colis rendus disponibles à l'étape 3 apparaîtront ici."
                }
              />
            ) : (
              <ul className="divide-y divide-line">
                {visibleClients.map((c) => {
                  const active = c.id === selectedUserId;
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => selectClient(c.id)}
                        aria-pressed={active}
                        className={cn(
                          "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors",
                          active ? "bg-brand-50" : "hover:bg-paper/70"
                        )}
                      >
                        <Avatar src={c.imageUrl} firstName={c.firstName} lastName={c.lastName} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14.5px] font-semibold text-ink">
                            {c.firstName} {c.lastName}
                          </span>
                          <span className="block truncate text-[12.5px] text-ink-3">{c.email || `@${c.username}`}</span>
                        </span>
                        {c.available > 0 && (
                          <span
                            className={cn(
                              "tnum rounded-full px-2 text-[12px] leading-6 font-bold",
                              active ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-700 ring-1 ring-brand-200 ring-inset"
                            )}
                            aria-label={`${c.available} colis disponibles`}
                          >
                            {c.available}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Parcels */}
        <section ref={packagesRef} className="scroll-mt-20 lg:col-span-8" aria-label="Colis du client">
          {!selectedClient ? (
            <div className="rounded-2xl bg-surface ring-1 ring-line">
              <EmptyState
                icon={UserRound}
                title="Sélectionnez un client"
                description="Ses colis disponibles s'afficheront ici, avec le montant à encaisser."
              />
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
              <div className="flex flex-wrap items-center gap-4 border-b border-line p-4 sm:p-5">
                <Avatar src={selectedClient.imageUrl} firstName={selectedClient.firstName} lastName={selectedClient.lastName} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[18px] font-bold tracking-[-0.015em] text-ink">
                    {selectedClient.firstName} {selectedClient.lastName}
                  </p>
                  <p className="truncate text-[13.5px] text-ink-3">
                    {selectedClient.email}
                    {selectedClient.username ? `, @${selectedClient.username}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedUserId(null)}
                  className="flex size-9 items-center justify-center rounded-lg text-ink-3 hover:bg-sunken hover:text-ink"
                  aria-label="Changer de client"
                >
                  <X className="size-5" />
                </button>
              </div>

              <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:p-5">
                <div className="flex-1">
                  <Input
                    leading={<Search />}
                    placeholder="Numéro de suivi, nom, e-mail"
                    value={searchTermShipments}
                    onChange={(e) => setSearchTermShipments(e.target.value)}
                    aria-label="Rechercher un colis"
                  />
                </div>
                <div className="sm:w-56">
                  <NativeSelect value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} aria-label="Catégorie">
                    <option value="">Toutes les catégories</option>
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              </div>

              {filteredShipments.length === 0 ? (
                <EmptyState
                  compact
                  icon={Inbox}
                  title={shipments.length === 0 ? "Aucun colis disponible pour ce client" : "Aucun colis ne correspond"}
                  description={shipments.length === 0 ? "Ses colis sont peut-être encore en transit." : undefined}
                />
              ) : (
                <ul className="divide-y divide-line">
                  <li className="flex items-center gap-3 bg-paper/60 px-4 py-2.5 text-[13px] text-ink-3 sm:px-5">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={() =>
                        setSelectedShipmentIds(
                          allVisibleSelected
                            ? selectedShipmentIds.filter((id) => !filteredShipments.some((s) => s.id === id))
                            : [...new Set([...selectedShipmentIds, ...filteredShipments.map((s) => s.id)])]
                        )
                      }
                      className="size-4 accent-brand-600"
                      id="select-all-parcels"
                    />
                    <label htmlFor="select-all-parcels" className="font-medium">
                      Tout sélectionner ({filteredShipments.length})
                    </label>
                  </li>
                  {filteredShipments.map((shipment) => {
                    const { cost, isFixedRate, shippingRate } = shipmentCost(shipment);
                    const checked = selectedShipmentIds.includes(shipment.id);
                    return (
                      <li key={shipment.id}>
                        <label
                          className={cn(
                            "flex cursor-pointer items-start gap-3 px-4 py-4 transition-colors sm:px-5",
                            checked ? "bg-brand-50/70" : "hover:bg-paper/60"
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleSelectShipment(shipment.id)}
                            className="mt-1 size-5 shrink-0 accent-brand-600"
                          />
                          <span className="grid min-w-0 flex-1 gap-x-6 gap-y-1 sm:grid-cols-[minmax(0,1fr)_auto]">
                            <span className="min-w-0">
                              <TrackingNumber value={shipment.trackingNumber} />
                              <span className="block truncate text-[13px] text-ink-3">
                                {shipment.category}, {destinationCity(shipment.destination)}
                              </span>
                            </span>
                            <span className="text-left sm:text-right">
                              <span className="tnum block text-[15px] font-semibold text-ink">{money(cost)}</span>
                              <span className="tnum block text-[12.5px] text-ink-3">
                                {isFixedRate ? "Prix fixe" : `${fmtWeight(shipment.weight)} × ${rate(shippingRate)}`}
                              </span>
                            </span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Summary bar */}
      {selectedShipmentIds.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur-md lg:left-[264px] print-hidden">
          <div className="mx-auto flex max-w-[1480px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6 lg:px-10">
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px] font-semibold text-ink">
                {plural(selectedShipmentIds.length, "colis")}, {fmtWeight(selectedWeight)}
              </p>
              <p className="text-[12.5px] text-ink-3">Inclut un seul frais de service de {money(shippingRates.serviceFee)}</p>
            </div>
            <p className="tnum text-[26px] font-extrabold tracking-[-0.03em] text-ink">
              {money(calculateTotalCost(selectedShipments))}
            </p>
            <Button size="lg" onClick={handleDeliver}>
              Continuer
              <ArrowRight />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MarkShipmentAsDelivered;
