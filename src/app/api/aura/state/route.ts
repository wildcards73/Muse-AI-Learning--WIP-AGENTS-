import { db, isDbAvailable } from "@/db";
import { agents, aiModels, memories, tasks, proposals, auditLogs, knowledgeItems, routingRules } from "@/db/schema";
import { sql } from "drizzle-orm";
import { getLocalStore, localStorePath } from "@/lib/local-store";
import { ensureTables } from "@/lib/ensure-db";

export const dynamic = "force-dynamic";

async function ensureSeed() {
  const count = await db.select({ c: sql<number>`count(*)` }).from(agents);
  if (Number(count[0].c) > 0) return;
  await db.insert(agents).values([
    { name: "Architect", role: "System Design", status: "thinking", model: "Claude 4 Opus", tasksCompleted: 1842, successRate: 98.4, load: 72, description: "Designs systems, generates architecture, reviews project structure" },
    { name: "Programmer", role: "Code Generation", status: "active", model: "DeepSeek V3", tasksCompleted: 9214, successRate: 96.2, load: 88, description: "Generates, refactors code and creates modules" },
    { name: "Tester", role: "Validation", status: "active", model: "GPT-5 Codex", tasksCompleted: 6103, successRate: 99.1, load: 44, description: "Unit, integration testing and validation" },
    { name: "Research", role: "Discovery", status: "idle", model: "Gemini 2.5 Pro", tasksCompleted: 3401, successRate: 97.8, load: 21, description: "Gathers info, searches repos, analyzes docs" },
    { name: "Memory", role: "Recall & Compression", status: "active", model: "Llama 4 Local", tasksCompleted: 15209, successRate: 99.6, load: 63, description: "Memory management, retrieval optimization, compression" },
    { name: "Trainer", role: "Self-Improvement", status: "thinking", model: "Claude 4 Opus", tasksCompleted: 892, successRate: 94.3, load: 57, description: "Improvement analysis, self-training proposals, benchmarking" },
    { name: "Unity", role: "Unity Engine", status: "active", model: "DeepSeek V3", tasksCompleted: 4210, successRate: 95.7, load: 79, description: "Scene management, asset & tool creation for Unity" },
    { name: "Security", role: "Guardian", status: "active", model: "Local - Qwen 3", tasksCompleted: 8841, successRate: 99.9, load: 31, description: "Permission validation, sandboxing, user approval" },
    { name: "Project Mgr", role: "Orchestration", status: "active", model: "GPT-5", tasksCompleted: 2983, successRate: 98.9, load: 66, description: "Task decomposition and agent coordination" },
    { name: "Avatar", role: "Presence", status: "active", model: "Llama 4 Local", tasksCompleted: 12044, successRate: 99.2, load: 38, description: "Character behavior, emotion rendering, engagement" },
  ]);
  await db.insert(aiModels).values([
    { name: "DeepSeek V3", provider: "DeepSeek", category: "coding", latencyMs: 380, costPer1k: 0.0014, status: "online", isLocal: false, strength: 97 },
    { name: "Claude 4 Opus", provider: "Anthropic", category: "reasoning", latencyMs: 920, costPer1k: 0.015, status: "online", isLocal: false, strength: 99 },
    { name: "Gemini 2.5 Pro", provider: "Google", category: "research", latencyMs: 640, costPer1k: 0.0035, status: "online", isLocal: false, strength: 96 },
    { name: "GPT-5 Codex", provider: "OpenAI", category: "coding", latencyMs: 510, costPer1k: 0.008, status: "online", isLocal: false, strength: 98 },
    { name: "Llama 4 70B", provider: "Ollama Local", category: "conversation", latencyMs: 120, costPer1k: 0, status: "online", isLocal: true, strength: 89 },
    { name: "Qwen 3 Coder", provider: "LM Studio", category: "coding", latencyMs: 180, costPer1k: 0, status: "online", isLocal: true, strength: 92 },
    { name: "Mistral Large", provider: "Mistral", category: "reasoning", latencyMs: 470, costPer1k: 0.004, status: "standby", isLocal: false, strength: 91 },
  ]);
  await db.insert(memories).values([
    { type: "episodic", title: "User prefers C# coroutines over async in Unity", content: "Learned 2026-04-12 during NebulaForge refactor. User corrected async pattern 3 times.", importance: 94, storageKb: 4 },
    { type: "semantic", title: "AURA Workspace: /Projects/NebulaForge architecture", content: "ECS + ScriptableObject config, Addressables, Netcode. 214 files indexed.", importance: 98, storageKb: 48 },
    { type: "procedural", title: "How user likes PRs: small, tested, changelog", content: "Procedure extracted from 47 approved proposals. Always run Tester before PR.", importance: 91, storageKb: 8 },
    { type: "project", title: "NebulaForge v0.9 - Inventory System DONE", content: "Completed 214 tasks, 98.2% test pass. Next: Crafting graph.", importance: 88, storageKb: 122 },
    { type: "working", title: "Current context: Optimizing draw calls in MainScene", content: "Active thought chain: SRP Batcher -> GPU Instancing -> Texture Atlas", importance: 76, storageKb: 2 },
    { type: "agent", title: "Programmer Agent learned user naming: _camelCase private", content: "Reinforced after 312 code reviews. Confidence 0.97", importance: 85, storageKb: 6 },
    { type: "semantic", title: "Unity 6.1 LTS - DOTS best practices 2026", content: "Ingested from Unity docs + 12 GitHub repos. 4,821 chunks.", importance: 82, storageKb: 340 },
    { type: "episodic", title: "Voice session: User brainstormed boss AI at 11pm", content: "Emotion: excited. Ideas captured to Project Memory, tasks auto-created.", importance: 79, storageKb: 18 },
  ]);
  await db.insert(tasks).values([
    { title: "Refactor InventorySystem.cs - extract CraftingService", agentName: "Programmer", status: "running", progress: 68, priority: "high" },
    { title: "Generate unit tests for SaveManager (12 cases)", agentName: "Tester", status: "running", progress: 42, priority: "high" },
    { title: "Design Boss AI State Machine architecture", agentName: "Architect", status: "thinking", progress: 23, priority: "medium" },
    { title: "Build holographic shop UI in Unity Scene: Hub", agentName: "Unity", status: "running", progress: 81, priority: "medium" },
    { title: "Compress episodic memories older than 30d", agentName: "Memory", status: "queued", progress: 0, priority: "low" },
    { title: "Benchmark DeepSeek vs Qwen on repo tasks", agentName: "Trainer", status: "running", progress: 55, priority: "medium" },
  ]);
  await db.insert(proposals).values([
    { title: "Rewrite Programmer prompt with user's C# style guide", description: "Trainer analyzed 312 reviews. New prompt reduces corrections by est. 31%. Non-security module.", category: "Prompts", risk: "low", gain: "+31% accuracy", status: "pending" },
    { title: "Add vector cache layer (Qdrant) for Semantic Memory", description: "Would cut retrieval latency 184ms -> 38ms. Requires new local service, sandboxed.", category: "Memory", risk: "medium", gain: "-79% latency", status: "pending" },
    { title: "Auto-route simple refactors to local Qwen 3 (offline)", description: "Saves $42/mo, keeps privacy. Fallback to DeepSeek if confidence <0.82", category: "Routing", risk: "low", gain: "-$42/mo • Offline", status: "pending" },
    { title: "Modify Security Agent approval thresholds", description: "BLOCKED: Core security change requires explicit authorization phrase. AURA will not auto-propose deployment.", category: "Security Core", risk: "high", gain: "Requires Auth", status: "pending" },
  ]);
  await db.insert(auditLogs).values([
    { action: "FILE_WRITE", actor: "Programmer Agent", target: "/Workspace/NebulaForge/InventorySystem.cs", permission: "WORKSPACE", result: "ALLOWED" },
    { action: "SHELL_EXEC", actor: "Tester Agent", target: "dotnet test NebulaForge.sln", permission: "WORKSPACE", result: "ALLOWED" },
    { action: "FILE_READ", actor: "AURA Core", target: "C:/Users/Documents/pass.txt", permission: "OUTSIDE_WORKSPACE", result: "BLOCKED - Awaiting Approval" },
    { action: "BROWSER_OPEN", actor: "Research Agent", target: "github.com/Unity-Technologies", permission: "EXTERNAL", result: "APPROVED by User" },
    { action: "MODEL_SWAP", actor: "Router", target: "Coding: DeepSeek -> Qwen Local (offline mode)", permission: "SYSTEM", result: "ALLOWED" },
  ]);
  await db.insert(knowledgeItems).values([
    { title: "NebulaForge - Full Unity Project", sourceType: "Unity Project", chunks: 12480, sizeMb: 842, status: "indexed" },
    { title: "Unity 6 Documentation (Offline Mirror)", sourceType: "Website", chunks: 4821, sizeMb: 210, status: "indexed" },
    { title: "Game Programming Patterns - PDF", sourceType: "PDF", chunks: 1840, sizeMb: 18.4, status: "indexed" },
    { title: "User Codebase History - 3 years Git", sourceType: "GitHub Repo", chunks: 9210, sizeMb: 340, status: "indexed" },
    { title: "Boss Design Brainstorm - Voice Recording", sourceType: "Audio", chunks: 214, sizeMb: 42, status: "transcribed" },
    { title: "YouTube: DOTS Performance Deep Dive", sourceType: "YouTube", chunks: 680, sizeMb: 12, status: "indexed" },
  ]);
  await db.insert(routingRules).values([
    { taskType: "Coding", modelName: "DeepSeek V3", fallback: "GPT-5 Codex", enabled: true },
    { taskType: "Reasoning", modelName: "Claude 4 Opus", fallback: "Mistral Large", enabled: true },
    { taskType: "Research", modelName: "Gemini 2.5 Pro", fallback: "GPT-5", enabled: true },
    { taskType: "Conversation", modelName: "Llama 4 70B (Local)", fallback: "Qwen 3", enabled: true },
    { taskType: "Unity C#", modelName: "DeepSeek V3", fallback: "Qwen 3 Coder", enabled: true },
    { taskType: "Security Review", modelName: "Qwen 3 (Local Only)", fallback: "NONE - Offline", enabled: true },
  ]);
}

