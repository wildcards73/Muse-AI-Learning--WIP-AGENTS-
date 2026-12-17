"use client";
import { useEffect, useMemo, useState } from "react";
import { BookOpen, Search, Download, Play, Terminal, ChevronDown, FileText, Shield, Brain, Bot, Cpu, Gamepad2, FolderOpen, FlaskConical, CircleHelp, ListTree, Rocket, Map, Database } from "lucide-react";
import { PROGRAM_DOCS, AGENT_DOCS } from "@/lib/program-docs";
import type { ExecPrefill } from "@/components/ExecutionLab";

const TOC = [
  { id: "quickstart", label: "Quick Start (5 min proof)", icon: Rocket },
  { id: "map", label: "Interface Map — every screen", icon: Map },
  { id: "howto", label: "How to Execute & Test", icon: Terminal },
  { id: "programs", label: "Program Catalog (13) — full ReadMes", icon: ListTree },
  { id: "agents", label: "Agent Guide (10)", icon: Bot },
  { id: "models", label: "Models, Routing & Live Keys", icon: Cpu },
  { id: "memory", label: "Memory System", icon: Brain },
  { id: "unity", label: "Knowledge & Unity Workflow", icon: Gamepad2 },
  { id: "security", label: "Security Model", icon: Shield },
  { id: "workspace", label: "Workspace & Files", icon: FolderOpen },
  { id: "testing", label: "Testing Guide", icon: FlaskConical },
  { id: "honesty", label: "Real vs Simulated", icon: FileText },
  { id: "troubleshooting", label: "Troubleshooting & FAQ", icon: CircleHelp },
  { id: "api", label: "API & Database Reference", icon: Database },
  { id: "project-readme", label: "Project README.md (from disk)", icon: BookOpen },
];

function Section({ id, title, icon: Icon, children }: any) {
  return <section id={`docs-${id}`} className="holo-panel holo-border rounded-3xl p-5 scroll-mt-32">
    <h3 className="flex items-center gap-2 font-black text-base"><Icon className="w-5 h-5 text-cyan-300" /> {title}</h3>
    <div className="mt-3 text-[13px] leading-relaxed text-white/75 space-y-3">{children}</div>
  </section>;
}
const Code = ({ children }: any) => <code className="mono bg-black/40 border border-white/10 rounded px-1.5 py-0.5 text-[11px] text-cyan-200">{children}</code>;

