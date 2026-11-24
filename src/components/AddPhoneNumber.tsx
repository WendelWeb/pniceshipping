import { useState, useEffect } from "react";
import { useUser } from "@clerk/clerk-react";
import { CheckCircle2 } from "lucide-react";
import { db } from "../../configs/index.ts";
import { userWhatsappPhoneNumbers } from "../../configs/schema.ts";
import { eq } from "drizzle-orm";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { WhatsAppIcon } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";

interface AddPhoneNumberProps {
  onPhoneAdded: () => void;
  isEditing?: boolean;
}

/** WhatsApp number capture (not mounted anywhere at the moment). */
const AddPhoneNumber = ({ onPhoneAdded, isEditing = false }: AddPhoneNumberProps) => {
  const { user, isSignedIn } = useUser();
  const [phoneDigits, setPhoneDigits] = useState("");
  const [error, setError] = useState("");
  const [existingPhone, setExistingPhone] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  // Vérifier si un numéro existe déjà
  useEffect(() => {
    if (!isSignedIn || !user?.id) return;
    const fetchPhone = async () => {
      try {
        const result = await db
          .select({ phone: userWhatsappPhoneNumbers.phone })
          .from(userWhatsappPhoneNumbers)
          .where(eq(userWhatsappPhoneNumbers.ownerId, user.id));
        if (result.length > 0) {
          const phone = result[0].phone;
          setExistingPhone(phone);
          // Extraire les 8 derniers chiffres pour l'édition
          setPhoneDigits(phone.slice(-8));
        }
      } catch (err) {
        console.error("Erreur lors de la vérification du numéro:", err);
      }
    };
    fetchPhone();
  }, [user, isSignedIn]);

  const validatePhoneDigits = (digits: string) => /^\d{8}$/.test(digits);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!validatePhoneDigits(phoneDigits)) {
      setError("Entrez exactement 8 chiffres.");
      return;
    }
    if (!isSignedIn || !user?.id) {
      setError("Vous devez être connecté pour enregistrer un numéro.");
      return;
    }

    const fullPhone = `+509${phoneDigits}`;
    setIsLoading(true);
    try {
      if (existingPhone) {
        await db
          .update(userWhatsappPhoneNumbers)
          .set({ phone: fullPhone, updatedAt: new Date() })
          .where(eq(userWhatsappPhoneNumbers.ownerId, user.id));
        setSuccessMessage("Numéro WhatsApp mis à jour.");
      } else {
        await db.insert(userWhatsappPhoneNumbers).values({
          phone: fullPhone,
          ownerId: user.id,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        setSuccessMessage("Numéro WhatsApp enregistré.");
      }
      setTimeout(() => {
        onPhoneAdded();
      }, 1500);
    } catch (err) {
      console.error("Erreur lors de l'enregistrement du numéro:", err);
      setError("L'enregistrement a échoué. Réessayez dans un instant.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isSignedIn) {
    return null; // La modale ne s'affiche pas si non connecté
  }

  return (
    <Dialog
      open
      onClose={onPhoneAdded}
      dismissible={isEditing}
      icon={() => <WhatsAppIcon className="size-5" />}
      tone="brand"
      title={isEditing ? "Modifier votre numéro WhatsApp" : "Ajoutez votre numéro WhatsApp"}
      description="Il sert à vous prévenir par WhatsApp et SMS de l'avancement de vos colis."
      footer={
        <Button type="submit" form="whatsapp-form" loading={isLoading} loadingText="Enregistrement…">
          {isEditing ? "Mettre à jour" : "Enregistrer"}
        </Button>
      }
    >
      <form id="whatsapp-form" onSubmit={handleSubmit}>
        <Field label="Numéro WhatsApp" htmlFor="phoneDigits" error={error || undefined} hint="8 chiffres, sans le +509.">
          <div
            className={cn(
              "flex h-12 overflow-hidden rounded-[10px] bg-surface ring-1 ring-inset focus-within:ring-2 focus-within:ring-brand-600",
              error ? "ring-red-500" : "ring-line-strong"
            )}
          >
            <span className="flex items-center border-r border-line bg-sunken px-3.5 text-[15px] font-semibold text-ink-2">+509</span>
            <input
              type="tel"
              id="phoneDigits"
              inputMode="numeric"
              autoComplete="tel-national"
              value={phoneDigits}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, ""); // Autoriser seulement les chiffres
                if (value.length <= 8) setPhoneDigits(value);
              }}
              placeholder="3197 0548"
              maxLength={8}
              className="tnum min-w-0 flex-1 bg-transparent px-3.5 text-[17px] font-semibold tracking-[0.04em] text-ink outline-none"
              data-autofocus
            />
          </div>
        </Field>
        {successMessage && (
          <p className="mt-4 flex items-center gap-2 text-[14.5px] font-semibold text-brand-700" role="status">
            <CheckCircle2 className="size-5" />
            {successMessage}
          </p>
        )}
      </form>
    </Dialog>
  );
};

export default AddPhoneNumber;
