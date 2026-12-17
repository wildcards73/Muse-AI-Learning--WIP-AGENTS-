"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Square, RotateCcw, Terminal, Server, FolderOpen, FileCode2, Save, Trash2, Plus, RefreshCw, CheckCircle2, XCircle, AlertTriangle, Clock, Zap, Bot, Brain, Gamepad2, Shield, FlaskConical, Cpu, Database, Copy, BookOpen, ChevronDown, Lightbulb, SlidersHorizontal, MousePointerClick } from "lucide-react";
import { PROGRAM_DOCS } from "@/lib/program-docs";

// Plain-English layer: friendly name, one-sentence explanation, who it's for, how long, is it safe to just try
const PLAIN: Record<string,{name:string;plain:string;level:string;time:string}> = {
  system_ping: { name: "Check AURA is working", plain: "Is AURA switched on and talking to its database and files?", level: "Start here", time: "~2 seconds" },
  run_tests: { name: "Check everything still works", plain: "Runs 8 small health checks so you know nothing is broken.", level: "Start here", time: "~2 seconds" },
  run_code: { name: "Try my own code safely", plain: "Type a little JavaScript and see what it really does — in a safe play area.", level: "Beginner", time: "~2 seconds" },
  security_check: { name: "See AURA protect a file", plain: "Ask: 'may AURA touch this?' Outside its safe folder, the answer is No.", level: "Beginner", time: "~2 seconds" },
  unity_generate: { name: "Make a Unity script for me", plain: "Describe a game script in plain words; AURA writes a real file you can open.", level: "Beginner", time: "~3 seconds" },
  unity_build: { name: "Check my Unity scripts", plain: "Looks at every script in the safe folder and tells you if the set is complete.", level: "Beginner", time: "~2 seconds" },
  memory_search: { name: "Ask what AURA remembers", plain: "Type a word and see exactly what AURA has stored about it.", level: "Beginner", time: "~2 seconds" },
  ingest_text: { name: "Teach AURA something", plain: "Paste a note; AURA stores it so it can find it again later.", level: "Beginner", time: "~3 seconds" },
  test_agent: { name: "Give one helper a quick test", plain: "Pick one of AURA's 10 helpers and check it is awake and working.", level: "Intermediate", time: "~3 seconds" },
  run_task: { name: "Ask a helper to do a job", plain: "Give a job in plain words; a helper plans it, does it, checks it, and shows you the result.", level: "Intermediate", time: "~3 seconds" },
  test_model: { name: "Try an AI brain", plain: "Send one question to the chosen AI model and see how the router answers.", level: "Intermediate", time: "~3 seconds" },
  benchmark: { name: "How fast is this computer?", plain: "Times the computer and compares the available AI models.", level: "Intermediate", time: "~3 seconds" },
  proposal_dryrun: { name: "Practise an improvement safely", plain: "Rehearse an upgrade in a copy first. Nothing real changes.", level: "Intermediate", time: "~3 seconds" },
};

function explainResult(result:any): { headline:string; meaning:string; next:string[] } {
  if (!result) return { headline: "", meaning: "", next: [] };
  const t = result.execution?.type || result.type || "";
  if (result.status === "blocked") return { headline: "AURA protected you — and that's good", meaning: "This was stopped on purpose by the safety rules (for example: the file is outside AURA's safe folder, or that helper is paused). Nothing was changed, and the attempt was written in the audit log.", next: ["Try Security Check on a file inside aura-workspace/ — that one is allowed", "If a helper is paused, resume it in Agent Network, then run again"] };
  if (result.status === "failed") return { headline: "It didn't work this time — the real reason is in the black box below", meaning: "The red/white text in RESULT is the actual error from the server, not a made-up message. The ReadMe for this program (above the Run button) lists the common causes.", next: ["Read the first error line in RESULT", "Open this program's ReadMe → Troubleshooting", "Try 'Check AURA is working' to confirm the system itself is healthy"] };
  const byType: Record<string,string[]> = {
    system_ping: ["Now run 'Check everything still works' (Run Test Suite)", "Then try 'Try my own code safely' and change the numbers"],
    run_tests: ["If all 8 passed, try 'Make a Unity script for me'", "Re-run this after any big change — it's your safety net"],
    run_code: ["Change the code and run it again — what you see is really your code running", "Happy with the logic? Ask a helper to turn it into a Unity script"],
    unity_generate: ["Open the new file in 'Your safe folder' above to read or edit it", "Run 'Check my Unity scripts', then copy the file into your Unity project"],
    unity_build: ["If a script is missing, generate it, then run this again", "Follow with 'Check everything still works' before using the scripts in Unity"],
    memory_search: ["No results? Teach AURA first with 'Teach AURA something', then search again", "Found something wrong? Memory Core shows everything stored"],
    ingest_text: ["Now search for a unique word from your note in 'Ask what AURA remembers'", "Ingested facts show up in Memory Core as Semantic memories"],
    test_model: ["Try the same question on a different model and compare", "No API key? The answer is labelled as a simulation — see the Guide's Models section"],
    security_check: ["Try an allowed path next: aura-workspace/Assets/Scripts/BossAI.cs", "See this attempt recorded in Security & Audit"],
  };
  return { headline: "It worked.", meaning: "AURA really did this on the server — the full step-by-step proof is in the black box, any files it made are listed as blue chips under RESULT (click one to open it), and this run is saved in 'Your past runs' at the bottom.", next: byType[t] || ["Open any blue artifact chip under RESULT to see what was made", "Pick another program on the left — each one has a ReadMe and a one-click example"] };
}

export type ExecPrefill = { type?: string; title?: string; agentName?: string; modelName?: string; prompt?: string; code?: string; taskId?: number; filePath?: string } | null;