export default function Docs({ onExecute }: { onExecute: (p: NonNullable<ExecPrefill>) => void }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState("quickstart");
  const [openProgram, setOpenProgram] = useState<string>("run_code");
  const [readme, setReadme] = useState<any>(null);

  useEffect(() => { fetch("/api/aura/readme").then(r => r.json()).then(setReadme).catch(() => {}); }, []);

  const programs = useMemo(() => {
    const s = q.trim().toLowerCase(); if (!s) return PROGRAM_DOCS;
    return PROGRAM_DOCS.filter(p => JSON.stringify(p).toLowerCase().includes(s));
  }, [q]);
  const agents = useMemo(() => {
    const s = q.trim().toLowerCase(); if (!s) return AGENT_DOCS;
    return AGENT_DOCS.filter(a => JSON.stringify(a).toLowerCase().includes(s));
  }, [q]);

  function downloadReadme() {
    const blob = new Blob([readme?.readme || "# AURA README\n(fetch /api/aura/readme)"], { type: "text/markdown" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "AURA-README.md"; a.click(); URL.revokeObjectURL(a.href);
  }
  function go(id: string) { setActive(id); document.getElementById(`docs-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }

  return (
  <div>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-2xl font-black flex items-center gap-2"><BookOpen className="w-6 h-6 text-cyan-300" /> ReadMe & Usage Guide</h2>
        <p className="text-sm text-white/60 mt-1 max-w-3xl">Complete documentation for AURA: what every screen does, how to run and test every program, what is real vs simulated, and how to fix problems. This same content ships as <Code>README.md</Code> in the project root {readme?.readmeBytes ? <>— currently served from disk: <b className="text-white">{readme.readmeBytes.toLocaleString()} bytes</b>{readme.readmeModified ? `, modified ${new Date(readme.readmeModified).toLocaleString()}` : ""} via <Code>GET /api/aura/readme</Code></> : ""}.</p>
      </div>
      <span className="flex gap-2">
        <button onClick={downloadReadme} className="flex items-center gap-2 bg-cyan-400 text-black text-xs font-black px-3.5 py-2.5 rounded-full"><Download className="w-4 h-4" /> Download README.md</button>
        <button onClick={() => onExecute({ type: "system_ping", title: "System ping" })} className="flex items-center gap-2 bg-white/[0.06] border border-white/15 text-xs font-bold px-3.5 py-2.5 rounded-full"><Play className="w-4 h-4 text-cyan-300" /> Start Quick Start</button>
      </span>
    </div>

    <div className="grid md:grid-cols-2 gap-3 mt-4">
      <div className="bg-emerald-400 text-black rounded-3xl p-4">
        <b className="block text-[15px]">New here? Start in 3 clicks — no reading required.</b>
        <ol className="list-decimal pl-5 text-[12.5px] mt-1.5 space-y-1 leading-relaxed"><li>Double-click <b>startup.bat</b> in the AURA folder (Windows) and choose <b>[1] Start AURA</b> — your browser opens by itself. On Mac/Linux: <span className="mono">./startup.sh</span></li><li>In the app, open <b>Execution Lab</b> (2nd tab) and press a green <b>Run it for me</b> button — start with "Check AURA is working".</li><li>Under the result, read <b>"It worked"</b> and its <i>Good next steps</i> — then try the next one.</li></ol>
        <p className="text-[12px] text-black/65 mt-2">The Lab starts in <b>Beginner mode</b> (plain words, safe defaults, technical choices hidden). Switch to Expert at the top of the Lab any time — your choice is remembered.</p>
      </div>
      <div className="holo-panel holo-border rounded-3xl p-4">
        <b className="block text-sm">Words we use, in plain English</b>
        <div className="grid grid-cols-2 gap-1.5 mt-2.5 text-[11.5px]">
          {[["Safe folder (workspace)","The only folder AURA may touch freely: aura-workspace/"],["Helper (agent)","One of AURA's 10 specialists, like Tester or Unity"],["AI brain (model)","The AI a helper thinks with — swappable, e.g. DeepSeek, Claude"],["Run / Execute","Actually doing it on the server — not just talking about it"],["File AURA made (artifact)","A real file produced by a run; click its blue chip to open it"],["Safe play area (sandbox)","A sealed box where code can't touch your files or the internet"],["Stopped for safety (BLOCKED)","AURA refused on purpose and wrote it in the safety log"],["Note to self (memory)","Something AURA stored so it can find it again later"]].map(g=><div key={g[0]} className="bg-white/[0.03] border border-white/[0.06] rounded-xl px-2.5 py-2"><b className="text-white block">{g[0]}</b><span className="text-white/55">{g[1]}</span></div>)}
        </div>
      </div>
    </div>

    <div className="flex items-center gap-2 bg-white/[0.04] border border-white/10 focus-within:border-cyan-400/50 rounded-full px-4 py-3 mt-4">
      <Search className="w-4 h-4 text-cyan-300 shrink-0" />
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search the whole guide — try: sandbox, blocked, api key, unity, memory, paused agent…" className="bg-transparent outline-none flex-1 text-sm placeholder:text-white/35" />
      {q && <button onClick={() => setQ("")} className="text-xs font-bold text-white/50">Clear</button>}
      <span className="text-[11px] text-white/40 shrink-0">{programs.length} programs · {agents.length} agents match</span>
    </div>

    <div className="grid lg:grid-cols-4 gap-4 mt-4 items-start">
      {/* TOC */}
      <aside className="lg:sticky lg:top-[150px] holo-panel holo-border rounded-3xl p-3">
        <div className="text-[10px] tracking-[0.2em] text-cyan-300/60 font-black px-2 py-1.5">CONTENTS</div>
        {TOC.map(t => (
          <button key={t.id} onClick={() => go(t.id)} className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[12.5px] font-medium text-left ${active === t.id ? "bg-cyan-400 text-black font-bold" : "text-white/65 hover:bg-white/[0.05] hover:text-white"}`}>
            <t.icon className="w-4 h-4 shrink-0" /> {t.label}
          </button>
        ))}
        <div className="mt-3 bg-black/30 border border-white/[0.07] rounded-2xl p-3 text-[11px] text-white/55 leading-relaxed">
          <b className="text-white">Documentation rule:</b> no program, agent or screen ships without its ReadMe here, in root <span className="mono">README.md</span>, and a verifiable expected result. If it isn’t documented, it isn’t done.
        </div>
      </aside>

      <div className="lg:col-span-3 space-y-4 min-w-0">
        <Section id="quickstart" title="Quick Start — Prove It Works in 5 Minutes" icon={Rocket}>
          <p>Do these in order. Each produces inspectable evidence. All start from <b className="text-white">Execution Lab</b> (2nd item in the left sidebar).</p>
          <ol className="list-decimal pl-5 space-y-2">
            {[
              [<><b className="text-white">Ping the real system</b> — System panel → <b className="text-white">PING REAL SYSTEM NOW</b></>, "Expect: SYSTEM INTERFACE OK, real DB latency, workspace path."],
              [<><b className="text-white">Run Test Suite</b> — choose it, press EXECUTE OPERATION</>, "Expect: 8/8 tests passed + a test-report artifact."],
              [<><b className="text-white">Code Sandbox</b> — edit the logged numbers, Execute</>, "Expect: YOUR numbers in the output — your code really ran on the server."],
              [<><b className="text-white">Unity Generate C#</b> — Execute, then look at the Workspace Explorer</>, "Expect: a real .cs file in Assets/Scripts/."],
              [<><b className="text-white">Security Check on <Code>/etc/passwd</Code></b></>, "Expect: BLOCKED, and the attempt in Security → Audit Log."],
              [<><b className="text-white">Ingest a unique word, then search for it</b> (Memory Retrieval)</>, "Expect: your word found in Postgres. The learn → store → recall loop is proven."],
            ].map((r, i) => <li key={i}>{r[0]}<br /><span className="text-white/50">{r[1]}</span></li>)}
          </ol>
        </Section>

        <Section id="map" title="Interface Map — Every Screen, Its Job and Its Execute Button" icon={Map}>
          <div className="overflow-x-auto"><table className="w-full text-left text-[12px] min-w-[560px]"><thead className="text-white/40"><tr><th className="py-1.5 pr-2">Screen</th><th className="pr-2">Purpose</th><th>Execute lives at</th></tr></thead><tbody>
            {[
              ["Command Center", "Home: avatar, chat/voice, agents, task timeline, permission cards", "EXECUTE on each task; EXECUTE TEST on selected agent"],
              ["Execution Lab — RUN", "Run & test every program against the real server/DB/files", "EXECUTE OPERATION + PING REAL SYSTEM NOW"],
              ["ReadMe & Usage Guide", "This document in-app; per-program ReadMes; README.md from disk", "Try it → on every program (pre-fills the Lab)"],
              ["Agent Network", "10 specialists: status, model, load, success", "RUN TEST / Execute Task per agent; Pause/Resume"],
              ["Memory Core", "6 memory types, importance, what's actually stored", "TEST RETRIEVAL (REAL DB), Ingest Text, per-memory recall test"],
              ["Model Router", "7 models + your capability routing rules", "▶ TEST MODEL per model; BENCHMARK ALL"],
              ["Self-Improvement", "Trainer proposals + benchmarks; you approve, AURA never auto-deploys", "▶ DRY-RUN IN SANDBOX per proposal"],
              ["Knowledge + Unity", "Ingested knowledge; NebulaForge Unity panel", "SEARCH IT (REAL), Generate C# (real file), Build Check, Run Tests"],
              ["Security & Audit", "Permission matrix, encryption, snapshots, audit log", "▶ TEST A BLOCKED PATH"],
            ].map(r => <tr key={r[0]} className="border-t border-white/[0.06]"><td className="py-2 pr-2 font-bold text-white whitespace-nowrap">{r[0]}</td><td className="py-2 pr-2">{r[1]}</td><td className="py-2">{r[2]}</td></tr>)}
          </tbody></table></div>
        </Section>

        <Section id="howto" title="How to Execute & Test — The Execution Lab in Detail" icon={Terminal}>
          <p><b className="text-white">Anatomy, top to bottom:</b> (1) Live System Interface from <Code>GET /api/aura/system</Code>; (2) Workspace Explorer — real files in <Code>aura-workspace/</Code>, click to read, edit + Save (real write), create, delete; (3) Program Catalog — click a card to load its defaults <i>and its ReadMe panel</i>; (4) ReadMe panel for the selected program; (5) Configure form; (6) Live Terminal → RESULT (status, duration, execution ID in Postgres, output, artifact chips); (7) Execution History — click any past run to reload its exact logs.</p>
          <p><b className="text-white">Reading results:</b> <span className="text-emerald-300 font-bold">PASSED</span> = completed, check artifacts. <span className="text-red-300 font-bold">FAILED</span> = a real error (your code threw, timed out, DB problem) — the terminal shows it verbatim. <span className="text-amber-300 font-bold">BLOCKED</span> = security policy stopped it (paused agent, outside-workspace path) — that is the safety system working, and it is audit-logged.</p>
          <p><b className="text-white">Buttons elsewhere:</b> every ▶ button calls <Code>openExecute(...)</Code>, switches to the Lab and pre-fills the form. Nothing runs until <i>you</i> press EXECUTE OPERATION — navigation alone never executes.</p>
          <p><b className="text-white">Chat vs Execution:</b> Command Center chat records intent (memory + task). The Execution Lab is where work is proven — logs, artifacts, history. Chat = intent, Lab = proof.</p>
        </Section>

        <Section id="programs" title={`Program Catalog — Full ReadMe for All ${PROGRAM_DOCS.length} Operations`} icon={ListTree}>
          <p>Click a program to expand its complete ReadMe: purpose, when to use it, every input, execution steps, outputs & artifacts, the real-vs-simulated boundary, safety, a one-click example with its expected result, and troubleshooting.</p>
          <div className="space-y-2.5">
            {programs.map(p => {
              const open = openProgram === p.id;
              return <div key={p.id} className="bg-black/25 border border-white/[0.08] rounded-2xl overflow-hidden">
                <button onClick={() => setOpenProgram(open ? "" : p.id)} className="w-full flex items-center gap-2.5 px-4 py-3 text-left">
                  <span className={`text-[9px] font-black tracking-widest px-1.5 py-0.5 rounded-full shrink-0 ${open ? "bg-cyan-400 text-black" : "bg-white/[0.07] text-white/50"}`}>{p.group.toUpperCase()}</span>
                  <span className="font-black text-[13.5px] flex-1">{p.label} <span className="mono text-[10px] text-white/35 font-normal">{p.id}</span></span>
                  <span onClick={(e) => { e.stopPropagation(); onExecute({ type: p.id, title: p.example.title, prompt: p.example.prompt, agentName: p.example.agentName, modelName: p.example.modelName, code: p.example.code, filePath: p.example.filePath }); }} className="bg-cyan-400 text-black text-[11px] font-black px-2.5 py-1.5 rounded-full shrink-0 flex items-center gap-1"><Play className="w-3 h-3" /> Try it</span>
                  <ChevronDown className={`w-4 h-4 shrink-0 transition ${open ? "rotate-180" : ""}`} />
                </button>
                {open && <div className="px-4 pb-4 space-y-3 text-[12.5px]">
                  <div><b className="text-cyan-300 text-[10px] tracking-widest">WHAT IT DOES</b><p className="mt-1">{p.purpose}</p></div>
                  <div><b className="text-cyan-300 text-[10px] tracking-widest">WHEN TO USE IT</b><p className="mt-1">{p.whenToUse}</p></div>
                  <div><b className="text-cyan-300 text-[10px] tracking-widest">INPUTS</b><div className="mt-1.5 space-y-1.5">{p.inputs.map(inp => <div key={inp.name} className="bg-white/[0.03] border border-white/[0.06] rounded-xl px-3 py-2"><b className="text-white">{inp.name}</b> {inp.required ? <span className="text-red-300 text-[10px] font-black">REQUIRED</span> : <span className="text-white/40 text-[10px] font-bold">OPTIONAL</span>}<br />{inp.description}<br /><span className="text-white/45">Example: <span className="mono text-cyan-200">{inp.example}</span></span></div>)}</div></div>
                  <div><b className="text-cyan-300 text-[10px] tracking-widest">HOW IT EXECUTES (STEP BY STEP)</b><ol className="list-decimal pl-5 mt-1 space-y-1">{p.steps.map(s => <li key={s}>{s}</li>)}</ol></div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl px-3 py-2"><b className="text-cyan-300 text-[10px] tracking-widest">OUTPUTS</b><ul className="list-disc pl-4 mt-1 space-y-1">{p.outputs.map(o => <li key={o}>{o}</li>)}</ul></div>
                    <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl px-3 py-2"><b className="text-cyan-300 text-[10px] tracking-widest">ARTIFACTS CREATED</b><ul className="list-disc pl-4 mt-1 space-y-1">{p.artifacts.map(o => <li key={o}>{o}</li>)}</ul></div>
                  </div>
                  <div className="bg-cyan-400/[0.07] border border-cyan-400/25 rounded-xl px-3 py-2"><b className="text-cyan-300 text-[10px] tracking-widest">REAL vs SIMULATED</b><p className="mt-1">{p.realVsSimulated}</p></div>
                  <div className="bg-amber-400/[0.06] border border-amber-400/25 rounded-xl px-3 py-2"><b className="text-amber-300 text-[10px] tracking-widest">SAFETY</b><p className="mt-1">{p.safety}</p></div>
                  <div className="bg-emerald-400/[0.06] border border-emerald-400/25 rounded-xl px-3 py-2"><b className="text-emerald-300 text-[10px] tracking-widest">EXAMPLE — EXPECTED RESULT</b><p className="mt-1">{p.example.expected}</p><button onClick={() => onExecute({ type: p.id, title: p.example.title, prompt: p.example.prompt, agentName: p.example.agentName, modelName: p.example.modelName, code: p.example.code, filePath: p.example.filePath })} className="mt-2 bg-emerald-400 text-black text-[11px] font-black px-3 py-1.5 rounded-full">Load this example in the Execution Lab →</button></div>
                  <div><b className="text-cyan-300 text-[10px] tracking-widest">TROUBLESHOOTING</b><div className="mt-1.5 space-y-1.5">{p.troubleshooting.map(t => <div key={t.problem} className="bg-white/[0.03] border border-white/[0.06] rounded-xl px-3 py-2"><b className="text-white">{t.problem}</b><br />{t.fix}</div>)}</div></div>
                </div>}
              </div>;
            })}
            {!programs.length && <p>No program matches “{q}”. Clear the search to see all {PROGRAM_DOCS.length}.</p>}
          </div>
        </Section>

        <Section id="agents" title="Agent Guide — The 10 Specialists" icon={Bot}>
          <p>Each agent is a database row with status, model, success rate and load. <b className="text-white">Paused agents refuse work</b> (BLOCKED) until resumed in Agent Network.</p>
          <div className="grid sm:grid-cols-2 gap-2">
            {agents.map(a => <div key={a.name} className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-3">
              <b className="text-white">{a.name} Agent</b> <span className="text-cyan-300 text-[11px] font-bold">{a.model}</span>
              <p className="mt-1">{a.job}. {a.use}.</p>
              <p className="text-white/50 mt-1"><b className="text-white/70">Test:</b> {a.test}</p>
              <button onClick={() => onExecute({ type: "test_agent", title: `Test ${a.name} Agent`, agentName: a.name, modelName: a.model })} className="mt-2 bg-cyan-400 text-black text-[11px] font-black px-2.5 py-1.5 rounded-full">▶ Run its test</button>
            </div>)}
          </div>
          <p>Coordination: Project Mgr decomposes → specialists execute → Tester validates → Security can veto → Memory records the outcome.</p>
        </Section>

        <Section id="models" title="Models, Routing & Live API Keys" icon={Cpu}>
          <p>Agents request a <b className="text-white">capability</b>, never a vendor: Coding → DeepSeek V3 (fallback GPT-5 Codex) · Reasoning → Claude 4 Opus (Mistral) · Research → Gemini 2.5 Pro (GPT-5) · Conversation → Llama 4 Local (Qwen 3) · Unity C# → DeepSeek V3 (Qwen) · Security → Qwen 3 local-only, no fallback by policy. Rules are editable in Model Router and hot-swap with no restart.</p>
          <p><b className="text-white">Going live:</b> add <Code>OPENAI_API_KEY</Code>, <Code>ANTHROPIC_API_KEY</Code> or <Code>GEMINI_API_KEY</Code> to <Code>.env</Code>, restart, then Test a Model — the System panel reports which keys were detected (never their values). Without keys, model answers are labelled simulations from the local router. <b className="text-white">Offline toggle</b> (header) forces local routing; local models (Ollama / LM Studio) keep conversation private.</p>
          <button onClick={() => onExecute({ type: "benchmark", title: "Benchmark all models" })} className="bg-cyan-400 text-black text-xs font-black px-3 py-2 rounded-full">Run Benchmark to compare →</button>
        </Section>

        <Section id="memory" title="Memory System — Six Stores, Importance, Compression" icon={Brain}>
          <p><b className="text-white">Working</b> (live context) · <b className="text-white">Episodic</b> (time-stamped sessions) · <b className="text-white">Semantic</b> (facts/docs/code) · <b className="text-white">Procedural</b> (how you like things done) · <b className="text-white">Project</b> (per-project state) · <b className="text-white">Agent</b> (per-agent skills). Each carries an importance score (0–100); low-importance episodic memory is compressed/aged first.</p>
          <p>Stored automatically: chat requests and executed tasks (episodic), ingested text (semantic + knowledge). Search is a real Postgres lookup ranked by importance in this build; the hybrid vector+graph upgrade is the Trainer’s gated proposal in Self-Improvement.</p>
          <span className="flex gap-2"><button onClick={() => onExecute({ type: "memory_search", title: "Test memory retrieval", prompt: "Unity" })} className="bg-cyan-400 text-black text-xs font-black px-3 py-2 rounded-full">Test retrieval →</button><button onClick={() => onExecute({ type: "ingest_text", title: "Ingest new knowledge" })} className="bg-white/[0.06] border border-white/15 text-xs font-bold px-3 py-2 rounded-full">Ingest text →</button></span>
        </Section>

        <Section id="unity" title="Knowledge & Unity Workflow (NebulaForge)" icon={Gamepad2}>
          <ol className="list-decimal pl-5 space-y-1.5">
            <li><b className="text-white">Generate</b> a real C# file (first Capitalised word in the prompt = class/file name, your style rules applied).</li>
            <li><b className="text-white">Review & edit</b> it in the Workspace Explorer; Save writes to real disk.</li>
            <li><b className="text-white">Check</b>: Unity Build Check (every real .cs) + Run Test Suite (8/8).</li>
            <li><b className="text-white">Move into Unity yourself</b> — the deliberate boundary — and compile in Unity Editor.</li>
            <li><b className="text-white">Outcomes are remembered</b> as Project/Agent memories for next time.</li>
          </ol>
          <p>Ingestion: text is fully real today (chunk → knowledge + semantic memory → searchable). PDF/DOCX/GitHub/YouTube chips route to that flow; binary parsers attach at the same write path. The Unity compile itself is a labelled simulation bridge until Unity Editor CLI is connected on a Unity machine.</p>
          <span className="flex gap-2"><button onClick={() => onExecute({ type: "unity_generate", title: "Generate BossAdaptiveAI.cs", agentName: "Unity", prompt: "BossAdaptiveAI that learns player patterns and adapts in phase 2" })} className="bg-emerald-400 text-black text-xs font-black px-3 py-2 rounded-full">Generate a script →</button><button onClick={() => onExecute({ type: "unity_build", title: "NebulaForge build check", agentName: "Unity" })} className="bg-white/[0.06] border border-white/15 text-xs font-bold px-3 py-2 rounded-full">Build check →</button></span>
        </Section>

        <Section id="security" title="Security Model — Autonomy Matrix & Self-Improvement Guardrails" icon={Shield}>
          <p><b className="text-white">Inside the approved workspace</b> (<Code>aura-workspace/</Code>): read/write/create/refactor/move/delete/build/test autonomously. <b className="text-white">Outside, system apps, browser, external actions:</b> permission required or always ask. Enforcement is code, not promises: <Code>safeJoin()</Code> jails every file path, the sandbox has no fs/network + 2s timeout, paused agents cannot run, and every execution writes <Code>executions</Code> + <Code>audit_logs</Code>.</p>
          <p><b className="text-white">Self-improvement:</b> Observe → Analyze → Train (sandbox) → Validate → Proposal → <b className="text-white">YOUR APPROVAL</b> → Backup → Deploy → Monitor → Rollback. AURA may propose prompt/config/agent/workflow changes; it may never auto-deploy, and core security/permission/approval modules are locked in the UI. Dry-Run only snapshots — deployment is the separate Approve + Backup action.</p>
          <button onClick={() => onExecute({ type: "security_check", title: "Permission check", filePath: "/etc/passwd", agentName: "Security" })} className="bg-red-400 text-black text-xs font-black px-3 py-2 rounded-full">Test a blocked path →</button>
        </Section>

        <Section id="workspace" title="Workspace & Files — The Approved Zone" icon={FolderOpen}>
          <p>Real server folder <Code>{readme?.workspacePath || "…/aura-workspace"}</Code>: <Code>Assets/Scripts/</Code> (C#), <Code>notes/</Code> (preferences), <Code>artifacts/</Code> (every run’s outputs: sandbox code, test reports, task notes, snapshots, build-log). The Explorer reads/writes/creates/deletes these real files; artifact chips in any RESULT open them. Never store secrets here — outputs are persisted by design.</p>
          {readme?.workspaceReadme && <details className="bg-black/30 border border-white/[0.08] rounded-2xl p-3"><summary className="cursor-pointer font-bold text-white">aura-workspace/README.md (served from disk)</summary><pre className="whitespace-pre-wrap text-[11.5px] mt-2">{readme.workspaceReadme}</pre></details>}
        </Section>

        <Section id="testing" title="Testing Guide — Manual, Negative, Persistence & API" icon={FlaskConical}>
          <ul className="list-disc pl-5 space-y-1.5">
            <li><b className="text-white">Happy path:</b> the 6-step Quick Start above.</li>
            <li><b className="text-white">Negative tests:</b> <Code>/etc/passwd</Code> → BLOCKED; paused agent → BLOCKED; infinite-loop code → FAILED (2s timeout); buggy code → real error text.</li>
            <li><b className="text-white">Persistence:</b> run anything, reload — History, memories, tasks and files remain (Postgres + disk, not browser state).</li>
            <li><b className="text-white">API:</b> <Code>GET /api/health</Code> · <Code>GET /api/aura/system</Code> · <Code>POST /api/aura/execute {"{"}"type":"run_tests"{"}"}</Code> · inspect <Code>select * from executions order by id desc limit 5;</Code></li>
            <li><b className="text-white">Build:</b> <Code>npx next typegen</Code>, <Code>npm exec tsc -- --noEmit</Code>, <Code>npm run build</Code>, <Code>npx drizzle-kit push</Code> after schema changes.</li>
          </ul>
        </Section>

        <Section id="honesty" title="Real vs Simulated — The Honesty Table" icon={FileText}>
          <div className="overflow-x-auto"><table className="w-full text-left text-[12px] min-w-[480px]"><tbody>
            {[
              ["System info, DB ping, routing, key detection, CPU benchmark", "REAL — measured live"],
              ["Workspace files & artifacts", "REAL files, jailed to aura-workspace/"],
              ["Code Sandbox, Test Suite assertions", "REAL execution of real logic"],
              ["Memory search, ingestion, task/agent/execution records", "REAL Postgres"],
              ["Security judgement + audit log", "REAL policy (safeJoin)"],
              ["LLM text without API keys (chat, Test a Model)", "SIMULATED router — labelled in output; add keys for live"],
              ["Run Agent Task reasoning", "BRIDGE: real decomposition/records + VM-verified micro-task"],
              ["Unity C# generation", "Real file, scaffold logic — review before production"],
              ["Unity build / PlayMode, coverage %", "SIMULATION BRIDGE until Unity CLI is connected"],
              ["Voice STT, avatar lip-sync", "SIMULATED UI states; production = Whisper + local TTS"],
            ].map(r => <tr key={r[0]} className="border-t border-white/[0.06]"><td className="py-2 pr-3">{r[0]}</td><td className="py-2 font-bold text-white whitespace-nowrap">{r[1]}</td></tr>)}
          </tbody></table></div>
        </Section>

        <Section id="troubleshooting" title="Troubleshooting & FAQ" icon={CircleHelp}>
          {[
            ["System panel stuck on 'Contacting server…'", "Press PING REAL SYSTEM NOW; check /api/health and DATABASE_URL."],
            ["Executions fail with DB errors", "Run npx drizzle-kit push, reload, System Ping again."],
            ["Agent BLOCKED", "It is paused by design — Agent Network → Resume."],
            ["Model test still 'simulated' after adding a key", "Keys are server-side: restart after editing .env; the System panel shows detection (presence only)."],
            ["Memory Search finds nothing", "Use a short keyword from the title; ingest first, then search its unique word."],
            ["Wrong Unity class name generated", "Start the prompt with the exact ClassName (first Capitalised word wins)."],
            ["Sandbox: '(no console output)' / timeout / require error", "Add console.log; the 2s limit kills loops; require is intentionally unavailable."],
            ["Chat replied but nothing executed", "Chat records intent (memory + task). Press that task's EXECUTE or use the Lab."],
            ["A security proposal won't approve", "Locked by design — core security needs the explicit Security authorisation flow."],
            ["Where are AURA's files? Can I reset?", "aura-workspace/ on the server (Explorer shows them). Reset: truncate tables + npx drizzle-kit push; clear artifacts/."],
          ].map(r => <div key={r[0]} className="bg-white/[0.03] border border-white/[0.06] rounded-xl px-3 py-2"><b className="text-white">{r[0]}</b><br />{r[1]}</div>)}
        </Section>

        <Section id="api" title="API & Database Reference" icon={Database}>
          <ul className="list-disc pl-5 space-y-1.5">
            <li><Code>GET /api/aura/state</Code> — agents, models, memories, tasks, proposals, logs, knowledge, rules (seeds on first call).</li>
            <li><Code>GET /api/aura/system</Code> — real OS/Node/CPU/RAM, DB latency, key presence, workspace file list.</li>
            <li><Code>GET /api/aura/readme</Code> — this project’s README.md from disk + workspace README + program index.</li>
            <li><Code>POST /api/aura/execute</Code> — {"{ type, title?, prompt?, code?, agentName?, modelName?, filePath?, content?, taskId? }"} → {"{ status, durationMs, output, logs[], artifacts[], execution }"}. Types: the 13 programs + workspace_read/write/create/delete.</li>
            <li><Code>GET /api/aura/execute</Code> — last 30 executions. <Code>POST /api/aura/action</Code> — proposals, agent toggle, task creation, chat memory.</li>
            <li><b className="text-white">Tables:</b> agents · ai_models · memories · tasks · proposals · audit_logs · knowledge_items · routing_rules · executions (JSON logs/artifacts).</li>
          </ul>
        </Section>

        <Section id="project-readme" title="Project README.md — Served Live From Disk" icon={BookOpen}>
          <p>The full repository README (architecture, configuration, env vars, roadmap). This panel renders the actual file the server ships — if you can read it here, <Code>README.md</Code> exists at the project root. Use <b className="text-white">Download README.md</b> (top of this page) for an offline copy.</p>
          {readme?.readme
            ? <pre className="whitespace-pre-wrap bg-black/40 border border-white/[0.08] rounded-2xl p-4 text-[11.5px] leading-relaxed max-h-[900px] overflow-y-auto">{readme.readme}</pre>
            : <p className="text-amber-300">Loading README.md from the server… If this stays empty, check GET /api/aura/readme.</p>}
        </Section>
      </div>
    </div>
  </div>
  );
}
