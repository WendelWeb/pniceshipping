import { useUser } from "@clerk/clerk-react";
import { isAdminEmail } from "./adminEmailList";

// The list lives in adminEmailList.ts, which the API (api/_lib/auth.ts) also reads.
export { adminEmails, isAdminEmail } from "./adminEmailList";

/** Same rule as the admin guard: the primary email must be in the list. */
export function useIsAdmin(): boolean {
  const { user, isSignedIn } = useUser();
  if (!isSignedIn) return false;
  return isAdminEmail(user?.emailAddresses?.[0]?.emailAddress || "");
}
