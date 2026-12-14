"use client";
import {useEffect,useState} from "react";
type Tool={name:string;title:string;description:string;example:Record<string,unknown>};
type ApiResponse={tools:Tool[];error?:string};
export default function PublicToolsExplorer(){
 const [lang,setLang]=useState<"ta"|"en">("ta");
 const tr=(ta:string,en:string)=>lang==="ta"?ta:en;
 const [tools,setTools]=useState<Tool[]>([]),[name,setName]=useState(""),[query,setQuery]=useState("");
 const [args,setArgs]=useState("{}"),[output,setOutput]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 useEffect(()=>{
  const controller=new AbortController();
  void fetch("/api/public-tools?limit=250",{cache:"no-store",signal:controller.signal}).then(async response=>{
   const data=await response.json() as ApiResponse;
   if(!response.ok)throw Error(data.error??"Catalogue unavailable");
   setTools(data.tools);
   const first=data.tools[0];
   if(first){setName(first.name);setArgs(JSON.stringify(first.example,null,2));}
  }).catch(()=>{if(!controller.signal.aborted)setError("Public API disabled or unavailable");});
  return()=>controller.abort();
 },[]);
 const filtered=tools.filter(tool=>(tool.title+" "+tool.name+" "+tool.description).toLocaleLowerCase().includes(query.toLocaleLowerCase()));
 async function execute(){
  if(busy||!name)return;
  setBusy(true);setOutput("");setError("");
  try{
   const parsed:unknown=JSON.parse(args);
   const res=await fetch("/api/public-tools",{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",body:JSON.stringify({name,arguments:parsed})});
   const value=await res.json() as {result?:{value:string;unit:string};error?:string};
   if(!res.ok)throw Error(value.error??"Tool execution unavailable");
   setOutput(value.result?.value+(value.result?.unit?" "+value.result?.unit:"")||"");
  }catch(e){setError(e instanceof Error?e.message:"Request failed");}
  finally{setBusy(false);}
 }
 return <main className="mx-auto max-w-3xl space-y-5 p-6">
  <header className="flex items-center justify-between gap-4"><h1 className="text-xl font-semibold">{tr("திறந்த கணிப்புக் கருவிகள்","Public Instant Tools")}</h1><button className="rounded border p-2" onClick={()=>setLang(lang==="ta"?"en":"ta")}>{lang==="ta"?"English":"தமிழ்"}</button></header>
  <p className="text-sm">{tr("இந்தக் கருவிகள் கோப்புகளைச் சேமிக்காது. சோதிக்கும்போது நீங்கள் உள்ளிடும் தகவல் எங்கள் சேவையகத்துக்கு அனுப்பப்படும். இரகசியத் தகவலை உள்ளிட வேண்டாம்.","Inputs are sent to our server for stateless calculation. No personal workspace is read or stored. Do not submit sensitive information.")}</p>
  <label className="block">{tr("தேடல்","Search")}<input value={query} onChange={e=>setQuery(e.target.value)} className="mt-1 w-full rounded border p-2"/></label>
  <label className="block">{tr("கருவியைத் தேர்வு செய்","Choose a tool")}<select className="mt-1 w-full rounded border p-2" value={name} onChange={e=>{const tool=tools.find(t=>t.name===e.target.value);setName(e.target.value);setArgs(JSON.stringify(tool?.example??{},null,2));setOutput("");}}>{filtered.map(t=><option value={t.name} key={t.name}>{t.title}</option>)}</select></label>
  <p className="break-all text-xs">{name}</p>
  <label className="block">{tr("JSON உள்ளீடு","JSON arguments")}<textarea spellCheck={false} rows={6} value={args} onChange={e=>setArgs(e.target.value)} className="mt-1 w-full rounded border p-3 font-mono text-sm"/></label>
  <button type="button" onClick={()=>void execute()} disabled={busy||!name} className="rounded bg-terracotta px-4 py-2 text-white">{busy?tr("கணக்கிடுகிறது","Running"):tr("இயக்கு","Execute")}</button>
  {error&&<p role="alert" className="text-red-700">{error}</p>}
  <output aria-live="polite" className="block whitespace-pre-wrap break-all rounded border p-3">{output||"—"}</output>
  <p className="text-xs">{tr("பொது MCP முகவரி","Public MCP endpoint")}: <code>/api/mcp</code> ({tr("தனி நிர்வாக அனுமதி தேவை","separately Super Admin gated")})</p>
 </main>;
}
