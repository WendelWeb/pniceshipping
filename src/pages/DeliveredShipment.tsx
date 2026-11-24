/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useMemo } from "react";
import { getDeliveredShipments } from "@/utils/shipmentQueries";
import { useNavigate } from "react-router-dom";
import { BarChart3, Boxes, Calendar, Download, LayoutGrid, Printer, Rows3, Search, SlidersHorizontal, X } from "lucide-react";
import { PipelineNav } from "@/admin/components/PipelineNav";
import { toast } from "sonner";
import { useSettings } from "@/contexts/SettingsContext";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Dialog } from "@/components/ui/dialog";
import { TrackingNumber } from "@/components/ui/copy";
import { Badge } from "@/components/ui/badge";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { destinationCity, destinationLabel } from "@/lib/contact";
import { cn } from "@/lib/utils";

// Chart.js
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  RadialLinearScale,
} from "chart.js";
import { Bar, Line, Pie, Radar } from "react-chartjs-2";
import {
  format,
  parseISO,
  isValid,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  subMonths,
  subDays,
  startOfYear,
} from "date-fns";
import { fr } from "date-fns/locale";

// Enregistrement des composants Chart.js
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend,
  Filler
);

// Charts speak the same visual language as the rest of the app
ChartJS.defaults.font.family = '"Figtree", ui-sans-serif, system-ui, sans-serif';
ChartJS.defaults.font.size = 12;
ChartJS.defaults.color = "#5d6862";
ChartJS.defaults.borderColor = "#e0e3dc";
ChartJS.defaults.plugins.tooltip.backgroundColor = "#0f1a14";
ChartJS.defaults.plugins.tooltip.padding = 10;
ChartJS.defaults.plugins.tooltip.cornerRadius = 8;
ChartJS.defaults.plugins.tooltip.titleFont = { weight: 600 };

const BRAND = "#05713d";
const SPARK = "#e1762e";
const HARBOR = "#2f66c9";

// Types
interface ShipmentInBatch {
  id: number;
  trackingNumber: string;
  fullName: string;
  userName: string;
  emailAdress: string;
  destination: string;
  category: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  details: {
    weight: number;
    shippingCost: number;
    dimensions?: { length: number; width: number; height: number };
    fragile?: boolean;
    priority?: "standard" | "express" | "priority";
    notes?: string;
    isFixedRate?: boolean;
    fixedRateCategory?: string;
  };
}

interface DeliveryBatch {
  id: number;
  ownerId: string;
  deliveryDate: string;
  totalWeight: number;
  serviceFee: number;
  shippingCost: number;
  totalCost: number;
  shipments: ShipmentInBatch[];
  carrier?: string;
  status?: string;
  trackingUrl?: string;
  notes?: string;
  createdAt?: string;
}

interface MonthlyStats {
  totalBatches: number;
  totalShipments: number;
  totalWeight: number;
  totalShippingCost: number;
  totalServiceFees: number;
  totalRevenue: number;
  avgShipmentWeight: number;
  topDestination: { name: string; count: number };
  topCategory: { name: string; count: number };
}

interface FilterParams {
  searchTerm: string;
  dateRange: { start: string; end: string };
  priceRange: { min: string | number; max: string | number };
  categories: string[];
  destinations: string[];
  sortBy: string;
  sortOrder: "asc" | "desc";
}

interface DisplayOptions {
  viewMode: "cards" | "table";
  chartType: "bar" | "line" | "pie" | "radar";
}

// Constantes
const CATEGORIES = ["Telephone", "Ordinateur Portbable", "Starlink", "Standard", "Other"];
const SPECIAL_CATEGORIES = ["Telephone", "Ordinateur Portbable", "Starlink"];

const formatCurrency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const formatWeight = (weight: number | undefined) => `${Number(weight ?? 0).toFixed(2)} lbs`;
const toISODate = (d: Date) => format(d, "yyyy-MM-dd");

const PRESETS = [
  { id: "month", label: "Ce mois-ci", range: () => [startOfMonth(new Date()), endOfMonth(new Date())] },
  {
    id: "last-month",
    label: "Mois dernier",
    range: () => [startOfMonth(subMonths(new Date(), 1)), endOfMonth(subMonths(new Date(), 1))],
  },
  { id: "30d", label: "30 derniers jours", range: () => [subDays(new Date(), 29), new Date()] },
  { id: "year", label: "Cette année", range: () => [startOfYear(new Date()), new Date()] },
] as const;

const defaultDateRange = () => ({
  start: startOfMonth(new Date()).toISOString().slice(0, 10),
  end: endOfMonth(new Date()).toISOString().slice(0, 10),
});

