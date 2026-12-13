import { useEffect } from "react";
import { useAuth } from "@clerk/clerk-react";
import { setSessionTokenGetter } from "./api";

/** Gives the data layer (src/services/api.ts) Clerk's getToken once Clerk has loaded. */
export function SessionTokenBridge() {
  const { isLoaded, getToken } = useAuth();
  useEffect(() => {
    if (isLoaded) setSessionTokenGetter(getToken);
  }, [isLoaded, getToken]);
  return null;
}
