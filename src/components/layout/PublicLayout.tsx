import { useLocation, useOutlet } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { WhatsAppIcon } from "@/components/brand/Logo";
import { CONTACT, whatsappLink } from "@/lib/contact";
import { pageTransition } from "@/lib/motion";

/** Customer-facing chrome: navigation, page transitions, footer. */
export default function PublicLayout() {
  const location = useLocation();
  const outlet = useOutlet();
  const isApp = location.pathname.startsWith("/dashboard") || location.pathname.startsWith("/shipment");

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white"
      >
        Aller au contenu
      </a>
      <Navbar />
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={location.pathname}
          id="contenu"
          className="flex flex-1 flex-col"
          variants={pageTransition}
          initial="initial"
          animate="animate"
          exit="exit"
        >
          {outlet}
        </motion.main>
      </AnimatePresence>
      <Footer compact={isApp} />
      {!isApp && <WhatsAppButton />}
    </div>
  );
}

function WhatsAppButton() {
  return (
    <a
      href={whatsappLink(CONTACT.whatsapp.main.number)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Nous écrire sur WhatsApp"
      className="group fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex size-13 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg ring-4 ring-paper/80 transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-brand-700 sm:right-6 sm:bottom-6 print-hidden"
    >
      <WhatsAppIcon className="size-6" />
      <span className="pointer-events-none absolute right-full mr-3 hidden rounded-lg bg-ink px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap text-white opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100 sm:block">
        Une question ? WhatsApp
      </span>
    </a>
  );
}
