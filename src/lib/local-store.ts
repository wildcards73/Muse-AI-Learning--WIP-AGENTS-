import { promises as fs } from "fs";
import path from "path";
import { WORKSPACE, ensureWorkspace } from "@/lib/workspace";

// Local File Mode: when PostgreSQL is not reachable (very common on a home
// Windows PC - no Postgres installed/running), AURA must still fully work.
// All state is persisted to aura-workspace/.aura-data.json instead.
// Same shapes as the Postgres tables so UI code doesn't care which mode it's in.

const FILE = () => path.join(WORKSPACE, ".aura-data.json");

let seq = 1000;
const nid = () => Date.now() * 1000 + (seq++ % 1000);

function seed(): any {
  let i = 0; const id = () => ++i;
  const agents = [
    ["Architect","System Design","thinking","Claude 4 Opus",1842,98.4,72,"Designs systems, generates architecture, reviews project structure"],
    ["Programmer","Code Generation","active","DeepSeek V3",9214,96.2,88,"Generates, refactors code and creates modules"],
    ["Tester","Validation","active","GPT-5 Codex",6103,99.1,44,"Unit, integration testing and validation"],
    ["Research","Discovery","idle","Gemini 2.5 Pro",3401,97.8,21,"Gathers info, searches repos, analyzes docs"],
    ["Memory","Recall & Compression","active","Llama 4 Local",15209,99.6,63,"Memory management, retrieval optimization, compression"],
    ["Trainer","Self-Improvement","thinking","Claude 4 Opus",892,94.3,57,"Improvement analysis, self-training proposals, benchmarking"],
    ["Unity","Unity Engine","active","DeepSeek V3",4210,95.7,79,"Scene management, asset & tool creation for Unity"],
    ["Security","Guardian","active","Qwen 3 Local",8841,99.9,31,"Permission validation, sandboxing, user approval"],
    ["Project Mgr","Orchestration","active","GPT-5",2983,98.9,66,"Task decomposition and agent coordination"],
    ["Avatar","Presence","active","Llama 4 Local",12044,99.2,38,"Character behavior, emotion rendering, engagement"],
  ].map(a => ({ id: id(), name:a[0], role:a[1], status:a[2], model:a[3], tasksCompleted:a[4], successRate:a[5], load:a[6], description:a[7], createdAt:new Date().toISOString() }));
  i = 0;
  const models = [
    ["DeepSeek V3","DeepSeek","coding",380,0.0014,"online",false,97],["Claude 4 Opus","Anthropic","reasoning",920,0.015,"online",false,99],
    ["Gemini 2.5 Pro","Google","research",640,0.0035,"online",false,96],["GPT-5 Codex","OpenAI","coding",510,0.008,"online",false,98],
    ["Llama 4 70B","Ollama Local","conversation",120,0,"online",true,89],["Qwen 3 Coder","LM Studio","coding",180,0,"online",true,92],
    ["Mistral Large","Mistral","reasoning",470,0.004,"standby",false,91],
  ].map(m => ({ id: id(), name:m[0], provider:m[1], category:m[2], latencyMs:m[3], costPer1k:m[4], status:m[5], isLocal:m[6], strength:m[7] }));
  i = 0;
  const memories = [
    ["episodic","User prefers C# coroutines over async in Unity","Learned during NebulaForge refactor. User corrected async pattern 3 times.",94,4],
    ["semantic","AURA Workspace: /Projects/NebulaForge architecture","ECS + ScriptableObject config, Addressables, Netcode. 214 files indexed.",98,48],
    ["procedural","How user likes PRs: small, tested, changelog","Procedure extracted from 47 approved proposals. Always run Tester before PR.",91,8],
    ["project","NebulaForge v0.9 - Inventory System DONE","Completed 214 tasks, 98.2% test pass. Next: Crafting graph.",88,122],
    ["working","Current context: Optimizing draw calls in MainScene","Active thought chain: SRP Batcher -> GPU Instancing -> Texture Atlas",76,2],
    ["agent","Programmer Agent learned user naming: _camelCase private","Reinforced after 312 code reviews. Confidence 0.97",85,6],
    ["semantic","Unity 6.1 LTS - DOTS best practices 2026","Ingested from Unity docs + 12 GitHub repos. 4,821 chunks.",82,340],
    ["episodic","Voice session: User brainstormed boss AI at 11pm","Emotion: excited. Ideas captured to Project Memory, tasks auto-created.",79,18],
  ].map(m => ({ id: id(), type:m[0], title:m[1], content:m[2], importance:m[3], storageKb:m[4], createdAt:new Date().toISOString() }));
  i = 0;
  const tasks = [
    ["Refactor InventorySystem.cs - extract CraftingService","Programmer","running",68,"high"],
    ["Generate unit tests for SaveManager (12 cases)","Tester","running",42,"high"],
    ["Design Boss AI State Machine architecture","Architect","thinking",23,"medium"],
    ["Build holographic shop UI in Unity Scene: Hub","Unity","running",81,"medium"],
    ["Compress episodic memories older than 30d","Memory","queued",0,"low"],
    ["Benchmark DeepSeek vs Qwen on repo tasks","Trainer","running",55,"medium"],
  ].map(t => ({ id: id(), title:t[0], agentName:t[1], status:t[2], progress:t[3], priority:t[4], createdAt:new Date().toISOString() }));
  i = 0;
  const proposals = [
    ["Rewrite Programmer prompt with user's C# style guide","Trainer analyzed 312 reviews. New prompt reduces corrections by est. 31%. Non-security module.","Prompts","low","+31% accuracy","pending"],
    ["Add vector cache layer (Qdrant) for Semantic Memory","Would cut retrieval latency 184ms -> 38ms. Requires new local service, sandboxed.","Memory","medium","-79% latency","pending"],
    ["Auto-route simple refactors to local Qwen 3 (offline)","Saves $42/mo, keeps privacy. Fallback to DeepSeek if confidence <0.82","Routing","low","-$42/mo • Offline","pending"],
    ["Modify Security Agent approval thresholds","BLOCKED: Core security change requires explicit authorization phrase. AURA will not auto-propose deployment.","Security Core","high","Requires Auth","pending"],
  ].map(p => ({ id: id(), title:p[0], description:p[1], category:p[2], risk:p[3], gain:p[4], status:p[5], createdAt:new Date().toISOString() }));
  i = 0;
  const logs = [
    ["FILE_WRITE","Programmer Agent","/Workspace/NebulaForge/InventorySystem.cs","WORKSPACE","ALLOWED"],
    ["SHELL_EXEC","Tester Agent","dotnet test NebulaForge.sln","WORKSPACE","ALLOWED"],
    ["FILE_READ","AURA Core","C:/Users/Documents/pass.txt","OUTSIDE_WORKSPACE","BLOCKED - Awaiting Approval"],
    ["BROWSER_OPEN","Research Agent","github.com/Unity-Technologies","EXTERNAL","APPROVED by User"],
    ["MODEL_SWAP","Router","Coding: DeepSeek -> Qwen Local (offline mode)","SYSTEM","ALLOWED"],
  ].map(l => ({ id: id(), action:l[0], actor:l[1], target:l[2], permission:l[3], result:l[4], createdAt:new Date().toISOString() }));
  i = 0;
  const knowledge = [
    ["NebulaForge - Full Unity Project","Unity Project",12480,842,"indexed"],["Unity 6 Documentation (Offline Mirror)","Website",4821,210,"indexed"],
    ["Game Programming Patterns - PDF","PDF",1840,18.4,"indexed"],["User Codebase History - 3 years Git","GitHub Repo",9210,340,"indexed"],
    ["Boss Design Brainstorm - Voice Recording","Audio",214,42,"transcribed"],["YouTube: DOTS Performance Deep Dive","YouTube",680,12,"indexed"],
  ].map(k => ({ id: id(), title:k[0], sourceType:k[1], chunks:k[2], sizeMb:k[3], status:k[4], createdAt:new Date().toISOString() }));
  i = 0;
  const rules = [
    ["Coding","DeepSeek V3","GPT-5 Codex"],["Reasoning","Claude 4 Opus","Mistral Large"],["Research","Gemini 2.5 Pro","GPT-5"],
    ["Conversation","Llama 4 70B (Local)","Qwen 3"],["Unity C#","DeepSeek V3","Qwen 3 Coder"],["Security Review","Qwen 3 (Local Only)","NONE - Offline"],
  ].map(r => ({ id: id(), taskType:r[0], modelName:r[1], fallback:r[2], enabled:true }));
  return { agents, models, memories, tasks, proposals, logs, knowledge, rules, executions: [] as any[] };
}

