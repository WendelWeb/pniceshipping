/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, PackagePlus, PackageX, UserRoundSearch, XCircle } from "lucide-react";
import { shipmentListing } from "../../../configs/schema.ts";
import { db } from "../../../configs/index.ts";
import { ShipmentFormData } from "@/types/shipment.ts";
import { ShipmentFormItem } from "@/types/shipment.ts";
import { useUserContext } from "@/contexts/UserContext.tsx";
import shipmentDetails from "../../assets/shared/shipmentDetails.json";
import InputField from "./InputField.tsx";
import DropdownField from "./DropdownField.tsx";
import { findByTrackingNumber } from "@/utils/shipmentQueries.ts";
import { sql } from "drizzle-orm";
import { sendStatusEmail } from "@/services/emailServices.ts";
import { useAdminCounts } from "@/admin/AdminCounts";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { TrackingNumber } from "@/components/ui/copy";
import { Callout } from "@/components/ui/feedback";
import { cleanStatusLabel } from "@/lib/status";
import { destinationLabel } from "@/lib/contact";
import { dateTime, weight as fmtWeight } from "@/lib/format";

/** French labels for the field definitions in shipmentDetails.json. */
const LABELS: Record<string, { label: string; hint?: string }> = {
  fullName: { label: "Nom complet" },
  userName: { label: "Nom d'utilisateur" },
  ownerId: { label: "Identifiant du compte", hint: "Rempli automatiquement depuis la fiche client." },
  emailAdress: { label: "Adresse e-mail" },
  trackingNumber: { label: "Numéro de suivi" },
  category: { label: "Catégorie", hint: "Téléphone, ordinateur portable et Starlink sont facturés à prix fixe." },
  weight: { label: "Poids" },
  status: { label: "Étape" },
  destination: { label: "Point de retrait" },
};

const CLIENT_FIELDS = ["fullName", "userName", "ownerId", "emailAdress"];

// Fonction utilitaire pour déterminer la location basée sur le statut
const getStatusLocation = (status: string, destination: string): string => {
  switch (status) {
    case "Recu📦":
      return "Pnice Miami, FL Warehouse";
    case "En Transit✈️":
      return "En route vers Haiti";
    case "Disponible🟢":
      return `Colis disponible au local ${destination || "Inconnu"}`;
    case "Livré✅":
      return `Colis livré au local ${destination || "Inconnu"}`;
    default:
      return `Statut mis à jour : ${destination || "Inconnu"}`;
  }
};

