"use client";
import {useEffect,useRef,useState} from "react";
import {detectDevice,assessModel,type DeviceCapabilities} from "@/lib/ai-engine/browser-capabilities";
import {readApprovedModels,type ApprovedModel} from "@/lib/ai-engine/approved-catalogue";
import {createBrowserModelRuntime} from "@/lib/ai-engine/browser-model-runtime";
import {modelProgress,type ModelState} from "@/lib/ai-engine/model-manager";
import {decideRoute,type EngineMode} from "@/lib/ai-engine/route-policy";
import NativeOfflinePanel from "./NativeOfflinePanel";
import ExternalWasmPanel from "./ExternalWasmPanel";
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
 const [activeWasm,setActiveWasm]=useState<string|null>(null);
 const controller=useRef<AbortController|null>(null);
 const alive=useRef(true);
 const idOf=(e:ApprovedModel)=>e.id+"@"+e.revision;
 useEffect(()=>{
  alive.current=true;
  const abort=new AbortController();
  (async()=>{
   try{
    const [d,response]=await Promise.all([detectDevice(),fetch("/api/ai/models",{cache:"no-store",credentials:"same-origin",signal:abort.signal})]);
    if(!response.ok)throw Error("Model catalogue unavailable");
    const payload=await response.json();
    const m=readApprovedModels(payload.models);
    if(!alive.current)return;
    setDevice(d);setEntries(m);
    const runtime=createBrowserModelRuntime(owner,m);
    const checks=await Promise.all(m.map(async entry=>{try{return [idOf(entry),await runtime.inspect(entry)] as const;}catch{return [idOf(entry),{status:"error" as const,receivedBytes:0,totalBytes:entry.bytes}] as const;}}));
    if(alive.current)setStatus(Object.fromEntries(checks));
   }catch{if(alive.current)setError(tr("அங்கீகரிக்கப்பட்ட மாதிரி பட்டியல் கிடைக்கவில்லை.","Approved model catalogue unavailable."));}
   finally{if(alive.current)setLoading(false);}
  })();
  return()=>{alive.current=false;abort.abort();controller.current?.abort();};
 },[owner]);
 async function operate(model:ApprovedModel,action:"install"|"remove"){
  if(busy||!device)return;
  const key=idOf(model);
  if(action==="install"&&!window.confirm(tr("மாதிரி கோப்பை இந்த உலாவியில் பதிவிறக்கவா?","Download verified model bytes into this browser?")))return;
  const job=new AbortController();controller.current=job;setBusy(key);setError("");
  try{
   const runtime=createBrowserModelRuntime(owner,entries);
   if(action==="remove"){if(activeWasm===key){setActiveWasm(null);setWasmReady(false);}await runtime.remove(model);}
   else await runtime.install(model,job.signal,s=>{if(alive.current)setStatus(old=>({...old,[key]:s}));});
   const current=await runtime.inspect(model);
   if(alive.current)setStatus(old=>({...old,[key]:current}));
  }catch{if(alive.current)setError(tr("மாதிரியை நிறுவ அல்லது அகற்ற முடியவில்லை.","Model installation or removal failed (source, verification, storage or permissions)."));}
  finally{if(alive.current){setBusy(null);controller.current=null;}}
 }
 // Verified cached external weights are NOT an inference adapter. Only a live browser-native session counts.
 const localReady=(browserNativeEnabled&&nativeReady)||(externalWasmEnabled&&wasmReady);
 const route=decideRoute({mode,sensitivity:"private",offlineReady:!!localReady,sharedApproved:false,cloudApproved:false,consentNetwork:false});
 return <section className="space-y-4" aria-busy={loading}>
  <h2 className="text-lg font-semibold">{tr("AI மாதிரி மேலாளர்","AI Model Manager")}</h2>
  <p className="text-sm">{tr("அங்கீகரிக்கப்பட்ட சிறிய மாதிரிகள் மட்டுமே. சோதனை அம்சம்; உரையை எந்த சேவைக்கும் அனுப்பாது.","Approved small models only. Experimental. Model files stay in this browser; no prompts are transmitted.")}</p>
  <label className="block">{tr("இயக்க முறை","Routing mode")} <select value={mode} onChange={e=>setMode(e.target.value as EngineMode)} className="border rounded p-2">{(["AUTO","Offline","Shared","Cloud"] as const).map(m=><option key={m} value={m}>{m}</option>)}</select></label>
  <p role="status" className="text-sm">{mode==="Cloud"&&cloudEnabled?tr("Cloud தேர்வுக்கு ஒவ்வொரு கோரிக்கையிலும் தனி ஒப்புதல் அவசியம்.","Cloud selected: each prompt still requires separate network consent below."):route.mode?tr("தேர்வு: ","Policy selection: ")+route.mode:tr("இயக்கத் தடை: ","Routing blocked: ")+route.reason}</p>
  <p className="text-xs">{tr("சூப்பர் நிர்வாகி அங்கீகரித்த wasm-abi-v1 இயக்கிகளுக்கு மட்டுமே சோதனை ஆதரவு உள்ளது. பிற மாதிரிகள் இயங்காது. Shared முடக்கப்பட்டுள்ளது. Cloud தனி நிர்வாக அனுமதியும் ஒவ்வொரு கோரிக்கைக்கும் ஒப்புதலும் தேவை.","Only Super Admin approved wasm-abi-v1 executables have an experimental WASM runner. Other cached files are not runnable. Shared remains disabled. Cloud requires a separate Super Admin flag and one-time consent.")}</p>
  <NativeOfflinePanel owner={owner} language={language} enabled={browserNativeEnabled} mode={mode} onReadyChange={setNativeReady}/>
  <CloudInferencePanel owner={owner} language={language} enabled={cloudEnabled} mode={mode}/>
  {externalWasmEnabled&&activeWasm&&entries.find(m=>idOf(m)===activeWasm&&m.format==="wasm-abi-v1"&&status[activeWasm]?.status==="ready")&&<ExternalWasmPanel key={activeWasm} owner={owner} language={language} approved={entries} manifest={entries.find(m=>idOf(m)===activeWasm)!} mode={mode} onReadyChange={setWasmReady} onClose={()=>{setActiveWasm(null);setWasmReady(false);}}/>}
  {error&&<p role="alert">{error}</p>}
  {loading?<p>{tr("சரிபார்க்கப்படுகிறது","Checking devices and catalogue")}</p>:entries.length===0?<p>{tr("சூப்பர் நிர்வாகி இன்னும் மாதிரிகளை அங்கீகரிக்கவில்லை.","Super Admin has not approved any model.")}</p>:<div className="space-y-3">{entries.map(m=>{
   const key=idOf(m),state=status[key],compat=device?assessModel(m,device):"unknown";
   return <div key={key} className="border rounded p-3 space-y-2">
    <h3 className="font-semibold">{m.label}</h3>
    <p className="text-xs break-all">{m.id} / {m.revision} · {m.runtime} · {(m.bytes/1048576).toFixed(1)} MiB · {compat}</p>
    <p className="text-xs">{state?.status??"checking"} · {Math.round(100*modelProgress(state??{status:"absent",receivedBytes:0,totalBytes:m.bytes}))}%</p>
    <div className="flex gap-2">
     {state?.status==="ready"?<button disabled={!!busy} onClick={()=>void operate(m,"remove")} className="border rounded p-2">{tr("அகற்று","Remove")}</button>:<button disabled={!!busy||compat==="incompatible"} onClick={()=>void operate(m,"install")} className="border rounded p-2">{tr("சரிபார்த்து நிறுவு","Verify & install")}</button>}
     {externalWasmEnabled&&m.format==="wasm-abi-v1"&&state?.status==="ready"&&<button type="button" disabled={!!busy} className="border rounded p-2" onClick={()=>{setWasmReady(false);setActiveWasm(old=>old===key?null:key);}}>{activeWasm===key?tr("இயக்கியை மூடு","Close runner"):tr("உள்ளகமாக இயக்கு","Use offline WASM")}</button>}
     {busy===key&&<button className="border rounded p-2" onClick={()=>controller.current?.abort()}>{tr("நிறுத்து","Cancel")}</button>}
    </div>
   </div>;
  })}</div>}
 </section>;
}
