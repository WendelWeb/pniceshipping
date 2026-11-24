import { useUser } from "@clerk/clerk-react";
import AdminPage from "./AdminPage";
import LoginPrompt from "@/pages/LoginPrompts";

/** Not routed. Kept for compatibility: shows the overview or the staff sign-in prompt. */
const AdminAccessPage = () => {
  const { user } = useUser();
  if (user) {
    return <AdminPage />;
  }
  return <LoginPrompt audience="admin" standalone />;
};

export default AdminAccessPage;
