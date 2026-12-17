import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { sql } from "drizzle-orm";

// DATABASE_URL may be absent or PostgreSQL may simply not be running
// (common on a home Windows PC). Never throw at import time and never
// hang: short timeouts let the API routes detect the problem in ~2s
// and switch to Local File Mode (see src/lib/local-store.ts).
const databaseUrl = process.env.DATABASE_URL || "postgresql://postgres:postgres@127.0.0.1:5432/app_db";

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __auraDbOk?: { at: number; ok: boolean };
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 2500, // fail fast instead of "gives nothing"
    query_timeout: 4000,
    statement_timeout: 4000,
    max: 5,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);

/** Cached (5s) PostgreSQL reachability check that never throws. */
export async function isDbAvailable(): Promise<boolean> {
  const now = Date.now();
  const cached = globalForDb.__auraDbOk;
  if (cached && now - cached.at < 5000) return cached.ok;
  let ok = false;
  try {
    await db.execute(sql`select 1`);
    ok = true;
  } catch {
    ok = false;
  }
  globalForDb.__auraDbOk = { at: now, ok };
  return ok;
}