const CATALOG = [
  { id: "system_ping", label: "System Interface Ping", group: "System", icon: Server, desc: "Real server + DB + workspace check. Proves this UI talks to the actual system.", defaults: { title: "System ping" } },
  { id: "run_task", label: "Run Agent Task", group: "Agents & Tasks", icon: Bot, desc: "Project Mgr decomposes → agent executes in sandbox → tests → artifact + memory written to DB.", defaults: { title: "Refactor InventorySystem.cs — extract CraftingService", agentName: "Programmer" } },
  { id: "test_agent", label: "Test an Agent", group: "Agents & Tasks", icon: Bot, desc: "Loads the real agent row from Postgres, checks its model, runs a verifiable micro-task in a VM.", defaults: { title: "Agent capability test", agentName: "Programmer" } },
  { id: "run_tests", label: "Run Test Suite", group: "Testing", icon: FlaskConical, desc: "Executes real assertions on the server (inventory, save, boss AI, security) and writes a report file.", defaults: { title: "NebulaForge Core test suite" } },
  { id: "run_code", label: "Code Sandbox (JavaScript)", group: "Testing", icon: FileCode2, desc: "Runs YOUR code in an isolated Node VM on the server (2s timeout, no fs/network). Edit it and Execute.", defaults: { title: "Sandbox code run", code: `// Edit me, then press EXECUTE — this really runs on the server\nconsole.log("Hello from AURA sandbox");\nconst inventory = [];\nfunction add(item){ inventory.push(item); console.log("Added:", item); }\nadd("Sword"); add("Shield"); add("Potion");\nconsole.log("Inventory count =", inventory.length);\nconsole.log("Boss adapts after 5 observations:", 5 >= 5 ? "Adapt phase" : "Learn phase");` } },
  { id: "test_model", label: "Test a Model (Router)", group: "Models", icon: Cpu, desc: "Routes a prompt through the Model Abstraction Layer. With an API key in .env this is the live-call path; without, it runs the local router simulator with real timing.", defaults: { title: "Model prompt test", modelName: "DeepSeek V3", prompt: "Write a C# coroutine that fades a hologram in over 1 second" } },
  { id: "benchmark", label: "Benchmark System + Models", group: "Models", icon: Zap, desc: "Real CPU loop on the server + model table from DB + RAM. Compare before/after routing changes.", defaults: { title: "Full benchmark" } },
  { id: "memory_search", label: "Test Memory Retrieval", group: "Memory", icon: Brain, desc: "Real Postgres search over AURA memories, ranked by importance. Try: Unity, PR, Inventory.", defaults: { title: "Memory retrieval test", prompt: "Unity" } },
  { id: "ingest_text", label: "Ingest Text → Knowledge", group: "Memory", icon: Database, desc: "Chunks your text for real, writes Knowledge + Semantic Memory rows. Then search for it above.", defaults: { title: "My design note", prompt: "NebulaForge boss design: the boss learns dodge direction in phase 1 and counters in phase 2. Reward aggressive play with stagger windows." } },
  { id: "unity_generate", label: "Unity: Generate C# Script", group: "Unity", icon: Gamepad2, desc: "Writes a REAL .cs file into aura-workspace/Assets/Scripts on the server. See it appear in the file explorer.", defaults: { title: "Generate Boss AI script", prompt: "Boss that learns player patterns and adapts in phase 2", agentName: "Unity" } },
  { id: "unity_build", label: "Unity: Build Check", group: "Unity", icon: Gamepad2, desc: "Compiles/checks every .cs file actually present in the workspace and writes a build log.", defaults: { title: "NebulaForge build check", agentName: "Unity" } },
  { id: "security_check", label: "Security: Permission Check", group: "Security", icon: Shield, desc: "Try an inside path (aura-workspace/…) and an outside path (/etc/passwd). Outside is BLOCKED + audit-logged.", defaults: { title: "Permission check", filePath: "/etc/passwd" } },
  { id: "proposal_dryrun", label: "Proposal Dry-Run (Sandbox)", group: "Security", icon: Shield, desc: "Validates a self-improvement proposal in a sandbox snapshot. Nothing deploys — approval is still required.", defaults: { title: "Rewrite Programmer prompt with user's C# style guide" } },
];

