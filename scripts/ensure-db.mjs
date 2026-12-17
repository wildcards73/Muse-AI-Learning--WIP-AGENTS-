#!/usr/bin/env node
/**
 * AURA - database schema check for startup.bat / startup.sh.
 *
 * Why this exists: `drizzle-kit push` fails on some Windows machines while
 * "Pulling schema from database..." even though PostgreSQL is listening and
 * the app's own credentials connect fine (observed with a hard-coded URL in
 * drizzle.config.json that ignored .env, and with very new PostgreSQL).
 * Startup must never die on that step, so the launcher runs THIS script:
 * it connects with the exact DATABASE_URL from .env, creates AURA's tables
 * with idempotent SQL, and prints the REAL error (auth, missing DB, ...)
 * instead of a spinner.
 *
 * Exit codes: 0 = tables ready | 2 = database not usable (launcher then
 * starts AURA in Local File Mode - a normal, fully working mode).
 * Never prompts, never hangs (5s timeouts). Password is never printed.
 */
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.join(root, ".env");
  if (existsSync(envPath)) {
    for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*DATABASE_URL\s*=\s*(.+?)\s*$/);
      if (m) return m[1].replace(/^["']|["']$/g, "");
    }
  }
  return "postgresql://postgres:postgres@127.0.0.1:5432/app_db";
}

const url = loadDatabaseUrl();
const masked = url.replace(/:([^:@/]+)@/, ":***@");
console.log(`[..] Checking database ${masked}`);

const DDL = [
  `CREATE TABLE IF NOT EXISTS agents (id serial PRIMARY KEY, name text NOT NULL, role text NOT NULL, status text NOT NULL DEFAULT 'active', model text NOT NULL, tasks_completed integer NOT NULL DEFAULT 0, success_rate real NOT NULL DEFAULT 98, load integer NOT NULL DEFAULT 20, description text NOT NULL DEFAULT '', created_at timestamp DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS ai_models (id serial PRIMARY KEY, name text NOT NULL, provider text NOT NULL, category text NOT NULL, latency_ms integer NOT NULL DEFAULT 400, cost_per_1k real NOT NULL DEFAULT 0.01, status text NOT NULL DEFAULT 'online', is_local boolean NOT NULL DEFAULT false, strength integer NOT NULL DEFAULT 90)`,
  `CREATE TABLE IF NOT EXISTS memories (id serial PRIMARY KEY, type text NOT NULL, title text NOT NULL, content text NOT NULL, importance integer NOT NULL DEFAULT 75, storage_kb integer NOT NULL DEFAULT 12, created_at timestamp DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS tasks (id serial PRIMARY KEY, title text NOT NULL, agent_name text NOT NULL, status text NOT NULL DEFAULT 'running', progress integer NOT NULL DEFAULT 0, priority text NOT NULL DEFAULT 'medium', created_at timestamp DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS proposals (id serial PRIMARY KEY, title text NOT NULL, description text NOT NULL, category text NOT NULL, risk text NOT NULL DEFAULT 'low', gain text NOT NULL DEFAULT '+4%', status text NOT NULL DEFAULT 'pending', created_at timestamp DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS audit_logs (id serial PRIMARY KEY, action text NOT NULL, actor text NOT NULL, target text NOT NULL, permission text NOT NULL, result text NOT NULL, created_at timestamp DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS knowledge_items (id serial PRIMARY KEY, title text NOT NULL, source_type text NOT NULL, chunks integer NOT NULL DEFAULT 100, size_mb real NOT NULL DEFAULT 1.2, status text NOT NULL DEFAULT 'indexed', created_at timestamp DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS routing_rules (id serial PRIMARY KEY, task_type text NOT NULL, model_name text NOT NULL, fallback text NOT NULL, enabled boolean NOT NULL DEFAULT true)`,
  `CREATE TABLE IF NOT EXISTS executions (id serial PRIMARY KEY, type text NOT NULL, title text NOT NULL, actor text NOT NULL DEFAULT 'User', status text NOT NULL DEFAULT 'running', duration_ms integer NOT NULL DEFAULT 0, output text NOT NULL DEFAULT '', logs jsonb NOT NULL DEFAULT '[]'::jsonb, artifacts jsonb NOT NULL DEFAULT '[]'::jsonb, created_at timestamp DEFAULT now())`,
  `ALTER TABLE executions ADD COLUMN IF NOT EXISTS logs jsonb NOT NULL DEFAULT '[]'::jsonb`,
  `ALTER TABLE executions ADD COLUMN IF NOT EXISTS artifacts jsonb NOT NULL DEFAULT '[]'::jsonb`,
  `ALTER TABLE agents ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT ''`,
];

