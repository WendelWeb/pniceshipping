import { Link } from "react-router-dom";
import { ClerkLoaded, ClerkLoading, SignIn, SignUp } from "@clerk/clerk-react";
import { Check } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { RouteGraphic } from "@/components/brand/RouteGraphic";
import { Skeleton } from "@/components/ui/feedback";
import { embeddedAuthAppearance } from "@/lib/clerk";

const POINTS = [
  "Une adresse à Miami pour tous vos achats en ligne",
  "Chaque colis suivi, de l'entrepôt au point de retrait",
  "Les frais calculés et affichés avant le retrait",
];

function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-paper lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-night text-white lg:flex lg:flex-col">
        <div className="flex flex-1 flex-col px-12 pt-10 pb-12 xl:px-16 3xl:px-24 3xl:pt-14">
          <Link to="/" aria-label="P-nice, accueil" className="self-start">
            <Logo tone="reverse" className="h-9 3xl:h-11" />
          </Link>
          <div className="mt-auto max-w-md 3xl:max-w-2xl">
            <h2 className="text-[40px] leading-[1.02] font-extrabold tracking-[-0.04em] text-white xl:text-[46px] 3xl:text-[68px]">
              Achetez partout dans le monde. Récupérez en Haïti.
            </h2>
            <ul className="mt-8 space-y-3.5 3xl:mt-10 3xl:space-y-4">
              {POINTS.map((p) => (
                <li key={p} className="flex items-start gap-3 text-[15.5px] text-white/80 3xl:text-[19px]">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-spark-500 text-night 3xl:mt-1 3xl:size-6">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="px-8 pb-10 opacity-90 xl:px-12 3xl:pb-16">
          <RouteGraphic tone="dark" className="mx-auto max-w-[460px] 3xl:max-w-[680px]" />
        </div>
      </aside>

      {/* Form */}
      <main className="flex flex-col">
        <header className="flex h-16 items-center px-5 sm:px-8 lg:hidden">
          <Link to="/" aria-label="P-nice, accueil">
            <Logo className="h-8" />
          </Link>
        </header>
        <div className="flex flex-1 items-start justify-center px-5 pt-6 pb-16 sm:px-8 lg:items-center lg:pt-16">
          <div className="w-full max-w-[420px] 3xl:max-w-[480px]">{children}</div>
        </div>
      </main>
    </div>
  );
}

function AuthSkeleton() {
  return (
    <div className="space-y-5" aria-hidden="true">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="mt-6 h-11 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
    </div>
  );
}

export function SignInPage() {
  return (
    <AuthShell>
      <ClerkLoading>
        <AuthSkeleton />
      </ClerkLoading>
      <ClerkLoaded>
        <SignIn routing="path" path="/connexion" signUpUrl="/inscription" appearance={embeddedAuthAppearance} />
      </ClerkLoaded>
    </AuthShell>
  );
}

export function SignUpPage() {
  return (
    <AuthShell>
      <ClerkLoading>
        <AuthSkeleton />
      </ClerkLoading>
      <ClerkLoaded>
        <SignUp routing="path" path="/inscription" signInUrl="/connexion" appearance={embeddedAuthAppearance} />
      </ClerkLoaded>
    </AuthShell>
  );
}
