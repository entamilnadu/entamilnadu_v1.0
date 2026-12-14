"use client";
import {useEffect,useRef,useState} from "react";
import {readApprovedModels,sameApprovedArtifact,type ApprovedModel} from "@/lib/ai-engine/approved-catalogue";
import {prepareApprovedWasm,type WasmOfflineSession} from "@/lib/ai-engine/wasm-runtime";
import {executeInference,type EngineMode} from "@/lib/ai-engine/route-policy";

export default function ExternalWasmPanel({owner,language,manifest,mode,onReadyChange,onClose}:{owner:string;language:"ta"|"en";approved:ApprovedModel[];manifest:ApprovedModel;mode:EngineMode;onReadyChange:(ready:boolean)=>void;onClose:()=>void}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [input,setInput]=useState(""),[output,setOutput]=useState(""),[error,setError]=useState("");
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false);
 const session=useRef<WasmOfflineSession|null>(null),root=useRef<AbortController|null>(null),request=useRef<AbortController|null>(null),live=useRef(false);
 const generation=useRef(0);
 function dispose(){
  generation.current++;
  request.current?.abort();root.current?.abort();session.current?.close();
  session.current=null;root.current=null;request.current=null;
  setReady(false);onReadyChange(false);setInput("");setOutput("");setBusy(false);
 }
 useEffect(()=>{
  live.current=true;
  const hide=()=>{if(document.visibilityState==="hidden"){dispose();setError(tr("மறைக்கப்பட்ட சாளரத்தில் இயக்கி மூடப்பட்டது.","Offline worker unloaded when tab became hidden."));}};
  document.addEventListener("visibilitychange",hide);
  return()=>{live.current=false;generation.current++;document.removeEventListener("visibilitychange",hide);request.current?.abort();root.current?.abort();session.current?.close();session.current=null;onReadyChange(false);};
 },[owner,manifest.id,manifest.revision]);
 useEffect(()=>{request.current?.abort();setOutput("");},[mode]);
 async function currentApproval(signal:AbortSignal):Promise<ApprovedModel[]>{
  const response=await fetch("/api/ai/models",{cache:"no-store",credentials:"same-origin",signal});
  if(!response.ok)throw Error("Model approval unavailable");
  const current=readApprovedModels((await response.json()).models);
  const matched=current.find(m=>sameApprovedArtifact(m,manifest));
  if(!matched||matched.format!=="wasm-abi-v1")throw Error("Model approval revoked");
  return current;
 }
 async function prepare(){
  if(busy||ready)return;
  setBusy(true);setError("");
  const control=new AbortController();root.current=control;
  const task=++generation.current;
  try{
   const approved=await currentApproval(control.signal);
   if(!live.current||control.signal.aborted||task!==generation.current)return;
   const runner=await prepareApprovedWasm(owner,manifest,approved,control.signal);
   if(!live.current||control.signal.aborted||task!==generation.current){runner.close();return;}
   // A revoked artifact must never be activated after a slow WASM compile.
   await currentApproval(control.signal);
   if(!live.current||control.signal.aborted||task!==generation.current){runner.close();return;}
   session.current=runner;setReady(true);onReadyChange(true);
  }catch(e){if(live.current&&task===generation.current){dispose();setError(e instanceof Error?e.message:"Offline WASM unavailable");}}
  finally{if(live.current&&task===generation.current)setBusy(false);}
 }
 async function run(){
  if(busy||!ready||!session.current||!(mode==="AUTO"||mode==="Offline"))return;
  setBusy(true);setError("");setOutput("");
  const control=new AbortController();request.current=control;
  const task=++generation.current;
  try{
   await currentApproval(control.signal);
   if(!session.current?.isOpen()||control.signal.aborted||task!==generation.current)throw Error("Worker closed");
   const result=await executeInference<string>({mode,sensitivity:"private",offlineReady:true,sharedApproved:false,cloudApproved:false,consentNetwork:false},input,control.signal,{Offline:session.current});
   if(!live.current||control.signal.aborted||task!==generation.current)return;
   // A model revoked during execution must not publish its output to the Desktop.
   await currentApproval(control.signal);
   if(live.current&&!control.signal.aborted&&task===generation.current)setOutput(result);
  }catch(e){
   if(live.current&&task===generation.current){
    dispose();setError(e instanceof Error?e.message:"Offline WASM request failed");
   }
  }finally{if(live.current&&task===generation.current){setBusy(false);request.current=null;}}
 }
 return <section className="space-y-3 rounded border p-3" aria-label={tr("WASM இயக்கி","WASM runner")}>
  <h3 className="font-semibold">{tr("உள்ளக WASM இயக்கி","Offline WASM runner")}: {manifest.label}</h3>
  <p className="text-xs">{tr("இது wasm-abi-v1 சோதனை இயக்கி; ONNX/GGUF மொழிமாதிரி இல்லை. உரைகள் சேமிக்கப்படவோ எங்கள் சேவையகத்திற்கு அனுப்பப்படவோ மாட்டாது.","Experimental wasm-abi-v1 text ABI only—not a general ONNX/GGUF/LLM engine. Prompt and output remain ephemeral and are never sent to our server.")}</p>
  <div className="flex flex-wrap gap-2">{!ready?<button type="button" disabled={busy} onClick={()=>void prepare()} className="rounded border p-2">{tr("சரிபார்த்து துவக்கு","Verify and start")}</button>:<button type="button" onClick={dispose} className="rounded border p-2">{tr("நிறுத்து","Unload")}</button>}
   <button type="button" onClick={onClose} className="rounded border p-2">{tr("மூடு","Close")}</button></div>
  {ready&&<><textarea className="w-full rounded border p-2" rows={3} maxLength={2048} value={input} onChange={e=>setInput(e.target.value)} aria-label={tr("உள்ளகக் கேள்வி","Local WASM prompt")}/>
   <button type="button" disabled={busy||!input.trim()||!(mode==="AUTO"||mode==="Offline")} onClick={()=>void run()} className="rounded border p-2">{tr("இயக்கு","Run locally")}</button>
   {busy&&<button type="button" onClick={()=>{dispose();setError(tr("செயல் நிறுத்தப்பட்டது.","Execution cancelled."));}} className="rounded border p-2">{tr("நிறுத்து","Cancel")}</button>}
   {output&&<pre aria-live="polite" className="whitespace-pre-wrap break-words rounded border p-2 text-sm">{output}</pre>}</>}
  {error&&<p role="alert" className="text-sm">{error}</p>}
 </section>;
}
