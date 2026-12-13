// Server-side database access. The connection string never reaches the browser:
// only the functions in /api read it, from the server environment.
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeonHttp } from "drizzle-orm/neon-http";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "../../configs/schema.js";

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

/**
 * VITE_DRIZZLE_DATABASE_URL is the variable the live site already has on Vercel, so this
 * deploys without entering anything new (functions read every variable, whatever its prefix).
 * It comes first on purpose: Vercel also holds an older DATABASE_URL whose value has not
 * been compared. After the Neon password rotation, put the new URL in DATABASE_URL and
 * delete VITE_DRIZZLE_DATABASE_URL: this code then uses DATABASE_URL, with no change.
 */
export function databaseUrl(): string {
  const url = process.env.VITE_DRIZZLE_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) throw new Error("No database URL: set DATABASE_URL (or VITE_DRIZZLE_DATABASE_URL)");
  return url;
}

/** Neon (production) is reached over HTTP; any other Postgres (local tests) through node-postgres. */
export function isNeonUrl(url: string): boolean {
  try {
    return new URL(url).hostname.endsWith(".neon.tech");
  } catch {
    return false;
  }
}

let database: Promise<Database> | null = null;
let closePool: (() => Promise<void>) | null = null;

async function connect(url: string): Promise<Database> {
  if (isNeonUrl(url)) {
    return drizzleNeonHttp(neon(url), { schema }) as unknown as Database;
  }
  const [{ default: pg }, { drizzle: drizzleNodePg }] = await Promise.all([
    import("pg"),
    import("drizzle-orm/node-postgres"),
  ]);
  const pool = new pg.Pool({ connectionString: url, max: 5 });
  closePool = () => pool.end();
  return drizzleNodePg(pool, { schema }) as unknown as Database;
}

export function getDb(): Promise<Database> {
  if (!database) {
    database = connect(databaseUrl());
    database.catch(() => {
      database = null;
    });
  }
  return database;
}

/** Closes the node-postgres pool (tests). Neon HTTP holds no connection. */
export async function closeDb(): Promise<void> {
  const close = closePool;
  database = null;
  closePool = null;
  if (close) await close();
}
