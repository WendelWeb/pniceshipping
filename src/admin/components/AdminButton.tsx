import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useIsAdmin } from "../adminEmails";
import { Button } from "@/components/ui/button";

/** Shortcut to the back office, rendered only for admin accounts. */
const AdminButton = ({ className }: { className?: string }) => {
  const isAdmin = useIsAdmin();
  if (!isAdmin) return null;
  return (
    <Button asChild variant="ghost" size="sm" className={className}>
      <Link to="/admin/dashboard">
        <ShieldCheck />
        Administration
      </Link>
    </Button>
  );
};

export default AdminButton;
