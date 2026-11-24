import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, DatabaseZap, Settings } from "lucide-react";
import { initializeSettings, DEFAULT_SHIPPING_RATES, DEFAULT_SPECIAL_ITEMS } from "@/utils/settingsQueries";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/feedback";
import { rate } from "@/lib/format";

/**
 * Page d'initialisation des paramètres (non routée).
 * À utiliser UNE FOIS pour créer les valeurs par défaut ;
 * ensuite, /admin/settings sert à gérer les paramètres.
 */
export default function InitializeSettingsPage() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleInitialize = async () => {
    setStatus("loading");
    setMessage("Initialisation en cours…");
    try {
      const success = await initializeSettings();
      if (success) {
        setStatus("success");
        setMessage("Paramètres initialisés. Vous pouvez maintenant les gérer depuis la page Paramètres.");
      } else {
        setStatus("error");
        setMessage("L'initialisation a échoué. Vérifiez que la table settings existe.");
      }
    } catch (error: unknown) {
      setStatus("error");
      setMessage(`Erreur : ${error instanceof Error ? error.message : "inconnue"}`);
      console.error("Initialization error:", error);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <PageHeader
        icon={DatabaseZap}
        tone="ink"
        title="Initialiser les paramètres"
        description="Crée les tarifs et prix fixes par défaut. Les paramètres existants ne sont pas écrasés."
      />

      <Callout tone="warning" title="Opération à faire une seule fois">
        Après l'initialisation, gérez les tarifs depuis la page Paramètres de l'administration.
      </Callout>

      <section className="rounded-2xl bg-surface ring-1 ring-line">
        <h2 className="border-b border-line px-5 py-4 text-[16px] font-bold sm:px-6">Valeurs par défaut</h2>
        <dl className="grid gap-px bg-line sm:grid-cols-3">
          {[
            { label: "Frais de service", value: rate(DEFAULT_SHIPPING_RATES.serviceFee) },
            { label: "Cap-Haïtien", value: `${rate(DEFAULT_SHIPPING_RATES.rateCapHaitien)} / lb` },
            { label: "Port-au-Prince", value: `${rate(DEFAULT_SHIPPING_RATES.ratePortAuPrince)} / lb` },
          ].map((r) => (
            <div key={r.label} className="bg-surface px-5 py-4">
              <dt className="text-[13px] text-ink-3">{r.label}</dt>
              <dd className="tnum mt-0.5 text-[20px] font-extrabold text-ink">{r.value}</dd>
            </div>
          ))}
        </dl>
        <ul className="divide-y divide-line border-t border-line">
          {DEFAULT_SPECIAL_ITEMS.items.map((item) => (
            <li key={item.id} className="flex items-center justify-between px-5 py-2.5 text-[14px] sm:px-6">
              <span className="text-ink-2">{item.name}</span>
              <span className="tnum font-semibold text-ink">{item.price > 0 ? rate(item.price) : "Prix à définir"}</span>
            </li>
          ))}
        </ul>
      </section>

      {status === "success" ? (
        <Callout
          tone="brand"
          icon={CheckCircle2}
          title="Succès"
          action={
            <Button asChild size="sm">
              <Link to="/admin/settings">
                <Settings />
                Ouvrir les paramètres
              </Link>
            </Button>
          }
        >
          {message}
        </Callout>
      ) : status === "error" ? (
        <Callout
          tone="danger"
          icon={AlertTriangle}
          title="Erreur"
          action={
            <Button size="sm" variant="secondary" onClick={() => setStatus("idle")}>
              Réessayer
            </Button>
          }
        >
          {message}
        </Callout>
      ) : (
        <Button size="lg" block onClick={handleInitialize} loading={status === "loading"} loadingText={message}>
          <DatabaseZap />
          Initialiser les paramètres
        </Button>
      )}
    </div>
  );
}
