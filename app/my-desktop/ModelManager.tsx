"use client";
import {useEffect,useRef,useState} from "react";
import {detectDevice,assessModel,type DeviceCapabilities} from "@/lib/ai-engine/browser-capabilities";
import {type ApprovedModel} from "@/lib/ai-engine/approved-catalogue";
import {ApprovedCatalogueLease} from "@/lib/ai-engine/catalogue-lease";
import {createBrowserModelRuntime,modelInventory,removeRetiredModels} from "@/lib/ai-engine/browser-model-runtime";
import {modelProgress,type ModelState} from "@/lib/ai-engine/model-manager";
import {type LocalRunner,type EngineMode} from "@/lib/ai-engine/route-policy";
import NativeOfflinePanel from "./NativeOfflinePanel";
import ExternalWasmPanel from "./ExternalWasmPanel";
import GgufModelPanel from "./GgufModelPanel";
import type {InferenceDocumentAccess} from "./InferencePanel";
import InferencePanel from "./InferencePanel";

export default function ModelManager({owner,language,browserNativeEnabled,externalWasmEnabled,cloudEnabled,documentAccess}:{owner:string;language:"ta"|"en";browserNativeEnabled:boolean;externalWasmEnabled:boolean;cloudEnabled:boolean;documentAccess?:InferenceDocumentAccess}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [entries,setEntries]=useState<ApprovedModel[]>([]);
 const [device,setDevice]=useState<DeviceCapabilities|null>(null);
 const [status,setStatus]=useState<Record<string,ModelState>>({});
 const [error,setError]=useState("");
 const [loading,setLoading]=useState(true);
 const [inventory,setInventory]=useState<Awaited<ReturnType<typeof modelInventory>>|null>(null);
 const [refreshId,refreshNow]=useState(0);
 const [removed,setRemoved]=useState<number|null>(null);
 const [busy,setBusy]=useState<string|null>(null);
 const [mode,setMode]=useState<EngineMode>("AUTO");
 const [nativeReady,setNativeReady]=useState<LocalRunner|null>(null);
 const [wasmReady,setWasmReady]=useState<LocalRunner|null>(null);
 const [ggufReady,setGgufReady]=useState<LocalRunner|null>(null);
 const [activeWasm,setActiveWasm]=useState<string|null>(null);
 const controller=useRef<AbortController|null>(null);
 const modelOperation=useRef(false);
 const lease=useRef(new ApprovedCatalogueLease());
 const alive=useRef(true);
 const idOf=(e:ApprovedModel)=>e.id+"@"+e.revision;
 // A previously downloaded executable is not permission to keep executing after revocation.
 const loadCatalogue=async(signal:AbortSignal):Promise<unknown>=>{
  const response=await fetch("/api/ai/models",{cache:"no-store",credentials:"same-origin",signal});
  if(!response.ok)throw Error("Approved model catalogue unavailable");
  const payload:unknown=await response.json();
  if(!payload||typeof payload!=="object"||!("models" in payload))throw Error("Malformed model catalogue");
  return (payload as {models:unknown}).models;
 };
 useEffect(()=>{
  alive.current=true;
  let generation=0;
  const activeLease=lease.current;
  const closeRunner=()=>{
   controller.current?.abort();
   setActiveWasm(null);
   setWasmReady(null);
  };
  async function refresh(){
   if(document.visibilityState!=="visible"||modelOperation.current)return;
   const current=++generation;
   // Fail closed while the session is revalidated, not after a stale result returns.
   closeRunner();
   try{
    const [d,next]=await Promise.all([detectDevice(),activeLease.refresh(loadCatalogue)]);
    if(!alive.current||current!==generation)return;
    setDevice(d);setEntries(next.models);setError("");
    const artifactModels=next.models.filter(entry=>entry.format!=="gguf");
    const runtime=createBrowserModelRuntime(owner,artifactModels);
    const checks=await Promise.all(artifactModels.map(async entry=>{
     try{return [idOf(entry),await runtime.inspect(entry)] as const;}
     catch{return [idOf(entry),{status:"error" as const,receivedBytes:0,totalBytes:entry.bytes}] as const;}
    }));
    const summary=await modelInventory(owner,next.models).catch(()=>null);
    if(alive.current&&current===generation&&!modelOperation.current){
     setStatus(Object.fromEntries(checks));setInventory(summary);
    }
   }catch{
    if(alive.current&&current===generation){
     activeLease.clear();closeRunner();setEntries([]);setStatus({});setInventory(null);
     setError("Approved model catalogue unavailable. Offline WASM execution is blocked until revalidated.");
    }
   }finally{if(alive.current&&current===generation)setLoading(false);}
  }
  const foreground=()=>{if(document.visibilityState==="visible")void refresh();else{
   generation++;activeLease.clear();closeRunner();setEntries([]);setStatus({});setInventory(null);
  }};
  const pageShow=()=>void refresh();
  void refresh();
  document.addEventListener("visibilitychange",foreground);
  window.addEventListener("pageshow",pageShow);
  const interval=window.setInterval(()=>void refresh(),60000);
  return()=>{alive.current=false;generation++;activeLease.clear();closeRunner();window.clearInterval(interval);
   document.removeEventListener("visibilitychange",foreground);window.removeEventListener("pageshow",pageShow);
  };
 },[owner,refreshId]);
 async function cleanup(){
  if(!inventory?.unused.length||modelOperation.current)return;
  const shown=inventory.unused;
  if(!window.confirm(tr("பட்டியலிலிருந்து நீக்கப்பட்ட மாதிரிக் கோப்புகளை மட்டும் அகற்றவா?","Remove only the listed retired model files for this account?")))return;
  const job=new AbortController();
  controller.current=job;modelOperation.current=true;setBusy("cleanup");setError("");setRemoved(null);
  try{
   const count=await removeRetiredModels(owner,shown,async()=>{
    const latest=await lease.current.refresh(loadCatalogue);
    if(!alive.current||job.signal.aborted)throw Error("Cancelled");
    setEntries(latest.models);
    return latest.models;
   },job.signal);
   if(alive.current&&!job.signal.aborted)setRemoved(count);
  }catch{
   if(alive.current)setError(tr("பட்டியலைச் சரிபார்த்து மீண்டும் முயலவும்.","Check the catalogue and retry cleanup."));
  }finally{
   modelOperation.current=false;controller.current=null;
   if(alive.current){setBusy(null);refreshNow(n=>n+1);}
  }
 }
 async function operate(model:ApprovedModel,action:"install"|"remove"){
  if(busy||!device||modelOperation.current)return;
  const key=idOf(model);
  if(action==="install"&&!window.confirm(tr("மாதிரி கோப்பை இந்த உலாவியில் பதிவிறக்கவா?","Download verified model bytes into this browser?")))return;
  const job=new AbortController();modelOperation.current=true;controller.current=job;setBusy(key);setError("");setRemoved(null);
  try{
   // Revalidate against server authority immediately before modifying cached bytes.
   const latest=await lease.current.refresh(loadCatalogue);
   if(!alive.current||job.signal.aborted||!lease.current.contains(model))throw Error("Model approval revoked");
   setEntries(latest.models);
   const runtime=createBrowserModelRuntime(owner,latest.models.filter(entry=>entry.format!=="gguf"));
   if(action==="remove"){if(activeWasm===key){setActiveWasm(null);setWasmReady(null);}await runtime.remove(model);}
   else await runtime.install(model,job.signal,s=>{
    if(alive.current&&!job.signal.aborted&&lease.current.contains(model))setStatus(old=>({...old,[key]:s}));
   },async()=>{
    const updated=await lease.current.refresh(loadCatalogue);
    if(!alive.current||job.signal.aborted)throw Error("Cancelled");
    setEntries(updated.models);
    if(!lease.current.contains(model))throw Error("Model approval revoked");
   });
   if(!alive.current||job.signal.aborted||!lease.current.contains(model))throw Error("Model approval revoked after operation");
   const current=await runtime.inspect(model);
   const summary=await modelInventory(owner,lease.current.snapshot()).catch(()=>null);
   if(alive.current&&!job.signal.aborted&&lease.current.contains(model)){
    setStatus(old=>({...old,[key]:current}));setInventory(summary);
   }
  }catch{if(alive.current){
   setInventory(null);
   setStatus(old=>({...old,[key]:{status:"error",receivedBytes:0,totalBytes:model.bytes}}));
   setError(tr("மாதிரியை நிறுவ அல்லது அகற்ற முடியவில்லை.","Model installation or removal failed (approval, source, verification, storage or permissions)."));
  }}
  finally{modelOperation.current=false;if(alive.current){setBusy(null);controller.current=null;}}
 }
 const runners=[browserNativeEnabled?nativeReady:null,externalWasmEnabled?ggufReady:null,externalWasmEnabled?wasmReady:null]
  .filter((runner):runner is LocalRunner=>runner!==null);
 const artifactEntries=entries.filter(entry=>entry.format!=="gguf");
 const ggufEntries=entries.filter(entry=>entry.format==="gguf");
 return <section className="min-w-0 space-y-4" aria-busy={loading}>
  <h2 className="text-lg font-semibold">{tr("AI மாதிரி மேலாளர்","AI Model Manager")}</h2>
  <section className="min-w-0 space-y-2 rounded border p-3 text-sm">
   <h3>{tr("இந்தக் கணக்கின் மாதிரிச் சேமிப்பு","Model storage for this account")}</h3>
   {inventory&&<p>{tr("பட்டியலில் உள்ள கோப்புகள்","Listed files")}: {inventory.installed} · {inventory.approvedBytes.toLocaleString()} {tr("பைட்டுகள்","bytes")} · {tr("நீக்கப்பட்டவை","Retired")}: {inventory.unused.length}</p>}
   <p className="break-words">{tr("GGUF, உலாவி மாதிரிகள் மற்றும் தனிப்பட்ட ஆவணங்கள் இதில் சேராது.","Excludes GGUF, browser-managed models and private documents.")}</p>
   <button className="rounded border p-2" disabled={!!busy||loading} onClick={()=>{setRemoved(null);setLoading(true);refreshNow(n=>n+1);}}>{tr("பட்டியலைப் புதுப்பி","Refresh catalogue")}</button>
   {!!inventory?.unused.length&&<button className="rounded border p-2" disabled={!!busy||loading} onClick={()=>void cleanup()}>{tr("பட்டியலிலிருந்து நீக்கப்பட்ட கோப்புகளை அகற்று","Remove retired files")}</button>}
   {removed!==null&&<p role="status">{tr("அகற்றப்பட்ட கோப்புகள்","Files removed")}: {removed}</p>}
  </section>
  <p className="break-words text-sm">{tr("சூப்பர் நிர்வாகி அங்கீகரித்த மாதிரிகள் மட்டுமே. GGUF கோப்புகள் பெரியதாக இருக்கலாம்; பதிவிறக்கம் மற்றும் உள்ளக இயக்கத்திற்கு தனி ஒப்புதல் தேவை.","Only Super Admin-approved models. GGUF files may be large; downloading and local execution require explicit confirmation.")}</p>
  <label className="block">{tr("இயக்க முறை","Routing mode")} <select value={mode} onChange={e=>setMode(e.target.value as EngineMode)} className="border rounded p-2">{(["AUTO","Offline","Shared","Cloud"] as const).map(m=><option key={m} value={m}>{m}</option>)}</select></label>
  <p className="text-xs">{tr("GGUF மொழி மாதிரிகள் Wllama WASM மூலம் உள்ளகமாக இயங்கும்; wasm-abi-v1 தனி சோதனை ABI ஆகும். onnx-byte-v1 வடிவம் மட்டுமே ONNX இயக்கத்திற்கு ஏற்றது. Shared முடக்கப்பட்டுள்ளது; Cloud-க்கு தனி நிர்வாக அனுமதியும் ஒவ்வொரு கோரிக்கைக்கும் ஒப்புதலும் தேவை.","GGUF language models run locally through Wllama WASM; wasm-abi-v1 remains a separate experimental ABI. Only approved onnx-byte-v1 graphs support ONNX generation. Shared remains disabled; Cloud requires separate Super Admin approval and per-request consent.")}</p>
  <NativeOfflinePanel owner={owner} language={language} enabled={browserNativeEnabled} mode={mode} onReadyChange={setNativeReady}/>
  <InferencePanel key={JSON.stringify([owner,mode,cloudEnabled])} owner={owner} runners={runners} documentAccess={documentAccess} language={language} enabled={cloudEnabled} mode={mode}/>
  {externalWasmEnabled&&activeWasm&&entries.find(m=>idOf(m)===activeWasm&&lease.current.contains(m)&&(m.format==="wasm-abi-v1"||m.format==="onnx-byte-v1")&&status[activeWasm]?.status==="ready")&&<ExternalWasmPanel key={JSON.stringify(entries.find(m=>idOf(m)===activeWasm))} owner={owner} language={language} approved={entries} manifest={entries.find(m=>idOf(m)===activeWasm)!} mode={mode} onReadyChange={setWasmReady} onClose={()=>{setActiveWasm(null);setWasmReady(null);}}/>}
  {externalWasmEnabled&&ggufEntries.length>0&&<GgufModelPanel models={ggufEntries} device={device} owner={owner} language={language} mode={mode} onReadyChange={setGgufReady}/>}
  {!externalWasmEnabled&&ggufEntries.length>0&&<p className="text-xs">{tr("GGUF இயக்கத்தை சூப்பர் நிர்வாகி முடக்கியுள்ளார்.","GGUF inference is disabled by the Super Admin.")}</p>}
  {error&&<p role="alert">{error}</p>}
  {loading?<p>{tr("சரிபார்க்கப்படுகிறது","Checking devices and catalogue")}</p>:entries.length===0?<p>{tr("சூப்பர் நிர்வாகி இன்னும் மாதிரிகளை அங்கீகரிக்கவில்லை.","Super Admin has not approved any model.")}</p>:<div className="space-y-3">{artifactEntries.map(m=>{
   const key=idOf(m),state=status[key],compat=device?assessModel(m,device):"unknown";
   return <div key={key} className="border rounded p-3 space-y-2">
    <h3 className="font-semibold">{m.label}</h3>
    <p className="text-xs break-all">{m.id} / {m.revision} · {m.runtime} · {m.format} · {(m.bytes/1048576).toFixed(1)} MiB · {compat}</p>
    <p className="text-xs">{state?.status??"checking"} · {Math.round(100*modelProgress(state??{status:"absent",receivedBytes:0,totalBytes:m.bytes}))}%</p>
   <div className="flex min-w-0 flex-wrap gap-2">
     {state?.status==="ready"?<button disabled={!!busy||!lease.current.contains(m)} onClick={()=>void operate(m,"remove")} className="border rounded p-2">{tr("அகற்று","Remove")}</button>:<button disabled={!!busy||compat==="incompatible"||!lease.current.contains(m)} onClick={()=>void operate(m,"install")} className="border rounded p-2">{tr("சரிபார்த்து நிறுவு","Verify & install")}</button>}
     {externalWasmEnabled&&(m.format==="wasm-abi-v1"||m.format==="onnx-byte-v1")&&state?.status==="ready"&&<button type="button" disabled={!!busy} className="border rounded p-2" onClick={()=>{if(!lease.current.contains(m))return;setWasmReady(null);setActiveWasm(old=>old===key?null:key);}}>{activeWasm===key?tr("இயக்கியை மூடு","Close runner"):m.format==="onnx-byte-v1"?tr("ONNX இயக்கியைத் திற","Use offline ONNX"):tr("உள்ளகமாக இயக்கு","Use offline WASM")}</button>}
     {busy===key&&<button className="border rounded p-2" onClick={()=>controller.current?.abort()}>{tr("நிறுத்து","Cancel")}</button>}
    </div>
   </div>;
  })}</div>}
 </section>;
}
