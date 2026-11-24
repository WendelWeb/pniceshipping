/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { AlertTriangle, CheckCircle2, PackagePlus, PackageX, XCircle } from "lucide-react";
import { db } from "../../configs";
import { useUser } from "@clerk/clerk-react";
import { sql } from "drizzle-orm";
import shipmentDetails from "../assets/shared/shipmentDetails.json";
import { findByTrackingNumber, updateShipmentStatus } from "@/utils/shipmentQueries";
import { sendStatusEmail } from "@/services/emailServices";
import { shipmentListing } from "../../configs/schema";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { TrackingNumber } from "@/components/ui/copy";
import { destinationLabel } from "@/lib/contact";

type AddShipmentProps = {
  setRefreshShipments: (value: boolean) => void;
  /** Controlled dialog (customer dashboard). */
  open: boolean;
  onClose: () => void;
};

function addDays(date: Date, days: number): string {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result.toISOString().split("T")[0];
}

type Outcome =
  | { kind: "transfer"; trackingNumber: string; userName: string }
  | { kind: "request"; trackingNumber: string }
  | { kind: "delivered"; trackingNumber: string }
  | { kind: "claimed"; trackingNumber: string }
  | { kind: "error"; message: string };

/**
 * Customer "add a parcel" flow. Business rules unchanged:
 *  - tracking number already delivered → refused
 *  - already owned by another customer → refused
 *  - owned by the company account → transferred to this customer
 *  - unknown → new "En attente⏳" request
 */
