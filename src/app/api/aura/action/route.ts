import { db, isDbAvailable } from "@/db";
import { proposals, agents, tasks, memories, auditLogs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getLocalStore, saveLocalStore } from "@/lib/local-store";
import { ensureTables } from "@/lib/ensure-db";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json();
  const { type, id, status, title, agentName, prompt } = body;

  // Local File Mode: identical behaviour, persisted to .aura-data.json
  if (!(await isDbAvailable())) {
    const s = await getLocalStore();
    if (type === "proposal") {
      const p = (s.proposals || []).find((x:any)=>x.id===id); if (p) p.status = status;
      s.logs = [{ id: Date.now(), action: status==="approved"?"PROPOSAL_APPROVED":"PROPOSAL_REJECTED", actor:"User (You)", target:`Proposal #${id}`, permission:"USER_APPROVAL", result:String(status).toUpperCase(), createdAt:new Date().toISOString() }, ...(s.logs||[])];
    }
    if (type === "toggleAgent") {
      const a = (s.agents || []).find((x:any)=>x.id===id); if (a) { a.status = a.status==="paused" ? "active" : "paused"; await saveLocalStore(s); return Response.json({ ok:true, mode:"local-file", status:a.status }); }
    }
    if (type === "createTask") {
      const t = { id: Date.now(), title: title || prompt || "New autonomous task", agentName: agentName || "Programmer", status:"running", progress:12, priority:"high", createdAt:new Date().toISOString() };
      s.tasks = [t, ...(s.tasks||[])];
      s.memories = [{ id: Date.now()+1, type:"working", title:`Task created: ${String(t.title).slice(0,60)}`, content: prompt || title || "", importance:82, storageKb:3, createdAt:new Date().toISOString() }, ...(s.memories||[])];
      await saveLocalStore(s); return Response.json({ ok:true, mode:"local-file", task:t });
    }
    if (type === "chatMemory") {
      s.memories = [{ id: Date.now(), type:"episodic", title:`User: ${String(prompt).slice(0,70)}`, content: prompt, importance:88, storageKb:5, createdAt:new Date().toISOString() }, ...(s.memories||[])];
    }
    await saveLocalStore(s);
    return Response.json({ ok: true, mode: "local-file" });
  }

  try {
    await ensureTables();
    if (type === "proposal") {
      await db.update(proposals).set({ status }).where(eq(proposals.id, id));
      await db.insert(auditLogs).values({ action: status === "approved" ? "PROPOSAL_APPROVED" : "PROPOSAL_REJECTED", actor: "User (You)", target: `Proposal #${id}`, permission: "USER_APPROVAL", result: status.toUpperCase() });
      return Response.json({ ok: true, mode: "postgres" });
    }
    if (type === "toggleAgent") {
      const [a] = await db.select().from(agents).where(eq(agents.id, id));
      const next = a.status === "paused" ? "active" : "paused";
      await db.update(agents).set({ status: next }).where(eq(agents.id, id));
      return Response.json({ ok: true, mode: "postgres", status: next });
    }
    if (type === "createTask") {
      const [t] = await db.insert(tasks).values({ title: title || prompt || "New autonomous task", agentName: agentName || "Programmer", status: "running", progress: 12, priority: "high" }).returning();
      await db.insert(memories).values({ type: "working", title: `Task created: ${t.title.slice(0,60)}`, content: prompt || title, importance: 82, storageKb: 3 });
      return Response.json({ ok: true, mode: "postgres", task: t });
    }
    if (type === "chatMemory") {
      await db.insert(memories).values({ type: "episodic", title: `User: ${String(prompt).slice(0,70)}`, content: prompt, importance: 88, storageKb: 5 });
      return Response.json({ ok: true, mode: "postgres" });
    }
  } catch (e:any) {
    return Response.json({ ok: false, error: e.message }, { status: 200 });
  }
  return Response.json({ ok: true });
}
