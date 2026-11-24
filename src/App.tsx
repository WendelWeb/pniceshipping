import "./app.css";
import { useRoutes } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { UserProvider } from "./contexts/UserContext";
import { SettingsProvider } from "./contexts/SettingsContext";
import { routes } from "./router/routes"; // Importation des routes
import { Toaster } from "@/components/ui/sonner";
import { RouteEffects } from "@/components/layout/RouteEffects";
// import AccountSuspended from "./pages/AccountSuspended";

// ✅ SITE ACTIF - Page de suspension désactivée
// Pour réactiver la page de suspension, décommenter l'import AccountSuspended ci-dessus
// et modifier le return pour afficher <AccountSuspended />

// Composant pour rendre les routes
const RouteRenderer = () => {
  return useRoutes(routes);
};

const App: React.FC = () => {
  // ✅ SITE ACTIF - Accès normal au site
  return (
    <UserProvider>
      <SettingsProvider autoRefreshInterval={30000}>
        {/* Respects the operating system's "reduce motion" setting everywhere */}
        <MotionConfig reducedMotion="user">
          <RouteEffects />
          <RouteRenderer />
          <Toaster />
        </MotionConfig>
      </SettingsProvider>
    </UserProvider>
  );

  // Pour bloquer le site, décommenter la ligne ci-dessous et commenter le return ci-dessus:
  // return <AccountSuspended />;
};

export default App;
