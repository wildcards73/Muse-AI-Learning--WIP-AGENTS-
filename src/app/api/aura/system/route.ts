import os from "os";
import { db, isDbAvailable } from "@/db";
import { sql } from "drizzle-orm";
import { WORKSPACE, listWorkspace } from "@/lib/workspace";
import { localStorePath } from "@/lib/local-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const started = Date.now();
  let dbOk = false; let dbMs = 0;
  try { const s = Date.now(); dbOk = await isDbAvailable(); if (dbOk) { await db.execute(sql`select 1`); dbMs = Date.now() - s; } } catch {}
  let files: any[] = [];
  try { files = await listWorkspace(); } catch (e:any) { files = [{ name: "workspace error: "+e.message, path: "", size: 0, isDir: false, modified: "" }]; }
  return Response.json({
    ok: true,
    mode: dbOk ? "postgres" : "local-file",
    storageNote: dbOk ? "PostgreSQL connected - data is stored in the database." : `PostgreSQL not reachable - AURA is in Local File Mode and fully working. Data file: ${localStorePath()}. To use PostgreSQL later: start it (or Docker Desktop) and restart AURA; startup.bat also tries to start it for you.`,
    checkedAt: new Date().toISOString(),
    system: {
      platform: `${os.platform()} ${os.arch()}`,
      hostname: os.hostname(),
      node: process.version,
      cwd: process.cwd(),
      workspace: WORKSPACE,
      uptimeSec: Math.round(process.uptime()),
      osUptimeSec: Math.round(os.uptime()),
      cpuCount: os.cpus().length,
      cpuModel: os.cpus()[0]?.model || "unknown",
      totalMemMb: Math.round(os.totalmem()/1024/1024),
      freeMemMb: Math.round(os.freemem()/1024/1024),
      processMemMb: Math.round(process.memoryUsage().rss/1024/1024),
    },
    database: { ok: dbOk, latencyMs: dbMs, urlConfigured: !!process.env.DATABASE_URL },
    env: {
      hasOpenAI: !!process.env.OPENAI_API_KEY,
      hasAnthropic: !!process.env.ANTHROPIC_API_KEY,
      hasGemini: !!(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY),
      note: "No key = model tests run through the local routing simulator. Add keys to .env and the same Execute button calls the live provider.",
    },
    files,
    tookMs: Date.now()-started,
  });
}
