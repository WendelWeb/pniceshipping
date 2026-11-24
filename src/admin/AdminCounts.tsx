import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { getAllShipments } from "@/utils/shipmentQueries";
import { STATUS, type StatusKey } from "@/lib/status";

type Counts = Record<StatusKey, number> & { total: number };
type Row = Awaited<ReturnType<typeof getAllShipments>>[number];

interface AdminCountsValue {
  counts: Counts | null;
  /** Every shipment, as last loaded (read-only snapshot for overviews). */
  rows: Row[] | null;
  error: boolean;
  refresh: () => Promise<void>;
}

const AdminCountsContext = createContext<AdminCountsValue>({
  counts: null,
  rows: null,
  error: false,
  refresh: async () => {},
});

const EMPTY: Counts = { pending: 0, received: 0, transit: 0, available: 0, delivered: 0, total: 0 };

/**
 * Number of parcels at each stage, shown in the admin navigation and the
 * overview. Read-only; pages call `refresh()` after moving parcels forward.
 */
export function AdminCountsProvider({ children }: { children: ReactNode }) {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const all = await getAllShipments();
      const next: Counts = { ...EMPTY, total: all.length };
      for (const row of all) {
        for (const key of Object.keys(STATUS) as StatusKey[]) {
          if (row.status === STATUS[key]) next[key]++;
        }
      }
      setRows(all);
      setCounts(next);
      setError(false);
    } catch (err) {
      console.error("Impossible de charger les compteurs admin", err);
      setError(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <AdminCountsContext.Provider value={{ counts, rows, error, refresh }}>{children}</AdminCountsContext.Provider>
  );
}

export function useAdminCounts() {
  return useContext(AdminCountsContext);
}
