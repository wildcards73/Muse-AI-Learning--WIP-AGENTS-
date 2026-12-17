import { db } from "@/db";
import { sql } from "drizzle-orm";

// App-managed schema: AURA creates its own tables on first database use.
// This removes `drizzle-kit push` from the startup critical path entirely -
// push can fail on some machines (e.g. it used a hard-coded URL that ignored
// .env credentials, or its schema-pull step chokes on very new PostgreSQL
// versions) and that must never stop the app from starting.
// Statements are idempotent (IF NOT EXISTS) and mirror src/db/schema.ts.

const DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS agents (id serial PRIMARY KEY, name text NOT NULL, role text NOT NULL, status text NOT NULL DEFAULT 'active', model text NOT NULL, tasks_completed integer NOT NULL DEFAULT 0, success_rate real NOT NULL DEFAULT 98, load integer NOT NULL DEFAULT 20, description text NOT NULL DEFAULT '', created_at timestamp DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS ai_models (id serial PRIMARY KEY, name text NOT NULL, provider text NOT NULL, category text NOT NULL, latency_ms integer NOT NULL DEFAULT 400, cost_per_1k real NOT NULL DEFAULT 0.01, status text NOT NULL DEFAULT 'online', is_local boolean NOT NULL DEFAULT false, strength integer NOT NULL DEFAULT 90)`,
  `CREATE TABLE IF NOT EXISTS memories (id serial PRIMARY KEY, type text NOT NULL, title text NOT NULL, content text NOT NULL, importance integer NOT NULL DEFAULT 75, storage_kb integer NOT NULL DEFAULT 12, created_at timestamp DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS tasks (id serial PRIMARY KEY, title text NOT NULL, agent_name text NOT NULL, status text NOT NULL DEFAULT 'running', progress integer NOT NULL DEFAULT 0, priority text NOT NULL DEFAULT 'medium', created_at timestamp DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS proposals (id serial PRIMARY KEY, title text NOT NULL, description text NOT NULL, category text NOT NULL, risk text NOT NULL DEFAULT 'low', gain text NOT NULL DEFAULT '+4%', status text NOT NULL DEFAULT 'pending', created_at timestamp DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS audit_logs (id serial PRIMARY KEY, action text NOT NULL, actor text NOT NULL, target text NOT NULL, permission text NOT NULL, result text NOT NULL, created_at timestamp DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS knowledge_items (id serial PRIMARY KEY, title text NOT NULL, source_type text NOT NULL, chunks integer NOT NULL DEFAULT 100, size_mb real NOT NULL DEFAULT 1.2, status text NOT NULL DEFAULT 'indexed', created_at timestamp DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS routing_rules (id serial PRIMARY KEY, task_type text NOT NULL, model_name text NOT NULL, fallback text NOT NULL, enabled boolean NOT NULL DEFAULT true)`,
  `CREATE TABLE IF NOT EXISTS executions (id serial PRIMARY KEY, type text NOT NULL, title text NOT NULL, actor text NOT NULL DEFAULT 'User', status text NOT NULL DEFAULT 'running', duration_ms integer NOT NULL DEFAULT 0, output text NOT NULL DEFAULT '', logs jsonb NOT NULL DEFAULT '[]'::jsonb, artifacts jsonb NOT NULL DEFAULT '[]'::jsonb, created_at timestamp DEFAULT now())`,
  // Repair partial tables created by an interrupted push
  `ALTER TABLE executions ADD COLUMN IF NOT EXISTS logs jsonb NOT NULL DEFAULT '[]'::jsonb`,
  `ALTER TABLE executions ADD COLUMN IF NOT EXISTS artifacts jsonb NOT NULL DEFAULT '[]'::jsonb`,
  `ALTER TABLE agents ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT ''`,
];

let ensured: Promise<void> | null = null;

export function ensureTables(): Promise<void> {
  if (!ensured) {
    ensured = (async () => {
      for (const stmt of DDL) await db.execute(sql.raw(stmt));
    })().catch((e) => { ensured = null; throw e; });
  }
  return ensured;
}
