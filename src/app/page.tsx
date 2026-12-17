"use client";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Activity, Bot, Brain, ChevronRight, CircleCheck, Clock, Cpu, Database, FileCode2, Fingerprint, Gamepad2, HardDrive, Layers, Lock, Mic, Network, Play, Pause, Search, Send, Shield, ShieldCheck, Sparkles, Terminal, TestTube, UserCheck, Volume2, Waves, Workflow, Zap, BookOpen, FolderLock, Eye, GitBranch, Settings, Radio, HeartPulse } from "lucide-react";
import ExecutionLab, { type ExecPrefill } from "@/components/ExecutionLab";
import Docs from "@/components/Docs";

type Agent={id:number;name:string;role:string;status:string;model:string;tasksCompleted:number;successRate:number;load:number;description:string};
type Model={id:number;name:string;provider:string;category:string;latencyMs:number;costPer1k:number;status:string;isLocal:boolean;strength:number};
type Memory={id:number;type:string;title:string;content:string;importance:number;storageKb:number};
type Task={id:number;title:string;agentName:string;status:string;progress:number;priority:string};
type Proposal={id:number;title:string;description:string;category:string;risk:string;gain:string;status:string};

const FALLBACK_AGENTS:Agent[]=[
 {id:1,name:"Architect",role:"System Design",status:"thinking",model:"Claude 4 Opus",tasksCompleted:1842,successRate:98.4,load:72,description:"Designs systems, generates architecture, reviews project structure"},
 {id:2,name:"Programmer",role:"Code Generation",status:"active",model:"DeepSeek V3",tasksCompleted:9214,successRate:96.2,load:88,description:"Generates, refactors code and creates modules"},
 {id:3,name:"Tester",role:"Validation",status:"active",model:"GPT-5 Codex",tasksCompleted:6103,successRate:99.1,load:44,description:"Unit, integration testing and validation"},
 {id:4,name:"Research",role:"Discovery",status:"idle",model:"Gemini 2.5 Pro",tasksCompleted:3401,successRate:97.8,load:21,description:"Gathers info, searches repos, analyzes docs"},
 {id:5,name:"Memory",role:"Recall & Compression",status:"active",model:"Llama 4 Local",tasksCompleted:15209,successRate:99.6,load:63,description:"Memory management, retrieval optimization, compression"},
 {id:6,name:"Trainer",role:"Self-Improvement",status:"thinking",model:"Claude 4 Opus",tasksCompleted:892,successRate:94.3,load:57,description:"Improvement analysis, proposals, benchmarking"},
 {id:7,name:"Unity",role:"Unity Engine",status:"active",model:"DeepSeek V3",tasksCompleted:4210,successRate:95.7,load:79,description:"Scene management, asset & tool creation"},
 {id:8,name:"Security",role:"Guardian",status:"active",model:"Qwen 3 Local",tasksCompleted:8841,successRate:99.9,load:31,description:"Permission validation, sandboxing, approval"},
 {id:9,name:"Project Mgr",role:"Orchestration",status:"active",model:"GPT-5",tasksCompleted:2983,successRate:98.9,load:66,description:"Task decomposition and agent coordination"},
 {id:10,name:"Avatar",role:"Presence",status:"active",model:"Llama 4 Local",tasksCompleted:12044,successRate:99.2,load:38,description:"Character behavior, emotion, engagement"},
];
const FALLBACK_TASKS:Task[]=[
 {id:1,title:"Refactor InventorySystem.cs — extract CraftingService",agentName:"Programmer",status:"running",progress:68,priority:"high"},
 {id:2,title:"Generate unit tests for SaveManager (12 cases)",agentName:"Tester",status:"running",progress:42,priority:"high"},
 {id:3,title:"Design Boss AI State Machine architecture",agentName:"Architect",status:"thinking",progress:23,priority:"medium"},
 {id:4,title:"Build holographic shop UI in Scene: Hub",agentName:"Unity",status:"running",progress:81,priority:"medium"},
 {id:5,title:"Benchmark DeepSeek vs Qwen on repo tasks",agentName:"Trainer",status:"running",progress:55,priority:"medium"},
];
const FALLBACK_PROPS:Proposal[]=[
 {id:1,title:"Rewrite Programmer prompt with your C# style guide",description:"Trainer analyzed 312 reviews. New prompt reduces corrections by est. 31%. Non-security module.",category:"Prompts",risk:"low",gain:"+31% accuracy",status:"pending"},
 {id:2,title:"Add vector cache layer (Qdrant) for Semantic Memory",description:"Would cut retrieval latency 184ms → 38ms. Requires new local service, sandboxed.",category:"Memory",risk:"medium",gain:"-79% latency",status:"pending"},
 {id:3,title:"Auto-route simple refactors to local Qwen 3 (offline)",description:"Saves $42/mo, keeps privacy. Fallback to DeepSeek if confidence <0.82",category:"Routing",risk:"low",gain:"-$42/mo • Offline",status:"pending"},
 {id:4,title:"Modify Security Agent approval thresholds",description:"BLOCKED: Core security change requires explicit authorization phrase. AURA will not auto-deploy.",category:"Security Core",risk:"high",gain:"Requires Auth",status:"pending"},
];
const MEM_TYPES=[
 {k:"working",label:"Working",desc:"Live context • 8K tokens",color:"#00E5FF",count:"12 items",size:"24 KB"},
 {k:"episodic",label:"Episodic",desc:"Life & sessions, time-stamped",color:"#00FFD1",count:"4,821 episodes",size:"1.2 GB"},
 {k:"semantic",label:"Semantic",desc:"Facts, docs, code knowledge",color:"#FFC24B",count:"28,409 facts",size:"4.8 GB"},
 {k:"procedural",label:"Procedural",desc:"How you like things done",color:"#FF6B9D",count:"312 procedures",size:"84 MB"},
 {k:"project",label:"Project",desc:"NebulaForge + 6 projects",color:"#7CFF6B",count:"7 projects",size:"2.1 GB"},
 {k:"agent",label:"Agent",desc:"Per-agent learned skills",color:"#B78CFF",count:"10 agents",size:"640 MB"},
];
const INITIAL_CHAT=[
 {from:"aura",text:"Welcome back. I finished the Inventory refactor draft while you were away — Tester is running 12 new cases. NebulaForge is at 81% to milestone. What shall we build today?",agent:"Project Mgr • GPT-5",time:"09:41"},
 {from:"user",text:"AURA, optimize the Hub scene draw calls and remember how I like it done.",agent:"",time:"09:42"},
 {from:"aura",text:"Remembered: SRP Batcher first, then GPU Instancing, atlas last — saved to Procedural Memory (importance 91). Unity Agent is profiling Hub now. DeepSeek V3 routed for C#, Llama Local kept conversation private offline.",agent:"Unity + Memory • DeepSeek V3",time:"09:42"},
];