export async function GET() {
  // PostgreSQL is preferred, but AURA must still open and work without it.
  if (!(await isDbAvailable())) {
    const s = await getLocalStore();
    return Response.json({ mode: "local-file", storage: localStorePath(), notice: "PostgreSQL not reachable - AURA is in Local File Mode. Everything works; data is saved to aura-workspace/.aura-data.json. Start PostgreSQL (or Docker) and restart for database mode.", agents: s.agents, models: s.models, memories: s.memories, tasks: s.tasks, proposals: s.proposals, logs: s.logs, knowledge: s.knowledge, rules: s.rules });
  }
  try {
    await ensureTables(); // app creates its own tables - drizzle-kit push is not required to run AURA
    await ensureSeed();
    const [a, m, mem, t, p, logs, k, r] = await Promise.all([
      db.select().from(agents),
      db.select().from(aiModels),
      db.select().from(memories).orderBy(sql`importance desc`),
      db.select().from(tasks).orderBy(sql`created_at desc`),
      db.select().from(proposals).orderBy(sql`created_at desc`),
      db.select().from(auditLogs).orderBy(sql`created_at desc`),
      db.select().from(knowledgeItems),
      db.select().from(routingRules),
    ]);
    return Response.json({ mode: "postgres", agents: a, models: m, memories: mem, tasks: t, proposals: p, logs, knowledge: k, rules: r });
  } catch (e:any) {
    const s = await getLocalStore();
    return Response.json({ mode: "local-file", storage: localStorePath(), notice: `PostgreSQL error (${e.message}) - switched to Local File Mode.`, agents: s.agents, models: s.models, memories: s.memories, tasks: s.tasks, proposals: s.proposals, logs: s.logs, knowledge: s.knowledge, rules: s.rules });
  }
}
