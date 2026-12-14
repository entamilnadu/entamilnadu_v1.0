"use client";
import {useEffect,useRef,useState} from "react";
import {artifactSchema} from "@/lib/artifact-validation";
type Version={text:string;name:string;at:string};
type Artifact={id:string;name:string;content:string;versions:Version[];updated_at:string};
type Draft={id:string;name:string;text:string};
export default function ArtifactLibrary({accountId,language,onPendingChanges}:{accountId:string;language:"ta"|"en";onPendingChanges:(pending:boolean)=>void}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [items,setItems]=useState<Artifact[]>([]),[draft,setDraft]=useState<Draft|null>(null),[dirty,setDirty]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const draftRef=useRef<Draft|null>(null),live=useRef(true);
 useEffect(()=>{live.current=true;const controller=new AbortController();setItems([]);setDraft(null);setDirty(false);setError("");
  fetch("/api/artifacts",{cache:"no-store",credentials:"same-origin",signal:controller.signal}).then(async r=>{if(!r.ok)throw Error(r.status===403?"Artifact Library or Cloud Sync is disabled.":"Could not load artifacts");return r.json();}).then(data=>{if(live.current){const next=(data.artifacts??[]) as Artifact[];setItems(next);}}).catch(e=>{if(live.current&&!controller.signal.aborted)setError(e instanceof Error?e.message:"Artifact storage unavailable");});
  return()=>{live.current=false;controller.abort();draftRef.current=null;};
 },[accountId]);
 useEffect(()=>{onPendingChanges(dirty||busy);},[dirty,busy,onPendingChanges]);
 useEffect(()=>()=>onPendingChanges(false),[onPendingChanges]);
 function setCurrent(next:Draft|null,changed:boolean){draftRef.current=next;setDraft(next);setDirty(changed);}
 function mayDiscard(){return !dirty||window.confirm(tr("சேமிக்காத artifact மாற்றங்களை விடவா?","Discard unsaved artifact changes?"));}
 function create(){if(!mayDiscard())return;setCurrent({id:crypto.randomUUID(),name:tr("புதிய artifact","New artifact"),text:""},true);setError("");}
 function choose(item:Artifact){if(!mayDiscard())return;setCurrent({id:item.id,name:item.name,text:item.content},false);setError("");}
 function update(patch:Partial<Draft>){if(!draft)return;setCurrent({...draft,...patch},true);}
 async function reload(){const response=await fetch("/api/artifacts",{cache:"no-store",credentials:"same-origin"});if(!response.ok)throw Error("Could not refresh artifact list");const data=await response.json();setItems((data.artifacts??[]) as Artifact[]);}
 async function save(){
  const current=draftRef.current;if(!current||busy)return;
  const previous=items.find(x=>x.id===current.id);
  const versions=previous?[{text:previous.content,name:previous.name,at:previous.updated_at},...previous.versions].slice(0,10):[];
  const parsed=artifactSchema.safeParse({id:current.id,name:current.name,text:current.text,versions,expectedUpdatedAt:previous?.updated_at??null});
  if(!parsed.success){setError(tr("பெயர் அல்லது உள்ளடக்க வரம்பைச் சரிபார்க்கவும்.","Check artifact name and content limits."));return;}
  setBusy(true);setError("");
  try{
   const response=await fetch("/api/artifacts",{method:"PUT",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify(parsed.data)});
   const data=await response.json().catch(()=>null);
   if(!live.current)return;
   if(response.status===409){await reload();throw Error(tr("Cloud copy மாறியுள்ளது. சமீபத்திய பதிப்பைத் திறந்து மீண்டும் திருத்தவும்.","Cloud copy changed. Reopen the latest version before editing again."));}
   if(!response.ok||!data?.artifact)throw Error(data?.error??"Artifact save failed");
   const saved=data.artifact as Artifact;setItems(old=>[saved,...old.filter(x=>x.id!==saved.id)]);setCurrent({id:saved.id,name:saved.name,text:saved.content},false);
  }catch(e){if(live.current)setError(e instanceof Error?e.message:"Artifact save failed");}
  finally{if(live.current)setBusy(false);}
 }
 async function remove(){
  const current=draftRef.current;if(!current||!items.some(x=>x.id===current.id)||!window.confirm(tr("இந்த artifact-ஐ நிரந்தரமாக நீக்கவா?","Permanently delete this artifact?")))return;
  setBusy(true);setError("");
  try{const response=await fetch("/api/artifacts",{method:"DELETE",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({id:current.id})});const data=await response.json().catch(()=>null);if(!live.current)return;if(!response.ok)throw Error(data?.error??"Artifact delete failed");setItems(old=>old.filter(x=>x.id!==current.id));setCurrent(null,false);}
  catch(e){if(live.current)setError(e instanceof Error?e.message:"Artifact delete failed");}
  finally{if(live.current)setBusy(false);}
 }
 function exportCurrent(){if(!draft)return;const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,artifact:draft},null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=draft.name.replace(/[\\/:*?"<>|]/g,"_")+".json";a.click();URL.revokeObjectURL(url);}
 return <section className="flex min-h-[420px] flex-col gap-3">
  <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-semibold">{tr("என் Artifacts","My artifacts")}</h2><button className="rounded border px-3 py-2 text-sm" disabled={busy} onClick={create}>{tr("புதியது","New")}</button></div>
  {error&&<p role="alert" className="text-sm">{error}</p>}
  <div className="grid min-h-0 flex-1 gap-3 md:grid-cols-[minmax(150px,0.8fr)_minmax(0,2fr)]">
   <aside className="max-h-56 space-y-1 overflow-auto rounded border border-line p-2 md:max-h-none">{items.map(item=><button key={item.id} disabled={busy} onClick={()=>choose(item)} className={"block w-full rounded p-2 text-left text-sm "+(draft?.id===item.id?"bg-sidebar font-semibold":"hover:bg-sidebar")}>{item.name}</button>)}{items.length===0&&<p className="text-xs">{tr("இன்னும் artifacts இல்லை.","No artifacts yet.")}</p>}</aside>
   <div className="flex min-h-0 flex-col gap-2 rounded border border-line p-3">
    {!draft?<p className="text-sm">{tr("ஒரு artifact-ஐத் தேர்ந்தெடுக்கவும் அல்லது புதியதை உருவாக்கவும்.","Choose an artifact or create a new one.")}</p>:<>
     <input aria-label={tr("Artifact பெயர்","Artifact name")} maxLength={120} value={draft.name} onChange={e=>update({name:e.target.value})} className="rounded border p-2"/>
     <textarea aria-label={tr("Artifact உள்ளடக்கம்","Artifact content")} maxLength={200000} value={draft.text} onChange={e=>update({text:e.target.value})} className="min-h-56 flex-1 resize-y rounded border p-2 font-mono text-sm"/>
     <p className="text-xs">{tr("பதிப்பு வரலாறு: ","Version history: ")+(items.find(x=>x.id===draft.id)?.versions.length??0)}</p>
     <div className="flex flex-wrap gap-2"><button className="rounded border px-3 py-2" disabled={!dirty||busy} onClick={()=>void save()}>{busy?tr("செயல்படுகிறது…","Working…"):tr("சேமி","Save")}</button><button className="rounded border px-3 py-2" onClick={exportCurrent}>{tr("JSON ஏற்றுமதி","Export JSON")}</button>{items.some(x=>x.id===draft.id)&&<button className="rounded border px-3 py-2" disabled={busy} onClick={()=>void remove()}>{tr("நீக்கு","Delete")}</button>}</div>
    </>}
   </div>
  </div>
 </section>;
}