export async function getLocalStore(): Promise<any> {
  await ensureWorkspace();
  try {
    const raw = await fs.readFile(FILE(), "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.agents)) return parsed;
  } catch {}
  const s = seed();
  await saveLocalStore(s);
  return s;
}

export async function saveLocalStore(store: any) {
  await ensureWorkspace();
  const tmp = FILE() + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(store, null, 1), "utf8");
  await fs.rename(tmp, FILE());
}

export function localStorePath() { return FILE(); }

export async function localAddExecution(e: any) {
  const s = await getLocalStore();
  const row = { id: Date.now(), createdAt: new Date().toISOString(), ...e };
  s.executions = [row, ...(s.executions || [])].slice(0, 100);
  await saveLocalStore(s);
  return row;
}
export async function localAddAudit(action: string, actor: string, target: string, permission: string, result: string) {
  const s = await getLocalStore();
  s.logs = [{ id: nid(), action, actor, target, permission, result, createdAt: new Date().toISOString() }, ...(s.logs || [])].slice(0, 100);
  await saveLocalStore(s);
}
export async function localAddMemory(type: string, title: string, content: string, importance = 84) {
  const s = await getLocalStore();
  const row = { id: nid(), type, title, content, importance, storageKb: Math.max(1, Math.round(content.length / 200)), createdAt: new Date().toISOString() };
  s.memories = [row, ...(s.memories || [])];
  await saveLocalStore(s);
  return row;
}
export async function localSearchMemories(q: string) {
  const s = await getLocalStore();
  const needle = q.toLowerCase();
  return (s.memories || []).filter((m: any) => m.title.toLowerCase().includes(needle) || m.content.toLowerCase().includes(needle))
    .sort((a: any, b: any) => b.importance - a.importance).slice(0, 8);
}
