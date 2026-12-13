// Customer accounts, served by the clerk-backend service on Render.
// That API is for admins only: it checks the Clerk session token sent with each request.
const USERS_API_URL = "https://pniceshippingbackend-2.onrender.com/api/users";

/** getToken from Clerk's useAuth(). */
type GetToken = (options?: { skipCache?: boolean }) => Promise<string | null>;

export async function fetchAllUsers<T>(getToken: GetToken): Promise<T[]> {
  const request = async (skipCache: boolean) => {
    const token = await getToken({ skipCache });
    if (!token) throw new Error("Session expirée. Reconnectez-vous.");
    return fetch(USERS_API_URL, { headers: { Authorization: `Bearer ${token}` } });
  };

  let response = await request(false);
  // The service sleeps when idle and a session token lives one minute:
  // if it expired while the server woke up, retry once with a fresh token.
  if (response.status === 401) response = await request(true);
  if (!response.ok) {
    throw new Error("Échec de la récupération des utilisateurs");
  }
  const data = await response.json();
  return data.data;
}