export default function Home(){
 const [view,setView]=useState("command");
 const [agents,setAgents]=useState<Agent[]>(FALLBACK_AGENTS);
 const [tasks,setTasks]=useState<Task[]>(FALLBACK_TASKS);
 const [props,setProps]=useState<Proposal[]>(FALLBACK_PROPS);
 const [models,setModels]=useState<Model[]>([]);
 const [memories,setMemories]=useState<Memory[]>([]);
 const [logs,setLogs]=useState<any[]>([]);
 const [knowledge,setKnowledge]=useState<any[]>([]);
 const [rules,setRules]=useState<any[]>([]);
 const [chat,setChat]=useState(INITIAL_CHAT);
 const [input,setInput]=useState("");
 const [thinking,setThinking]=useState(false);
 const [listening,setListening]=useState(false);
 const [avatarMood,setAvatarMood]=useState("Focused • Helpful");
 const [selectedAgent,setSelectedAgent]=useState<Agent>(FALLBACK_AGENTS[1]);
 const [memFilter,setMemFilter]=useState("all");
 const [memQuery,setMemQuery]=useState("");
 const [offline,setOffline]=useState(false);
 const [execPrefill,setExecPrefill]=useState<ExecPrefill>(null);
 const [notif,setNotif]=useState("NEW: Execution Lab is live — every program can now be RUN & TESTED against the real system (second tab, left)");

 function openExecute(p: NonNullable<ExecPrefill>){
   setExecPrefill({...p, _k: Date.now()} as any);
   setView("execute");
   setNotif(`Loaded into Execution Lab: ${p.title||p.type} — press EXECUTE OPERATION to run it on the server`);
 }

 async function load(){
   try{ const r=await fetch("/api/aura/state"); if(!r.ok) return; const d=await r.json(); if(d.mode==="local-file") setNotif("Local File Mode: PostgreSQL isn't running, so AURA is saving everything to aura-workspace/.aura-data.json — all features still work. Start PostgreSQL/Docker and restart for database mode."); if(d.agents?.length){setAgents(d.agents); setSelectedAgent(d.agents[1]);} if(d.tasks?.length) setTasks(d.tasks); if(d.proposals?.length) setProps(d.proposals); if(d.models) setModels(d.models); if(d.memories) setMemories(d.memories); if(d.logs) setLogs(d.logs); if(d.knowledge) setKnowledge(d.knowledge); if(d.rules) setRules(d.rules);}catch{}
 }
 useEffect(()=>{load();},[]);
 useEffect(()=>{ if(!listening) return; const t=setTimeout(()=>{setListening(false); setInput("Build a boss AI that learns the player's patterns and adapts in phase 2");},2200); return ()=>clearTimeout(t);},[listening]);

 const filteredMem = useMemo(()=> memories.filter(m=> (memFilter==="all"||m.type===memFilter) && (m.title.toLowerCase().includes(memQuery.toLowerCase())||m.content.toLowerCase().includes(memQuery.toLowerCase())) ),[memories,memFilter,memQuery]);

 async function act(body:any){ try{ await fetch("/api/aura/action",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); load(); }catch{} }

 function routeFor(text:string){
   const t=text.toLowerCase();
   if(t.includes("unity")||t.includes("scene")||t.includes("boss")||t.includes("game")) return {agent:"Unity",model: offline?"Qwen 3 Coder (Local)":"DeepSeek V3",agentObj:agents.find(a=>a.name==="Unity")||agents[6]};
   if(t.includes("test")||t.includes("bug")) return {agent:"Tester",model:"GPT-5 Codex",agentObj:agents.find(a=>a.name==="Tester")||agents[2]};
   if(t.includes("design")||t.includes("architect")||t.includes("system")) return {agent:"Architect",model:"Claude 4 Opus",agentObj:agents.find(a=>a.name==="Architect")||agents[0]};
   if(t.includes("research")||t.includes("search")||t.includes("doc")) return {agent:"Research",model:"Gemini 2.5 Pro",agentObj:agents.find(a=>a.name==="Research")||agents[3]};
   if(t.includes("remember")||t.includes("memory")||t.includes("learn")) return {agent:"Memory",model:"Llama 4 Local",agentObj:agents.find(a=>a.name==="Memory")||agents[4]};
   return {agent:"Programmer",model: offline?"Qwen 3 Coder (Local)":"DeepSeek V3",agentObj:agents.find(a=>a.name==="Programmer")||agents[1]};
 }

 function send(p?:string){
   const text=(p||input).trim(); if(!text||thinking) return;
   const route=routeFor(text);
   setChat(c=>[...c,{from:"user",text,agent:"",time:"Now"}]); setInput(""); setThinking(true); setAvatarMood("Thinking • Reasoning chain active");
   if(route.agentObj) setSelectedAgent(route.agentObj);
   setTimeout(()=>{
     const reply = route.agent==="Unity"
       ? `Done — I decomposed that into 4 Unity tasks. ${route.agent} Agent (${route.model}) will generate the C# state machine, wire Animator parameters, and Tester will validate phase transitions. Saved your intent to Project Memory and created a timeline you can approve step-by-step.`
       : route.agent==="Memory"
       ? `Stored permanently. I linked it to your Procedural Memory and raised importance to 92 so I won't forget. Compressed 14 related episodes into one semantic fact to keep recall at 38ms.`
       : `On it. Routed to ${route.agent} Agent via ${route.model} ${offline?"(offline, private)":""} • Fallback armed. I created a tracked task, will run tests before showing you code, and nothing outside /Workspace/NebulaForge will be touched without your approval.`;
     setChat(c=>[...c,{from:"aura",text:reply,agent:`${route.agent} • ${route.model}`,time:"Now"}]);
     setThinking(false); setAvatarMood(route.agent==="Unity"?"Excited • Creating":"Talking • Confident");
     act({type:"createTask",title:text.slice(0,90),agentName:route.agent,prompt:text});
     act({type:"chatMemory",prompt:text});
     setTasks(prev=>[{id:Date.now(),title:text.slice(0,90),agentName:route.agent,status:"running",progress:8,priority:"high"},...prev].slice(0,7));
     setNotif(`New task routed to ${route.agent} • ${route.model} • Memory saved`);
     setTimeout(()=>setAvatarMood("Focused • Helpful"),3500);
   },1400);
 }

 const NavBtn=({id,icon:Icon,label,badge}:{id:string;icon:any;label:string;badge?:string})=>(
   <button onClick={()=>setView(id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition ${view===id?"bg-cyan-400 text-black shadow-[0_0_20px_rgba(0,229,255,0.35)]":"text-cyan-100/70 hover:bg-white/5 hover:text-white"}`}>
     <Icon className="w-4 h-4 shrink-0"/><span className="flex-1 text-left">{label}</span>{badge && <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${view===id?"bg-black/20 text-black":"bg-cyan-400/15 text-cyan-300"}`}>{badge}</span>}
   </button>
 );

 return (
 <div className="min-h-screen bg-[#03090F] text-white overflow-x-hidden">
  {/* HEADER */}
  <header className="sticky top-0 z-40 bg-[#03090F]/95 backdrop-blur border-b border-cyan-400/20">
   <div className="flex items-center gap-3 px-4 lg:px-6 h-[62px]">
     <div className="flex items-center gap-3">
       <div className="w-9 h-9 rounded-xl bg-cyan-400 flex items-center justify-center shadow-[0_0_24px_rgba(0,229,255,0.6)]"><Sparkles className="w-5 h-5 text-black"/></div>
       <div><div className="font-black tracking-[0.22em] text-[17px] leading-none">AURA</div><div className="text-[9px] tracking-[0.18em] text-cyan-300/80 font-semibold mt-0.5">AUTONOMOUS UNIFIED RECURSIVE ASSISTANT</div></div>
       <span className="hidden md:flex ml-2 items-center gap-1.5 text-[11px] bg-emerald-400/10 border border-emerald-400/30 text-emerald-300 px-2 py-1 rounded-full font-bold"><span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-blink"/> ONLINE • v3.2</span>
     </div>
     <div className="flex-1 hidden lg:flex justify-center"><div className="flex items-center gap-2 bg-white/[0.04] border border-white/10 rounded-full px-3 py-1.5 text-xs text-cyan-100/80 max-w-xl w-full"><Search className="w-3.5 h-3.5 text-cyan-300"/><input value={memQuery} onChange={e=>{setMemQuery(e.target.value); if(view!=="memory") setView("memory");}} placeholder="Search all memory, code, projects, knowledge…  (38ms recall)" className="bg-transparent outline-none flex-1 placeholder:text-cyan-100/40"/><kbd className="text-[10px] bg-white/10 px-1.5 rounded">⌘K</kbd></div></div>
     <div className="ml-auto flex items-center gap-2">
        <button onClick={()=>setOffline(!offline)} className={`hidden sm:flex items-center gap-2 text-xs font-bold px-3 py-2 rounded-full border ${offline?"bg-amber-400 text-black border-amber-400":"border-white/15 text-white/80 hover:border-cyan-400/40"}`}><Radio className="w-3.5 h-3.5"/>{offline?"OFFLINE • LOCAL ONLY":"CLOUD + LOCAL"}</button>
        <button onClick={()=>setView("docs")} className="flex items-center gap-2 text-xs font-black bg-cyan-400 text-black px-3 py-2 rounded-full shadow-[0_0_16px_rgba(0,229,255,0.35)]"><BookOpen className="w-4 h-4"/> ReadMe / Guide</button>
        <button onClick={()=>setView("security")} className="hidden sm:flex items-center gap-2 text-xs font-bold bg-white/[0.04] border border-white/10 px-3 py-2 rounded-full"><ShieldCheck className="w-4 h-4 text-emerald-400"/> Sandbox ON</button>
       <div className="w-8 h-8 rounded-full bg-cyan-400/20 border border-cyan-400/40 flex items-center justify-center font-black text-cyan-300 text-xs">YOU</div>
     </div>
   </div>
   <div className="bg-cyan-400 text-black text-[12px] font-semibold px-4 py-1.5 flex items-center gap-2"><Zap className="w-3.5 h-3.5"/><span className="truncate">{notif}</span><span className="ml-auto hidden md:block mono text-[11px]">WORKSPACE: /Projects/NebulaForge • PERMISSION: APPROVED ZONE</span></div>
  </header>

  <div className="flex">
   {/* SIDEBAR */}
   <aside className="hidden md:flex flex-col w-[228px] shrink-0 border-r border-white/[0.07] bg-[#05111D] min-h-[calc(100vh-94px)] sticky top-[94px] p-3 gap-1">
     <div className="text-[10px] tracking-[0.2em] text-cyan-300/60 font-bold px-2 py-2">AI OPERATING SYSTEM</div>
       <NavBtn id="command" icon={Network} label="Command Center"/>
       <NavBtn id="execute" icon={Terminal} label="Execution Lab — RUN" badge="LIVE"/>
       <NavBtn id="docs" icon={BookOpen} label="ReadMe & Usage Guide" badge="DOCS"/>
      <NavBtn id="agents" icon={Bot} label="Agent Network" badge="10"/>
     <NavBtn id="memory" icon={Brain} label="Memory Core" badge="8.9GB"/>
     <NavBtn id="models" icon={Layers} label="Model Router" badge="7"/>
     <NavBtn id="training" icon={Workflow} label="Self-Improvement" badge={String(props.filter(p=>p.status==="pending").length)}/>
     <NavBtn id="knowledge" icon={BookOpen} label="Knowledge + Unity" badge="6"/>
     <NavBtn id="security" icon={Shield} label="Security & Audit"/>
      <div className="mt-3 p-3 rounded-2xl bg-emerald-400 text-black">
        <div className="text-[11px] font-black tracking-widest">NEW HERE? START IN 1 MINUTE</div>
        <ol className="text-[11.5px] font-medium mt-1.5 space-y-1 list-decimal pl-4 leading-snug"><li>Open <b>Execution Lab — RUN</b></li><li>Press a green <b>Run it for me</b> button</li><li>Watch it work, then read "what just happened"</li></ol>
        <span className="flex gap-1.5 mt-2.5"><button onClick={()=>setView("execute")} className="flex-1 bg-black text-white text-[11px] font-black py-1.5 rounded-full">Start now</button><button onClick={()=>setView("docs")} className="flex-1 bg-white/70 text-[11px] font-bold py-1.5 rounded-full">Read the Guide</button></span>
        <p className="text-[10.5px] text-black/60 mt-2 leading-snug">Starting the app itself: double-click <b>startup.bat</b> in the AURA folder (Windows) and choose [1].</p>
      </div>
      <div className="mt-4 p-3 rounded-2xl holo-border holo-panel">
        <div className="flex justify-between text-[11px] font-bold"><span>LEARNING VELOCITY</span><span className="text-cyan-300">+18.4%</span></div>
       <div className="h-2 bg-white/10 rounded-full mt-2 overflow-hidden"><div className="h-full bg-cyan-400 rounded-full" style={{width:"78%"}}/></div>
       <p className="text-[11px] text-white/60 mt-2 leading-relaxed">312 corrections learned<br/>Recall latency <b className="text-white">38ms</b> • Cost today <b className="text-white">$1.84</b></p>
     </div>
     <div className="mt-auto p-3 rounded-2xl bg-black/30 border border-white/[0.07]">
       <div className="flex items-center gap-2 text-xs font-bold"><HeartPulse className="w-4 h-4 text-emerald-400"/> SYSTEM VITALS</div>
       <div className="grid grid-cols-2 gap-2 mt-3 text-center"><div className="bg-white/[0.04] rounded-xl py-2"><div className="text-[15px] font-black">42%</div><div className="text-[9px] tracking-widest text-white/50">CPU</div></div><div className="bg-white/[0.04] rounded-xl py-2"><div className="text-[15px] font-black">6.2G</div><div className="text-[9px] tracking-widest text-white/50">RAM</div></div><div className="bg-white/[0.04] rounded-xl py-2"><div className="text-[15px] font-black">38ms</div><div className="text-[9px] tracking-widest text-white/50">RECALL</div></div><div className="bg-white/[0.04] rounded-xl py-2"><div className="text-[15px] font-black text-emerald-400">99.9%</div><div className="text-[9px] tracking-widest text-white/50">UPTIME</div></div></div>
     </div>
   </aside>

   {/* MAIN */}
   <main className="flex-1 min-w-0 p-3 lg:p-5 grid-bg">
     {/* Mobile nav */}
       <div className="md:hidden flex gap-2 overflow-x-auto pb-3">{[["command","Command"],["execute","▶ Execution Lab"],["docs","ReadMe / Guide"],["agents","Agents"],["memory","Memory"],["models","Models"],["training","Training"],["knowledge","Unity"],["security","Security"]].map(([v,l])=><button key={v} onClick={()=>setView(v)} className={`px-3 py-2 rounded-full text-xs font-bold whitespace-nowrap ${view===v?"bg-cyan-400 text-black":"bg-white/5 border border-white/10"}`}>{l}</button>)}</div>
       {view!=="execute" && view!=="docs" && <span className="flex gap-2 mb-4"><button onClick={()=>setView("execute")} className="flex-1 bg-cyan-400 text-black rounded-2xl px-4 py-3 flex items-center gap-3 text-left shadow-[0_0_24px_rgba(0,229,255,0.35)]"><Terminal className="w-5 h-5 shrink-0"/><span className="flex-1"><b className="block text-sm">Want to actually RUN / TEST a program? Open the Execution Lab →</b><span className="text-[12px] text-black/70">Real server terminal, code sandbox, test suite, Unity file generation, workspace explorer — not just dashboards.</span></span><Play className="w-5 h-5 shrink-0"/></button><button onClick={()=>setView("docs")} className="bg-white/[0.06] border border-cyan-400/30 text-cyan-100 rounded-2xl px-4 py-3 flex items-center gap-2.5 text-left"><BookOpen className="w-5 h-5 text-cyan-300 shrink-0"/><span><b className="block text-sm">ReadMe & Usage Guide</b><span className="text-[12px] text-white/55">How every program works, with examples & expected results.</span></span></button></span>}

       {view==="execute" && <ExecutionLab prefill={execPrefill} onNotify={setNotif} onOpenDocs={()=>setView("docs")} />}
       {view==="docs" && <Docs onExecute={openExecute} />}

      {view==="command" && (
       <div className="grid grid-cols-12 gap-4">
        {/* Left agents mini */}
        <section className="col-span-12 lg:col-span-3 space-y-3">
          <div className="holo-panel holo-border rounded-3xl p-4">
            <div className="flex justify-between items-center"><h3 className="font-black tracking-widest text-xs">AGENT NETWORK</h3><span className="text-[11px] text-emerald-400 font-bold">{agents.filter(a=>a.status!=="paused").length}/10 ACTIVE</span></div>
            <div className="mt-3 space-y-1.5">{agents.map(a=>(
              <button key={a.id} onClick={()=>setSelectedAgent(a)} className={`w-full flex items-center gap-2.5 p-2 rounded-xl text-left transition ${selectedAgent.id===a.id?"bg-cyan-400/15 border border-cyan-400/40":"hover:bg-white/[0.04] border border-transparent"}`}>
                <span className={`w-2 h-2 rounded-full shrink-0 ${a.status==="active"?"bg-emerald-400":a.status==="thinking"?"bg-amber-400 animate-blink":a.status==="paused"?"bg-red-400":"bg-slate-500"}`}/>
                <span className="flex-1 min-w-0"><span className="block text-[13px] font-bold truncate">{a.name} Agent</span><span className="block text-[10px] text-white/50 truncate">{a.model} • {a.role}</span></span>
                <span className="text-[11px] mono text-cyan-300">{a.load}%</span>
              </button>))}
            </div>
          </div>
          <div className="holo-panel holo-border rounded-3xl p-4">
            <h3 className="font-black tracking-widest text-xs">MEMORY VISUALIZER</h3>
            <div className="mt-3 space-y-2.5">{MEM_TYPES.map(m=>(
              <div key={m.k}><div className="flex justify-between text-[11px]"><span className="font-bold">{m.label}</span><span className="text-white/50">{m.size}</span></div><div className="h-1.5 bg-white/10 rounded-full mt-1 overflow-hidden"><div className="h-full rounded-full" style={{width:`${55+ (m.label.length*6)%40}%`,background:m.color}}/></div></div>
            ))}</div>
            <p className="text-[11px] text-white/55 mt-3">Hybrid: SQLite + Vector (Qdrant) + Graph (Neo4j local). Auto-compression ON • Aging decay 0.02/day for low-importance.</p>
          </div>
        </section>

        {/* Center avatar + chat */}
        <section className="col-span-12 lg:col-span-6 space-y-4">
          <div className="relative holo-panel holo-border rounded-[28px] overflow-hidden">
            <div className="absolute top-3 left-3 z-20 flex gap-2"><span className="bg-black/60 backdrop-blur border border-cyan-400/30 text-cyan-300 text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1"><Eye className="w-3 h-3"/> EYE TRACKING ON</span><span className="bg-black/60 backdrop-blur border border-white/15 text-[10px] font-bold px-2 py-1 rounded-full">{avatarMood}</span></div>
            <div className="absolute top-3 right-3 z-20 bg-black/60 backdrop-blur border border-white/15 text-[10px] font-bold px-2 py-1 rounded-full mono">FPS 60 • LIP-SYNC • PARTICLES</div>
            <div className="relative h-[340px] sm:h-[380px] bg-[#020A12] flex items-end justify-center overflow-hidden">
              <div className="absolute inset-0 opacity-[0.14]" style={{backgroundImage:"radial-gradient(circle at 1px 1px, rgba(0,229,255,0.6) 1px, transparent 0)",backgroundSize:"20px 20px"}}/>
              <div className="absolute w-[420px] h-[420px] rounded-full border border-cyan-400/20 animate-pulse-ring top-6"/>
              <div className="absolute w-[300px] h-[300px] rounded-full border border-dashed border-cyan-400/30 animate-spin-slow top-16"/>
              <div className="relative animate-floaty w-[240px] sm:w-[280px] h-[320px] sm:h-[360px]">
                <Image src="/images/aura-avatar.jpg" alt="AURA holographic avatar" fill className="object-cover object-top rounded-t-[140px] opacity-95" priority />
                <div className="absolute inset-0 rounded-t-[140px] border-t border-x border-cyan-400/50 shadow-[0_0_60px_rgba(0,229,255,0.35)]"/>
              </div>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[260px] h-[18px] rounded-[100%] bg-cyan-400/20 blur-md"/>
              {/* voice wave */}
              <div className="absolute bottom-4 left-4 flex items-end gap-[3px] h-8">{[14,22,10,26,18,30,12,24,16,28,11,20].map((h,i)=><span key={i} className={`w-[3px] rounded bg-cyan-300 ${listening||thinking?"wave-bar":""}`} style={{height:h,animationDelay:`${i*80}ms`,opacity:listening?1:0.55}}/>)}</div>
              <div className="absolute bottom-4 right-4 text-right"><div className="text-[10px] tracking-[0.2em] text-cyan-300 font-bold">AURA PRESENCE</div><div className="text-xs text-white/70">{thinking?"Reasoning… generating thought chain":listening?"Listening… speak naturally, interrupt anytime":"Idle • Observing workspace"}</div></div>
            </div>
            {/* Thought viz */}
            <div className="border-t border-cyan-400/15 bg-black/25 px-4 py-3">
              <div className="flex items-center gap-2 text-[10px] tracking-[0.18em] font-black text-cyan-300"><Brain className="w-3.5 h-3.5"/> AI THOUGHT VISUALIZATION <span className="ml-auto text-white/40 tracking-normal font-medium normal-case">Transparent reasoning • You can audit every step</span></div>
              <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[11px]">{["Perceive: Hub scene + your style prefs","Recall: Procedural #42 (SRP Batcher first)","Plan: 4 tasks → Unity + Tester","Route: DeepSeek V3 (Coding) • Fallback Qwen","Act: Sandbox write only","Verify: Tests + your approval"].map((s,i)=><span key={i} className="flex items-center gap-1.5"><span className={`px-2 py-1 rounded-full border ${thinking&&i<3?"bg-cyan-400 text-black font-bold border-cyan-400":"bg-white/[0.04] border-white/10 text-white/75"}`}>{s}</span>{i<5 && <ChevronRight className="w-3 h-3 text-white/30"/>}</span>)}</div>
            </div>
          </div>

          {/* Chat */}
          <div className="holo-panel holo-border rounded-3xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.07] flex justify-between items-center"><span className="font-black text-xs tracking-widest">CONTINUOUS CONVERSATION</span><span className="text-[11px] text-white/50">Female voice • Emotion detection • Speaker adapted to You</span></div>
            <div className="max-h-[280px] overflow-y-auto p-4 space-y-3">
              {chat.map((m,i)=>(
                <div key={i} className={`flex ${m.from==="user"?"justify-end":"justify-start"}`}><div className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${m.from==="user"?"bg-cyan-400 text-black font-medium rounded-br-md":"bg-white/[0.06] border border-white/[0.08] rounded-bl-md"}`}>{m.from==="aura" && <div className="text-[10px] font-black tracking-wider text-cyan-300 mb-1">AURA • {m.agent}</div>}{m.text}<div className={`text-[10px] mt-1 ${m.from==="user"?"text-black/60":"text-white/40"}`}>{m.time}</div></div></div>
              ))}
              {thinking && <div className="flex gap-2 items-center text-cyan-300 text-xs font-bold"><span className="w-2 h-2 bg-cyan-400 rounded-full animate-blink"/> AURA is thinking — routing, recalling, planning…</div>}
            </div>
            <div className="p-3 border-t border-white/[0.07] bg-black/20">
              <div className="flex gap-2">
                <button onClick={()=>setListening(!listening)} className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 font-bold ${listening?"bg-red-500 text-white shadow-[0_0_20px_rgba(239,68,68,0.6)]":"bg-white/[0.06] border border-white/15 hover:border-cyan-400/50"}`}><Mic className="w-5 h-5"/></button>
                <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder={listening?"Listening… try speaking (simulated in 2s)":"Ask AURA to build, refactor, research, remember… e.g. 'Build a boss AI…'"} className="flex-1 bg-white/[0.05] border border-white/10 focus:border-cyan-400/60 outline-none rounded-full px-4 text-sm placeholder:text-white/35"/>
                <button onClick={()=>send()} className="h-11 px-4 rounded-full bg-cyan-400 text-black font-black text-sm flex items-center gap-2 hover:bg-cyan-300 shadow-[0_0_20px_rgba(0,229,255,0.35)]"><Send className="w-4 h-4"/> Send</button>
              </div>
              <div className="flex gap-2 mt-2.5 overflow-x-auto pb-1">{["Build a boss AI that learns player patterns","Refactor SaveManager + add tests","Remember: I prefer small PRs with changelog","Optimize Hub scene draw calls","Research Unity DOTS best practices 2026"].map(q=><button key={q} onClick={()=>send(q)} className="whitespace-nowrap text-[11px] bg-white/[0.04] hover:bg-cyan-400/15 border border-white/10 hover:border-cyan-400/30 px-2.5 py-1.5 rounded-full">{q}</button>)}</div>
            </div>
          </div>
        </section>

        {/* Right tasks */}
        <section className="col-span-12 lg:col-span-3 space-y-3">
          <div className="bg-amber-400 text-black rounded-3xl p-4 shadow-[0_10px_30px_rgba(251,191,36,0.25)]">
            <div className="flex gap-2 items-start"><UserCheck className="w-5 h-5 shrink-0 mt-0.5"/><div><div className="font-black text-sm">1 PERMISSION REQUEST</div><p className="text-[12px] leading-snug mt-0.5">Research Agent wants to open <b>github.com</b> outside workspace.</p><div className="flex gap-2 mt-2.5"><button onClick={()=>setNotif("Approved: Research Agent browser access (one-time, logged)")} className="bg-black text-white text-xs font-bold px-3 py-1.5 rounded-full">Approve once</button><button onClick={()=>setNotif("Denied browser request • Logged to audit")} className="bg-white/70 text-xs font-bold px-3 py-1.5 rounded-full">Deny</button></div></div></div>
          </div>
          <div className="holo-panel holo-border rounded-3xl p-4">
            <div className="flex justify-between"><h3 className="font-black tracking-widest text-xs">TASK TIMELINE</h3><button onClick={()=>setView("agents")} className="text-[11px] text-cyan-300 font-bold">View all →</button></div>
            <div className="mt-3 space-y-3">{tasks.slice(0,6).map(t=>(
              <div key={t.id} className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-3"><div className="flex justify-between gap-2"><span className="text-[12px] font-bold leading-snug">{t.title}</span><span className={`text-[9px] font-black px-1.5 py-0.5 rounded h-fit ${t.priority==="high"?"bg-red-400/20 text-red-300":"bg-white/10 text-white/60"}`}>{t.priority.toUpperCase()}</span></div><div className="flex justify-between text-[10px] text-white/50 mt-1.5"><span>{t.agentName} Agent • {t.status}</span><span className="mono text-cyan-300">{t.progress}%</span></div><div className="h-1.5 bg-white/10 rounded-full mt-1 overflow-hidden"><div className="h-full bg-cyan-400 rounded-full transition-all" style={{width:`${t.progress}%`}}/></div><div className="flex gap-1.5 mt-2.5"><button onClick={()=>openExecute({type:"run_task",title:t.title,agentName:t.agentName,taskId:t.id,prompt:t.title})} className="flex-1 bg-cyan-400 text-black text-[11px] font-black py-1.5 rounded-full flex items-center justify-center gap-1"><Play className="w-3 h-3"/> EXECUTE</button><button onClick={()=>openExecute({type:"run_tests",title:`Test: ${t.title}`,agentName:"Tester"})} className="flex-1 bg-white/[0.07] border border-white/15 text-[11px] font-bold py-1.5 rounded-full">Test</button></div></div>
            ))}</div>
          </div>
          <div className="holo-panel holo-border rounded-3xl p-4">
            <h3 className="font-black tracking-widest text-xs">SELECTED AGENT</h3>
            <div className="mt-2 text-lg font-black">{selectedAgent.name} Agent</div><div className="text-xs text-cyan-300 font-bold">{selectedAgent.role} • {selectedAgent.model}</div>
            <p className="text-[12px] text-white/65 mt-2 leading-relaxed">{selectedAgent.description}</p>
            <div className="grid grid-cols-3 gap-2 mt-3 text-center text-[11px]"><div className="bg-white/[0.04] rounded-xl py-2"><b className="block text-sm">{selectedAgent.tasksCompleted.toLocaleString()}</b>tasks</div><div className="bg-white/[0.04] rounded-xl py-2"><b className="block text-sm text-emerald-400">{selectedAgent.successRate}%</b>success</div><div className="bg-white/[0.04] rounded-xl py-2"><b className="block text-sm">{selectedAgent.load}%</b>load</div></div>
            <span className="flex gap-2 mt-3"><button onClick={()=>openExecute({type:"test_agent",title:`Test ${selectedAgent.name} Agent`,agentName:selectedAgent.name,modelName:selectedAgent.model})} className="flex-1 py-2 rounded-full bg-cyan-400 text-black text-xs font-black flex items-center justify-center gap-1"><Play className="w-3.5 h-3.5"/> EXECUTE TEST</button><button onClick={()=>act({type:"toggleAgent",id:selectedAgent.id})} className="flex-1 py-2 rounded-full bg-white/[0.06] border border-white/15 text-xs font-bold flex items-center justify-center gap-2">{selectedAgent.status==="paused"?<><Play className="w-3.5 h-3.5"/> Resume</>:<><Pause className="w-3.5 h-3.5"/> Pause</>}</button></span>
          </div>
        </section>
      </div>
     )}

     {view==="agents" && (
      <div>
        <div className="flex flex-wrap justify-between gap-3 items-end"><div><h2 className="text-2xl font-black">Multi-Agent System</h2><p className="text-sm text-white/60">10 independent specialists, coordinated by Project Manager. Hot-swappable models, no vendor lock-in.</p></div><span className="bg-emerald-400/10 border border-emerald-400/30 text-emerald-300 text-xs font-bold px-3 py-1.5 rounded-full">ORCHESTRATOR: ACTIVE • HEARTBEAT 200ms</span></div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 mt-4">{agents.map(a=>(
          <div key={a.id} className="holo-panel holo-border rounded-3xl p-5">
            <div className="flex justify-between"><div className="w-11 h-11 rounded-2xl bg-cyan-400/15 border border-cyan-400/30 flex items-center justify-center"><Bot className="w-5 h-5 text-cyan-300"/></div><span className={`text-[10px] font-black px-2 py-1 rounded-full h-fit ${a.status==="active"?"bg-emerald-400/15 text-emerald-300":a.status==="thinking"?"bg-amber-400/15 text-amber-300":"bg-white/10 text-white/60"}`}>{a.status.toUpperCase()}</span></div>
            <h3 className="font-black text-lg mt-3">{a.name} Agent</h3><div className="text-xs text-cyan-300 font-bold">{a.role} • {a.model}</div>
            <p className="text-[13px] text-white/65 mt-2 leading-relaxed min-h-[40px]">{a.description}</p>
            <div className="flex justify-between text-[11px] mono mt-3"><span>{a.tasksCompleted.toLocaleString()} tasks</span><span className="text-emerald-400">{a.successRate}% success</span><span>load {a.load}%</span></div>
            <div className="h-1.5 bg-white/10 rounded-full mt-1.5 overflow-hidden"><div className="h-full bg-cyan-400" style={{width:`${a.load}%`}}/></div>
            <div className="flex gap-2 mt-4"><button onClick={()=>openExecute({type:"test_agent",title:`Test ${a.name} Agent`,agentName:a.name,modelName:a.model,prompt:`Capability test for ${a.name}: ${a.description}`})} className="flex-1 bg-cyan-400 text-black text-xs font-black py-2 rounded-full flex items-center justify-center gap-1"><Play className="w-3.5 h-3.5"/> RUN TEST</button><button onClick={()=>openExecute({type:"run_task",title:`Execute task with ${a.name} Agent`,agentName:a.name,modelName:a.model})} className="flex-1 bg-white/[0.07] border border-cyan-400/30 text-xs font-bold py-2 rounded-full">Execute Task</button><button onClick={()=>act({type:"toggleAgent",id:a.id})} className="px-3 py-2 rounded-full bg-white/[0.06] border border-white/15 text-xs font-bold">{a.status==="paused"?"Resume":"Pause"}</button></div>
          </div>))}
        </div>
      </div>
     )}

     {view==="memory" && (
      <div>
        <div className="flex flex-wrap justify-between gap-3"><div><h2 className="text-2xl font-black">Memory Core — Hybrid Long-Term Brain</h2><p className="text-sm text-white/60 mt-1">SQLite (structured) + Vector DB (semantic recall) + Graph DB (relationships). Encrypted at rest, importance-scored, auto-compressed & aged.</p></div><span className="flex gap-2 h-fit"><button onClick={()=>openExecute({type:"memory_search",title:"Test memory retrieval",prompt:memQuery||"Unity"})} className="bg-cyan-400 text-black text-xs font-black px-3 py-2 rounded-full flex items-center gap-1"><Play className="w-3.5 h-3.5"/> TEST RETRIEVAL (REAL DB)</button><button onClick={()=>openExecute({type:"ingest_text",title:"Ingest new knowledge"})} className="bg-white/[0.06] border border-white/15 text-xs font-bold px-3 py-2 rounded-full">Ingest Text →</button></span></div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">{MEM_TYPES.map(m=>(
          <button key={m.k} onClick={()=>setMemFilter(m.k)} className={`text-left holo-panel rounded-3xl p-4 border ${memFilter===m.k?"border-cyan-400 shadow-[0_0_20px_rgba(0,229,255,0.25)]":"border-white/[0.08]"}`}><div className="w-2.5 h-2.5 rounded-full" style={{background:m.color}}/><div className="font-black mt-2">{m.label} Memory</div><div className="text-xs text-white/55">{m.desc}</div><div className="flex justify-between text-[11px] mono mt-2"><span>{m.count}</span><span>{m.size}</span></div></button>
        ))}</div>
        <div className="flex flex-wrap gap-2 mt-4"><button onClick={()=>setMemFilter("all")} className={`px-3 py-1.5 rounded-full text-xs font-bold ${memFilter==="all"?"bg-cyan-400 text-black":"bg-white/5 border border-white/10"}`}>All Memories</button>{MEM_TYPES.map(m=><button key={m.k} onClick={()=>setMemFilter(m.k)} className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize ${memFilter===m.k?"bg-cyan-400 text-black":"bg-white/5 border border-white/10"}`}>{m.label}</button>)}<span className="ml-auto text-xs text-white/50 self-center">{filteredMem.length} results • 38ms vector recall</span></div>
        <div className="grid md:grid-cols-2 gap-3 mt-3">{(filteredMem.length?filteredMem:memories).map(m=>(
          <div key={m.id} className="holo-panel holo-border rounded-2xl p-4"><div className="flex justify-between"><span className="text-[10px] font-black tracking-widest text-cyan-300 uppercase">{m.type} • Importance {m.importance}</span><span className="text-[10px] mono text-white/40">{m.storageKb} KB</span></div><div className="font-bold text-[14px] mt-1.5">{m.title}</div><p className="text-[12px] text-white/65 mt-1 leading-relaxed">{m.content}</p><div className="h-1 bg-white/10 rounded-full mt-2 overflow-hidden"><div className="h-full bg-cyan-400" style={{width:`${m.importance}%`}}/></div><button onClick={()=>openExecute({type:"memory_search",title:`Recall: ${m.title}`,prompt:m.title.split(" ").slice(0,3).join(" ")})} className="mt-2.5 text-[11px] font-bold bg-white/[0.06] border border-white/15 px-2.5 py-1.5 rounded-full">Test recall of this →</button></div>
        ))}</div>
        {!memories.length && <div className="grid md:grid-cols-2 gap-3 mt-3">{FALLBACK_PROPS.map((_,i)=><div key={i} className="holo-panel holo-border rounded-2xl p-4 text-sm text-white/70">Seeding memory from database… If this persists, run drizzle push. UI remains fully explorable with live chat.</div>)}</div>}
      </div>
     )}

     {view==="models" && (
      <div>
        <h2 className="text-2xl font-black">Model Abstraction Layer — No Vendor Lock-In</h2><p className="text-sm text-white/60 mt-1">Hot-swap any model. Capability-based routing with fallback. Works fully offline with Ollama / LM Studio.</p>
        <div className="grid lg:grid-cols-5 gap-4 mt-4">
          <div className="lg:col-span-3 holo-panel holo-border rounded-3xl p-4 overflow-x-auto"><div className="flex justify-between items-center"><h3 className="font-black text-xs tracking-widest">CONNECTED MODELS (7)</h3><button onClick={()=>openExecute({type:"benchmark",title:"Benchmark all models"})} className="bg-cyan-400 text-black text-[11px] font-black px-2.5 py-1.5 rounded-full">BENCHMARK ALL →</button></div><table className="w-full text-left text-[12px] mt-3 min-w-[560px]"><thead className="text-white/40"><tr><th className="py-2">Model</th><th>Best for</th><th>Latency</th><th>Cost/1k</th><th>Status</th><th>Execute</th></tr></thead><tbody>{(models.length?models:[
            {id:1,name:"DeepSeek V3",provider:"DeepSeek",category:"coding",latencyMs:380,costPer1k:0.0014,status:"online",isLocal:false,strength:97},
            {id:2,name:"Claude 4 Opus",provider:"Anthropic",category:"reasoning",latencyMs:920,costPer1k:0.015,status:"online",isLocal:false,strength:99},
            {id:3,name:"Gemini 2.5 Pro",provider:"Google",category:"research",latencyMs:640,costPer1k:0.0035,status:"online",isLocal:false,strength:96},
            {id:4,name:"GPT-5 Codex",provider:"OpenAI",category:"coding",latencyMs:510,costPer1k:0.008,status:"online",isLocal:false,strength:98},
            {id:5,name:"Llama 4 70B",provider:"Ollama Local",category:"conversation",latencyMs:120,costPer1k:0,status:"online",isLocal:true,strength:89},
            {id:6,name:"Qwen 3 Coder",provider:"LM Studio",category:"coding",latencyMs:180,costPer1k:0,status:"online",isLocal:true,strength:92},
          ]).map(m=><tr key={m.id} className="border-t border-white/[0.06]"><td className="py-2.5 font-bold">{m.name}<span className="block text-[10px] text-white/45 font-normal">{m.provider} {m.isLocal?"• LOCAL / PRIVATE":""}</span></td><td className="capitalize">{m.category} • {m.strength}/100</td><td className="mono">{m.latencyMs}ms</td><td className="mono">{m.costPer1k===0?"FREE":`$${m.costPer1k}`}</td><td><span className="bg-emerald-400/15 text-emerald-300 text-[10px] font-black px-2 py-0.5 rounded-full">{m.status.toUpperCase()}</span></td><td><button onClick={()=>openExecute({type:"test_model",title:`Test ${m.name}`,modelName:m.name,prompt:"Write a C# coroutine that fades a hologram in over 1 second"})} className="bg-cyan-400 text-black text-[11px] font-black px-2.5 py-1.5 rounded-full whitespace-nowrap">▶ TEST MODEL</button></td></tr>)}</tbody></table></div>
          <div className="lg:col-span-2 holo-panel holo-border rounded-3xl p-4"><h3 className="font-black text-xs tracking-widest">ROUTING RULES — YOU CONTROL THIS</h3><div className="space-y-2 mt-3">{(rules.length?rules:[
            {id:1,taskType:"Coding",modelName:"DeepSeek V3",fallback:"GPT-5 Codex"},{id:2,taskType:"Reasoning",modelName:"Claude 4 Opus",fallback:"Mistral Large"},{id:3,taskType:"Research",modelName:"Gemini 2.5 Pro",fallback:"GPT-5"},{id:4,taskType:"Conversation",modelName:"Llama 4 Local",fallback:"Qwen 3"},{id:5,taskType:"Unity C#",modelName:"DeepSeek V3",fallback:"Qwen 3 Coder"},
          ]).map((r:any)=><div key={r.id} className="bg-white/[0.03] border border-white/[0.07] rounded-2xl p-3 flex justify-between items-center gap-2"><div><div className="text-[11px] text-white/50 font-bold">{r.taskType}</div><div className="text-[13px] font-bold">{r.modelName}</div><div className="text-[10px] text-white/45">Fallback: {r.fallback}</div></div><select className="bg-[#0B1B2A] border border-white/15 rounded-lg text-[11px] px-2 py-1.5 max-w-[130px]" defaultValue={r.modelName} onChange={e=>setNotif(`Routing updated: ${r.taskType} → ${e.target.value} (hot-swapped, no restart)`)}><option>DeepSeek V3</option><option>Claude 4 Opus</option><option>Gemini 2.5 Pro</option><option>GPT-5 Codex</option><option>Llama 4 70B (Local)</option><option>Qwen 3 Coder</option></select></div>)}</div><p className="text-[11px] text-white/55 mt-3">If a model goes down, AURA auto-fails over and logs it. Replace any provider in seconds — agents don’t care, they use capabilities, not vendors.</p></div>
        </div>
      </div>
     )}

     {view==="training" && (
      <div>
        <h2 className="text-2xl font-black">Self-Improvement — Propose, Never Auto-Deploy</h2><p className="text-sm text-white/60 mt-1">AURA may analyze, benchmark and propose. It may <b className="text-white">never</b> deploy, or touch core security, without your explicit approval + backup + rollback plan.</p>
        <div className="flex flex-wrap items-center gap-1.5 mt-4">{["Observe","Analyze","Train (sandbox)","Validate","Generate Proposal","YOUR APPROVAL","Backup","Deploy","Monitor","Rollback if needed"].map((s,i)=><span key={s} className="flex items-center gap-1.5"><span className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border ${s==="YOUR APPROVAL"?"bg-amber-400 text-black border-amber-400":i<4?"bg-cyan-400/15 border-cyan-400/30 text-cyan-200":"bg-white/[0.04] border-white/10 text-white/70"}`}>{s}</span>{i<9 && <ChevronRight className="w-3 h-3 text-white/30"/>}</span>)}</div>
        <div className="grid lg:grid-cols-2 gap-4 mt-4">
          <div className="space-y-3">{props.map(p=>(
            <div key={p.id} className="holo-panel holo-border rounded-3xl p-4"><div className="flex justify-between gap-2"><span className="text-[10px] font-black tracking-widest text-cyan-300">{p.category.toUpperCase()} • RISK: {p.risk.toUpperCase()}</span><span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${p.status==="approved"?"bg-emerald-400 text-black":p.status==="rejected"?"bg-red-400/20 text-red-300":"bg-amber-400/20 text-amber-300"}`}>{p.status.toUpperCase()}</span></div><h3 className="font-bold mt-1.5">{p.title}</h3><p className="text-[12px] text-white/65 mt-1 leading-relaxed">{p.description}</p><div className="flex flex-wrap justify-between items-center gap-2 mt-3"><span className="text-xs font-black text-emerald-400">{p.gain}</span><span className="flex flex-wrap gap-2"><button onClick={()=>openExecute({type:"proposal_dryrun",title:p.title,agentName:"Trainer",prompt:p.description})} className="bg-amber-400 text-black text-xs font-black px-3 py-1.5 rounded-full">▶ DRY-RUN IN SANDBOX</button>{p.status==="pending" && <><button disabled={p.category==="Security Core"} onClick={()=>{setProps(prev=>prev.map(x=>x.id===p.id?{...x,status:"approved"}:x)); act({type:"proposal",id:p.id,status:"approved"}); setNotif(`Approved & backed up: ${p.title} — deploying to sandbox first`)}} className="bg-cyan-400 disabled:opacity-30 text-black text-xs font-black px-3 py-1.5 rounded-full">Approve + Backup</button><button onClick={()=>{setProps(prev=>prev.map(x=>x.id===p.id?{...x,status:"rejected"}:x)); act({type:"proposal",id:p.id,status:"rejected"})}} className="bg-white/[0.06] border border-white/15 text-xs font-bold px-3 py-1.5 rounded-full">Reject</button></>}</span></div>{p.category==="Security Core" && <p className="text-[11px] text-red-300 mt-2 flex gap-1"><Lock className="w-3.5 h-3.5"/> Locked: requires your authorization phrase in Security tab. AURA cannot approve this itself.</p>}</div>
          ))}</div>
          <div className="space-y-4">
            <div className="holo-panel holo-border rounded-3xl p-4"><h3 className="font-black text-xs tracking-widest">PERFORMANCE BENCHMARKS (7 DAYS)</h3>{[{l:"Code acceptance rate",v:87,c:"#00E5FF"},{l:"Test pass on first run",v:94,c:"#00FFD1"},{l:"Memory recall precision",v:96,c:"#FFC24B"},{l:"Task completion speed",v:78,c:"#7CFF6B"},{l:"User correction rate (lower is better)",v:23,c:"#FF6B9D"}].map(b=><div key={b.l} className="mt-3"><div className="flex justify-between text-[11px]"><span>{b.l}</span><b>{b.v}%</b></div><div className="h-2 bg-white/10 rounded-full mt-1 overflow-hidden"><div className="h-full rounded-full" style={{width:`${b.v}%`,background:b.c}}/></div></div>)}<p className="text-[11px] text-white/55 mt-3">Trainer Agent benchmarks every Sunday 02:00, compares models on <i>your</i> repo tasks, and only proposes winners.</p></div>
            <div className="bg-[#0A1A12] border border-emerald-400/25 rounded-3xl p-4"><div className="flex gap-2 font-black text-sm"><ShieldCheck className="w-5 h-5 text-emerald-400"/> What AURA can / cannot change</div><div className="grid grid-cols-2 gap-3 mt-3 text-[12px]"><div><div className="text-emerald-400 font-bold text-[11px] tracking-widest">MAY MODIFY (with approval)</div><ul className="text-white/70 mt-1 space-y-1 list-disc pl-4"><li>Prompts & configs</li><li>Agent logic (non-security)</li><li>Workflows & routing</li></ul></div><div><div className="text-red-400 font-bold text-[11px] tracking-widest">MAY NEVER AUTO-MODIFY</div><ul className="text-white/70 mt-1 space-y-1 list-disc pl-4"><li>Core security</li><li>Permission system</li><li>Approval system itself</li></ul></div></div></div>
          </div>
        </div>
      </div>
     )}

     {view==="knowledge" && (
      <div>
        <h2 className="text-2xl font-black">Knowledge Ingestion + Unity Studio</h2><p className="text-sm text-white/60 mt-1">Drop anything — AURA chunks, embeds, graphs and makes it searchable in 38ms.</p>
        <div className="flex flex-wrap gap-2 mt-4">{["PDF","TXT","DOCX","XLSX","CSV","Markdown","Websites","GitHub Repos","Source Code","Images","Video","Audio","YouTube","Unity Projects"].map(t=><button key={t} onClick={()=>openExecute({type:"ingest_text",title:`Ingest ${t} from Execution Lab`,prompt:"Paste your text in the Execution Lab prompt box, then Execute — it will be chunked and written to Postgres for real."})} className="px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/10 hover:border-cyan-400/40 text-xs font-bold">{t} — Ingest →</button>)}<button onClick={()=>openExecute({type:"unity_build",title:"NebulaForge build check",agentName:"Unity"})} className="px-3 py-1.5 rounded-full bg-emerald-400 text-black text-xs font-black">▶ RUN UNITY BUILD CHECK</button></div>
        <div className="grid lg:grid-cols-3 gap-4 mt-4">
          <div className="lg:col-span-2 grid sm:grid-cols-2 gap-3">{(knowledge.length?knowledge:[
            {id:1,title:"NebulaForge — Full Unity Project",sourceType:"Unity Project",chunks:12480,sizeMb:842,status:"indexed"},
            {id:2,title:"Unity 6 Documentation (Offline Mirror)",sourceType:"Website",chunks:4821,sizeMb:210,status:"indexed"},
            {id:3,title:"Game Programming Patterns — PDF",sourceType:"PDF",chunks:1840,sizeMb:18.4,status:"indexed"},
            {id:4,title:"Your Codebase History — 3 years Git",sourceType:"GitHub Repo",chunks:9210,sizeMb:340,status:"indexed"},
            {id:5,title:"Boss Brainstorm — Voice Recording",sourceType:"Audio",chunks:214,sizeMb:42,status:"transcribed"},
            {id:6,title:"YouTube: DOTS Performance Deep Dive",sourceType:"YouTube",chunks:680,sizeMb:12,status:"indexed"},
          ]).map((k:any)=><div key={k.id} className="holo-panel holo-border rounded-3xl p-4"><div className="text-[10px] font-black tracking-widest text-cyan-300">{k.sourceType.toUpperCase()} • {k.status.toUpperCase()}</div><div className="font-bold mt-1">{k.title}</div><div className="text-[11px] text-white/55 mono mt-1">{k.chunks.toLocaleString()} chunks • {k.sizeMb} MB • Graph nodes linked</div><span className="flex gap-2 mt-3"><button onClick={()=>openExecute({type:"memory_search",title:`Search knowledge: ${k.title}`,prompt:k.title.split(" ").slice(0,2).join(" ")})} className="text-xs font-black bg-cyan-400 text-black px-3 py-1.5 rounded-full">▶ SEARCH IT (REAL)</button><button onClick={()=>send(`Search my knowledge for: ${k.title}`)} className="text-xs font-bold bg-white/[0.06] border border-white/15 px-3 py-1.5 rounded-full">Ask AURA</button></span></div>)}</div>
          <div className="bg-[#071A12] border border-emerald-400/25 rounded-3xl p-5">
            <div className="flex items-center gap-2 font-black"><Gamepad2 className="w-5 h-5 text-emerald-400"/> UNITY AGENT — LIVE</div>
            <div className="mt-3 space-y-2 text-[12px]"><div className="flex justify-between bg-white/[0.04] rounded-xl px-3 py-2"><span>Project</span><b>NebulaForge (Unity 6.1 LTS)</b></div><div className="flex justify-between bg-white/[0.04] rounded-xl px-3 py-2"><span>Scene</span><b>Hub • 1.2M tris</b></div><div className="flex justify-between bg-white/[0.04] rounded-xl px-3 py-2"><span>Draw calls</span><b className="text-amber-300">342 → target &lt;180</b></div><div className="flex justify-between bg-white/[0.04] rounded-xl px-3 py-2"><span>Build</span><b className="text-emerald-400">Last build PASSED 12m ago</b></div></div>
            <div className="grid grid-cols-2 gap-2 mt-3"><button onClick={()=>openExecute({type:"unity_generate",title:"Generate BossAdaptiveAI.cs",agentName:"Unity",prompt:"Boss that learns player patterns and adapts in phase 2"})} className="bg-emerald-400 text-black text-[11px] font-black py-2 rounded-full">▶ Generate C# (real file)</button><button onClick={()=>openExecute({type:"unity_build",title:"NebulaForge build check",agentName:"Unity"})} className="bg-emerald-400 text-black text-[11px] font-black py-2 rounded-full">▶ Build Check</button><button onClick={()=>openExecute({type:"run_tests",title:"Unity PlayMode-style tests",agentName:"Tester"})} className="bg-white/[0.07] border border-emerald-400/30 text-[11px] font-bold py-2 rounded-full">▶ Run Tests</button><button onClick={()=>openExecute({type:"run_task",title:"Create Scene Object in Hub",agentName:"Unity",prompt:"Create holographic shop object in Hub scene"})} className="bg-white/[0.07] border border-emerald-400/30 text-[11px] font-bold py-2 rounded-full">▶ Scene Task</button></div>
            <p className="text-[11px] text-white/55 mt-3">Unity Agent uses Editor APIs inside sandbox only. Every scene change is versioned — one-click rollback in Security.</p>
          </div>
        </div>
      </div>
     )}

     {view==="security" && (
      <div>
        <h2 className="text-2xl font-black">Security, Permissions & Recovery</h2><p className="text-sm text-white/60 mt-1">Inside your approved workspace AURA is autonomous. Everywhere else, she asks first. Everything is logged, encrypted, versioned.</p>
        <div className="grid md:grid-cols-4 gap-3 mt-4">{[
          {t:"Encrypted Memory",d:"AES-256 at rest, keys in OS keychain",i:Lock},{t:"Encrypted DB + Creds",d:"SQLCipher + vault, never in prompts",i:Database},{t:"Snapshots & Rollback",d:"Before every deploy, auto-backup",i:GitBranch},{t:"Audit Log",d:"Immutable, exportable, 100% actions",i:Fingerprint},
        ].map(x=><div key={x.t} className="holo-panel holo-border rounded-3xl p-4"><x.i className="w-5 h-5 text-cyan-300"/><div className="font-black text-sm mt-2">{x.t}</div><div className="text-[11px] text-white/55 mt-0.5">{x.d}</div><span className="inline-block mt-2 bg-emerald-400/15 text-emerald-300 text-[10px] font-black px-2 py-0.5 rounded-full">ACTIVE</span></div>)}</div>
        <div className="grid lg:grid-cols-2 gap-4 mt-4">
          <div className="holo-panel holo-border rounded-3xl p-4"><div className="flex justify-between items-center"><h3 className="font-black text-xs tracking-widest">FILE SYSTEM AUTONOMY MATRIX</h3><button onClick={()=>openExecute({type:"security_check",title:"Permission check",filePath:"/etc/passwd",agentName:"Security"})} className="bg-red-400 text-black text-[11px] font-black px-2.5 py-1.5 rounded-full">▶ TEST A BLOCKED PATH</button></div><div className="mt-3 space-y-2 text-[12px]">{[
            ["Inside Approved Workspace (/Projects/NebulaForge)","Read • Write • Create • Refactor • Move • Delete • Build • Test","ALLOWED", "emerald"],
            ["Outside Approved Workspace","Any file access","PERMISSION REQUIRED","amber"],
            ["System Applications / OS Settings","Launch or modify","PERMISSION REQUIRED","amber"],
            ["Browser Automation","Open / click / submit","PERMISSION REQUIRED","amber"],
            ["External Actions (email, payments, publish)","Send on your behalf","ALWAYS ASK","red"],
          ].map(r=><div key={r[0]} className="flex justify-between gap-3 bg-white/[0.03] border border-white/[0.06] rounded-2xl p-3"><div><div className="font-bold">{r[0]}</div><div className="text-white/55 text-[11px]">{r[1]}</div></div><span className={`text-[9px] font-black px-2 py-1 rounded-full h-fit whitespace-nowrap ${r[2]==="ALLOWED"?"bg-emerald-400/15 text-emerald-300":r[2]==="ALWAYS ASK"?"bg-red-400/15 text-red-300":"bg-amber-400/15 text-amber-300"}`}>{r[2]}</span></div>)}</div></div>
          <div className="holo-panel holo-border rounded-3xl p-4"><h3 className="font-black text-xs tracking-widest">AUDIT LOG — EVERY ACTION, FOREVER</h3><div className="mt-3 space-y-2">{(logs.length?logs:[
            {id:1,action:"FILE_WRITE",actor:"Programmer Agent",target:"/Workspace/NebulaForge/InventorySystem.cs",permission:"WORKSPACE",result:"ALLOWED"},
            {id:2,action:"SHELL_EXEC",actor:"Tester Agent",target:"dotnet test NebulaForge.sln",permission:"WORKSPACE",result:"ALLOWED"},
            {id:3,action:"FILE_READ",actor:"AURA Core",target:"C:/Users/Documents/pass.txt",permission:"OUTSIDE_WORKSPACE",result:"BLOCKED - Awaiting Approval"},
            {id:4,action:"BROWSER_OPEN",actor:"Research Agent",target:"github.com/Unity-Technologies",permission:"EXTERNAL",result:"APPROVED by User"},
          ]).map((l:any)=><div key={l.id} className="bg-black/25 border border-white/[0.06] rounded-2xl p-3 text-[11px]"><div className="flex justify-between"><b className="mono">{l.action}</b><span className={l.result.includes("BLOCKED")?"text-red-400 font-bold":"text-emerald-400 font-bold"}>{l.result}</span></div><div className="text-white/55 mt-1">{l.actor} → {l.target} • {l.permission}</div></div>)}</div><button onClick={()=>setNotif("Snapshot created: NebulaForge + AURA memory (2.4 GB) — restore point #48")} className="mt-3 w-full bg-cyan-400 text-black font-black text-xs py-2.5 rounded-full">Create Snapshot Now</button></div>
        </div>
      </div>
     )}
    </main>
  </div>

  {/* Voice FAB mobile */}
  <button onClick={()=>{setListening(true); setView("command");}} className="md:hidden fixed bottom-5 right-5 w-14 h-14 rounded-full bg-cyan-400 text-black shadow-[0_0_30px_rgba(0,229,255,0.6)] flex items-center justify-center z-50"><Mic className="w-6 h-6"/></button>
   <footer className="border-t border-white/[0.07] bg-[#03090F] px-5 py-3 flex flex-wrap gap-2 justify-between text-[11px] text-white/45"><span><b className="text-white/80">AURA</b> — Built for Unity • Model-agnostic • Offline-capable • Single-user • <button onClick={()=>setView("docs")} className="underline text-cyan-300 font-bold">ReadMe & Usage Guide</button> (also README.md at project root + GET /api/aura/readme) • Your data never trains anyone else’s model.</span><span className="mono">STACK: Unity C# • SQLite + Qdrant + Graph • Ollama/LM Studio + Cloud APIs • Whisper + Local TTS</span></footer>
 </div>
 );
}
