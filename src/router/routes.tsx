import { lazy, Suspense, type ComponentType } from "react";
import { Navigate, type RouteObject } from "react-router-dom";
import PublicLayout from "@/components/layout/PublicLayout";
import Home from "@/pages/Home";
import { Spinner } from "@/components/ui/feedback";

/**
 * Code splitting: the landing page ships first; the customer area, the auth
 * pages and the whole back office (charts, tables) load on demand. Visitors
 * on a phone in Haiti no longer download the admin code.
 */
function page(load: () => Promise<{ default: ComponentType }>) {
  const Component = lazy(load);
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] flex-1 items-center justify-center py-24">
          <Spinner label="Chargement…" />
        </div>
      }
    >
      <Component />
    </Suspense>
  );
}

const Admin = lazy(() => import("../admin/Admin.tsx"));
const AuthSignIn = lazy(() => import("@/pages/AuthPages").then((m) => ({ default: m.SignInPage })));
const AuthSignUp = lazy(() => import("@/pages/AuthPages").then((m) => ({ default: m.SignUpPage })));

const fullScreenFallback = (
  <div className="flex min-h-dvh items-center justify-center bg-paper">
    <Spinner label="Chargement…" />
  </div>
);

/**
 * Three shells:
 *  - PublicLayout: site + customer area (navigation, footer, transitions)
 *  - auth pages: full-screen split layout
 *  - Admin: guard + back-office layout (sidebar)
 * Every URL that existed before still resolves.
 */
export const routes: RouteObject[] = [
  {
    element: <PublicLayout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/home", element: <Home /> },
      { path: "/about", element: page(() => import("@/pages/About")) },
      { path: "/pricing", element: page(() => import("@/pages/Pricing")) },
      { path: "/dashboard", element: page(() => import("@/pages/Dashboard")) },
      { path: "/shipment/:id", element: page(() => import("@/components/ShipmentView")) },
      { path: "*", element: page(() => import("@/pages/NotFound")) },
    ],
  },
  {
    path: "/connexion/*",
    element: (
      <Suspense fallback={fullScreenFallback}>
        <AuthSignIn />
      </Suspense>
    ),
  },
  {
    path: "/inscription/*",
    element: (
      <Suspense fallback={fullScreenFallback}>
        <AuthSignUp />
      </Suspense>
    ),
  },
  {
    element: (
      <Suspense fallback={fullScreenFallback}>
        <Admin />
      </Suspense>
    ),
    children: [
      { path: "/admin", element: <Navigate to="/admin/dashboard" replace /> },
      { path: "/admin/dashboard", element: page(() => import("@/admin/AdminPage")) },
      // ancienne URL imbriquée, conservée pour les favoris
      { path: "/admin/dashboard/add-shipment", element: <Navigate to="/admin/add-shipment" replace /> },
      { path: "/admin/add-shipment", element: page(() => import("@/admin/add-shipment/AddShipment")) },
      { path: "/admin/all-users", element: page(() => import("@/pages/UserList")) },
      { path: "/admin/all-shipments", element: page(() => import("@/pages/AllShipments")) },
      { path: "/admin/pending-shipments", element: page(() => import("@/pages/MarkShipmentAsConfirmed")) },
      { path: "/admin/received-shipments", element: page(() => import("@/pages/MarkShipmentAsTransit")) },
      { path: "/admin/transit-shipments", element: page(() => import("@/pages/MarkShipmentAsAvailable")) },
      { path: "/admin/available-shipments", element: page(() => import("@/pages/MarkShipmentAsDelivered")) },
      { path: "/admin/confirm-delivery", element: page(() => import("@/pages/ConfirmDeliveryPage")) },
      { path: "/admin/delivered-shipments", element: page(() => import("@/pages/DeliveredShipment")) },
      { path: "/admin/settings", element: page(() => import("@/pages/AdminSettings")) },
      // vue admin des colis d'un client (désormais protégée par le garde admin)
      { path: "/client-shipments/:id", element: page(() => import("@/pages/ClientShipments")) },
      { path: "/admin/*", element: page(() => import("@/pages/NotFound")) },
    ],
  },
];
