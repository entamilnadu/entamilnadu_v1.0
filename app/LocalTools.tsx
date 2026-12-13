"use client";
import {useEffect,useRef,useState} from "react";
import {UTILITIES,type Utility} from "@/lib/local-utilities";
import UnitConverter from "./UnitConverter";
import {UNIT_GROUPS} from "@/lib/unit-converter";
const pairIds=new Set(UNIT_GROUPS.flatMap(g=>g.units.flatMap(a=>g.units.filter(b=>a[0]!==b[0]).map(b=>a[0]+"-"+b[0]))));
const catalogue:Utility[]=[...UNIT_GROUPS.map(g=>({id:"unit-"+g.id,title:g.title,group:g.id==="land"?"நில அளவுகள்":"அளவுகள்",hint:"",run:()=>""})),...UTILITIES.filter(t=>!pairIds.has(t.id))];
export default function LocalTools({instantEnabled=true,onOpenAI,language="ta"}:{instantEnabled?:boolean;onOpenAI?:()=>void;language?:"ta"|"en"}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState(""),[group,setGroup]=useState("all"),[tool,setTool]=useState<Utility|null>(null),[input,setInput]=useState(""),[output,setOutput]=useState(""),[error,setError]=useState("");
 const trigger=useRef<HTMLButtonElement>(null),dialog=useRef<HTMLDialogElement>(null);
 function close(){setOpen(false);setTool(null);setInput("");setOutput("");setError("");setQuery("");setGroup("all");}
 useEffect(()=>{const d=dialog.current;if(open&&!d?.open)d?.showModal();if(!open&&d?.open){d.close();trigger.current?.focus();}},[open]);
 const groups=[...new Set(catalogue.map(t=>t.group))];
 const results=catalogue.filter(t=>(group==="all"||t.group===group)&&(t.title+" "+t.id+" "+t.group).toLowerCase().includes(query.toLowerCase().trim()));
 return <><button ref={trigger} type="button" onClick={()=>setOpen(true)} className="rounded-lg border border-line px-3 py-2 text-xs text-terracotta hover:bg-sidebar">{language==="ta"?"கருவிகள்":"Tools"}</button>
 <dialog aria-label="கருவிகள்" ref={dialog} onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===dialog.current)close();}} className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[85dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-line bg-paper p-4 text-ink backdrop:bg-black/30">
 <div className="flex items-center justify-between gap-2"><h2 className="tamil text-lg font-semibold">{language==="ta"?"கருவிகள்":"Tools"}</h2><button type="button" onClick={close} className="rounded border p-2" aria-label="மூடு">✕</button></div>
 {onOpenAI&&<button type="button" className="my-3 w-full rounded-xl border border-line p-3 text-left text-sm hover:border-terracotta" onClick={()=>{dialog.current?.close();close();onOpenAI();}}>{language==="ta"?"செயற்கை நுண்ணறிவுக் கருவிகள்":"AI tools"} →</button>}
 {instantEnabled&&<><p className="mt-1 text-xs text-mutedink">சாதனத்திலேயே இயங்கும் · No AI, no upload, no saved inputs</p>
 {tool?<div className="mt-4 space-y-3"><button type="button" onClick={()=>{setTool(null);setInput("");setOutput("");setError("");}} className="text-sm text-terracotta">← அனைத்து கருவிகள்</button>{tool.id.startsWith("unit-")?<UnitConverter key={tool.id} id={tool.id.slice(5)}/>:<><h3 className="font-semibold">{tool.title}</h3><label className="block text-sm">{tool.hint}<textarea value={input} maxLength={20000} onChange={e=>{setInput(e.target.value);setOutput("");setError("");}} className="mt-1 w-full rounded border p-3" rows={4}/></label><button type="button" onClick={()=>{try{setOutput(tool.run(input));setError("");}catch{setOutput("");setError("உள்ளீட்டைச் சரிபார்க்கவும் / Invalid input");}}} className="rounded bg-terracotta px-4 py-2 text-white">கணக்கிடு / Run</button>{error&&<p role="alert">{error}</p>}<pre aria-live="polite" className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded border bg-white p-3 text-sm">{output}</pre>{output&&<button type="button" onClick={()=>void navigator.clipboard.writeText(output).catch(()=>setError("Copy unavailable"))} className="rounded border p-2 text-xs">நகலெடு / Copy</button>}</>}</div>:<><input aria-label="கருவிகளைத் தேடு" value={query} onChange={e=>setQuery(e.target.value)} placeholder="தேடுங்கள் / Search tools" className="mt-4 w-full rounded border p-3"/><select aria-label="வகை" value={group} onChange={e=>setGroup(e.target.value)} className="my-3 w-full rounded border p-2"><option value="all">அனைத்தும்</option>{groups.map(g=><option key={g}>{g}</option>)}</select><p className="mb-2 text-xs">{results.length} tools</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{results.map(t=><button key={t.id} type="button" onClick={()=>setTool(t)} className="rounded-xl border border-line bg-white p-3 text-left text-sm hover:border-terracotta">{t.title}</button>)}</div></>}
 </>}
 </dialog></>;
}
