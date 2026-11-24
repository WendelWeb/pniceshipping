import { useUser } from "@clerk/clerk-react";
import { motion } from "framer-motion";
import { AlertTriangle, ClipboardCopy, MapPinHouse, PackagePlus, ShoppingBag } from "lucide-react";
import { AddressLabel } from "@/components/brand/AddressLabel";
import { CUSTOMER_CODE } from "@/lib/contact";
import { EASE_OUT } from "@/lib/motion";
import { Section } from "./Section";

const STEPS = [
  {
    icon: ClipboardCopy,
    title: "Copiez l'adresse",
    text: "Chaque ligne se copie d'un clic, ou toute l'adresse d'un coup.",
  },
  {
    icon: ShoppingBag,
    title: "Collez-la au moment de payer",
    text: (
      <>
        Prénom suivi du code <Code />, puis le code à nouveau dans « Apt, suite ».
      </>
    ),
  },
  {
    icon: PackagePlus,
    title: "Ajoutez le numéro de suivi",
    text: "Dans votre espace, pour que nous rattachions le colis à votre compte.",
  },
];

function Code() {
  return (
    <span className="code-zero rounded bg-spark-100 px-1 font-mono text-[0.92em] font-semibold text-spark-800">{CUSTOMER_CODE}</span>
  );
}

export default function AddressSection() {
  const { user } = useUser();
  return (
    <Section
      id="adresse"
      tone="surface"
      icon={MapPinHouse}
      label="Adresse de réception"
      title="Votre adresse à Miami"
      lead="Utilisez-la sur Amazon, Shein, eBay ou n'importe quelle boutique en ligne, partout dans le monde. Le code permet de reconnaître votre colis dès son arrivée à Miami."
    >
      <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="space-y-8 lg:col-span-6 xl:col-span-5">
          <ol className="space-y-5">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <motion.li
                key={title}
                className="flex gap-4"
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ duration: 0.55, ease: EASE_OUT, delay: 0.1 * i }}
              >
                <span className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl bg-paper text-brand-700 ring-1 ring-line">
                  <Icon className="size-[22px]" aria-hidden="true" />
                  <span className="tnum absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-brand-600 text-[11px] font-bold text-white ring-2 ring-surface">
                    {i + 1}
                  </span>
                </span>
                <div className="pt-1">
                  <h3 className="text-[17px] font-bold tracking-[-0.015em]">{title}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink-3">{text}</p>
                </div>
              </motion.li>
            ))}
          </ol>

          <motion.div
            className="flex gap-3.5 rounded-2xl bg-spark-50 p-5 ring-1 ring-spark-200"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.3 }}
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-spark-500 text-night">
              <AlertTriangle className="size-5" aria-hidden="true" />
            </span>
            <p className="text-[15px] leading-relaxed text-spark-900">
              <span className="font-bold">Le code est obligatoire.</span> Sans <Code /> dans le nom ou l'adresse, votre
              colis peut être retardé ou perdu.
            </p>
          </motion.div>
        </div>

        <div className="lg:col-span-6 xl:col-span-6 xl:col-start-7">
          <AddressLabel animated firstName={user?.firstName} lastName={user?.lastName} className="mx-auto max-w-[500px] lg:mr-0" />
        </div>
      </div>
    </Section>
  );
}