// Composant principal
const DeliveryDashboard = () => {
  const navigate = useNavigate();
  const { shippingRates, getRate, getSpecialItemPrice } = useSettings();
  const [batches, setBatches] = useState<DeliveryBatch[]>([]);
  const [filteredBatches, setFilteredBatches] = useState<DeliveryBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentMonthStats, setCurrentMonthStats] = useState<MonthlyStats>({
    totalBatches: 0,
    totalShipments: 0,
    totalWeight: 0,
    totalShippingCost: 0,
    totalServiceFees: 0,
    totalRevenue: 0,
    avgShipmentWeight: 0,
    topDestination: { name: "", count: 0 },
    topCategory: { name: "", count: 0 },
  });
  const [filters, setFilters] = useState<FilterParams>({
    searchTerm: "",
    dateRange: defaultDateRange(),
    priceRange: { min: "", max: "" },
    categories: [],
    destinations: [],
    sortBy: "deliveryDate",
    sortOrder: "desc",
  });
  const [displayOptions, setDisplayOptions] = useState<DisplayOptions>({ viewMode: "cards", chartType: "bar" });
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<DeliveryBatch | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const uniqueDestinations = useMemo(() => {
    const destinations = batches.flatMap((batch) => batch.shipments.map((shipment) => shipment.destination));
    return [...new Set(destinations)];
  }, [batches]);

  useEffect(() => {
    fetchBatches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchBatches = async () => {
    try {
      setLoading(true);
      setError(null);
      const results = await getDeliveredShipments();
      const formattedBatches: DeliveryBatch[] = results.map((batch: any) => {
        const shipments = batch.shipments.map((s: any) => {
          const weight = parseFloat(s.details?.weight || "0");
          let shippingCost = 0;
          let isFixedRate = false;
          let fixedRateCategory: string | undefined;

          // Try to get special item price first
          const specialPrice = getSpecialItemPrice(s.category);

          if (specialPrice !== null) {
            shippingCost = specialPrice;
            isFixedRate = true;
            fixedRateCategory = s.category;
          } else {
            const shippingRate = getRate(s.destination);
            shippingCost = weight * shippingRate;
            isFixedRate = false;
          }

          return {
            ...s,
            status: s.status || "Delivered",
            createdAt: s.createdAt || new Date().toISOString(),
            updatedAt: s.updatedAt || new Date().toISOString(),
            details: {
              weight: weight || 0,
              shippingCost,
              dimensions: s.details?.dimensions || { length: 30, width: 20, height: 15 },
              fragile: s.details?.fragile || false,
              priority: s.details?.priority || "standard",
              notes: s.details?.notes || "",
              isFixedRate,
              fixedRateCategory,
            },
          };
        });

        const totalWeight = shipments.reduce((sum: number, s: ShipmentInBatch) => sum + s.details.weight, 0);
        const shippingCost = shipments.reduce((sum: number, s: ShipmentInBatch) => sum + s.details.shippingCost, 0);
        const serviceFee = shippingRates.serviceFee; // Un seul frais de service par lot (dynamique)
        const totalCost = shippingCost + serviceFee;

        return {
          ...batch,
          deliveryDate: batch.deliveryDate ? batch.deliveryDate.toISOString().slice(0, 10) : "N/A",
          totalWeight,
          shippingCost,
          serviceFee,
          totalCost,
          carrier: batch.carrier || "PNS",
          status: batch.status || "Delivered",
          notes: batch.notes || "",
          createdAt: batch.createdAt || new Date().toISOString(),
          shipments,
        };
      });
      setBatches(formattedBatches);
    } catch (error) {
      console.error("Erreur lors de la récupération des lots :", error);
      setError("Impossible de charger les données. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let filtered = [...batches];
    if (filters.dateRange.start && filters.dateRange.end) {
      filtered = filtered.filter(
        (batch) => batch.deliveryDate >= filters.dateRange.start && batch.deliveryDate <= filters.dateRange.end
      );
    }
    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      filtered = filtered.filter((batch) =>
        batch.shipments.some(
          (s) =>
            s.trackingNumber?.toLowerCase().includes(searchLower) ||
            s.fullName?.toLowerCase().includes(searchLower) ||
            s.userName?.toLowerCase().includes(searchLower) ||
            s.emailAdress?.toLowerCase().includes(searchLower) ||
            s.destination?.toLowerCase().includes(searchLower) ||
            batch.ownerId.toLowerCase().includes(searchLower) ||
            String(batch.id).includes(searchLower)
        )
      );
    }
    if (filters.categories.length > 0) {
      filtered = filtered.filter((batch) => batch.shipments.some((s) => filters.categories.includes(s.category)));
    }
    if (filters.destinations.length > 0) {
      filtered = filtered.filter((batch) => batch.shipments.some((s) => filters.destinations.includes(s.destination)));
    }
    if (filters.priceRange.min !== "") {
      filtered = filtered.filter((batch) => batch.totalCost >= Number(filters.priceRange.min));
    }
    if (filters.priceRange.max !== "") {
      filtered = filtered.filter((batch) => batch.totalCost <= Number(filters.priceRange.max));
    }
    filtered.sort((a, b) => {
      let valueA, valueB;
      switch (filters.sortBy) {
        case "deliveryDate":
          valueA = a.deliveryDate;
          valueB = b.deliveryDate;
          break;
        case "totalCost":
          valueA = a.totalCost;
          valueB = b.totalCost;
          break;
        case "totalWeight":
          valueA = a.totalWeight;
          valueB = b.totalWeight;
          break;
        case "shipmentCount":
          valueA = a.shipments.length;
          valueB = b.shipments.length;
          break;
        default:
          valueA = a.deliveryDate;
          valueB = b.deliveryDate;
      }
      return filters.sortOrder === "asc" ? (valueA > valueB ? 1 : -1) : valueA < valueB ? 1 : -1;
    });
    setFilteredBatches(filtered);
    calculateMonthlyStats(filtered);
  }, [filters, batches]);

  const calculateMonthlyStats = (batchesToAnalyze: DeliveryBatch[]) => {
    if (batchesToAnalyze.length === 0) {
      setCurrentMonthStats({
        totalBatches: 0,
        totalShipments: 0,
        totalWeight: 0,
        totalShippingCost: 0,
        totalServiceFees: 0,
        totalRevenue: 0,
        avgShipmentWeight: 0,
        topDestination: { name: "N/A", count: 0 },
        topCategory: { name: "N/A", count: 0 },
      });
      return;
    }
    const totalShipments = batchesToAnalyze.reduce((sum, b) => sum + b.shipments.length, 0);
    const totalWeight = batchesToAnalyze.reduce((sum, b) => sum + b.totalWeight, 0);
    const totalShippingCost = batchesToAnalyze.reduce((sum, b) => sum + b.shippingCost, 0);
    const totalServiceFees = batchesToAnalyze.reduce((sum, b) => sum + b.serviceFee, 0);
    const totalRevenue = batchesToAnalyze.reduce((sum, b) => sum + b.totalCost, 0);
    const destinations: Record<string, number> = {};
    const categories: Record<string, number> = {};
    batchesToAnalyze.forEach((batch) => {
      batch.shipments.forEach((shipment) => {
        destinations[shipment.destination] = (destinations[shipment.destination] || 0) + 1;
        categories[shipment.category] = (categories[shipment.category] || 0) + 1;
      });
    });
    let topDestination = { name: "N/A", count: 0 };
    let topCategory = { name: "N/A", count: 0 };
    Object.entries(destinations).forEach(([name, count]) => {
      if (count > topDestination.count) topDestination = { name, count };
    });
    Object.entries(categories).forEach(([name, count]) => {
      if (count > topCategory.count) topCategory = { name, count };
    });
    setCurrentMonthStats({
      totalBatches: batchesToAnalyze.length,
      totalShipments,
      totalWeight,
      totalShippingCost,
      totalServiceFees,
      totalRevenue,
      avgShipmentWeight: totalShipments > 0 ? totalWeight / totalShipments : 0,
      topDestination,
      topCategory,
    });
  };

  const calculateRevenueBreakdown = () => {
    const serviceFeeRevenue = filteredBatches.reduce((sum, batch) => sum + batch.serviceFee, 0);
    const bookRevenue = filteredBatches.reduce(
      (sum, batch) =>
        sum +
        batch.shipments.reduce(
          (acc, shipment) => (!SPECIAL_CATEGORIES.includes(shipment.category) ? acc + shipment.details.shippingCost : acc),
          0
        ),
      0
    );
    const specialItemsRevenue = filteredBatches.reduce(
      (sum, batch) =>
        sum +
        batch.shipments.reduce(
          (acc, shipment) => (SPECIAL_CATEGORIES.includes(shipment.category) ? acc + shipment.details.shippingCost : acc),
          0
        ),
      0
    );
    return { serviceFeeRevenue, bookRevenue, specialItemsRevenue };
  };

  const prepareChartData = () => {
    let startDate = new Date(filters.dateRange.start);
    let endDate = new Date(filters.dateRange.end);
    if (!isValid(startDate) || !isValid(endDate) || startDate > endDate) {
      startDate = startOfMonth(new Date());
      endDate = endOfMonth(new Date());
    }
    const dateRange = eachDayOfInterval({ start: startDate, end: endDate });
    const labels = dateRange.map((d) => format(d, "dd/MM"));
    const data = labels.map(() => 0);
    filteredBatches.forEach((batch) => {
      const batchDate = parseISO(batch.deliveryDate);
      if (isValid(batchDate)) {
        const dayIndex = dateRange.findIndex(
          (d) =>
            d.getDate() === batchDate.getDate() &&
            d.getMonth() === batchDate.getMonth() &&
            d.getFullYear() === batchDate.getFullYear()
        );
        if (dayIndex !== -1) data[dayIndex] += batch.shipments.length;
      }
    });
    return { labels, data };
  };

  const chartData = prepareChartData();
  const revenueBreakdown = calculateRevenueBreakdown();
  const breakdownTotal =
    revenueBreakdown.serviceFeeRevenue + revenueBreakdown.bookRevenue + revenueBreakdown.specialItemsRevenue;

  const exportToCSV = () => {
    try {
      const headers = [
        "Batch ID",
        "Owner ID",
        "Delivery Date",
        "Carrier",
        "Status",
        "Total Weight (lbs)",
        "Shipping Cost ($)",
        "Service Fee ($)",
        "Total Cost ($)",
        "Tracking Number",
        "Owner",
        "Username",
        "Email",
        "Destination",
        "Category",
        "Shipment Weight (lbs)",
        "Shipment Cost ($)",
        "Cost Type",
      ];
      const rows = filteredBatches.flatMap((b) =>
        b.shipments.map((s) => [
          b.id,
          b.ownerId,
          b.deliveryDate,
          b.carrier,
          b.status,
          b.totalWeight.toFixed(2),
          b.shippingCost.toFixed(2),
          b.serviceFee.toFixed(2),
          b.totalCost.toFixed(2),
          s.trackingNumber,
          s.fullName,
          s.userName,
          s.emailAdress,
          s.destination,
          s.category,
          s.details.weight.toFixed(2),
          s.details.shippingCost.toFixed(2), // Sans SERVICE_FEE individuel
          s.details.isFixedRate ? `Fixed (${s.details.fixedRateCategory})` : "Per Pound",
        ])
      );
      const csvContent = [headers, ...rows].map((e) => e.join(",")).join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.setAttribute("download", `export_shipments_${format(new Date(), "yyyy-MM-dd")}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Export CSV téléchargé", { description: `${rows.length} lignes` });
    } catch (error) {
      toast.error("L'export a échoué");
      console.error("Erreur export CSV:", error);
    }
  };

  const handleFilterChange = (key: string, value: any) => setFilters((prev) => ({ ...prev, [key]: value }));

  const handleDateRangeChange = (type: "start" | "end", value: string) =>
    setFilters((prev) => ({ ...prev, dateRange: { ...prev.dateRange, [type]: value } }));

  const handlePriceRangeChange = (type: "min" | "max", value: string | number) =>
    setFilters((prev) => ({ ...prev, priceRange: { ...prev.priceRange, [type]: value } }));

  const handleCategoryChange = (category: string) => {
    setFilters((prev) => {
      const categories = [...prev.categories];
      return {
        ...prev,
        categories: categories.includes(category) ? categories.filter((c) => c !== category) : [...categories, category],
      };
    });
  };

  const handleDestinationChange = (destination: string) => {
    setFilters((prev) => {
      const destinations = [...prev.destinations];
      return {
        ...prev,
        destinations: destinations.includes(destination)
          ? destinations.filter((d) => d !== destination)
          : [...destinations, destination],
      };
    });
  };

  const resetFilters = () => {
    setFilters({
      searchTerm: "",
      dateRange: defaultDateRange(),
      priceRange: { min: "", max: "" },
      categories: [],
      destinations: [],
      sortBy: "deliveryDate",
      sortOrder: "desc",
    });
  };

  const toggleDetailModal = (batch: DeliveryBatch | null = null) => {
    if (batch) {
      setSelectedBatch(batch);
      setIsDetailModalOpen(true);
    } else {
      setIsDetailModalOpen(false);
      setTimeout(() => setSelectedBatch(null), 300);
    }
  };

  const activePreset = PRESETS.find((p) => {
    const [s, e] = p.range();
    return toISODate(s) === filters.dateRange.start && toISODate(e) === filters.dateRange.end;
  })?.id;

  const advancedCount =
    filters.categories.length +
    filters.destinations.length +
    (filters.priceRange.min !== "" ? 1 : 0) +
    (filters.priceRange.max !== "" ? 1 : 0);

  const periodLabel = (() => {
    const s = parseISO(filters.dateRange.start);
    const e = parseISO(filters.dateRange.end);
    if (!isValid(s) || !isValid(e)) return "Période personnalisée";
    return `Du ${format(s, "d MMM yyyy", { locale: fr })} au ${format(e, "d MMM yyyy", { locale: fr })}`;
  })();

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader meta="Étape 5 sur 5" title="Livrés et revenus" />
        <div className="rounded-2xl bg-surface ring-1 ring-line">
          <ErrorState title="Erreur de chargement" description={error} onRetry={fetchBatches} retrying={loading} />
        </div>
      </div>
    );
  }

  const kpis = [
    { label: "Revenu", value: formatCurrency.format(currentMonthStats.totalRevenue), sub: `${currentMonthStats.totalBatches} livraisons` },
    { label: "Colis livrés", value: String(currentMonthStats.totalShipments), sub: `Catégorie principale : ${currentMonthStats.topCategory.name}` },
    {
      label: "Poids total",
      value: formatWeight(currentMonthStats.totalWeight),
      sub: `Moyenne ${formatWeight(currentMonthStats.avgShipmentWeight)} par colis`,
    },
    {
      label: "Destination principale",
      value: currentMonthStats.topDestination.name === "N/A" ? "—" : destinationCity(currentMonthStats.topDestination.name),
      sub: `${currentMonthStats.topDestination.count} colis`,
    },
  ];

  const breakdown = [
    { label: "Au poids", value: revenueBreakdown.bookRevenue, color: "bg-brand-600" },
    { label: "Prix fixes (téléphones, portables, Starlink)", value: revenueBreakdown.specialItemsRevenue, color: "bg-spark-500" },
    { label: "Frais de service", value: revenueBreakdown.serviceFeeRevenue, color: "bg-harbor-500" },
  ];

  return (
    <div className="space-y-6">
      <div className="print-hidden">
        <PipelineNav current="delivered" />
      </div>
      <PageHeader
        icon={BarChart3}
        tone="ink"
        meta="Étape 5 sur 5"
        title="Livrés et revenus"
        description={periodLabel}
        actions={
          <div className="flex gap-2 print-hidden">
            <Button variant="secondary" onClick={exportToCSV} disabled={loading || filteredBatches.length === 0}>
              <Download />
              Export CSV
            </Button>
            <Button variant="secondary" onClick={() => window.print()} disabled={loading}>
              <Printer />
              Imprimer / PDF
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <div className="space-y-3 print-hidden">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <Segmented<string>
            label="Période"
            value={activePreset ?? "custom"}
            onChange={(id) => {
              const preset = PRESETS.find((p) => p.id === id);
              if (!preset) return;
              const [s, e] = preset.range();
              setFilters((prev) => ({ ...prev, dateRange: { start: toISODate(s), end: toISODate(e) } }));
            }}
            options={[
              ...PRESETS.map((p) => ({ value: p.id, label: p.label })),
              ...(activePreset ? [] : [{ value: "custom", label: "Personnalisée" }]),
            ]}
            className="w-fit max-w-full"
          />
          <div className="flex flex-1 gap-2">
            <div className="flex-1">
              <Input
                leading={<Search />}
                placeholder="Numéro, client, destination, lot"
                value={filters.searchTerm}
                onChange={(e) => handleFilterChange("searchTerm", e.target.value)}
                aria-label="Rechercher"
              />
            </div>
            <Button
              variant={isFilterPanelOpen || advancedCount > 0 ? "soft" : "secondary"}
              onClick={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
              aria-expanded={isFilterPanelOpen}
            >
              <SlidersHorizontal />
              Filtres{advancedCount > 0 ? ` (${advancedCount})` : ""}
            </Button>
          </div>
        </div>

        {isFilterPanelOpen && (
          <div className="rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-ink">Dates</legend>
                <div className="grid grid-cols-2 gap-2 xl:grid-cols-1">
                  <Input type="date" value={filters.dateRange.start} onChange={(e) => handleDateRangeChange("start", e.target.value)} aria-label="Date de début" />
                  <Input type="date" value={filters.dateRange.end} onChange={(e) => handleDateRangeChange("end", e.target.value)} aria-label="Date de fin" />
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-ink">Montant du lot</legend>
                <div className="grid grid-cols-2 gap-2">
                  <Input type="number" placeholder="Min $" value={filters.priceRange.min} onChange={(e) => handlePriceRangeChange("min", e.target.value)} aria-label="Montant minimum" />
                  <Input type="number" placeholder="Max $" value={filters.priceRange.max} onChange={(e) => handlePriceRangeChange("max", e.target.value)} aria-label="Montant maximum" />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <NativeSelect value={filters.sortBy} onChange={(e) => handleFilterChange("sortBy", e.target.value)} aria-label="Trier par" selectSize="sm">
                    <option value="deliveryDate">Date</option>
                    <option value="totalCost">Montant</option>
                    <option value="totalWeight">Poids</option>
                    <option value="shipmentCount">Nombre de colis</option>
                  </NativeSelect>
                  <NativeSelect
                    value={filters.sortOrder}
                    onChange={(e) => handleFilterChange("sortOrder", e.target.value as "asc" | "desc")}
                    aria-label="Ordre"
                    selectSize="sm"
                  >
                    <option value="desc">Décroissant</option>
                    <option value="asc">Croissant</option>
                  </NativeSelect>
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-ink">Catégories</legend>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((category) => {
                    const on = filters.categories.includes(category);
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => handleCategoryChange(category)}
                        aria-pressed={on}
                        className={cn(
                          "rounded-full px-3 py-1.5 text-[13px] font-medium ring-1 ring-inset transition-colors",
                          on ? "bg-brand-600 text-white ring-brand-600" : "bg-surface text-ink-2 ring-line-strong hover:bg-sunken"
                        )}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-ink">Destinations</legend>
                <div className="flex flex-wrap gap-2">
                  {uniqueDestinations.slice(0, 10).map((destination) => {
                    const on = filters.destinations.includes(destination);
                    return (
                      <button
                        key={destination}
                        type="button"
                        onClick={() => handleDestinationChange(destination)}
                        aria-pressed={on}
                        title={destination}
                        className={cn(
                          "max-w-full truncate rounded-full px-3 py-1.5 text-[13px] font-medium ring-1 ring-inset transition-colors",
                          on ? "bg-brand-600 text-white ring-brand-600" : "bg-surface text-ink-2 ring-line-strong hover:bg-sunken"
                        )}
                      >
                        {destinationLabel(destination)}
                      </button>
                    );
                  })}
                  {uniqueDestinations.length > 10 && (
                    <span className="text-[13px] text-ink-3">+{uniqueDestinations.length - 10} autres</span>
                  )}
                </div>
              </fieldset>
            </div>
            <div className="mt-6 flex justify-end gap-2 border-t border-line pt-4">
              <Button variant="ghost" onClick={resetFilters}>
                Réinitialiser
              </Button>
              <Button onClick={() => setIsFilterPanelOpen(false)}>Fermer</Button>
            </div>
          </div>
        )}
      </div>

      {/* KPIs */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Indicateurs">
        {kpis.map((k, i) => (
          <div key={k.label} className={cn("rounded-2xl p-5 ring-1 print-flat", i === 0 ? "bg-night text-white ring-night" : "bg-surface ring-line")}>
            <p className={cn("text-[13.5px] font-medium", i === 0 ? "text-white/70" : "text-ink-3")}>{k.label}</p>
            {loading ? (
              <Skeleton className="mt-2 h-9 w-32" />
            ) : (
              <p className={cn("tnum mt-1.5 truncate text-[30px] leading-tight font-extrabold tracking-[-0.03em]", i === 0 ? "text-white" : "text-ink")}>
                {k.value}
              </p>
            )}
            <p className={cn("mt-1 truncate text-[13px]", i === 0 ? "text-white/60" : "text-ink-3")}>{loading ? " " : k.sub}</p>
          </div>
        ))}
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-12">
        {/* Revenue breakdown */}
        <section className="rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6 xl:col-span-5 print-flat" aria-label="Répartition du revenu">
          <h2 className="text-[17px] font-bold tracking-[-0.015em]">D'où vient le revenu</h2>
          <p className="mt-1 text-[13.5px] text-ink-3">Un seul frais de service par livraison.</p>
          <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
            {breakdownTotal > 0 &&
              breakdown.map((b) => (
                <div key={b.label} className={cn("h-full", b.color)} style={{ width: `${(b.value / breakdownTotal) * 100}%` }} />
              ))}
          </div>
          <dl className="mt-5 space-y-3">
            {breakdown.map((b) => (
              <div key={b.label} className="flex items-center gap-3 text-[14px]">
                <span className={cn("size-2.5 shrink-0 rounded-full", b.color)} aria-hidden="true" />
                <dt className="flex-1 text-ink-2">{b.label}</dt>
                <dd className="tnum font-semibold text-ink">{formatCurrency.format(b.value)}</dd>
                <dd className="tnum w-12 text-right text-[13px] text-ink-3">
                  {breakdownTotal > 0 ? `${Math.round((b.value / breakdownTotal) * 100)}%` : "—"}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Chart */}
        <section className="rounded-2xl bg-surface p-5 ring-1 ring-line sm:p-6 xl:col-span-7 print-flat" aria-label="Graphique">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[17px] font-bold tracking-[-0.015em]">
              {displayOptions.chartType === "pie"
                ? "Colis par catégorie"
                : displayOptions.chartType === "radar"
                  ? "Vue d'ensemble"
                  : "Colis livrés par jour"}
            </h2>
            <Segmented<DisplayOptions["chartType"]>
              size="sm"
              label="Type de graphique"
              value={displayOptions.chartType}
              onChange={(v) => setDisplayOptions((p) => ({ ...p, chartType: v }))}
              options={[
                { value: "bar", label: "Barres" },
                { value: "line", label: "Courbe" },
                { value: "pie", label: "Catégories" },
                { value: "radar", label: "Radar" },
              ]}
              className="print-hidden"
            />
          </div>
          <div className="mt-5 h-64 sm:h-72">
            {loading ? (
              <Skeleton className="size-full rounded-xl" />
            ) : (
              <>
                {displayOptions.chartType === "bar" && (
                  <Bar
                    data={{
                      labels: chartData.labels,
                      datasets: [{ label: "Colis livrés", data: chartData.data, backgroundColor: BRAND, borderRadius: 4, maxBarThickness: 22 }],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      scales: {
                        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkipPadding: 12 } },
                        y: { beginAtZero: true, ticks: { precision: 0 }, border: { display: false } },
                      },
                      plugins: { legend: { display: false }, tooltip: { mode: "index", intersect: false } },
                    }}
                  />
                )}
                {displayOptions.chartType === "line" && (
                  <Line
                    data={{
                      labels: chartData.labels,
                      datasets: [
                        {
                          label: "Colis livrés",
                          data: chartData.data,
                          fill: true,
                          backgroundColor: "rgba(5, 113, 61, 0.08)",
                          borderColor: BRAND,
                          pointRadius: 0,
                          pointHoverRadius: 4,
                          tension: 0.35,
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      scales: {
                        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkipPadding: 12 } },
                        y: { beginAtZero: true, ticks: { precision: 0 }, border: { display: false } },
                      },
                      plugins: { legend: { display: false }, tooltip: { mode: "index", intersect: false } },
                    }}
                  />
                )}
                {displayOptions.chartType === "pie" && (
                  <Pie
                    data={{
                      labels: CATEGORIES,
                      datasets: [
                        {
                          label: "Colis par catégorie",
                          data: CATEGORIES.map((category) =>
                            filteredBatches.reduce((sum, batch) => sum + batch.shipments.filter((s) => s.category === category).length, 0)
                          ),
                          backgroundColor: [BRAND, SPARK, HARBOR, "#8c958f", "#74c597"],
                          borderColor: "#ffffff",
                          borderWidth: 2,
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { position: "right", labels: { usePointStyle: true, boxWidth: 8 } } },
                    }}
                  />
                )}
                {displayOptions.chartType === "radar" && (
                  <Radar
                    data={{
                      labels: ["Revenu (k$)", "Colis (÷ 10)", "Poids (÷ 100 lbs)"],
                      datasets: [
                        {
                          label: "Période",
                          data: [
                            currentMonthStats.totalRevenue / 1000,
                            currentMonthStats.totalShipments / 10,
                            currentMonthStats.totalWeight / 100,
                          ],
                          backgroundColor: "rgba(5, 113, 61, 0.15)",
                          borderColor: BRAND,
                          pointBackgroundColor: BRAND,
                          pointBorderColor: "#fff",
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false } },
                      scales: { r: { beginAtZero: true, pointLabels: { font: { size: 12 } } } },
                    }}
                  />
                )}
              </>
            )}
          </div>
        </section>
      </div>

      {/* Deliveries */}
      <section aria-label="Livraisons" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[19px] font-bold tracking-[-0.02em]">
            Livraisons <span className="font-medium text-ink-3">({filteredBatches.length})</span>
          </h2>
          <Segmented<DisplayOptions["viewMode"]>
            size="sm"
            label="Affichage"
            value={displayOptions.viewMode}
            onChange={(v) => setDisplayOptions((p) => ({ ...p, viewMode: v }))}
            options={[
              { value: "cards", label: "Cartes", icon: LayoutGrid },
              { value: "table", label: "Tableau", icon: Rows3 },
            ]}
            className="print-hidden"
          />
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-44 rounded-2xl" />
            ))}
          </div>
        ) : filteredBatches.length === 0 ? (
          <div className="rounded-2xl bg-surface ring-1 ring-line">
            <EmptyState
              icon={Boxes}
              title="Aucune livraison sur cette période"
              description="Changez de période ou réinitialisez les filtres."
              action={
                <Button variant="secondary" size="sm" onClick={resetFilters}>
                  Réinitialiser les filtres
                </Button>
              }
            />
          </div>
        ) : displayOptions.viewMode === "cards" ? (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {filteredBatches.map((batch) => {
              const client = batch.shipments[0];
              return (
                <li key={batch.id} className="flex flex-col rounded-2xl bg-surface ring-1 ring-line print-flat">
                  <div className="flex items-start justify-between gap-3 px-5 pt-5">
                    <div className="min-w-0">
                      <p className="text-[13px] text-ink-3">Livraison #{batch.id}</p>
                      <p className="truncate text-[16px] font-bold tracking-[-0.015em] text-ink">{client?.fullName || client?.userName || "Client"}</p>
                    </div>
                    <p className="tnum shrink-0 text-[20px] font-extrabold tracking-[-0.02em] text-ink">{formatCurrency.format(batch.totalCost)}</p>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 px-5 pt-2 text-[13px] text-ink-3">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="size-3.5" aria-hidden="true" />
                      {batch.deliveryDate !== "N/A" ? format(parseISO(batch.deliveryDate), "d MMM yyyy", { locale: fr }) : "Date inconnue"}
                    </span>
                    <span>{batch.shipments.length} colis</span>
                    <span>{formatWeight(batch.totalWeight)}</span>
                  </div>
                  <ul className="mt-4 space-y-1.5 border-t border-line px-5 py-4">
                    {batch.shipments.slice(0, 3).map((s) => (
                      <li key={s.id} className="flex items-center justify-between gap-3 text-[13.5px]">
                        <TrackingNumber value={s.trackingNumber} size="sm" />
                        <span className="tnum shrink-0 text-ink-3">{formatCurrency.format(s.details.shippingCost)}</span>
                      </li>
                    ))}
                    {batch.shipments.length > 3 && <li className="text-[13px] text-ink-3">+ {batch.shipments.length - 3} autres colis</li>}
                  </ul>
                  <div className="mt-auto border-t border-line px-5 py-3 print-hidden">
                    <Button variant="ghost" size="sm" className="-ml-2" onClick={() => toggleDetailModal(batch)}>
                      Voir le détail
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="overflow-x-auto rounded-2xl bg-surface ring-1 ring-line print-flat">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="border-b border-line text-[12.5px] text-ink-3">
                  <th scope="col" className="py-3 pr-3 pl-5 font-medium">Livraison</th>
                  <th scope="col" className="px-3 py-3 font-medium">Date</th>
                  <th scope="col" className="px-3 py-3 font-medium">Colis</th>
                  <th scope="col" className="px-3 py-3 font-medium">Client</th>
                  <th scope="col" className="px-3 py-3 font-medium">Catégorie</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">Poids</th>
                  <th scope="col" className="py-3 pr-5 pl-3 text-right font-medium">Transport</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredBatches.flatMap((batch) =>
                  batch.shipments.map((s, i) => (
                    <tr key={`${batch.id}-${s.id}`} className="cursor-pointer transition-colors hover:bg-paper/60" onClick={() => navigate(`/shipment/${s.id}`)}>
                      <td className="py-2.5 pr-3 pl-5 text-[13.5px] text-ink-3">{i === 0 ? `#${batch.id}` : ""}</td>
                      <td className="px-3 py-2.5 text-[13.5px] whitespace-nowrap text-ink-3">{i === 0 ? batch.deliveryDate : ""}</td>
                      <td className="px-3 py-2.5"><TrackingNumber value={s.trackingNumber} size="sm" /></td>
                      <td className="max-w-[220px] truncate px-3 py-2.5 text-[13.5px] text-ink-2">{s.fullName}</td>
                      <td className="px-3 py-2.5"><Badge size="sm">{s.category}</Badge></td>
                      <td className="tnum px-3 py-2.5 text-right text-[13.5px] text-ink-2">{formatWeight(s.details.weight)}</td>
                      <td className="tnum py-2.5 pr-5 pl-3 text-right text-[13.5px] font-semibold text-ink">{formatCurrency.format(s.details.shippingCost)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Dialog
        open={isDetailModalOpen && !!selectedBatch}
        onClose={() => toggleDetailModal()}
        size="xl"
        icon={Boxes}
        tone="brand"
        title={selectedBatch ? `Livraison #${selectedBatch.id}` : ""}
        description={
          selectedBatch && selectedBatch.deliveryDate !== "N/A"
            ? `Livrée le ${format(parseISO(selectedBatch.deliveryDate), "dd MMMM yyyy", { locale: fr })}`
            : undefined
        }
        footer={
          <Button variant="secondary" onClick={() => toggleDetailModal()}>
            Fermer
          </Button>
        }
      >
        {selectedBatch && (
          <div className="space-y-5">
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { label: "Colis", value: String(selectedBatch.shipments.length) },
                { label: "Poids total", value: formatWeight(selectedBatch.totalWeight) },
                { label: "Poids moyen", value: formatWeight(selectedBatch.totalWeight / Math.max(selectedBatch.shipments.length, 1)) },
                { label: "Transport", value: formatCurrency.format(selectedBatch.shippingCost) },
                { label: "Frais de service", value: formatCurrency.format(selectedBatch.serviceFee) },
                { label: "Total", value: formatCurrency.format(selectedBatch.totalCost) },
              ].map((m) => (
                <div key={m.label} className="rounded-xl bg-paper px-4 py-3 ring-1 ring-line">
                  <dt className="text-[12.5px] text-ink-3">{m.label}</dt>
                  <dd className="tnum mt-0.5 text-[17px] font-bold text-ink">{m.value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-[13px] text-ink-3">
              Compte client : <span className="code-zero font-mono text-ink-2">{selectedBatch.ownerId}</span>
            </p>
            <div className="overflow-x-auto rounded-xl ring-1 ring-line">
              <table className="w-full min-w-[640px] text-left">
                <thead>
                  <tr className="border-b border-line bg-paper/60 text-[12.5px] text-ink-3">
                    <th scope="col" className="py-2.5 pr-3 pl-4 font-medium">Colis</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Client</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Destination</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-medium">Poids</th>
                    <th scope="col" className="py-2.5 pr-4 pl-3 text-right font-medium">Coût</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {selectedBatch.shipments.map((shipment) => (
                    <tr key={shipment.id} className="cursor-pointer hover:bg-paper/60" onClick={() => navigate(`/shipment/${shipment.id}`)}>
                      <td className="py-2.5 pr-3 pl-4"><TrackingNumber value={shipment.trackingNumber} size="sm" /></td>
                      <td className="px-3 py-2.5">
                        <p className="text-[13.5px] font-medium text-ink">{shipment.fullName}</p>
                        <p className="text-[12px] text-ink-3">{shipment.emailAdress}</p>
                      </td>
                      <td className="px-3 py-2.5 text-[13.5px] text-ink-2">{destinationCity(shipment.destination)}</td>
                      <td className="tnum px-3 py-2.5 text-right text-[13.5px] text-ink-2">{formatWeight(shipment.details.weight)}</td>
                      <td className="tnum py-2.5 pr-4 pl-3 text-right text-[13.5px]">
                        <span className="font-semibold text-ink">{formatCurrency.format(shipment.details.shippingCost)}</span>
                        <span className="block text-[12px] text-ink-3">
                          {shipment.details.isFixedRate ? `Prix fixe (${shipment.details.fixedRateCategory})` : "Au poids"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Dialog>

      {!loading && filteredBatches.length > 0 && (
        <p className="flex items-center gap-1.5 text-[12.5px] text-ink-4 print-hidden">
          <X className="size-3" aria-hidden="true" />
          Les montants sont recalculés avec les tarifs actuels des paramètres.
        </p>
      )}
    </div>
  );
};

export default DeliveryDashboard;
