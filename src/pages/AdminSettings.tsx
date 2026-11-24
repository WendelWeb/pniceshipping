import { useState, useEffect, useRef, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CircleDollarSign, Loader2, Plus, RotateCcw, Save, Settings, Tags, Trash2, X } from "lucide-react";
import {
  getShippingRates,
  getSpecialItems,
  updateShippingRates,
  updateSpecialItems,
  addSpecialItem,
  deleteSpecialItem,
  updateSpecialItem,
  ShippingRates,
  SpecialItem,
  SpecialItemsConfig,
} from "@/utils/settingsQueries";
import { useUser } from "@clerk/clerk-react";
import { toast } from "sonner";
import { useSettings } from "@/contexts/SettingsContext";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { GROUPS, groupOf } from "@/components/home/FixedPrices";
import { money, rate } from "@/lib/format";
import { cn } from "@/lib/utils";

type SaveState = "idle" | "saving" | "saved" | "error";

const CATEGORY_LABELS: Record<SpecialItem["category"], string> = {
  phone: "Téléphone",
  computer: "Ordinateur",
  other: "Autre",
};

export default function AdminSettings() {
  // Log pour utiliser updateSpecialItems (disponible pour usage futur)
  console.log("updateSpecialItems function available:", typeof updateSpecialItems);

  const { user } = useUser();
  const { refetchSettings } = useSettings();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);

  // Shipping rates
  const [shippingRates, setShippingRates] = useState<ShippingRates>({
    serviceFee: 10,
    rateCapHaitien: 4.5,
    ratePortAuPrince: 5,
  });
  const [savedRates, setSavedRates] = useState<ShippingRates | null>(null);

  // Special items
  const [specialItems, setSpecialItems] = useState<SpecialItemsConfig>({ items: [] });
  const [showAddItem, setShowAddItem] = useState(false);
  const [newItem, setNewItem] = useState({
    name: "",
    price: 0,
    category: "phone" as "phone" | "computer" | "other",
  });
  const [adding, setAdding] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<SpecialItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [rowState, setRowState] = useState<Record<string, SaveState>>({});

  // Debounce timer for auto-save
  const debounceTimers = useRef<{ [key: string]: ReturnType<typeof setTimeout> }>({});

  useEffect(() => {
    loadSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      setLoadError(false);
      const [rates, items] = await Promise.all([getShippingRates(), getSpecialItems()]);
      setShippingRates(rates);
      setSavedRates(rates);
      setSpecialItems(items);
    } catch (error) {
      console.error("Error loading settings:", error);
      setLoadError(true);
      toast.error("Erreur lors du chargement des paramètres");
    } finally {
      setLoading(false);
    }
  };

  const ratesDirty =
    savedRates !== null &&
    (savedRates.serviceFee !== shippingRates.serviceFee ||
      savedRates.rateCapHaitien !== shippingRates.rateCapHaitien ||
      savedRates.ratePortAuPrince !== shippingRates.ratePortAuPrince);
  const ratesValid = [shippingRates.serviceFee, shippingRates.rateCapHaitien, shippingRates.ratePortAuPrince].every(
    (n) => Number.isFinite(n) && n >= 0
  );

  const handleSaveShippingRates = async () => {
    if (!ratesValid) {
      toast.error("Tarifs invalides", { description: "Chaque montant doit être un nombre positif." });
      return;
    }
    try {
      setSaving(true);
      const success = await updateShippingRates(shippingRates, user?.id);
      if (success) {
        setSavedRates(shippingRates);
        void refetchSettings();
        toast.success("Tarifs mis à jour", { description: "Le site et le calculateur utilisent déjà les nouveaux montants." });
      } else {
        toast.error("Erreur lors de la mise à jour");
      }
    } catch (error) {
      console.error("Error saving shipping rates:", error);
      toast.error("Erreur lors de la sauvegarde");
    } finally {
      setSaving(false);
    }
  };

  // Update special item with debounced save
  const handleUpdateSpecialItemInput = useCallback(
    (itemId: string, updates: Partial<Omit<SpecialItem, "id">>) => {
      setSpecialItems((prev) => ({
        items: prev.items.map((item) => (item.id === itemId ? { ...item, ...updates } : item)),
      }));
      setRowState((prev) => ({ ...prev, [itemId]: "saving" }));

      if (debounceTimers.current[itemId]) {
        clearTimeout(debounceTimers.current[itemId]);
      }

      debounceTimers.current[itemId] = setTimeout(async () => {
        try {
          const success = await updateSpecialItem(itemId, updates, user?.id);
          if (success) {
            console.log("Auto-saved:", itemId);
            setRowState((prev) => ({ ...prev, [itemId]: "saved" }));
            void refetchSettings();
            setTimeout(() => setRowState((prev) => (prev[itemId] === "saved" ? { ...prev, [itemId]: "idle" } : prev)), 1800);
          } else {
            setRowState((prev) => ({ ...prev, [itemId]: "error" }));
            toast.error("Erreur lors de la sauvegarde");
            await loadSettings();
          }
        } catch (error) {
          console.error("Error auto-saving item:", error);
          setRowState((prev) => ({ ...prev, [itemId]: "error" }));
          toast.error("Erreur lors de la sauvegarde");
          await loadSettings();
        }
      }, 1000);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user?.id]
  );

  // For category changes, save immediately (no typing involved)
  const handleUpdateSpecialItemImmediate = async (itemId: string, updates: Partial<SpecialItem>) => {
    setSpecialItems((prev) => ({
      items: prev.items.map((item) => (item.id === itemId ? { ...item, ...updates } : item)),
    }));
    setRowState((prev) => ({ ...prev, [itemId]: "saving" }));
    try {
      const success = await updateSpecialItem(itemId, updates, user?.id);
      if (success) {
        setRowState((prev) => ({ ...prev, [itemId]: "saved" }));
        void refetchSettings();
        setTimeout(() => setRowState((prev) => (prev[itemId] === "saved" ? { ...prev, [itemId]: "idle" } : prev)), 1800);
      } else {
        setRowState((prev) => ({ ...prev, [itemId]: "error" }));
        toast.error("Erreur lors de la mise à jour");
        await loadSettings();
      }
    } catch (error) {
      console.error("Error updating item:", error);
      setRowState((prev) => ({ ...prev, [itemId]: "error" }));
      toast.error("Erreur lors de la mise à jour");
      await loadSettings();
    }
  };

  const handleDeleteSpecialItem = async (itemId: string) => {
    try {
      setDeleting(true);
      const success = await deleteSpecialItem(itemId, user?.id);
      if (success) {
        await loadSettings();
        void refetchSettings();
        toast.success("Article supprimé");
        setItemToDelete(null);
      } else {
        toast.error("Erreur lors de la suppression");
      }
    } catch (error) {
      console.error("Error deleting item:", error);
      toast.error("Erreur lors de la suppression");
    } finally {
      setDeleting(false);
    }
  };

  const handleAddSpecialItem = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newItem.name || newItem.price < 0 || !Number.isFinite(newItem.price)) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }
    try {
      setAdding(true);
      const success = await addSpecialItem(newItem, user?.id);
      if (success) {
        await loadSettings();
        void refetchSettings();
        setShowAddItem(false);
        setNewItem({ name: "", price: 0, category: "phone" });
        toast.success("Article ajouté", { description: newItem.name });
      } else {
        toast.error("Erreur lors de l'ajout");
      }
    } catch (error) {
      console.error("Error adding item:", error);
      toast.error("Erreur lors de l'ajout");
    } finally {
      setAdding(false);
    }
  };

  const rateFields: { key: keyof ShippingRates; label: string; hint: string; unit: string; tone: string }[] = [
    { key: "serviceFee", label: "Frais de service", hint: "Un seul par retrait, quel que soit le nombre de colis.", unit: "$", tone: "bg-spark-500" },
    { key: "rateCapHaitien", label: "Cap-Haïtien", hint: "Prix par livre pour les deux points du Cap.", unit: "$ / lb", tone: "bg-brand-600" },
    { key: "ratePortAuPrince", label: "Port-au-Prince", hint: "Prix par livre pour Delmas 33.", unit: "$ / lb", tone: "bg-harbor-500" },
  ];

  const grouped = GROUPS.map((g) => ({
    group: g,
    items: specialItems.items.filter((i) => groupOf(i) === g.key),
  })).filter((g) => g.items.length > 0);

  if (loadError && !loading) {
    return (
      <div className="space-y-6">
        <PageHeader icon={Settings} tone="ink" title="Paramètres" />
        <div className="rounded-2xl bg-surface ring-1 ring-line">
          <ErrorState title="Les paramètres n'ont pas pu être chargés" onRetry={() => void loadSettings()} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24">
      <PageHeader
        icon={Settings}
        tone="ink"
        title="Paramètres"
        description="Les tarifs et prix fixes affichés sur le site, utilisés par le calculateur et pour chaque livraison."
      />

      {/* Rates */}
      <section className="rounded-2xl bg-surface ring-1 ring-line" aria-labelledby="rates-title">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-200 ring-inset">
              <CircleDollarSign className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="rates-title" className="text-[17px] font-bold tracking-[-0.015em]">
                Tarifs d'expédition
              </h2>
              <p className="text-[13.5px] text-ink-3">Appliqués aux colis standard, au poids.</p>
            </div>
          </div>
          {!loading && (
            <p className="rounded-xl bg-paper px-3.5 py-2 text-[13px] text-ink-3 ring-1 ring-line">
              Exemple, 3 lb vers Cap-Haïtien{" "}:{" "}
              <span className="tnum font-bold text-ink">
                {money(3 * (shippingRates.rateCapHaitien || 0) + (shippingRates.serviceFee || 0))}
              </span>
            </p>
          )}
        </div>
        <div className="grid gap-4 p-5 sm:p-6 md:grid-cols-3">
          {rateFields.map((f) => (
            <div key={f.key} className="relative overflow-hidden rounded-xl bg-paper p-4 ring-1 ring-line">
              <span className={cn("absolute inset-x-0 top-0 h-1", f.tone)} aria-hidden="true" />
              {loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-11 w-full" />
                </div>
              ) : (
                <Field label={f.label} htmlFor={`rate-${f.key}`} hint={f.hint}>
                  <Input
                    id={`rate-${f.key}`}
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    value={Number.isFinite(shippingRates[f.key]) ? shippingRates[f.key] : ""}
                    onChange={(e) =>
                      setShippingRates({
                        ...shippingRates,
                        [f.key]: parseFloat(e.target.value),
                      })
                    }
                    inputSize="lg"
                    className="tnum text-[20px] font-extrabold sm:text-[20px]"
                    trailing={<span className="pr-2.5 text-[13px] font-medium">{f.unit}</span>}
                  />
                </Field>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Fixed prices */}
      <section className="rounded-2xl bg-surface ring-1 ring-line" aria-labelledby="items-title">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-spark-50 text-spark-700 ring-1 ring-spark-200 ring-inset">
              <Tags className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="items-title" className="text-[17px] font-bold tracking-[-0.015em]">
                Articles à prix fixe
              </h2>
              <p className="text-[13.5px] text-ink-3">
                Enregistrés automatiquement pendant la saisie. Prix à 0{" "}: masqué sur le site.
              </p>
            </div>
          </div>
          <Button onClick={() => setShowAddItem((v) => !v)} variant={showAddItem ? "secondary" : "primary"}>
            {showAddItem ? <X /> : <Plus />}
            {showAddItem ? "Annuler" : "Ajouter un article"}
          </Button>
        </div>

        <AnimatePresence initial={false}>
          {showAddItem && (
            <motion.form
              onSubmit={handleAddSpecialItem}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-b border-line bg-brand-50/50"
            >
              <div className="grid gap-4 p-5 sm:grid-cols-[1fr_10rem_12rem_auto] sm:items-end sm:p-6">
                <Field label="Nom" htmlFor="new-item-name">
                  <Input
                    id="new-item-name"
                    value={newItem.name}
                    onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                    placeholder="Ex. : iPhone 18"
                    autoFocus
                  />
                </Field>
                <Field label="Prix" htmlFor="new-item-price">
                  <Input
                    id="new-item-price"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={Number.isFinite(newItem.price) ? newItem.price : ""}
                    onChange={(e) => setNewItem({ ...newItem, price: parseFloat(e.target.value) })}
                    trailing={<span className="pr-2.5 text-[13px]">$</span>}
                  />
                </Field>
                <Field label="Catégorie" htmlFor="new-item-cat">
                  <NativeSelect
                    id="new-item-cat"
                    value={newItem.category}
                    onChange={(e) => setNewItem({ ...newItem, category: e.target.value as "phone" | "computer" | "other" })}
                  >
                    <option value="phone">Téléphone</option>
                    <option value="computer">Ordinateur</option>
                    <option value="other">Autre</option>
                  </NativeSelect>
                </Field>
                <Button type="submit" loading={adding} loadingText="Ajout…">
                  <Check />
                  Ajouter
                </Button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {loading ? (
          <div className="space-y-2 p-5 sm:p-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="divide-y divide-line">
            {grouped.map(({ group, items }) => {
              const GIcon = group.icon;
              return (
                <div key={group.key}>
                  <div className="flex items-center gap-2 bg-paper/70 px-5 py-2.5 text-[13px] font-semibold text-ink-2 sm:px-6">
                    <GIcon className="size-4 text-ink-3" aria-hidden="true" />
                    {group.label}
                    <span className="tnum rounded-full bg-sunken px-1.5 text-[11.5px] text-ink-3">{items.length}</span>
                  </div>
                  <ul className="divide-y divide-line">
                    {items.map((item) => {
                      const state = rowState[item.id] ?? "idle";
                      return (
                        <li
                          key={item.id}
                          className="grid gap-3 px-5 py-3 sm:grid-cols-[minmax(0,1fr)_9rem_10rem_6.5rem] sm:items-center sm:px-6"
                        >
                          <label className="sr-only" htmlFor={`item-name-${item.id}`}>
                            Nom de l'article
                          </label>
                          <input
                            id={`item-name-${item.id}`}
                            type="text"
                            value={item.name}
                            onChange={(e) => handleUpdateSpecialItemInput(item.id, { name: e.target.value })}
                            className="h-10 w-full rounded-lg bg-transparent px-2.5 text-[15px] font-semibold text-ink ring-1 ring-transparent transition-shadow outline-none hover:ring-line focus-visible:bg-surface focus-visible:ring-2 focus-visible:ring-brand-600"
                            placeholder="Nom de l'article"
                          />
                          <div className="flex items-center gap-2 sm:contents">
                            <div className="relative flex-1">
                              <label className="sr-only" htmlFor={`item-price-${item.id}`}>
                                Prix
                              </label>
                              <input
                                id={`item-price-${item.id}`}
                                type="number"
                                inputMode="decimal"
                                value={item.price}
                                onChange={(e) =>
                                  handleUpdateSpecialItemInput(item.id, { price: parseFloat(e.target.value) || 0 })
                                }
                                className={cn(
                                  "tnum h-10 w-full rounded-lg bg-surface pr-7 pl-3 text-right text-[15px] font-bold ring-1 ring-line-strong ring-inset outline-none focus-visible:ring-2 focus-visible:ring-brand-600",
                                  item.price === 0 ? "text-ink-4" : "text-ink"
                                )}
                                step="0.01"
                              />
                              <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[13px] text-ink-3">
                                $
                              </span>
                            </div>
                            <div className="flex-1 sm:flex-none">
                              <NativeSelect
                                selectSize="sm"
                                aria-label="Catégorie"
                                value={item.category}
                                onChange={(e) =>
                                  handleUpdateSpecialItemImmediate(item.id, {
                                    category: e.target.value as "phone" | "computer" | "other",
                                  })
                                }
                              >
                                {(Object.keys(CATEGORY_LABELS) as SpecialItem["category"][]).map((c) => (
                                  <option key={c} value={c}>
                                    {CATEGORY_LABELS[c]}
                                  </option>
                                ))}
                              </NativeSelect>
                            </div>
                            <div className="flex items-center justify-end gap-1.5">
                              <span className="flex w-6 justify-center" aria-live="polite">
                                {state === "saving" && <Loader2 className="size-4 animate-spin text-ink-4" aria-label="Enregistrement" />}
                                {state === "saved" && <Check className="size-4 text-brand-600" aria-label="Enregistré" />}
                                {state === "error" && <RotateCcw className="size-4 text-red-600" aria-label="Erreur" />}
                              </span>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-red-600 hover:bg-red-50 hover:text-red-700"
                                onClick={() => setItemToDelete(item)}
                                aria-label={`Supprimer ${item.name}`}
                              >
                                <Trash2 />
                              </Button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Unsaved rates bar */}
      <AnimatePresence>
        {ratesDirty && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur-md lg:left-[264px]"
          >
            <div className="mx-auto flex max-w-[1480px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-10">
              <p className="flex-1 text-[14.5px] font-semibold text-ink">
                Tarifs modifiés
                <span className="ml-2 font-normal text-ink-3">
                  {savedRates &&
                    `${rate(savedRates.rateCapHaitien)} → ${rate(shippingRates.rateCapHaitien)} (CAP), ${rate(savedRates.ratePortAuPrince)} → ${rate(shippingRates.ratePortAuPrince)} (PAP)`}
                </span>
              </p>
              <Button variant="ghost" onClick={() => savedRates && setShippingRates(savedRates)} disabled={saving}>
                Annuler
              </Button>
              <Button onClick={handleSaveShippingRates} loading={saving} loadingText="Enregistrement…" disabled={!ratesValid}>
                <Save />
                Enregistrer les tarifs
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Dialog
        open={!!itemToDelete}
        onClose={() => !deleting && setItemToDelete(null)}
        dismissible={!deleting}
        icon={Trash2}
        tone="danger"
        title="Supprimer cet article ?"
        description={
          itemToDelete
            ? `« ${itemToDelete.name} » (${rate(itemToDelete.price)}) ne sera plus proposé sur le site ni dans le calculateur.`
            : undefined
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setItemToDelete(null)} disabled={deleting}>
              Annuler
            </Button>
            <Button
              variant="danger"
              onClick={() => itemToDelete && void handleDeleteSpecialItem(itemToDelete.id)}
              loading={deleting}
              loadingText="Suppression…"
            >
              Supprimer
            </Button>
          </>
        }
      />
    </div>
  );
}
