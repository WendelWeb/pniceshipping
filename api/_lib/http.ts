// Small helpers shared by the Vercel Functions in /api (Web Request/Response handlers).
// Files and folders whose name starts with "_" are not deployed as functions.

export class HttpError extends Error {
  readonly status: number;
  readonly headers: Record<string, string>;

  constructor(status: number, message: string, headers: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.headers = headers;
  }
}

/** JSON response. API answers are per user and change often: never cached. */
export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

/** Postgres error code, whether the driver (pg, Neon) put it on the error or on its cause. */
function postgresCode(error: unknown): string | undefined {
  const err = error as { code?: unknown; cause?: { code?: unknown } } | null;
  const code = err?.code ?? err?.cause?.code;
  return typeof code === "string" ? code : undefined;
}

/** Wraps a handler: HttpError becomes its status, anything else a 500 without internal details. */
export function handle(handler: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    try {
      return await handler(request);
    } catch (error) {
      if (error instanceof HttpError) {
        return json({ error: error.message }, error.status, error.headers);
      }
      if (postgresCode(error) === "23503") {
        return json({ error: "This record is still linked to a delivery" }, 409);
      }
      console.error("API error:", error);
      return json({ error: "Internal server error" }, 500);
    }
  };
}

/** Parses a JSON object body (64 KB max). */
export async function readJsonObject(request: Request, maxBytes = 64 * 1024): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new HttpError(415, "Expected an application/json body");
  }
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, "Request body is too large");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new HttpError(400, "Invalid JSON body");
  }
  if (!isPlainObject(body)) throw new HttpError(400, "The body must be a JSON object");
  return body;
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function queryParam(request: Request, name: string): string | null {
  return new URL(request.url).searchParams.get(name);
}

// ---- Input validation (the project does not use zod: small explicit checks) ----

export function requireString(
  value: unknown,
  field: string,
  { max = 500, allowEmpty = true }: { max?: number; allowEmpty?: boolean } = {}
): string {
  if (typeof value !== "string") throw new HttpError(400, `${field} must be a string`);
  if (!allowEmpty && value.trim() === "") throw new HttpError(400, `${field} is required`);
  if (value.length > max) throw new HttpError(400, `${field} is too long`);
  return value;
}

export function optionalString(value: unknown, field: string, max = 500): string | undefined {
  return value === undefined || value === null ? undefined : requireString(value, field, { max });
}

/** Positive integer, from JSON (number) or from a query string (digits). */
export function requirePositiveInt(value: unknown, field: string): number {
  const n = typeof value === "string" && /^\d{1,15}$/.test(value) ? Number(value) : value;
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n <= 0) {
    throw new HttpError(400, `${field} must be a positive integer`);
  }
  return n;
}

export function requireNonNegativeNumber(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new HttpError(400, `${field} must be a number greater than or equal to 0`);
  }
  return value;
}

/**
 * statusDates: the parcel history, an array of { date, status, location } objects.
 * Entries are kept as sent: the admin screens send back the stored history, whatever its age.
 */
export function requireStatusDates(value: unknown, field = "statusDates"): Record<string, unknown>[] {
  if (!Array.isArray(value) || value.length > 500) throw new HttpError(400, `${field} must be an array`);
  value.forEach((entry, i) => {
    if (!isPlainObject(entry)) throw new HttpError(400, `${field}[${i}] must be an object`);
  });
  return value as Record<string, unknown>[];
}
