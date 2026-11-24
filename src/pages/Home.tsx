import { Receipt } from "lucide-react";
import Hero from "@/components/home/Hero";
import AddressSection from "@/components/home/AddressSection";
import HowItWorks from "@/components/home/HowItWorks";
import WhyPnice from "@/components/home/WhyPnice";
import { PricingContent } from "@/components/home/PricingSection";
import { Section } from "@/components/home/Section";
import ClientSpace from "@/components/home/ClientSpace";
import ShippingRules from "@/components/home/ShippingRules";
import ElectronicsBand from "@/components/home/ElectronicsBand";
import PickupPoints from "@/components/home/PickupPoints";
import Faq from "@/components/home/Faq";
import ContactBand from "@/components/home/ContactBand";

/**
 * Landing page, ordered by what visitors come to do:
 * track a parcel / get the Miami address → understand the process →
 * why us → prices → the customer area → rules → electronics → pickup → help → contact.
 * Sections alternate paper / white / dark / orange, with perforated cuts
 * on the coloured bands so each new section reads as a new piece.
 */
const Home = () => {
  return (
    <>
      <Hero />
      <AddressSection />
      <HowItWorks />
      <WhyPnice />
      <Section
        id="tarifs"
        icon={Receipt}
        label="Tarifs"
        title="Des tarifs simples, au poids."
        lead="Le prix dépend du poids et de la destination. Les tarifs ci-dessous sont ceux appliqués aujourd'hui."
      >
        <PricingContent />
      </Section>
      <ClientSpace />
      <ShippingRules />
      <ElectronicsBand />
      <PickupPoints />
      <Faq />
      <ContactBand />
    </>
  );
};

export default Home;
