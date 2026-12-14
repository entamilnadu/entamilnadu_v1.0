"use client";
import {useEffect,useRef,useState} from "react";
import {detectDevice,assessModel,type DeviceCapabilities} from "@/lib/ai-engine/browser-capabilities";
import {type ApprovedModel} from "@/lib/ai-engine/approved-catalogue";
import {ApprovedCatalogueLease} from "@/lib/ai-engine/catalogue-lease";
import {createBrowserModelRuntime} from "@/lib/ai-engine/browser-model-runtime";
import {modelProgress,type ModelState} from "@/lib/ai-engine/model-manager";
import {decideRoute,type EngineMode} from "@/lib/ai-engine/route-policy";
import NativeOfflinePanel from "./NativeOfflinePanel";
import ExternalWasmPanel from "./ExternalWasmPanel";
import GgufModelPanel from "./GgufModelPanel";
import CloudInferencePanel from "./CloudInferencePanel";

export default function ModelManager({owner,language,browserNativeEnabled,externalWasmEnabled,cloudEnabled}:{owner:string;language:"ta"|"en";browserNativeEnabled:boolean;externalWasmEnabled:boolean;cloudEnabled:boolean}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [entries,setEntries]=useState<ApprovedModel[]>([]);
 const [device,setDevice]=useState<DeviceCapabilities|null>(null);
 const [status,setStatus]=useState<Record<string,ModelState>>({});
 const [error,setError]=useState("");
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState<string|null>(null);
 const [mode,setMode]=useState<EngineMode>("AUTO");
 const [nativeReady,setNativeReady]=useState(false);
 const [wasmReady,setWasmReady]=useState(false);
 const [ggufReady,setGgufReady]=useState(false);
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
   setWasmReady(false);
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
    if(alive.current&&current===generation)setStatus(Object.fromEntries(checks));
   }catch{
    if(alive.current&&current===generation){
     activeLease.clear();closeRunner();setEntries([]);setStatus({});
     setError("Approved model catalogue unavailable. Offline WASM execution is blocked until revalidated.");
    }
   }finally{if(alive.current&&current===generation)setLoading(false);}
  }
  const foreground=()=>{if(document.visibilityState==="visible")void refresh();else{
   generation++;activeLease.clear();closeRunner();setEntries([]);setStatus({});
  }};
  const pageShow=()=>void refresh();
  void refresh();
  document.addEventListener("visibilitychange",foreground);
  window.addEventListener("pageshow",pageShow);
  const interval=window.setInterval(()=>void refresh(),60000);
  return()=>{alive.current=false;generation++;activeLease.clear();closeRunner();window.clearInterval(interval);
   document.removeEventListener("visibilitychange",foreground);window.removeEventListener("pageshow",pageShow);
  };
 },[owner]);
 async function operate(model:ApprovedModel,action:"install"|"remove"){
  if(busy||!device||modelOperation.current)return;
  const key=idOf(model);
  if(action==="install"&&!window.confirm(tr("மாதிரி கோப்பை இந்த உலாவியில் பதிவிறக்கவா?","Download verified model bytes into this browser?")))return;
  const job=new AbortController();modelOperation.current=true;controller.current=job;setBusy(key);setError("");
  try{
   // Revalidate against server authority immediately before modifying cached bytes.
   const latest=await lease.current.refresh(loadCatalogue);
   if(!alive.current||job.signal.aborted||!lease.current.contains(model))throw Error("Model approval revoked");
   setEntries(latest.models);
   const runtime=createBrowserModelRuntime(owner,latest.models.filter(entry=>entry.format!=="gguf"));
   if(action==="remove"){if(activeWasm===key){setActiveWasm(null);setWasmReady(false);}await runtime.remove(model);}
   else await runtime.install(model,job.signal,s=>{if(alive.current&&!job.signal.aborted&&lease.current.contains(model))setStatus(old=>({...old,[key]:s}));});
   if(!job.signal.aborted&&!lease.current.contains(model)){
    if(action==="install")await runtime.remove(model);
    throw Error("Model approval revoked");
   }
   if(job.signal.aborted)throw Error("Model operation cancelled");
   // A download can outlive a catalogue refresh interval: require fresh approval
   // again before reporting the installed bytes as usable.
   await lease.current.refresh(loadCatalogue);
   if(!alive.current||job.signal.aborted||!lease.current.contains(model))throw Error("Model approval revoked after operation");
   const current=await runtime.inspect(model);
   if(alive.current&&lease.current.contains(model))setStatus(old=>({...old,[key]:current}));
  }catch{if(alive.current){
   setStatus(old=>({...old,[key]:{status:"error",receivedBytes:0,totalBytes:model.bytes}}));
   setError(tr("மாதிரியை நிறுவ அல்லது அகற்ற முடியவில்லை.","Model installation or removal failed (approval, source, verification, storage or permissions)."));
  }}
  finally{modelOperation.current=false;if(alive.current){setBusy(null);controller.current=null;}}
 }
 // Verified cached external weights are NOT an inference adapter. Only a live browser-native session counts.
 const localReady=(browserNativeEnabled&&nativeReady)||(externalWasmEnabled&&wasmReady)||(externalWasmEnabled&&ggufReady);
 const artifactEntries=entries.filter(entry=>entry.format!=="gguf");
 const ggufEntries=entries.filter(entry=>entry.format==="gguf");
 const route=decideRoute({mode,sensitivity:"private",offlineReady:!!localReady,sharedApproved:false,cloudApproved:false,consentNetwork:false});
 return <section className="space-y-4" aria-busy={loading}>
  <h2 className="text-lg font-semibold">{tr("AI மாதிரி மேலாளர்","AI Model Manager")}</h2>
  <p className="text-sm">{tr("சூப்பர் நிர்வாகி அங்கீகரித்த மாதிரிகள் மட்டுமே. GGUF கோப்புகள் பெரியதாக இருக்கலாம்; பதிவிறக்கம் மற்றும் உள்ளக இயக்கத்திற்கு தனி ஒப்புதல் தேவை.","Only Super Admin-approved models. GGUF files may be large; downloading and local execution require explicit confirmation.")}</p>
  <label className="block">{tr("இயக்க முறை","Routing mode")} <select value={mode} onChange={e=>setMode(e.target.value as EngineMode)} className="border rounded p-2">{(["AUTO","Offline","Shared","Cloud"] as const).map(m=><option key={m} value={m}>{m}</option>)}</select></label>
  <p role="status" className="text-sm">{mode==="Cloud"&&cloudEnabled?tr("Cloud தேர்வுக்கு ஒவ்வொரு கோரிக்கையிலும் தனி ஒப்புதல் அவசியம்.","Cloud selected: each prompt still requires separate network consent below."):route.mode?tr("தேர்வு: ","Policy selection: ")+route.mode:tr("இயக்கத் தடை: ","Routing blocked: ")+route.reason}</p>
  <p className="text-xs">{tr("GGUF மொழி மாதிரிகள் Wllama WASM மூலம் உள்ளகமாக இயங்கும்; wasm-abi-v1 தனி சோதனை ABI ஆகும். ONNX text-generation இன்னும் ஆதரிக்கப்படவில்லை. Shared முடக்கப்பட்டுள்ளது; Cloud-க்கு தனி நிர்வாக அனுமதியும் ஒவ்வொரு கோரிக்கைக்கும் ஒப்புதலும் தேவை.","GGUF language models run locally through Wllama WASM; wasm-abi-v1 remains a separate experimental ABI. ONNX text generation is not implemented. Shared remains disabled; Cloud requires separate Super Admin approval and per-request consent.")}</p>
  <NativeOfflinePanel owner={owner} language={language} enabled={browserNativeEnabled} mode={mode} onReadyChange={setNativeReady}/>
  <CloudInferencePanel owner={owner} language={language} enabled={cloudEnabled} mode={mode}/>
  {externalWasmEnabled&&activeWasm&&entries.find(m=>idOf(m)===activeWasm&&lease.current.contains(m)&&m.format==="wasm-abi-v1"&&status[activeWasm]?.status==="ready")&&<ExternalWasmPanel key={activeWasm} owner={owner} language={language} approved={entries} manifest={entries.find(m=>idOf(m)===activeWasm)!} mode={mode} onReadyChange={setWasmReady} onClose={()=>{setActiveWasm(null);setWasmReady(false);}}/>}
  {externalWasmEnabled&&ggufEntries.length>0&&<GgufModelPanel models={ggufEntries} device={device} owner={owner} language={language} mode={mode} onReadyChange={setGgufReady}/>}
  {!externalWasmEnabled&&ggufEntries.length>0&&<p className="text-xs">{tr("GGUF இயக்கத்தை சூப்பர் நிர்வாகி முடக்கியுள்ளார்.","GGUF inference is disabled by the Super Admin.")}</p>}
  {error&&<p role="alert">{error}</p>}
  {loading?<p>{tr("சரிபார்க்கப்படுகிறது","Checking devices and catalogue")}</p>:entries.length===0?<p>{tr("சூப்பர் நிர்வாகி இன்னும் மாதிரிகளை அங்கீகரிக்கவில்லை.","Super Admin has not approved any model.")}</p>:<div className="space-y-3">{artifactEntries.map(m=>{
   const key=idOf(m),state=status[key],compat=device?assessModel(m,device):"unknown";
   return <div key={key} className="border rounded p-3 space-y-2">
    <h3 className="font-semibold">{m.label}</h3>
    <p className="text-xs break-all">{m.id} / {m.revision} · {m.runtime} · {(m.bytes/1048576).toFixed(1)} MiB · {compat}</p>
    <p className="text-xs">{state?.status??"checking"} · {Math.round(100*modelProgress(state??{status:"absent",receivedBytes:0,totalBytes:m.bytes}))}%</p>
    <div className="flex gap-2">
     {state?.status==="ready"?<button disabled={!!busy||!lease.current.contains(m)} onClick={()=>void operate(m,"remove")} className="border rounded p-2">{tr("அகற்று","Remove")}</button>:<button disabled={!!busy||compat==="incompatible"||!lease.current.contains(m)} onClick={()=>void operate(m,"install")} className="border rounded p-2">{tr("சரிபார்த்து நிறுவு","Verify & install")}</button>}
     {externalWasmEnabled&&m.format==="wasm-abi-v1"&&state?.status==="ready"&&<button type="button" disabled={!!busy} className="border rounded p-2" onClick={()=>{if(!lease.current.contains(m))return;setWasmReady(false);setActiveWasm(old=>old===key?null:key);}}>{activeWasm===key?tr("இயக்கியை மூடு","Close runner"):tr("உள்ளகமாக இயக்கு","Use offline WASM")}</button>}
     {busy===key&&<button className="border rounded p-2" onClick={()=>controller.current?.abort()}>{tr("நிறுத்து","Cancel")}</button>}
    </div>
   </div>;
  })}</div>}
 </section>;
}