export default function ExecutionLab({ prefill, onNotify, onOpenDocs }: { prefill?: ExecPrefill; onNotify?: (m:string)=>void; onOpenDocs?: ()=>void }) {
  const [showDoc, setShowDoc] = useState(true);
  const [friendly, setFriendly] = useState(true); // Beginner mode is the default: plain English, one-click runs, advanced fields hidden
  const [showAdvanced, setShowAdvanced] = useState(false);
  useEffect(()=>{ try { const v = localStorage.getItem("aura-friendly"); if (v!==null) setFriendly(v==="1"); } catch {} },[]);
  function setFriendlyPersist(v:boolean){ setFriendly(v); try { localStorage.setItem("aura-friendly", v?"1":"0"); } catch {} }
  const [op, setOp] = useState("system_ping");
  const [title, setTitle] = useState("System ping");
  const [prompt, setPrompt] = useState("");
  const [code, setCode] = useState(CATALOG.find(c=>c.id==="run_code")!.defaults.code || "");
  const [agentName, setAgentName] = useState("Programmer");
  const [modelName, setModelName] = useState("DeepSeek V3");
  const [filePath, setFilePath] = useState("README.md");
  const [running, setRunning] = useState(false);
  const [visibleLogs, setVisibleLogs] = useState<any[]>([]);
  const [result, setResult] = useState<any>(null);
  const [sys, setSys] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>("README.md");
  const [fileContent, setFileContent] = useState("");
  const [newFile, setNewFile] = useState("Assets/Scripts/MyNewScript.cs");
  const timer = useRef<any>(null);

  const loadSys = useCallback(async () => {
    try { const r = await fetch("/api/aura/system"); setSys(await r.json()); } catch {}
    try { const r = await fetch("/api/aura/execute"); const d = await r.json(); setHistory(d.executions||[]); } catch {}
  }, []);
  useEffect(()=>{ loadSys(); },[loadSys]);

  const readFile = useCallback(async (p:string) => {
    setSelectedFile(p);
    try { const r = await fetch("/api/aura/execute",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"workspace_read",title:`Read ${p}`,filePath:p})}); const d=await r.json(); setFileContent(d.output||d.error||""); } catch { setFileContent("(could not read — run System Ping first)"); }
  },[]);
  useEffect(()=>{ readFile("README.md"); },[readFile]);

  // Apply prefill from other tabs (Run buttons everywhere)
  useEffect(()=>{
    if(!prefill) return;
    const t = prefill.type || "run_task"; setOp(t);
    const cat = CATALOG.find(c=>c.id===t);
    if(prefill.title) setTitle(prefill.title); else if(cat) setTitle(cat.defaults.title||cat.label);
    if(prefill.agentName) setAgentName(prefill.agentName);
    if(prefill.modelName) setModelName(prefill.modelName);
    if(prefill.prompt) setPrompt(prefill.prompt);
    if(prefill.code) setCode(prefill.code);
    if(prefill.filePath) setFilePath(prefill.filePath);
    onNotify?.(`Ready to execute: ${prefill.title||cat?.label} — press EXECUTE in the Execution Lab`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[prefill]);

  function pickOp(id:string){
    setOp(id); const cat=CATALOG.find(c=>c.id===id); if(!cat) return;
    setTitle(cat.defaults.title||cat.label);
    if(cat.defaults.agentName) setAgentName(cat.defaults.agentName);
    if(cat.defaults.modelName) setModelName(cat.defaults.modelName);
    if(cat.defaults.prompt) setPrompt(cat.defaults.prompt);
    if((cat.defaults as any).code) setCode((cat.defaults as any).code);
    if((cat.defaults as any).filePath) setFilePath((cat.defaults as any).filePath);
    setResult(null); setVisibleLogs([]);
  }

  async function execute(override?:any){
    if(running) return;
    const payload = { type: op, title, prompt, code, agentName, modelName, filePath, taskId: (prefill as any)?.taskId, ...(override||{}) };
    setRunning(true); setResult(null); setVisibleLogs([{t:"+0000ms",level:"info",msg:`$ aura execute ${payload.type} — "${payload.title}"`}]);
    try {
      const r = await fetch("/api/aura/execute",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const d = await r.json();
      const all = d.logs?.length ? d.logs : [{t:"+0000ms",level:"info",msg:d.output||d.error||"done"}];
      // stream logs into terminal
      let i=0; clearInterval(timer.current);
      timer.current = setInterval(()=>{ i++; setVisibleLogs(all.slice(0,i+1)); if(i>=all.length){ clearInterval(timer.current); setResult(d); setRunning(false); loadSys(); if((override?.type||op)==="workspace_read") setFileContent(d.output||""); } }, 90);
      onNotify?.(`Executed ${payload.type}: ${d.status||"done"} in ${d.durationMs||"?"}ms`);
    } catch(e:any) {
      setVisibleLogs(v=>[...v,{t:"",level:"error",msg:"Request failed: "+e.message}]); setRunning(false);
    }
  }

  // One-click: load a program's ready-made example AND run it immediately (no form to fill in)
  function runNow(payload:any){
    if (payload.type) setOp(payload.type);
    if (payload.title) setTitle(payload.title);
    if (payload.prompt) setPrompt(payload.prompt);
    if (payload.agentName) setAgentName(payload.agentName);
    if (payload.modelName) setModelName(payload.modelName);
    if (payload.code) setCode(payload.code);
    if (payload.filePath) setFilePath(payload.filePath);
    execute(payload);
    if (typeof window!=="undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const files = sys?.files||[];
  const statusBadge = result ? (result.status==="passed" ? "bg-emerald-400 text-black" : result.status==="blocked" ? "bg-amber-400 text-black" : "bg-red-500 text-white") : running ? "bg-cyan-400 text-black" : "bg-white/10 text-white/60";

  return (
  <div>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-2xl font-black flex items-center gap-2"><Terminal className="w-6 h-6 text-cyan-300"/> {friendly ? "Run & Try Things — pick one, press the big button" : "Execution Lab — Run & Test Everything"}</h2>
        {friendly
          ? <p className="text-sm text-white/60 mt-1 max-w-3xl">New here? You can't break anything from this page — everything runs in AURA's <b className="text-white">safe folder</b>, and the safety program will stop anything outside it. <b className="text-white">Easiest start:</b> use the green <b className="text-white">"Run it for me"</b> buttons below — they fill everything in <i>and</i> run it in one click. Every program also has a short ReadMe right above its Run button.</p>
          : <p className="text-sm text-white/60 mt-1 max-w-3xl">This is the interface to the <b className="text-white">actual system</b>. Every Execute button hits <span className="mono text-cyan-300">POST /api/aura/execute</span> on the server, runs real code / DB queries / file operations inside <span className="mono text-cyan-300">aura-workspace/</span>, writes an audit log, and returns a full terminal trace. Buttons in Agents, Tasks, Models, Memory, Training, Unity & Security all land here pre-filled.</p>}
      </div>
      <span className="flex items-center gap-2">
        <span className="flex bg-white/[0.05] border border-white/15 rounded-full p-1 text-xs font-black">
          <button onClick={()=>setFriendlyPersist(true)} className={`px-3 py-1.5 rounded-full ${friendly?"bg-cyan-400 text-black":"text-white/60"}`}>Beginner (friendly)</button>
          <button onClick={()=>setFriendlyPersist(false)} className={`px-3 py-1.5 rounded-full ${!friendly?"bg-cyan-400 text-black":"text-white/60"}`}>Expert</button>
        </span>
        <button onClick={loadSys} className="flex items-center gap-2 bg-white/[0.05] border border-white/15 px-3 py-2 rounded-full text-xs font-bold"><RefreshCw className="w-3.5 h-3.5"/> Refresh</button>
      </span>
    </div>

    {/* FIRST-RUN GUIDE */}
    {friendly && (()=>{
      const done = new Set(history.map((h:any)=>h.type));
      const steps = [
        { type:"system_ping", label:"1. Check AURA is working", payload:{type:"system_ping",title:"System ping"} },
        { type:"run_tests", label:"2. Check everything still works", payload:{type:"run_tests",title:"NebulaForge Core test suite"} },
        { type:"run_code", label:"3. Try your own code safely", payload:{type:"run_code",title:"Sandbox code run",code:CATALOG.find(c=>c.id==="run_code")!.defaults.code} },
        { type:"unity_generate", label:"4. Make a Unity script", payload:{type:"unity_generate",title:"Generate Boss AI script",agentName:"Unity",prompt:"BossAdaptiveAI that learns player patterns and adapts in phase 2"} },
      ];
      const doneCount = steps.filter(s=>done.has(s.type)).length;
      const nextStep = steps.find(s=>!done.has(s.type));
      return <div className="mt-4 bg-emerald-400 text-black rounded-3xl p-4 shadow-[0_10px_30px_rgba(52,211,153,0.25)]">
        <div className="flex flex-wrap items-center gap-3">
          <Lightbulb className="w-6 h-6 shrink-0"/>
          <div className="flex-1 min-w-[220px]"><b className="block text-[15px]">First time? Do these 4 little runs — about a minute total.</b><span className="text-[12.5px] text-black/70">Each one proves a different part of AURA really works. Tick them off in any session; your progress is remembered from your past runs.</span></div>
          <span className="bg-black text-white text-xs font-black px-2.5 py-1 rounded-full">{doneCount}/4 done</span>
        </div>
        <div className="h-2 bg-black/15 rounded-full mt-3 overflow-hidden"><div className="h-full bg-black rounded-full transition-all" style={{width:`${doneCount*25}%`}}/></div>
        <div className="flex flex-wrap gap-2 mt-3">
          {steps.map(s=> done.has(s.type)
            ? <span key={s.type} className="flex items-center gap-1.5 bg-black/10 border border-black/20 text-[12px] font-bold px-3 py-2 rounded-full"><CheckCircle2 className="w-4 h-4"/> {s.label} — done</span>
            : <button key={s.type} onClick={()=>runNow(s.payload)} disabled={running} className={`flex items-center gap-1.5 text-[12px] font-black px-3 py-2 rounded-full disabled:opacity-50 ${nextStep?.type===s.type?"bg-black text-white":"bg-white/70"}`}><MousePointerClick className="w-4 h-4"/> {s.label}{nextStep?.type===s.type?" — Run it for me":""}</button>)}
          {onOpenDocs && <button onClick={onOpenDocs} className="bg-white/70 text-[12px] font-bold px-3 py-2 rounded-full">Prefer reading first? Open the Guide</button>}
        </div>
        {doneCount===4 && <p className="text-[12.5px] font-bold mt-2.5">You did all four — you now know how to run, test, create and stay safe in AURA. Try any program below, or ask a helper to do a job from Agent Network.</p>}
      </div>;
    })()}

    {/* REAL SYSTEM INTERFACE */}
    <div className="grid lg:grid-cols-3 gap-3 mt-4">
      <div className="holo-panel holo-border rounded-3xl p-4">
        <div className="flex items-center gap-2 font-black text-xs tracking-widest"><Server className="w-4 h-4 text-cyan-300"/> {friendly ? "IS AURA SWITCHED ON? (REAL COMPUTER FACTS)" : "LIVE SYSTEM INTERFACE"}</div>
        {sys ? <div className="mt-3 space-y-1.5 text-[12px]">
          <div className="flex justify-between"><span className="text-white/50">Server</span><b>{sys.system.platform} • Node {sys.system.node}</b></div>
          <div className="flex justify-between"><span className="text-white/50">CPU</span><b>{sys.system.cpuCount} cores</b></div>
          <div className="flex justify-between"><span className="text-white/50">RAM (process)</span><b>{sys.system.processMemMb} MB</b></div>
          <div className="flex justify-between"><span className="text-white/50">{friendly?"How AURA saves things":"Database"}</span><b className={sys.database.ok?"text-emerald-400":"text-amber-300"}>{sys.database.ok?`DATABASE • ${sys.database.latencyMs}ms`:"LOCAL FILE MODE"}</b></div>
          {!sys.database.ok && <div className="text-[11px] bg-amber-400/10 border border-amber-400/25 rounded-xl p-2 text-amber-100/90">PostgreSQL isn't running on this computer — <b>that's OK, AURA still works fully.</b> Everything is saved to <span className="mono">aura-workspace/.aura-data.json</span>. Want database mode later? Start PostgreSQL or Docker Desktop, then restart AURA — startup.bat tries to do this for you and will tell you exactly which step it reached.</div>}
          <div className="flex justify-between"><span className="text-white/50">Uptime</span><b>{sys.system.uptimeSec}s</b></div>
          <div className="text-[11px] text-white/50 break-all pt-1">Workspace (real path):<br/><span className="mono text-cyan-200">{sys.system.workspace}</span></div>
          <div className="text-[11px] bg-black/30 border border-white/[0.07] rounded-xl p-2">{sys.env.hasOpenAI||sys.env.hasAnthropic||sys.env.hasGemini ? "Live model API key detected — model tests use the live path." : "No model API keys in .env — model tests run the local router simulator (real timing/logging). Add OPENAI_API_KEY / ANTHROPIC_API_KEY / GEMINI_API_KEY and the same button goes live."}</div>
        </div> : <p className="text-xs text-white/50 mt-3">Contacting server… press EXECUTE → System Ping if this stays empty.</p>}
        <button onClick={()=>{pickOp("system_ping"); setTimeout(()=>execute({type:"system_ping",title:"System ping"}),50);}} className="mt-3 w-full bg-cyan-400 text-black font-black text-xs py-2.5 rounded-full flex items-center justify-center gap-2"><Play className="w-3.5 h-3.5"/> {friendly ? "Check now — is AURA working?" : "PING REAL SYSTEM NOW"}</button>
      </div>

      {/* WORKSPACE EXPLORER */}
      <div className="holo-panel holo-border rounded-3xl p-4 lg:col-span-2">
        <div className="flex flex-wrap items-center gap-2"><span className="flex items-center gap-2 font-black text-xs tracking-widest"><FolderOpen className="w-4 h-4 text-cyan-300"/> {friendly ? "YOUR SAFE FOLDER — FILES AURA IS ALLOWED TO TOUCH" : "APPROVED WORKSPACE — REAL FILES ON SERVER"}</span><span className="text-[11px] text-white/45 ml-auto">{files.length} files/folders • click a file to read or edit it — changes are real</span></div>
        <div className="grid md:grid-cols-2 gap-3 mt-3">
          <div className="bg-black/30 border border-white/[0.07] rounded-2xl p-2 max-h-[220px] overflow-y-auto">
            {files.map((f:any)=> f.isDir
              ? <div key={f.path} className="px-2 py-1.5 text-[12px] font-black text-cyan-200">{f.path}/</div>
              : <button key={f.path} onClick={()=>readFile(f.path)} className={`w-full text-left px-2 py-1.5 rounded-lg text-[12px] flex justify-between gap-2 ${selectedFile===f.path?"bg-cyan-400/15 text-cyan-100":"hover:bg-white/[0.04] text-white/75"}`}><span className="truncate">{f.path}</span><span className="mono text-[10px] text-white/40 shrink-0">{f.size}b</span></button>)}
            {!files.length && <p className="text-xs text-white/45 p-2">No files yet — run System Ping (it creates the workspace) or create a file →</p>}
          </div>
          <div>
            <div className="flex items-center justify-between gap-2"><span className="text-[11px] font-bold mono truncate">{selectedFile}</span><span className="flex gap-1.5 shrink-0">
              <button onClick={async()=>{ await fetch("/api/aura/execute",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"workspace_write",title:`Save ${selectedFile}`,filePath:selectedFile,content:fileContent})}); onNotify?.(`Saved real file: ${selectedFile}`); loadSys(); }} className="flex items-center gap-1 bg-cyan-400 text-black text-[11px] font-black px-2.5 py-1.5 rounded-full"><Save className="w-3 h-3"/> Save (real write)</button>
              <button onClick={async()=>{ if(selectedFile==="README.md") return; await fetch("/api/aura/execute",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"workspace_delete",title:`Delete ${selectedFile}`,filePath:selectedFile})}); onNotify?.(`Deleted ${selectedFile}`); loadSys(); readFile("README.md"); }} className="flex items-center gap-1 bg-white/[0.06] border border-white/15 text-[11px] font-bold px-2.5 py-1.5 rounded-full"><Trash2 className="w-3 h-3"/> Delete</button>
            </span></div>
            <textarea value={fileContent} onChange={e=>setFileContent(e.target.value)} spellCheck={false} className="w-full h-[128px] mt-2 bg-black/40 border border-white/10 focus:border-cyan-400/50 outline-none rounded-2xl p-3 text-[11px] mono leading-relaxed"/>
            <div className="flex gap-2 mt-2">
              <input value={newFile} onChange={e=>setNewFile(e.target.value)} className="flex-1 bg-white/[0.05] border border-white/10 rounded-full px-3 text-[11px] mono outline-none min-w-0"/>
              <button onClick={async()=>{ await fetch("/api/aura/execute",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"workspace_create",title:`Create ${newFile}`,filePath:newFile,content:fileContent||"// Created from AURA Execution Lab\n"})}); onNotify?.(`Created real file: ${newFile}`); loadSys(); readFile(newFile); }} className="flex items-center gap-1 bg-emerald-400 text-black text-[11px] font-black px-3 py-2 rounded-full shrink-0"><Plus className="w-3 h-3"/> Create file</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    {/* OPERATION CATALOG */}
    <div className="mt-4">
      <div className="font-black text-xs tracking-widest text-cyan-300">{friendly ? "STEP 1 — PICK SOMETHING TO TRY (OR PRESS ITS GREEN BUTTON TO RUN IT STRAIGHT AWAY)" : "1 — CHOOSE A PROGRAM / OPERATION TO EXECUTE"}</div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 mt-2">
        {CATALOG.map(c=>{ const p = PLAIN[c.id]; const selected = op===c.id; return (
          <div key={c.id} onClick={()=>pickOp(c.id)} className={`cursor-pointer text-left rounded-3xl p-3.5 border transition ${selected?"bg-cyan-400 text-black border-cyan-400 shadow-[0_0_24px_rgba(0,229,255,0.35)]":"holo-panel holo-border hover:border-cyan-400/40"}`}>
            <span className="flex items-center justify-between"><c.icon className={`w-5 h-5 ${selected?"text-black":"text-cyan-300"}`}/><span className={`text-[9px] font-black tracking-widest px-1.5 py-0.5 rounded-full ${selected?"bg-black/15":"bg-white/[0.06] text-white/50"}`}>{c.group.toUpperCase()}</span></span>
            <span className="block font-black text-[13px] mt-2 leading-tight">{friendly && p ? p.name : c.label}</span>
            {friendly && p && <span className={`block text-[10px] font-mono mt-0.5 ${selected?"text-black/50":"text-white/35"}`}>{c.label}</span>}
            <span className={`block text-[11px] mt-1 leading-snug ${selected?"text-black/70":"text-white/55"}`}>{friendly && p ? p.plain : c.desc}</span>
            {friendly && p && <span className="flex flex-wrap gap-1 mt-2">
              <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${selected?"bg-black text-white":"bg-emerald-400/15 text-emerald-300"}`}>{p.level.toUpperCase()}</span>
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${selected?"bg-black/15":"bg-white/[0.06] text-white/50"}`}>{p.time}</span>
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${selected?"bg-black/15":"bg-white/[0.06] text-white/50"}`}>Safe to try</span>
            </span>}
            {friendly && <button onClick={(e)=>{e.stopPropagation(); runNow({ type:c.id, title:(c.defaults as any).title||c.label, prompt:(c.defaults as any).prompt, agentName:(c.defaults as any).agentName, modelName:(c.defaults as any).modelName, code:(c.defaults as any).code, filePath:(c.defaults as any).filePath });}} disabled={running} className={`mt-2.5 w-full text-[11px] font-black py-2 rounded-full flex items-center justify-center gap-1.5 disabled:opacity-50 ${selected?"bg-black text-white":"bg-emerald-400 text-black"}`}><MousePointerClick className="w-3.5 h-3.5"/> Run it for me</button>}
          </div>
        );})}
      </div>
    </div>

    {/* README FOR SELECTED PROGRAM */}
    {(()=>{ const doc = PROGRAM_DOCS.find(d=>d.id===op) || PROGRAM_DOCS[0]; return (
    <div className="mt-4 bg-[#071826] border border-cyan-400/30 rounded-3xl overflow-hidden">
      <button onClick={()=>setShowDoc(!showDoc)} className="w-full flex items-center gap-2.5 px-4 py-3 text-left">
        <BookOpen className="w-5 h-5 text-cyan-300 shrink-0"/>
        <span className="flex-1 min-w-0"><b className="block text-sm">ReadMe — {doc.label}</b><span className="text-[11px] text-white/55">What it does, its inputs, outputs, safety, example & troubleshooting. Read before your first run.</span></span>
        {onOpenDocs && <span onClick={(e)=>{e.stopPropagation(); onOpenDocs();}} className="bg-white/[0.07] border border-white/15 text-[11px] font-bold px-2.5 py-1.5 rounded-full shrink-0">Full Usage Guide →</span>}
        <ChevronDown className={`w-4 h-4 shrink-0 transition ${showDoc?"rotate-180":""}`}/>
      </button>
      {showDoc && <div className="px-4 pb-4 grid md:grid-cols-2 gap-3 text-[12px] leading-relaxed">
        <div className="space-y-2.5">
          <div><b className="text-cyan-300 text-[10px] tracking-widest">PURPOSE</b><p className="text-white/70 mt-0.5">{doc.purpose}</p></div>
          <div><b className="text-cyan-300 text-[10px] tracking-widest">WHEN TO USE IT</b><p className="text-white/70 mt-0.5">{doc.whenToUse}</p></div>
          <div><b className="text-cyan-300 text-[10px] tracking-widest">INPUTS</b>{doc.inputs.map(i=><p key={i.name} className="text-white/70 mt-1"><b className="text-white">{i.name}</b> {i.required?<span className="text-red-300 text-[9px] font-black">REQUIRED</span>:<span className="text-white/35 text-[9px] font-bold">OPTIONAL</span>} — {i.description} <span className="mono text-cyan-200">e.g. {i.example}</span></p>)}</div>
          <div className="bg-amber-400/[0.06] border border-amber-400/25 rounded-xl px-3 py-2"><b className="text-amber-300 text-[10px] tracking-widest">SAFETY</b><p className="text-white/70 mt-0.5">{doc.safety}</p></div>
        </div>
        <div className="space-y-2.5">
          <div><b className="text-cyan-300 text-[10px] tracking-widest">HOW IT EXECUTES</b><ol className="list-decimal pl-4 text-white/70 mt-0.5 space-y-0.5">{doc.steps.map(s=><li key={s}>{s}</li>)}</ol></div>
          <div><b className="text-cyan-300 text-[10px] tracking-widest">YOU WILL GET</b><ul className="list-disc pl-4 text-white/70 mt-0.5 space-y-0.5">{doc.outputs.map(o=><li key={o}>{o}</li>)}</ul><p className="text-white/50 mt-1">Artifacts: {doc.artifacts.join(" · ")}</p></div>
          <div className="bg-cyan-400/[0.07] border border-cyan-400/25 rounded-xl px-3 py-2"><b className="text-cyan-300 text-[10px] tracking-widest">REAL vs SIMULATED</b><p className="text-white/70 mt-0.5">{doc.realVsSimulated}</p></div>
          <div className="bg-emerald-400/[0.06] border border-emerald-400/25 rounded-xl px-3 py-2"><b className="text-emerald-300 text-[10px] tracking-widest">EXAMPLE — EXPECTED RESULT</b><p className="text-white/70 mt-0.5">{doc.example.expected}</p><span className="flex flex-wrap gap-1.5 mt-2"><button onClick={()=>runNow({type:doc.id,title:doc.example.title,prompt:doc.example.prompt,agentName:doc.example.agentName,modelName:doc.example.modelName,code:doc.example.code,filePath:doc.example.filePath})} disabled={running} className="bg-emerald-400 text-black text-[11px] font-black px-3 py-1.5 rounded-full disabled:opacity-50">Run this example now (one click)</button><button onClick={()=>{ setTitle(doc.example.title); if(doc.example.prompt) setPrompt(doc.example.prompt); if(doc.example.agentName) setAgentName(doc.example.agentName); if(doc.example.modelName) setModelName(doc.example.modelName); if(doc.example.code) setCode(doc.example.code); if(doc.example.filePath) setFilePath(doc.example.filePath); onNotify?.(`Example loaded for ${doc.label} — now press the big Run button`); }} className="bg-white/[0.07] border border-white/15 text-[11px] font-bold px-3 py-1.5 rounded-full">Just fill it in for me</button></span></div>
          <div><b className="text-cyan-300 text-[10px] tracking-widest">TROUBLESHOOTING</b>{doc.troubleshooting.map(t=><p key={t.problem} className="text-white/70 mt-1"><b className="text-white">{t.problem}:</b> {t.fix}</p>)}</div>
        </div>
      </div>}
    </div>); })()}

    {/* CONFIGURE + EXECUTE */}
    <div className="grid lg:grid-cols-5 gap-4 mt-4">
      <div className="lg:col-span-2 holo-panel holo-border rounded-3xl p-4">
        <div className="font-black text-xs tracking-widest text-cyan-300">{friendly ? "STEP 2 — CHECK THE WORDS BELOW (ALREADY FILLED IN FOR YOU), THEN STEP 3" : "2 — CONFIGURE"}</div>
        <label className="block text-[11px] font-bold text-white/60 mt-3">{friendly ? "Give this run a name (anything you like)" : "Operation title / task"}</label>
        <input value={title} onChange={e=>setTitle(e.target.value)} className="w-full mt-1 bg-white/[0.05] border border-white/10 focus:border-cyan-400/50 outline-none rounded-xl px-3 py-2.5 text-sm"/>
        {friendly && <button onClick={()=>setShowAdvanced(!showAdvanced)} className="mt-3 flex items-center gap-2 text-[11px] font-bold bg-white/[0.05] border border-white/12 px-3 py-2 rounded-full"><SlidersHorizontal className="w-3.5 h-3.5 text-cyan-300"/> {showAdvanced?"Hide":"Show"} advanced choices <span className="text-white/45 font-medium">(helper, AI brain, file path — the defaults are fine)</span></button>}
        {(!friendly || showAdvanced) && <>
        <div className="grid grid-cols-2 gap-2 mt-3">
          <div><label className="text-[11px] font-bold text-white/60">{friendly?"Which helper does it?":"Agent"}</label><select value={agentName} onChange={e=>setAgentName(e.target.value)} className="w-full mt-1 bg-[#0B1B2A] border border-white/15 rounded-xl px-2 py-2.5 text-sm">{["Architect","Programmer","Tester","Research","Memory","Trainer","Unity","Security","Project Mgr","Avatar"].map(a=><option key={a}>{a}</option>)}</select></div>
          <div><label className="text-[11px] font-bold text-white/60">{friendly?"Which AI brain?":"Model (router)"}</label><select value={modelName} onChange={e=>setModelName(e.target.value)} className="w-full mt-1 bg-[#0B1B2A] border border-white/15 rounded-xl px-2 py-2.5 text-sm">{["DeepSeek V3","Claude 4 Opus","Gemini 2.5 Pro","GPT-5 Codex","Llama 4 70B","Qwen 3 Coder","Mistral Large"].map(a=><option key={a}>{a}</option>)}</select></div>
        </div>
        <label className="block text-[11px] font-bold text-white/60 mt-3">{friendly?"File or path (only needed for the safety & file programs)":"Path / target (security & file ops)"}</label>
        <input value={filePath} onChange={e=>setFilePath(e.target.value)} className="w-full mt-1 bg-white/[0.05] border border-white/10 outline-none rounded-xl px-3 py-2.5 text-sm mono"/>
        </>}
        <label className="block text-[11px] font-bold text-white/60 mt-3">{friendly?"What do you want to ask, search for, or teach? (already filled in — change it if you like)":"Prompt / instruction / ingest text"}</label>
        <textarea value={prompt} onChange={e=>setPrompt(e.target.value)} rows={3} className="w-full mt-1 bg-white/[0.05] border border-white/10 focus:border-cyan-400/50 outline-none rounded-xl px-3 py-2.5 text-sm leading-relaxed"/>
        {(op==="run_code") && <>
          <label className="block text-[11px] font-bold text-white/60 mt-3">JavaScript to execute on server (VM sandbox)</label>
          <textarea value={code} onChange={e=>setCode(e.target.value)} rows={9} spellCheck={false} className="w-full mt-1 bg-black/40 border border-cyan-400/25 outline-none rounded-xl px-3 py-2.5 text-[12px] mono leading-relaxed"/>
        </>}
        <div className="font-black text-xs tracking-widest text-cyan-300 mt-4">{friendly ? "STEP 3 — PRESS THE BIG BUTTON" : "3 — EXECUTE"}</div>
        <div className="flex gap-2 mt-2">
          <button disabled={running} onClick={()=>execute()} className="flex-1 bg-cyan-400 disabled:opacity-40 text-black font-black text-sm py-3.5 rounded-full flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(0,229,255,0.4)]"><Play className="w-4 h-4"/> {running?(friendly?"Working on it…":"EXECUTING…"):(friendly?"Run it now":"EXECUTE OPERATION")}</button>
          <button onClick={()=>{clearInterval(timer.current); setRunning(false); setVisibleLogs(v=>[...v,{t:"",level:"warn",msg:"■ Stopped by user (server call already completed — see history)"}]);}} className="px-4 rounded-full bg-white/[0.06] border border-white/15 font-bold text-xs flex items-center gap-1.5"><Square className="w-3.5 h-3.5"/> Stop</button>
          <button onClick={()=>{setVisibleLogs([]); setResult(null);}} className="px-4 rounded-full bg-white/[0.06] border border-white/15 font-bold text-xs flex items-center gap-1.5"><RotateCcw className="w-3.5 h-3.5"/> Clear</button>
        </div>
        <p className="text-[11px] text-white/45 mt-2.5 leading-relaxed">{friendly ? <>You can't break anything here: code plays in a sealed play area (no files, no internet, stops itself after 2 seconds), and file actions are locked to AURA's safe folder. If something is refused, AURA will say so and write it in the safety log.</> : <>Safety: code runs in a Node VM with no fs/network and a 2s timeout. File ops are jailed to <span className="mono">aura-workspace/</span> — try <span className="mono">../secret</span> in Security Check and watch it block + audit-log.</>}</p>
      </div>

      {/* TERMINAL */}
      <div className="lg:col-span-3 bg-black rounded-3xl border border-cyan-400/25 overflow-hidden flex flex-col min-h-[520px]">
        <div className="flex items-center gap-2 px-4 py-3 bg-white/[0.04] border-b border-white/[0.08]">
          <Terminal className="w-4 h-4 text-cyan-300"/><span className="font-black text-xs tracking-widest">{friendly ? "WATCH IT HAPPEN — STEP-BY-STEP PROOF" : "LIVE TERMINAL — SERVER OUTPUT"}</span>
          <span className={`ml-auto text-[10px] font-black px-2 py-1 rounded-full ${statusBadge}`}>{running?"RUNNING":result?result.status?.toUpperCase():"READY"}</span>
          {result && <span className="text-[11px] mono text-white/50 flex items-center gap-1"><Clock className="w-3 h-3"/>{result.durationMs}ms</span>}
          <button onClick={()=>navigator.clipboard?.writeText(visibleLogs.map(l=>`${l.t} ${l.msg}`).join("\n"))} className="text-white/50 hover:text-white"><Copy className="w-3.5 h-3.5"/></button>
        </div>
        <div className="flex-1 p-4 mono text-[12px] leading-[1.7] overflow-y-auto max-h-[420px]">
          {visibleLogs.length===0 && (friendly
            ? <div className="text-white/50 mono">Nothing has run yet in this visit — this black box is where you'll watch AURA work, step by step.<br/><br/>Easiest first click: the green <span className="text-emerald-300 font-bold">"Run it for me"</span> button on any program above (try <button className="underline text-cyan-300" onClick={()=>runNow({type:"system_ping",title:"System ping"})}>Check AURA is working</button>).<br/>Or pick a program, check the words, and press <span className="text-cyan-300 font-bold">Run it now</span>.</div>
            : <div className="text-white/40">aura@execution-lab:~$ <span className="text-cyan-300">Choose an operation on the left, then press EXECUTE OPERATION.</span><br/>Every run is a real POST to /api/aura/execute — results, files and DB rows are real.<br/>Quick start: <button className="underline text-cyan-300" onClick={()=>{pickOp("run_tests");}}>Run Test Suite</button> • <button className="underline text-cyan-300" onClick={()=>{pickOp("run_code");}}>Run Code Sandbox</button> • <button className="underline text-cyan-300" onClick={()=>{pickOp("unity_generate");}}>Generate Unity C#</button></div>)}
          {visibleLogs.map((l,i)=><div key={i} className={l.level==="error"?"text-red-400":l.level==="pass"?"text-emerald-400":l.level==="warn"?"text-amber-300":"text-cyan-100/85"}><span className="text-white/35">{l.t} </span>{l.msg}</div>)}
          {running && <div className="text-cyan-300 animate-pulse">▊ executing on server…</div>}
        </div>
        {result && <div className="border-t border-white/10 bg-white/[0.03] p-4">
          {friendly && (()=>{ const ex = explainResult(result); return <div className={`rounded-2xl p-3.5 mb-3 border ${result.status==="passed"?"bg-emerald-400/[0.08] border-emerald-400/30":result.status==="blocked"?"bg-amber-400/[0.08] border-amber-400/30":"bg-red-400/[0.08] border-red-400/30"}`}>
            <div className="font-black text-sm">{ex.headline}</div>
            <p className="text-[12px] text-white/65 mt-1 leading-relaxed">{ex.meaning}</p>
            {!!ex.next.length && <><div className="text-[10px] font-black tracking-widest text-cyan-300 mt-2.5">GOOD NEXT STEPS</div><ul className="list-disc pl-4 text-[12px] text-white/70 mt-1 space-y-0.5">{ex.next.map(n=><li key={n}>{n}</li>)}</ul></>}
          </div>; })()}
          <div className="flex items-center gap-2 text-xs font-black">{result.status==="passed"?<CheckCircle2 className="w-4 h-4 text-emerald-400"/>:result.status==="blocked"?<AlertTriangle className="w-4 h-4 text-amber-400"/>:<XCircle className="w-4 h-4 text-red-400"/>} {friendly ? (result.status==="passed"?"Finished — full details":"Finished — full details") : `RESULT — ${result.status?.toUpperCase()}`} {result.execution?.id?`• Run #${result.execution.id} saved forever (see Your past runs below)`:""}</div>
          <pre className="whitespace-pre-wrap text-[12px] leading-relaxed bg-black/40 border border-white/[0.08] rounded-2xl p-3 mt-2 max-h-[220px] overflow-y-auto">{result.output||result.error}</pre>
          {!!result.artifacts?.length && <div className="flex flex-wrap gap-1.5 mt-2">{result.artifacts.map((a:string)=><button key={a} onClick={()=>readFile(a)} className="text-[11px] mono bg-cyan-400/10 border border-cyan-400/30 text-cyan-200 px-2 py-1 rounded-full">artifact: {a} — open</button>)}</div>}
        </div>}
      </div>
    </div>

    {/* HISTORY */}
    <div className="holo-panel holo-border rounded-3xl p-4 mt-4">
      <div className="flex justify-between items-center"><h3 className="font-black text-xs tracking-widest">{friendly ? "YOUR PAST RUNS — CLICK ONE TO SEE IT AGAIN" : "EXECUTION HISTORY — FROM POSTGRES (PROOF IT RAN)"}</h3><span className="text-[11px] text-white/45">{history.length} recent runs • also in Security → Audit Log</span></div>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-2 mt-3">
        {history.slice(0,9).map((h:any)=>(
          <button key={h.id} onClick={()=>{ setResult({status:h.status,durationMs:h.durationMs,output:h.output,artifacts:h.artifacts,execution:h}); setVisibleLogs(h.logs||[]); setOp(h.type); setTitle(h.title); window.scrollTo({top:0,behavior:"smooth"}); }} className="text-left bg-white/[0.03] hover:bg-cyan-400/10 border border-white/[0.07] rounded-2xl p-3">
            <span className="flex justify-between gap-2"><b className="text-[12px] truncate">{h.title}</b><span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full h-fit shrink-0 ${h.status==="passed"?"bg-emerald-400/15 text-emerald-300":h.status==="blocked"?"bg-amber-400/15 text-amber-300":"bg-red-400/15 text-red-300"}`}>{h.status?.toUpperCase()}</span></span>
            <span className="block text-[10px] mono text-white/45 mt-1">#{h.id} • {h.type} • {h.actor} • {h.durationMs}ms • {h.createdAt?new Date(h.createdAt).toLocaleString():""}</span>
          </button>
        ))}
        {!history.length && <p className="text-xs text-white/45">No executions yet — your first Execute will appear here permanently.</p>}
      </div>
    </div>
  </div>
  );
}
