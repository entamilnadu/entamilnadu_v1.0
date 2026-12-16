"use client";
import {useEffect,useRef,useState} from "react";
import {readApprovedModels,sameApprovedArtifact,type ApprovedModel} from "@/lib/ai-engine/approved-catalogue";
import {prepareApprovedWasm,type WasmOfflineSession} from "@/lib/ai-engine/wasm-runtime";
import type {EngineMode,LocalRunner} from "@/lib/ai-engine/route-policy";

export default function ExternalWasmPanel({owner,language,manifest,mode,onReadyChange,onClose}:{owner:string;language:"ta"|"en";approved:ApprovedModel[];manifest:ApprovedModel;mode:EngineMode;onReadyChange:(ready:LocalRunner|null)=>void;onClose:()=>void}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [error,setError]=useState("");
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false);
 const session=useRef<WasmOfflineSession|null>(null),root=useRef<AbortController|null>(null),live=useRef(false);
 const generation=useRef(0);
 function dispose(){
  generation.current++;
  root.current?.abort();session.current?.close();
  session.current=null;root.current=null;
  setReady(false);onReadyChange(null);setBusy(false);
 }
 useEffect(()=>{
  live.current=true;
  const hide=()=>{if(document.visibilityState==="hidden"){dispose();setError(tr("மறைக்கப்பட்ட சாளரத்தில் இயக்கி மூடப்பட்டது.","Offline worker unloaded when tab became hidden."));}};
  document.addEventListener("visibilitychange",hide);
  document.addEventListener("freeze",dispose);
  window.addEventListener("pagehide",dispose);
  return()=>{live.current=false;generation.current++;document.removeEventListener("visibilitychange",hide);document.removeEventListener("freeze",dispose);window.removeEventListener("pagehide",dispose);root.current?.abort();session.current?.close();session.current=null;onReadyChange(null);};
 },[owner,manifest.id,manifest.revision]);
 useEffect(()=>{if(mode==="Cloud"||mode==="Shared")dispose();},[mode]);
 async function currentApproval(signal:AbortSignal):Promise<ApprovedModel[]>{
  const response=await fetch("/api/ai/models?purpose=execute",{cache:"no-store",credentials:"same-origin",redirect:"error",headers:{"X-Desktop-Account":owner},signal});
  if(!response.ok)throw Error("Model approval unavailable");
  const current=readApprovedModels((await response.json()).models);
  const matched=current.find(m=>sameApprovedArtifact(m,manifest));
  if(!matched||!["wasm-abi-v1","onnx-byte-v1"].includes(matched.format))throw Error("Model approval revoked");
  return current;
 }
 async function prepare(){
  if(root.current||busy||ready||document.visibilityState!=="visible"||mode==="Cloud"||mode==="Shared")return;
  setBusy(true);setError("");
  const control=new AbortController();root.current=control;
  const task=++generation.current;
  let candidate:WasmOfflineSession|undefined;
  try{
   const approved=await currentApproval(control.signal);
   if(!live.current||control.signal.aborted||task!==generation.current)return;
   const runner=candidate=await prepareApprovedWasm(owner,manifest,approved,control.signal);
   if(!live.current||control.signal.aborted||task!==generation.current){runner.close();return;}
   // A revoked artifact must never be activated after a slow WASM compile.
   await currentApproval(control.signal);
   if(!live.current||control.signal.aborted||task!==generation.current){runner.close();return;}
   session.current=runner;candidate=undefined;setReady(true);onReadyChange({
    label:manifest.label+(onnx?" (ONNX)":" (WASM)"),limit:onnx?512:2048,byteLimit:onnx?512:2048,
    async run(input,signal){
     const execution=AbortSignal.any([signal,control.signal]);
     const check=async()=>{
      await currentApproval(execution);
      if(execution.aborted||session.current!==runner||!runner.isOpen())throw Error("Worker closed");
     };
     try{
      await check();
      const result=await runner.run(input,execution);
      await check();
      return result;
     }catch(error){
      if(session.current===runner){
       dispose();
       if(!signal.aborted)setError(tr("அனுமதி அல்லது பதில் சரிபார்க்கப்படவில்லை. இயக்கி நிறுத்தப்பட்டது.","Approval or output validation failed. The runner was unloaded."));
      }
      throw error;
     }
    }
   });
  }catch{if(live.current&&task===generation.current){
   dispose();
   setError(tr("மாதிரியைத் தொடங்க முடியவில்லை. அனுமதி, கோப்பு மற்றும் உலாவி ஆதரவைச் சரிபார்க்கவும்.","Could not start the model. Check approval, file compatibility and browser support."));
  }}
  finally{candidate?.close();if(live.current&&task===generation.current)setBusy(false);}
 }
 const onnx=manifest.format==="onnx-byte-v1";
 return <section className="space-y-3 rounded border p-3" aria-label={onnx?tr("ONNX இயக்கி","ONNX runner"):tr("WASM இயக்கி","WASM runner")}>
  <h3 className="font-semibold">{tr("உள்ளக WASM இயக்கி","Offline WASM runner")}: {manifest.label}</h3>
  <p className="text-xs">{onnx?tr("ONNX உள்ளக இயக்கம். கேள்விக்கு 512 UTF-8 பைட்டுகள் வரை. ஒவ்வொரு முறையும் மாதிரி அனுமதி சரிபார்க்கப்படும்.","Local ONNX byte decoder. Prompts stay on this device. Each run requires online approval checks."):tr("உள்ளக WASM சோதனை இயக்கி.","Experimental wasm-abi-v1 text runner.")}</p>
  <div className="flex flex-wrap gap-2">{!ready?<button type="button" disabled={busy||mode==="Cloud"||mode==="Shared"} onClick={()=>void prepare()} className="rounded border p-2">{tr("சரிபார்த்து துவக்கு","Verify and start")}</button>:<button type="button" onClick={dispose} className="rounded border p-2">{tr("நிறுத்து","Unload")}</button>}
   <button type="button" onClick={onClose} className="rounded border p-2">{tr("மூடு","Close")}</button></div>
  {error&&<p role="alert" className="text-sm">{error}</p>}
 </section>;
}