function SummaryList({ data }: { data: any }) {
  const rows = [
    { label: "Destinataire", value: data.fullName },
    { label: "Nom d'utilisateur", value: data.userName ? `@${data.userName}` : "—" },
    { label: "E-mail", value: data.emailAdress },
    { label: "Catégorie", value: data.category },
    { label: "Poids", value: data.weight ? fmtWeight(data.weight) : "Non précisé" },
    { label: "Point de retrait", value: destinationLabel(data.destination) },
    { label: "Livraison estimée", value: data.estimatedDelivery },
    { label: "Téléphone", value: data.phone || "Inconnu" },
  ];
  return (
    <dl className="divide-y divide-line rounded-xl bg-paper px-4 ring-1 ring-line">
      {rows.map((r) => (
        <div key={r.label} className="flex justify-between gap-4 py-2.5 text-[14px]">
          <dt className="shrink-0 text-ink-3">{r.label}</dt>
          <dd className="min-w-0 text-right font-medium break-words text-ink">{r.value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

function HistoryList({ entries }: { entries: any[] }) {
  if (!Array.isArray(entries) || entries.length === 0) return null;
  return (
    <ol className="mt-4 space-y-2">
      {[...entries].reverse().map((status: any, index: number) => (
        <li key={index} className="flex gap-2.5 text-[13.5px]">
          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-line-strong" />
          <span>
            <span className="font-semibold text-ink">{cleanStatusLabel(status.status)}</span>
            <span className="text-ink-3">
              , {dateTime(status.date)}
              {status.location ? `, ${status.location}` : ""}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

const AddShipment = () => {
  // Log pour utiliser sendStatusEmail (disponible pour usage futur)
  console.log("Email service available:", typeof sendStatusEmail);

  const [formKey, setFormKey] = useState(0);
  const { user } = useUserContext();
  const { refresh: refreshCounts } = useAdminCounts();
  const [formData, setFormData] = useState<ShipmentFormData>({});
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isTransfer, setIsTransfer] = useState(false);
  const [showErrorCard, setShowErrorCard] = useState(false);
  const [showUserDataErrorCard, setShowUserDataErrorCard] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | undefined>(undefined);
  const [existingShipment, setExistingShipment] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [updatedShipmentData, setUpdatedShipmentData] = useState<any>(null);
  const [savedShipmentData, setSavedShipmentData] = useState<any>(null);

  useEffect(() => {
    const initialFormData: ShipmentFormData = {};
    shipmentDetails.shipmentDetails.forEach((item: ShipmentFormItem) => {
      const defaultValue = defaultValues(item.label);
      initialFormData[item.name as keyof ShipmentFormData] =
        item.fieldType === "number" ? parseFloat(defaultValue) || 0 : defaultValue;
    });
    setFormData(initialFormData);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInputChange = (name: string, value: any) => {
    const processedValue = name === "trackingNumber" ? String(value) : value;
    setFormData((prev) => ({
      ...prev,
      [name]: processedValue,
    }));
  };

  function addDays(date: Date, days: number): string {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result.toISOString().split("T")[0];
  }

  const resetForm = () => {
    const initialFormData: ShipmentFormData = {};
    shipmentDetails.shipmentDetails.forEach((item: ShipmentFormItem) => {
      const defaultValue = defaultValues(item.label);
      initialFormData[item.name as keyof ShipmentFormData] =
        item.fieldType === "number" ? parseFloat(defaultValue) || 0 : defaultValue;
    });
    setFormData(initialFormData);
    setShowErrorCard(false);
    setShowUserDataErrorCard(false);
    setErrorMessage(undefined);
    setExistingShipment(null);
    setIsTransfer(false);
  };

  const sendEmailByStatus = async (
    status: string,
    userName: string,
    userEmail: string,
    packageId: string
  ): Promise<boolean> => {
    console.log("Email params:", { status, userName, userEmail, packageId });
    // 🚫 ENVOI D'EMAIL TEMPORAIREMENT DÉSACTIVÉ
    // try {
    //   await sendStatusEmail(status, userName, userEmail, packageId);
    //   return true;
    // } catch (error: any) {
    //   console.error("⚠️ Erreur lors de l'envoi de l'email :", error.message);
    //   return true;
    // }
    console.log(`📧 Email désactivé temporairement - Migration en cours (${status} pour ${userEmail})`);
    return true;
  };

  const onFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!user?.id || !formData.emailAdress) {
        console.error("Données utilisateur manquantes :", {
          userId: user?.id,
          email: formData.emailAdress,
        });
        setErrorMessage("Aucun client sélectionné, ou adresse e-mail manquante. Choisissez un client dans la liste.");
        setShowUserDataErrorCard(true);
        setLoading(false);
        return;
      }

      const trackingNumber = String(formData.trackingNumber || "");
      const existingShipments = await findByTrackingNumber(trackingNumber);
      console.log("Résultat de findByTrackingNumber :", existingShipments);

      let emailSent = false;
      console.log(emailSent);
      let emailRecipient = formData.emailAdress || "";
      let recipientName = formData.userName || formData.fullName || "Client";
      let shipmentData: any = {};

      if (existingShipments.length > 0) {
        const shipment = existingShipments[0];

        if (shipment.status === "En attente⏳") {
          emailRecipient = shipment.emailAdress;
          recipientName = shipment.userName || shipment.fullName || "Client";

          // Choisir le trackingNumber le plus long
          const selectedTrackingNumber =
            (formData.trackingNumber?.length || 0) >= (shipment.trackingNumber?.length || 0)
              ? formData.trackingNumber
              : shipment.trackingNumber;

          shipmentData = {
            fullName: shipment.fullName,
            userName: shipment.userName,
            emailAdress: shipment.emailAdress,
            ownerId: shipment.ownerId,
            trackingNumber: selectedTrackingNumber,
            category: formData.category || shipment.category,
            weight: formData.weight?.toString() || shipment.weight,
            status: formData.status || shipment.status,
            destination: formData.destination || shipment.destination,
            estimatedDelivery: addDays(new Date(), 7),
            phone: formData.phone || shipment.phone || "inconnu",
          };

          // Valider le statut
          if (!shipmentData.status || shipmentData.status.trim() === "") {
            console.error("Statut invalide pour le transfert :", shipmentData.status);
            setErrorMessage("L'étape du colis est requise pour le transfert.");
            setShowUserDataErrorCard(true);
            setLoading(false);
            return;
          }

          emailSent = await sendEmailByStatus(shipmentData.status, recipientName, emailRecipient, shipmentData.trackingNumber);

          console.log("Données de mise à jour pour le colis :", shipmentData);

          // Préparer les nouvelles entrées pour statusDates
          const now = new Date();
          const formattedDate = now.toISOString().split("T")[0];
          const formattedTime = now.toLocaleTimeString("fr-FR", { hour12: false });
          const statusDates = [
            ...(Array.isArray(shipment.statusDates) ? shipment.statusDates : []),
            {
              date: `${formattedDate} ${formattedTime}`,
              status: "✔️Confimée",
              location: "Requête confirmée par l'administrateur",
            },
            {
              date: `${formattedDate} ${formattedTime}`,
              status: shipmentData.status,
              location: getStatusLocation(shipmentData.status, shipmentData.destination),
            },
          ];

          // Mettre à jour le colis et statusDates en une seule requête
          await db
            .update(shipmentListing)
            .set({ ...shipmentData, statusDates })
            .where(sql`${shipmentListing.trackingNumber} = ${shipment.trackingNumber}`);

          console.log("Mise à jour réussie pour le colis :", {
            trackingNumber: shipmentData.trackingNumber,
            status: shipmentData.status,
          });

          setUpdatedShipmentData({ ...shipmentData, statusDates });

          setIsTransfer(true);
          setShowSuccessModal(true);
          resetForm();
          setIsTransfer(true);
          void refreshCounts();
        } else {
          console.log("Colis existant avec statut non autorisé :", {
            trackingNumber: trackingNumber,
            status: shipment.status,
          });
          setExistingShipment(shipment);
          setShowErrorCard(true);
        }
        setLoading(false);
        return;
      }

      shipmentData = {
        fullName: formData.fullName || "",
        userName: formData.userName || "",
        emailAdress: formData.emailAdress || "",
        trackingNumber: formData.trackingNumber,
        category: formData.category || "",
        weight: formData.weight?.toString() || "",
        status: formData.status || "",
        ownerId: formData.ownerId || "",
        destination: formData.destination || "",
        estimatedDelivery: addDays(new Date(), 7),
        phone: formData.phone || "inconnu",
      };

      // Valider le statut pour un nouveau colis
      if (!shipmentData.status || shipmentData.status.trim() === "") {
        console.error("Statut invalide pour le nouveau colis :", shipmentData.status);
        setErrorMessage("L'étape du colis est requise.");
        setShowUserDataErrorCard(true);
        setLoading(false);
        return;
      }

      emailSent = await sendEmailByStatus(shipmentData.status, recipientName, emailRecipient, shipmentData.trackingNumber);

      const now = new Date();
      const formattedDate = now.toISOString().split("T")[0];
      const formattedTime = now.toLocaleTimeString("fr-FR", { hour12: false });
      const statusDates = [
        {
          date: `${formattedDate} ${formattedTime}`,
          status: shipmentData.status,
          location: getStatusLocation(shipmentData.status, shipmentData.destination),
        },
      ];

      console.log("Données pour nouvel enregistrement :", shipmentData);

      const result = await db.insert(shipmentListing).values({ ...shipmentData, statusDates });

      if (result) {
        console.log("Nouvel enregistrement réussi :", formData.trackingNumber);
        setSavedShipmentData({ ...shipmentData, statusDates });
        setIsTransfer(false);
        setShowSuccessModal(true);
        resetForm();
        void refreshCounts();
      }
    } catch (error) {
      console.error("Erreur lors de l'enregistrement ou de la mise à jour du colis :", error);
      setErrorMessage("L'enregistrement n'a pas abouti. Vérifiez la connexion, puis réessayez.");
      setShowUserDataErrorCard(true);
    } finally {
      setLoading(false);
    }
  };

  const defaultValues = (label: string): string => {
    switch (label) {
      case "Full Name":
        return `${user?.firstName ?? ""} ${user?.lastName ?? ""}`;
      case "Username":
        return `${user?.username ?? ""}`;
      case "Owner Id":
        return `${user?.id ?? ""}`;
      case "Email Adress":
        return `${user?.emailAddresses?.[0]?.emailAddress ?? ""}`;
      case "Tracking Number":
        return "";
      case "Category":
        return "Standard";
      case "Status":
        return "En Transit✈️";
      case "Destination":
        return "Cap-haitien, Rue 6 j-k";
      case "Phone":
        return "inconnu";
      default:
        return "";
    }
  };

  const hasClient = Boolean(user?.id);
  const fields = shipmentDetails.shipmentDetails as ShipmentFormItem[];
  const clientFields = fields.filter((f) => CLIENT_FIELDS.includes(f.name));
  const parcelFields = fields.filter((f) => !CLIENT_FIELDS.includes(f.name));

  const renderField = (item: ShipmentFormItem, index: number) => {
    const meta = LABELS[item.name] ?? { label: item.label };
    const id = `field-${item.name}`;
    return (
      <Field key={index} label={meta.label} htmlFor={id} required={item.required} hint={meta.hint}>
        {item.fieldType === "text" || item.fieldType === "number" ? (
          <InputField
            id={id}
            handleInputChange={handleInputChange}
            defaultValue={defaultValues(item.label)}
            item={item}
            unit={item.name === "weight" ? "lbs" : undefined}
            mono={item.name === "trackingNumber" || item.name === "ownerId"}
          />
        ) : (
          item.fieldType === "dropdown" && (
            <DropdownField
              id={id}
              defaultValue={defaultValues(item.label)}
              item={{ ...item, options: item.options || [] }}
              handleInputChange={handleInputChange}
              formatOption={
                item.name === "status" ? cleanStatusLabel : item.name === "destination" ? destinationLabel : undefined
              }
            />
          )
        )}
      </Field>
    );
  };

  const successData = isTransfer ? updatedShipmentData : savedShipmentData;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={PackagePlus}
        title="Ajouter un colis"
        description="Enregistrez un colis reçu pour un client, ou confirmez la demande qu'il a faite en ligne."
        actions={
          <Button asChild variant="secondary">
            <Link to="/admin/all-users">
              <UserRoundSearch />
              {hasClient ? "Changer de client" : "Choisir un client"}
            </Link>
          </Button>
        }
      />

      {hasClient ? (
        <div className="flex items-center gap-4 rounded-2xl bg-surface p-4 ring-1 ring-line sm:p-5">
          <Avatar src={user?.imageUrl} firstName={user?.firstName} lastName={user?.lastName} size="lg" />
          <div className="min-w-0">
            <p className="text-[13px] text-ink-3">Client sélectionné</p>
            <p className="truncate text-[17px] font-bold tracking-[-0.015em] text-ink">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="truncate text-[13.5px] text-ink-3">
              {user?.emailAddresses?.[0]?.emailAddress}
              {user?.username ? `, @${user.username}` : ""}
            </p>
          </div>
        </div>
      ) : (
        <Callout
          tone="warning"
          title="Aucun client sélectionné"
          action={
            <Button asChild size="sm" variant="secondary">
              <Link to="/admin/all-users">Choisir dans la liste des clients</Link>
            </Button>
          }
        >
          Ouvrez la liste des clients et cliquez sur « Ajouter » à côté du bon compte : ses informations seront remplies
          automatiquement.
        </Callout>
      )}

      <form key={formKey} onSubmit={onFormSubmit} className="space-y-6">
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <section className="rounded-2xl bg-surface ring-1 ring-line">
            <div className="border-b border-line px-5 py-4 sm:px-6">
              <h2 className="text-[16.5px] font-bold tracking-[-0.015em]">Client</h2>
              <p className="text-[13.5px] text-ink-3">Pré-rempli depuis la fiche du client.</p>
            </div>
            <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">{clientFields.map(renderField)}</div>
          </section>

          <section className="rounded-2xl bg-surface ring-1 ring-line">
            <div className="border-b border-line px-5 py-4 sm:px-6">
              <h2 className="text-[16.5px] font-bold tracking-[-0.015em]">Colis</h2>
              <p className="text-[13.5px] text-ink-3">Si le numéro correspond à une demande en attente, elle sera confirmée.</p>
            </div>
            <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
              {parcelFields.map((item, i) => (
                <div key={item.name} className={item.name === "trackingNumber" || item.name === "destination" ? "sm:col-span-2" : undefined}>
                  {renderField(item, i)}
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="flex flex-col-reverse gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-[13.5px] text-ink-3">
            {hasClient ? "Vérifiez le numéro de suivi et le poids avant d'enregistrer." : "Choisissez un client pour pouvoir enregistrer."}
          </p>
          <Button type="submit" size="lg" loading={loading} loadingText="Enregistrement…" disabled={!hasClient}>
            <PackagePlus />
            Enregistrer le colis
          </Button>
        </div>
      </form>

      {/* Success */}
      <Dialog
        open={showSuccessModal}
        onClose={() => {
          setShowSuccessModal(false);
          setFormData((prev) => ({ ...prev, trackingNumber: "", weight: "" }));
          setFormKey((prev) => prev + 1);
        }}
        icon={CheckCircle2}
        tone="brand"
        size="md"
        title={isTransfer ? "Demande confirmée et colis mis à jour" : "Colis enregistré"}
        description={
          isTransfer
            ? "Les informations du client initial ont été conservées ; l'étape, le poids et le point de retrait ont été mis à jour."
            : "Le client voit déjà ce colis dans son espace."
        }
        footer={
          <Button
            onClick={() => {
              setShowSuccessModal(false);
              setFormData((prev) => ({ ...prev, trackingNumber: "", weight: "" }));
              setFormKey((prev) => prev + 1);
            }}
            data-autofocus
          >
            Ajouter un autre colis
          </Button>
        }
      >
        {successData && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <TrackingNumber value={successData.trackingNumber} size="lg" copyable />
              <StatusBadge status={successData.status} />
            </div>
            <SummaryList data={successData} />
            <HistoryList entries={successData.statusDates} />
          </div>
        )}
      </Dialog>

      {/* Existing shipment */}
      <Dialog
        open={showErrorCard && !!existingShipment}
        onClose={() => setShowErrorCard(false)}
        icon={PackageX}
        tone="warning"
        title="Ce colis est déjà enregistré"
        description="Seul un colis « En attente » peut être confirmé depuis ce formulaire. Celui-ci est déjà plus loin dans le flux."
        footer={
          <>
            {existingShipment && (
              <Button asChild variant="secondary">
                <Link to={`/shipment/${existingShipment.id}`}>Ouvrir la fiche</Link>
              </Button>
            )}
            <Button onClick={() => setShowErrorCard(false)} data-autofocus>
              Corriger le numéro
            </Button>
          </>
        }
      >
        {existingShipment && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <TrackingNumber value={existingShipment.trackingNumber} copyable />
              <StatusBadge status={existingShipment.status} />
            </div>
            <SummaryList data={existingShipment} />
            <HistoryList entries={existingShipment.statusDates} />
          </div>
        )}
      </Dialog>

      {/* Generic error */}
      <Dialog
        open={showUserDataErrorCard}
        onClose={() => setShowUserDataErrorCard(false)}
        icon={XCircle}
        tone="danger"
        title="Le colis n'a pas été enregistré"
        description={errorMessage || "Vérifiez les informations, puis réessayez."}
        footer={
          <Button variant="secondary" onClick={() => setShowUserDataErrorCard(false)} data-autofocus>
            Fermer
          </Button>
        }
      />
    </div>
  );
};

export default AddShipment;
