import { promises as fs } from "fs";
import path from "path";

export const WORKSPACE = path.join(process.cwd(), "aura-workspace");

const SAMPLES: Record<string,string> = {
  "README.md": `# NebulaForge — AURA Approved Workspace\n\nThis folder (aura-workspace/) is the ONLY place AURA may read/write/create/delete/build/test autonomously. Anything outside requires your permission (Execution Lab -> Security Check -> /etc/passwd -> BLOCKED).\n\n## Layout\n- Assets/Scripts/ — C# scripts: generate real ones via Execution Lab "Unity: Generate C# Script", edit in the Workspace Explorer, then copy into your Unity project.\n- notes/ — human/AURA notes and learned preferences.\n- artifacts/ — output of every execution (sandbox code, test reports, task notes, snapshots, build-log.txt), clickable from the Execution Lab RESULT panel.\n\n## Rules\n- No secrets or API keys in this folder — execution outputs are saved here and to Postgres by design.\n- Full documentation: project root README.md, in-app "ReadMe & Usage Guide", and GET /api/aura/readme.\n`,
  "Assets/Scripts/InventorySystem.cs": `using System.Collections.Generic;\nusing UnityEngine;\n\npublic class InventorySystem : MonoBehaviour\n{\n    private readonly List<string> _items = new();\n    public void Add(string item) => _items.Add(item);\n    public bool Remove(string item) => _items.Remove(item);\n    public int Count => _items.Count;\n}\n`,
  "Assets/Scripts/SaveManager.cs": `using UnityEngine;\n\npublic static class SaveManager\n{\n    public static void Save(string key, string json) => PlayerPrefs.SetString(key, json);\n    public static string Load(string key) => PlayerPrefs.GetString(key, \"{}\");\n}\n`,
  "Assets/Scripts/BossAI.cs": `using UnityEngine;\n\npublic class BossAI : MonoBehaviour\n{\n    public enum Phase { Learn, Adapt, Enrage }\n    public Phase CurrentPhase = Phase.Learn;\n    void Update() { /* AURA: pattern learning goes here */ }\n}\n`,
  "notes/aura-memory.json": `{\n  "preferences": ["small PRs", "SRP Batcher first", "_camelCase private fields"],\n  "project": "NebulaForge"\n}\n`,
};

export async function ensureWorkspace() {
  await fs.mkdir(path.join(WORKSPACE, "Assets/Scripts"), { recursive: true });
  await fs.mkdir(path.join(WORKSPACE, "notes"), { recursive: true });
  await fs.mkdir(path.join(WORKSPACE, "artifacts"), { recursive: true });
  for (const [rel, content] of Object.entries(SAMPLES)) {
    const full = path.join(WORKSPACE, rel);
    try { await fs.access(full); } catch { await fs.mkdir(path.dirname(full), { recursive: true }); await fs.writeFile(full, content, "utf8"); }
  }
}

export function safeJoin(rel: string) {
  const clean = (rel || "README.md").replace(/^\/+/, "");
  const full = path.normalize(path.join(WORKSPACE, clean));
  if (!full.startsWith(WORKSPACE)) throw new Error("BLOCKED: Path is outside approved workspace");
  return { clean, full };
}

export async function listWorkspace(): Promise<{name:string; path:string; size:number; isDir:boolean; modified:string}[]> {
  await ensureWorkspace();
  const out: any[] = [];
  async function walk(dir: string, prefix = "") {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const e of entries.sort((a,b)=>a.name.localeCompare(b.name))) {
      const rel = prefix ? `${prefix}/${e.name}` : e.name;
      const full = path.join(dir, e.name);
      const st = await fs.stat(full);
      out.push({ name: e.name, path: rel, size: st.size, isDir: e.isDirectory(), modified: st.mtime.toISOString() });
      if (e.isDirectory()) await walk(full, rel);
    }
  }
  await walk(WORKSPACE);
  return out;
}
