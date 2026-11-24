import { Link } from "react-router-dom";
import { SignedIn, SignedOut } from "@clerk/clerk-react";
import { PricingContent } from "@/components/home/PricingSection";
import ShippingRules from "@/components/home/ShippingRules";
import { Button } from "@/components/ui/button";

/** Standalone pricing page (/pricing). */
const Pricing = () => {
  return (
    <>
      <section className="shell pt-10 pb-16 sm:pt-14 lg:pt-20 lg:pb-24" id="pricings">
        <div className="max-w-3xl">
          <h1 className="text-display text-ink">Des tarifs simples, au poids.</h1>
          <p className="text-lead mt-6 max-w-2xl text-ink-3">
            Vous payez le transport selon le poids et la destination, plus des frais de service. Les téléphones,
            ordinateurs portables et Starlink ont un prix fixe. Aucuns frais cachés.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <SignedOut>
              <Button asChild size="lg">
                <Link to="/inscription">Créer mon compte</Link>
              </Button>
            </SignedOut>
            <SignedIn>
              <Button asChild size="lg">
                <Link to="/dashboard">Mes colis</Link>
              </Button>
            </SignedIn>
            <Button asChild size="lg" variant="secondary">
              <Link to="/#fonctionnement">Comment ça marche</Link>
            </Button>
          </div>
        </div>
        <div className="mt-14 lg:mt-20">
          <PricingContent />
        </div>
      </section>
      <ShippingRules />
    </>
  );
};

export default Pricing;
