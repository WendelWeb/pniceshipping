import LoginPrompt from "@/pages/LoginPrompts";
import { useUser } from "@clerk/clerk-react";
import { Navigate } from "react-router-dom";
import { isAdminEmail } from "./adminEmails";
import { AdminCountsProvider } from "./AdminCounts";
import AdminLayout from "./AdminLayout";
import { Spinner } from "@/components/ui/feedback";

/** Admin guard: signed-in users whose primary email is in the admin list. */
const Admin = () => {
  const { isLoaded, isSignedIn, user } = useUser();

  if (!isLoaded) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-paper">
        <Spinner label="Vérification de l'accès…" />
      </div>
    );
  }

  if (!isSignedIn) {
    return <LoginPrompt audience="admin" standalone />;
  }

  // Récupérer l'email principal de l'utilisateur
  const userEmail = user?.emailAddresses?.[0]?.emailAddress || "";

  // Vérifier si l'utilisateur est un administrateur
  if (!isAdminEmail(userEmail)) {
    return <Navigate to="/dashboard" replace />; // Rediriger vers /dashboard si non-admin
  }

  return (
    <AdminCountsProvider>
      <AdminLayout />
    </AdminCountsProvider>
  );
};

export default Admin;
