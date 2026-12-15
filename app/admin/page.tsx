"use client";
import {useEffect,useRef,useState} from "react";
import {FEATURE_DEFAULTS,resolveFeatureFlags,type FeatureFlags,type FeatureKey} from "@/lib/feature-flags";
export default function AdminPage(){
 const [audit,setAudit]=useState<{id:number;previous_flags:Record<string,boolean>;new_flags:Record<string,boolean>;changed_at:string}[]>([]);
 const [revision,setRevision]=useState(""),[token,setToken]=useState(""),[flags,setFlags]=useState<FeatureFlags|null>(null),[busy,setBusy]=useState(false),[status,setStatus]=useState("");
 const generation=useRef(0);
 const [modelList,setModelList]=useState<Array<{id:string;revision:string;label:string;approved:boolean;runtime:string;format:string;bytes:number;sha256:string;url:string}>>([]);
 const [modelDraft,setModelDraft]=useState('{"id":"","revision":"","runtime":"wasm","format":"artifact","bytes":0,"sha256":"","label":"","url":""}');
 const [modelApproved,setModelApproved]=useState(false);
 const [modelStatus,setModelStatus]=useState("");
 async function modelRequest(action:"GET"|"POST"|"DELETE",selection?:{id:string;revision:string}){
  const g=generation.current;setBusy(true);setModelStatus("");
  try{
   const body=action==="POST"?JSON.stringify({model:JSON.parse(modelDraft),approved:modelApproved}):action==="DELETE"?JSON.stringify(selection):undefined;
   const response=await fetch("/api/admin/models",{method:action,headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},body,cache:"no-store"});
   if(!response.ok)throw Error("Model catalogue operation failed ("+response.status+")");
   const result=await response.json();
   if(g===generation.current){
    if(action==="GET")setModelList(result.models||[]);
    else setModelStatus(action==="POST"?"Model saved. Reload the catalogue.":"Approval revoked. Reload the catalogue.");
   }
  }catch(e){if(g===generation.current)setModelStatus(e instanceof Error?e.message:"Model catalogue unavailable");}
  finally{if(g===generation.current)setBusy(false);}
 }
 function lock(){generation.current++;setToken("");setFlags(null);setAudit([]);setModelList([]);setModelDraft('{"id":"","revision":"","runtime":"wasm","format":"artifact","bytes":0,"sha256":"","label":"","url":""}');setRevision("");setBusy(false);setStatus("Session locked. Enter token again.");}
 useEffect(()=>{if(!flags)return;const timer=window.setTimeout(lock,15*60*1000);return()=>window.clearTimeout(timer);},[flags,revision]);
 async function loadAudit(){const g=generation.current;setBusy(true);try{const r=await fetch("/api/admin/features?audit=1",{headers:{Authorization:"Bearer "+token},cache:"no-store"});if(!r.ok)throw Error("Audit unavailable");const data=await r.json();if(g===generation.current)setAudit(data.events);}catch{if(g===generation.current)setStatus("Audit unavailable");}finally{if(g===generation.current)setBusy(false);}}
 async function request(save:boolean){
 const g=generation.current;setBusy(true);setStatus("");
 try{
 const response=await fetch("/api/admin/features",{method:save?"PUT":"GET",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},...(save?{body:JSON.stringify({flags,revision})}:{})});
 if(!response.ok)throw new Error(response.status===409?"Configuration changed. Reload before saving.":"Request failed ("+response.status+")");
 const data=await response.json();if(g!==generation.current)return;setFlags(resolveFeatureFlags(data.flags));setRevision(data.revision);setStatus(save?"Configuration saved":"Configuration loaded");
 }catch(e){if(g===generation.current)setStatus(e instanceof Error?e.message:"Request failed");}finally{if(g===generation.current)setBusy(false);}
 }
 return <main className="mx-auto max-w-xl space-y-4 p-6"><h1 className="text-xl font-semibold">Platform feature management</h1><label className="block">Super admin token<input type="password" autoComplete="off" disabled={busy} value={token} onChange={e=>{generation.current++;setToken(e.target.value);setFlags(null);setAudit([]);setRevision("");}} className="block w-full rounded border p-3"/></label><button disabled={busy||!token} onClick={()=>request(false)} className="rounded bg-terracotta p-3 text-white">Load configuration</button>{flags&&<><div className="divide-y rounded border">{(Object.keys(FEATURE_DEFAULTS) as FeatureKey[]).map(key=><label key={key} className="flex items-center justify-between p-3">{key==="pos"?<span>Account-isolated POS (experimental)<small className="block">Requires My Desktop, login, Our Shop and Instant Apps. Manual payment recording only; no bank/UPI verification.</small></span>:key==="desktopVault"?<span>Desktop vault (experimental)<small className="block">Requires login, My Desktop and build-time preview switch.</small></span>:key==="myConnect"?<span>My Connect peer identity (experimental)<small className="block">Requires login, My Desktop, the encrypted vault and a manual public-key registry migration. Signaling and WebRTC remain disabled.</small></span>:key==="privateMcp"?<span>Private MCP local consent (experimental)<small className="block">Browser-local read-only access to selected encrypted documents for five minutes. No network MCP transport.</small></span>:key==="cloudInference"?<span>Consented Cloud AI (experimental)<small className="block">Requires login, My Desktop, Model Manager, durable Redis quotas and configured AI provider credentials. Every private prompt requires explicit one-time consent before transmission.</small></span>:key==="browserNativeInference"?<span>Browser-built-in Offline AI (experimental)<small className="block">Requires login, My Desktop and Model Manager; browser may download a local AI model after explicit user approval. Not the approved external model catalogue.</small></span>:key==="externalWasmInference"?<span>Approved local GGUF / ONNX / WASM inference (experimental)<small className="block">Only approved GGUF models, onnx-byte-v1 decoders and wasm-abi-v1 executables. Generic artifacts cannot run.</small></span>:key==="publicToolApi"?<span>Public Instant Tools API<small className="block">Read-only discovery and deterministic calculations. Requires Redis-backed quotas; sends user inputs to our server.</small></span>:key==="publicToolMcp"?<span>Public MCP tools<small className="block">Stateless 2025-11-25 JSON-RPC, deterministic public tools only, Redis quotas. Never expose private workspace.</small></span>:key}<input type="checkbox" checked={flags[key]} disabled={busy||(key==="pos"&&(!flags.myDesktop||!flags.login||!flags.ourShop||!flags.instantApps))||(key==="desktopVault"&&(!flags.login||!flags.myDesktop))||(key==="myConnect"&&(!flags.login||!flags.myDesktop||!flags.desktopVault))||(key==="privateMcp"&&(!flags.login||!flags.myDesktop||!flags.desktopVault||!flags.myConnect))||((key==="browserNativeInference"||key==="externalWasmInference"||key==="cloudInference")&&!flags.modelManager)||((key==="publicToolApi"||key==="publicToolMcp")&&!flags.instantApps)} onChange={e=>setFlags(old=>old?resolveFeatureFlags({...old,[key]:e.target.checked}):null)}/></label>)}</div><button disabled={busy} onClick={()=>request(true)} className="rounded bg-terracotta p-3 text-white">Save changes</button><button disabled={busy} onClick={()=>setFlags(resolveFeatureFlags(null))} className="ml-3 rounded border p-3">Restore defaults (unsaved)</button><button onClick={lock} className="ml-3 rounded border p-3">Lock</button><button disabled={busy} onClick={loadAudit} className="rounded border p-3">Load audit history</button>{audit.map(event=><details key={event.id} className="rounded border p-2"><summary>{new Date(event.changed_at).toLocaleString()}</summary><pre className="overflow-auto text-xs">{JSON.stringify({before:event.previous_flags,after:event.new_flags},null,2)}</pre></details>)}
 <section className="space-y-3 rounded border p-3">
  <h2 className="font-semibold">Approved AI Model Catalogue</h2>
  <p className="text-sm">Model Manager is disabled by default. Apply supabase/model-catalogue.sql and then supabase/model-catalogue-gguf.sql before approving GGUF models. URLs must be pinned to an immutable Hugging Face revision, with SHA-256 and exact byte length. GGUF uses format "gguf", runtime "wasm", a single .gguf file, a matching 40-character revision, and a maximum 1 GiB size. No model is approved automatically.</p>
  <button disabled={busy} onClick={()=>void modelRequest("GET")} className="rounded border p-2">Load catalogue</button>
  <label className="block">Model manifest (JSON)
   <textarea rows={8} spellCheck={false} value={modelDraft} onChange={e=>setModelDraft(e.target.value)} className="block w-full rounded border p-2 font-mono text-xs"/>
  </label>
  <label className="flex items-center gap-2"><input type="checkbox" checked={modelApproved} onChange={e=>setModelApproved(e.target.checked)}/>Approve this revision</label>
  <button disabled={busy} onClick={()=>void modelRequest("POST")} className="rounded border p-2">Save model revision</button>
  {modelList.map(item=><div key={item.id+":"+item.revision} className="space-y-1 border-t pt-2">
   <p className="break-all text-xs">{item.id}@{item.revision} — {item.label} — {item.format} — {item.approved?"Approved":"Blocked"}</p>
   <button disabled={busy||!item.approved} onClick={()=>void modelRequest("DELETE",{id:item.id,revision:item.revision})} className="rounded border p-2 text-sm">Revoke approval</button>
  </div>)}
  <p role="status">{modelStatus}</p>
 </section></>}<p role="status">{status}</p></main>;
}