function hint(err) {
  const code = err?.code || "";
  if (code === "28P01" || /password authentication failed/i.test(err?.message || ""))
    return 'The database password in .env does not match PostgreSQL. Open .env in Notepad, fix DATABASE_URL (postgresql://postgres:YOURPASSWORD@localhost:5432/app_db), save, run startup.bat again. Tip: this was invisible before because drizzle.config.json ignored .env - fixed in this version.';
  if (code === "3D000" || /does not exist/i.test(err?.message || ""))
    return 'The database named in DATABASE_URL does not exist yet and could not be created automatically. Create it in pgAdmin ("app_db") or fix the name in .env.';
  if (code === "ECONNREFUSED" || /ECONNREFUSED|connect ECONNREFUSED/i.test(err?.message || ""))
    return "Nothing is accepting a database connection at that address. Start PostgreSQL (Services app) or Docker Desktop - or just continue: Local File Mode works without it.";
  if (/timeout/i.test(err?.message || ""))
    return "The database did not answer in time. Check PostgreSQL is running and not blocked by a firewall/VPN.";
  return "See README.md Troubleshooting for this exact message.";
}

async function tryCreateDatabase(pg, err) {
  // If the target database doesn't exist (3D000), connect to the built-in
  // "postgres" database and create it, then let the caller retry once.
  if (!(err?.code === "3D000" || /does not exist/i.test(err?.message || ""))) return false;
  try {
    const u = new URL(url);
    const dbName = decodeURIComponent(u.pathname.replace(/^\//, "")) || "app_db";
    if (!/^[A-Za-z0-9_]+$/.test(dbName)) return false;
    u.pathname = "/postgres";
    const admin = new pg.Client({ connectionString: u.toString(), connectionTimeoutMillis: 5000 });
    await admin.connect();
    await admin.query(`CREATE DATABASE "${dbName}"`);
    await admin.end();
    console.log(`[OK] Created missing database "${dbName}"`);
    return true;
  } catch { return false; }
}

let pg;
try {
  pg = (await import("pg")).default;
} catch {
  console.log("[ERR] The 'pg' database library is not installed yet. Run startup.bat and choose [3] Install / repair first (it runs npm install).");
  process.exit(2);
}

async function attempt() {
  const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000 });
  await client.connect();
  try {
    const v = await client.query("select version() as v, current_database() as db");
    console.log(`[OK] Connected to database "${v.rows[0].db}" - ${String(v.rows[0].v).split(" ").slice(0, 2).join(" ")}`);
    for (const stmt of DDL) await client.query(stmt);
    const t = await client.query("select count(*)::int as n from information_schema.tables where table_schema='public'");
    console.log(`[OK] Schema ready: ${t.rows[0].n} tables present. drizzle-kit push is NOT needed.`);
    return true;
  } finally {
    await client.end().catch(() => {});
  }
}

try {
  await attempt();
  process.exit(0);
} catch (err1) {
  if (await tryCreateDatabase(pg, err1)) {
    try { await attempt(); process.exit(0); } catch (err2) { console.log(`[ERR] ${err2.message}`); console.log("Hint: " + hint(err2)); process.exit(2); }
  }
  console.log(`[ERR] Database not usable: ${err1.message}${err1.code ? ` (code ${err1.code})` : ""}`);
  console.log("Hint: " + hint(err1));
  console.log("This is NOT fatal: the launcher will start AURA in Local File Mode.");
  process.exit(2);
}
