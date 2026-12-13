// Who is calling? Every non-public endpoint checks the Clerk session token sent by the web app
// as "Authorization: Bearer <token>" (getToken() in the browser).
import { createClerkClient, verifyToken } from "@clerk/backend";
import { adminEmails } from "../../src/admin/adminEmailList.js";
import { HttpError } from "./http.js";

export interface SessionClaims {
  sub?: string;
  azp?: string;
}

/** The parts of a Clerk user the API reads (the @clerk/backend User has these fields). */
export interface ClerkUser {
  id: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  emailAddresses: { emailAddress: string; verification?: { status?: string | null } | null }[];
  phoneNumbers: { phoneNumber: string }[];
}

let clerkClient: ReturnType<typeof createClerkClient> | null = null;

/**
 * Calls to Clerk, kept on one object so the tests can replace them (no network, no account).
 * CLERK_SECRET_KEY is already set on Vercel (Development, Preview, Production).
 * CLERK_JWT_KEY (the PEM public key from Clerk > API keys), if set, makes the check networkless.
 */
export const clerk = {
  /** Signature, expiry and not-before of the session token. Throws when invalid. */
  async verifySessionToken(token: string): Promise<SessionClaims> {
    return verifyToken(token, {
      secretKey: process.env.CLERK_SECRET_KEY,
      jwtKey: process.env.CLERK_JWT_KEY || undefined,
    });
  },
  async getUser(userId: string): Promise<ClerkUser> {
    clerkClient ??= createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
    return clerkClient.users.getUser(userId);
  },
};

const adminCache = new Map<string, { admin: boolean; expires: number }>();
const ADMIN_CACHE_MS = 60_000;

/** Tests: swap the Clerk calls and forget cached admin checks. */
export function setClerkForTests(overrides: Partial<typeof clerk>): void {
  Object.assign(clerk, overrides);
  adminCache.clear();
}

// Origins allowed to have minted the token (its "azp" claim): the live site and its aliases,
// this deployment's own URLs, and any pniceshipping.com subdomain (for example a preview alias,
// since Clerk production keys only work on pniceshipping.com). CLERK_AUTHORIZED_PARTIES
// (comma-separated) replaces the fixed list.
const LIVE_ORIGINS = ["https://www.pniceshipping.com", "https://pniceshipping.com", "https://pniceshipping.vercel.app"];
const PNICE_SUBDOMAIN = /^https:\/\/[a-z0-9-]+\.pniceshipping\.com$/;

export function isAuthorizedParty(azp: string | undefined): boolean {
  if (!azp) return true; // same rule as Clerk: tokens without azp (native apps) are accepted
  const configured = process.env.CLERK_AUTHORIZED_PARTIES;
  const origins = (configured ? configured.split(",") : LIVE_ORIGINS).map((origin) => origin.trim());
  for (const host of [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]) {
    if (host) origins.push(`https://${host}`);
  }
  return origins.includes(azp) || (!configured && PNICE_SUBDOMAIN.test(azp));
}

function bearerToken(request: Request): string | null {
  const match = /^Bearer\s+(\S+)\s*$/i.exec(request.headers.get("authorization") ?? "");
  return match ? match[1] : null;
}

async function userIdFromToken(token: string): Promise<string | null> {
  try {
    const claims = await clerk.verifySessionToken(token);
    return claims.sub && isAuthorizedParty(claims.azp) ? claims.sub : null;
  } catch {
    return null; // bad signature, expired, malformed: same answer
  }
}

/** The signed-in user's Clerk id. 401 without a valid session token. */
export async function requireUser(request: Request): Promise<string> {
  const token = bearerToken(request);
  if (!token) throw new HttpError(401, "Missing session token", { "WWW-Authenticate": "Bearer" });
  const userId = await userIdFromToken(token);
  if (!userId) {
    throw new HttpError(401, "Invalid or expired session token", { "WWW-Authenticate": 'Bearer error="invalid_token"' });
  }
  return userId;
}

/** Public endpoints: the caller's id when a valid token is sent, otherwise null (never an error). */
export async function optionalUser(request: Request): Promise<string | null> {
  const token = bearerToken(request);
  return token ? userIdFromToken(token) : null;
}

/**
 * The web app's admin rule (src/admin/Admin.tsx): the account's first email address, lowercased,
 * is in src/admin/adminEmailList.ts. The API also requires that address to be verified.
 */
export function isAdminUser(user: ClerkUser): boolean {
  const first = user.emailAddresses?.[0];
  const email = (first?.emailAddress ?? "").toLowerCase();
  return adminEmails.includes(email) && first?.verification?.status === "verified";
}

export async function isAdmin(userId: string): Promise<boolean> {
  const cached = adminCache.get(userId);
  if (cached && cached.expires > Date.now()) return cached.admin;
  let user: ClerkUser;
  try {
    user = await clerk.getUser(userId);
  } catch (error) {
    console.error("Admin check failed:", (error as Error)?.message ?? error);
    throw new HttpError(500, "Could not check admin access");
  }
  const admin = isAdminUser(user);
  adminCache.set(userId, { admin, expires: Date.now() + ADMIN_CACHE_MS });
  return admin;
}

/** 401 without a valid session, 403 for a signed-in user who is not an admin. */
export async function requireAdmin(request: Request): Promise<string> {
  const userId = await requireUser(request);
  if (!(await isAdmin(userId))) throw new HttpError(403, "Admin access required");
  return userId;
}

/** Customers reach their own rows; admins reach every row. */
export async function requireOwnerOrAdmin(userId: string, ownerId: string): Promise<void> {
  if (ownerId === userId) return;
  if (!(await isAdmin(userId))) throw new HttpError(403, "You can only access your own parcels");
}

/** The signed-in customer's Clerk profile (name, email, phone), read server-side. */
export async function loadProfile(userId: string): Promise<ClerkUser> {
  try {
    return await clerk.getUser(userId);
  } catch (error) {
    console.error("Profile lookup failed:", (error as Error)?.message ?? error);
    throw new HttpError(500, "Could not read the account");
  }
}
