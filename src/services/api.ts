// Thin client for the Vercel Functions in /api. The browser holds no database credentials:
// it sends the Clerk session token, and the server decides what this user may read or change.

/** getToken from Clerk's useAuth(). */
type GetToken = (options?: { skipCache?: boolean }) => Promise<string | null>;

let getToken: GetToken | null = null;
let clerkReady: () => void = () => {};
const ready = new Promise<void>((resolve) => {
  clerkReady = resolve;
});

/** Called by SessionTokenBridge (main.tsx) once Clerk has loaded. */
export function setSessionTokenGetter(fn: GetToken): void {
  getToken = fn;
  clerkReady();
}

export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(status: number, message: string, body: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

function errorMessage(status: number): string {
  if (status === 401) return "Session expirée. Reconnectez-vous.";
  if (status === 403) return "Accès refusé.";
  if (status === 404) return "Introuvable.";
  return "Le serveur n'a pas pu traiter la demande. Réessayez dans un instant.";
}

/**
 * auth "required": waits for Clerk (at most 10 s) and sends the session token.
 * auth "optional": sends the token when one is already available (public endpoint that
 * tailors its answer to the owner). auth "none": public endpoint, no token.
 */
export async function api<T>(
  path: string,
  {
    method = "GET",
    body,
    auth = "required",
  }: { method?: string; body?: unknown; auth?: "required" | "optional" | "none" } = {}
): Promise<T> {
  const send = async (skipCache: boolean) => {
    if (auth === "required") {
      await Promise.race([ready, new Promise((resolve) => setTimeout(resolve, 10_000))]);
    }
    const token = auth !== "none" && getToken ? await getToken(skipCache ? { skipCache: true } : undefined) : null;
    const headers: Record<string, string> = { Accept: "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { response, hadToken: Boolean(token) };
  };

  const first = await send(false);
  let response = first.response;
  // A session token lives one minute: if it expired on the way, retry once with a fresh one.
  if (response.status === 401 && first.hadToken) response = (await send(true)).response;

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, errorMessage(response.status), data);
  return data as T;
}