const AddShipmentByUser: React.FC<AddShipmentProps> = ({ setRefreshShipments, open, onClose }) => {
  // Log pour utiliser sendStatusEmail (disponible pour usage futur)
  console.log("Email service available:", typeof sendStatusEmail);

  const { user } = useUser();
  const [trackingNumber, setTrackingNumber] = useState("");
  const [destination, setDestination] = useState("");
  const [loading, setLoading] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const COMPANY_USER_ID = "user_2v0TyYr3oFSH1ZqHhlas0sPkEyq";

  const resetForm = () => {
    setTrackingNumber("");
    setDestination("");
  };

  const onFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const submitted = trackingNumber.trim();

    try {
      if (!user?.id || !user?.emailAddresses?.[0]?.emailAddress) {
        console.error("Données utilisateur manquantes :", {
          userId: user?.id,
          email: user?.emailAddresses?.[0]?.emailAddress,
        });
        setOutcome({ kind: "error", message: "Informations utilisateur manquantes. Déconnectez-vous puis reconnectez-vous." });
        setLoading(false);
        return;
      }

      const userName = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
      const now = new Date();
      const formattedDate = now.toISOString().split("T")[0];
      const formattedTime = now.toLocaleTimeString("fr-FR", { hour12: false });
      const requestStatusEntry = {
        date: `${formattedDate} ${formattedTime}`,
        status: "Requête par l'utilisateur en ligne",
        location: `Soumise en ligne par ${userName}`,
      };

      const existingShipments = await findByTrackingNumber(submitted);
      console.log("Résultat de findByTrackingNumber :", existingShipments);

      if (existingShipments.length > 0) {
        const shipment = existingShipments[0];

        if (shipment.status === "Livré✅") {
          console.log("Colis déjà livré :", shipment.trackingNumber);
          setOutcome({ kind: "delivered", trackingNumber: submitted });
          setLoading(false);
          return;
        }

        if (shipment.ownerId !== COMPANY_USER_ID) {
          console.log("Colis revendiqué par un autre client :", {
            trackingNumber: submitted,
            ownerId: shipment.ownerId,
          });
          setOutcome({ kind: "claimed", trackingNumber: submitted });
          setLoading(false);
          return;
        }

        const updatedData = {
          ownerId: user.id,
          fullName: userName,
          userName: user.username ?? "",
          emailAdress: user.emailAddresses[0].emailAddress,
          phone: user.phoneNumbers?.[0]?.phoneNumber || "inconnu",
          destination: destination || shipment.destination,
        };

        console.log("Données de mise à jour pour le transfert :", {
          ...updatedData,
          status: shipment.status,
        });

        const currentStatusDates = Array.isArray(shipment.statusDates) ? shipment.statusDates : [];
        const updatedStatusDates = [...currentStatusDates, requestStatusEntry];

        await db
          .update(shipmentListing)
          .set({ ...updatedData, statusDates: updatedStatusDates })
          .where(sql`${shipmentListing.trackingNumber} = ${shipment.trackingNumber}`);

        await updateShipmentStatus(shipment.id, shipment.status, `Transféré à l'utilisateur ${updatedData.fullName}`);

        // 🚫 ENVOI D'EMAIL TEMPORAIREMENT DÉSACTIVÉ
        // try {
        //   await sendStatusEmail("En attente⏳", updatedData.fullName, updatedData.emailAdress, trackingNumber);
        // } catch (emailError: any) {
        //   console.error("⚠️ Erreur lors de l'envoi de l'email :", emailError.message);
        // }
        console.log("📧 Email désactivé temporairement - Migration en cours");

        console.log("Transfert réussi :", { trackingNumber: submitted, status: shipment.status });

        setOutcome({ kind: "transfer", trackingNumber: submitted, userName });
        setRefreshShipments(true);
        resetForm();
      } else {
        const statusDates = [
          requestStatusEntry,
          {
            date: `${formattedDate} ${formattedTime}`,
            status: "En attente⏳",
            location: "En attente de réception",
          },
        ];

        const data = {
          fullName: userName,
          userName: user.username ?? "",
          emailAdress: user.emailAddresses[0].emailAddress,
          trackingNumber: submitted,
          category: "Standard",
          weight: "",
          status: "En attente⏳",
          ownerId: user.id,
          destination: destination || "non spécifié",
          estimatedDelivery: addDays(new Date(), 7),
          phone: user.phoneNumbers?.[0]?.phoneNumber || "inconnu",
          statusDates,
        };

        console.log("Données pour la nouvelle requête :", data);

        // 🚫 ENVOI D'EMAIL TEMPORAIREMENT DÉSACTIVÉ
        console.log("📧 Email désactivé temporairement - Migration en cours");

        const result = await db.insert(shipmentListing).values(data);

        if (result) {
          console.log("Nouvelle requête enregistrée :", submitted);
          setOutcome({ kind: "request", trackingNumber: submitted });
          setRefreshShipments(true);
          resetForm();
        }
      }
    } catch (error: any) {
      console.error("Erreur lors de la soumission :", error);
      setOutcome({
        kind: "error",
        message: error?.message?.includes("not-null constraint")
          ? "Une date de livraison estimée valide est requise."
          : "La demande n'a pas pu être enregistrée. Vérifiez votre connexion, puis réessayez.",
      });
    } finally {
      setLoading(false);
    }
  };

  const destinationField = shipmentDetails.shipmentDetails.find((item) => item.name === "destination");
  const destinationOptions = destinationField?.options || [];

  const closeAll = () => {
    setOutcome(null);
    onClose();
  };

  // The form hides while an outcome is shown. Refusals and errors bring it
  // back with the number still filled in; successes close everything.
  const formOpen = open && outcome === null;

  return (
    <>
      <Dialog
        open={formOpen}
        onClose={() => !loading && onClose()}
        dismissible={!loading}
        title="Ajouter un colis"
        description="Indiquez le numéro de suivi donné par le site où vous avez commandé. Nous reconnaîtrons le colis à son arrivée à Miami."
        icon={PackagePlus}
        tone="brand"
        footer={
          <>
            <Button variant="secondary" onClick={onClose} disabled={loading}>
              Annuler
            </Button>
            <Button type="submit" form="add-shipment-form" loading={loading} loadingText="Enregistrement…">
              Ajouter le colis
            </Button>
          </>
        }
      >
        <form id="add-shipment-form" onSubmit={onFormSubmit} className="space-y-5">
          <Field label="Numéro de suivi" htmlFor="user-tracking" required hint="Exemple : 1Z999AA10123456784, TBA123456789000…">
            <Input
              id="user-tracking"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              required
              disabled={loading}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="code-zero font-mono"
              data-autofocus
            />
          </Field>
          <Field label="Point de retrait" htmlFor="user-destination" required>
            <NativeSelect
              id="user-destination"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              required
              disabled={loading}
            >
              <option value="">Choisir un point de retrait</option>
              {destinationOptions.map((option) => (
                <option key={option} value={option}>
                  {destinationLabel(option)}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </form>
      </Dialog>

      {/* Outcomes */}
      <Dialog
        open={outcome?.kind === "transfer" || outcome?.kind === "request"}
        onClose={closeAll}
        icon={CheckCircle2}
        tone="brand"
        title={outcome?.kind === "transfer" ? "Colis ajouté à votre compte" : "Demande enregistrée"}
        description={
          outcome?.kind === "transfer"
            ? "Ce colis était déjà dans notre entrepôt : il est maintenant à votre nom."
            : "Nous validerons la demande dès que le colis arrivera à notre entrepôt de Miami."
        }
        footer={
          <Button onClick={closeAll} data-autofocus>
            Voir mes colis
          </Button>
        }
      >
        {outcome && "trackingNumber" in outcome && (
          <div className="rounded-xl bg-paper px-4 py-3.5 ring-1 ring-line">
            <p className="text-[13px] text-ink-3">Numéro de suivi</p>
            <TrackingNumber value={outcome.trackingNumber} size="lg" copyable className="mt-1" />
          </div>
        )}
        {outcome?.kind === "transfer" && (
          <p className="mt-4 text-[14.5px] text-ink-3">
            Il est attribué à {outcome.userName || "votre compte"}. Suivez chaque étape depuis votre espace.
          </p>
        )}
      </Dialog>

      <Dialog
        open={outcome?.kind === "delivered" || outcome?.kind === "claimed"}
        onClose={() => setOutcome(null)}
        icon={outcome?.kind === "delivered" ? PackageX : AlertTriangle}
        tone="warning"
        title={outcome?.kind === "delivered" ? "Ce colis a déjà été livré" : "Ce colis est déjà associé à un autre client"}
        description={
          outcome?.kind === "delivered"
            ? "Un colis livré ne peut plus être ajouté à un compte."
            : "Il ne peut pas être transféré. S'il s'agit bien de votre colis, contactez-nous avec le numéro de suivi."
        }
        footer={
          <Button variant="secondary" onClick={() => setOutcome(null)} data-autofocus>
            Corriger le numéro
          </Button>
        }
      >
        {outcome && "trackingNumber" in outcome && (
          <div className="rounded-xl bg-paper px-4 py-3.5 ring-1 ring-line">
            <TrackingNumber value={outcome.trackingNumber} copyable />
          </div>
        )}
      </Dialog>

      <Dialog
        open={outcome?.kind === "error"}
        onClose={() => setOutcome(null)}
        icon={XCircle}
        tone="danger"
        title="Le colis n'a pas été ajouté"
        description={outcome?.kind === "error" ? outcome.message : undefined}
        footer={
          <Button variant="secondary" onClick={() => setOutcome(null)} data-autofocus>
            Réessayer
          </Button>
        }
      />
    </>
  );
};

export default AddShipmentByUser;
