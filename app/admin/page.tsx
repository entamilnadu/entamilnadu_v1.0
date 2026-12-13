"use client";
import {useEffect,useState} from "react";
import {FEATURE_DEFAULTS,resolveFeatureFlags,type FeatureFlags,type FeatureKey} from "@/lib/feature-flags";
export default function AdminPage(){
 const [audit,setAudit]=useState<{id:number;previous_flags:Record<string,boolean>;new_flags:Record<string,boolean>;changed_at:string}[]>([]);
 const [revision,setRevision]=useState(""),[token,setToken]=useState(""),[flags,setFlags]=useState<FeatureFlags|null>(null),[busy,setBusy]=useState(false),[status,setStatus]=useState("");
 useEffect(()=>{if(!flags)return;const timer=window.setTimeout(()=>{setToken("");setFlags(null);setAudit([]);setRevision("");setStatus("Session locked. Enter token again.");},15*60*1000);return()=>window.clearTimeout(timer);},[flags,revision]);
 async function loadAudit(){setBusy(true);try{const r=await fetch("/api/admin/features?audit=1",{headers:{Authorization:"Bearer "+token},cache:"no-store"});if(!r.ok)throw Error("Audit unavailable");setAudit((await r.json()).events);}catch{setStatus("Audit unavailable");}finally{setBusy(false);}}
 async function request(save:boolean){
 setBusy(true);setStatus("");
 try{
 const response=await fetch("/api/admin/features",{method:save?"PUT":"GET",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},...(save?{body:JSON.stringify({flags,revision})}:{})});
 if(!response.ok)throw new Error(response.status===409?"Configuration changed. Reload before saving.":"Request failed ("+response.status+")");
 const data=await response.json();setFlags(data.flags);setRevision(data.revision);setStatus(save?"Configuration saved":"Configuration loaded");
 }catch(e){setStatus(e instanceof Error?e.message:"Request failed");}finally{setBusy(false);}
 }
 return <main className="mx-auto max-w-xl space-y-4 p-6"><h1 className="text-xl font-semibold">Platform feature management</h1><label className="block">Super admin token<input type="password" autoComplete="off" disabled={busy} value={token} onChange={e=>{setToken(e.target.value);setFlags(null);}} className="block w-full rounded border p-3"/></label><button disabled={busy||!token} onClick={()=>request(false)} className="rounded bg-terracotta p-3 text-white">Load configuration</button>{flags&&<><div className="divide-y rounded border">{(Object.keys(FEATURE_DEFAULTS) as FeatureKey[]).map(key=><label key={key} className="flex items-center justify-between p-3">{key}<input type="checkbox" checked={flags[key]} disabled={busy} onChange={e=>setFlags(old=>old?resolveFeatureFlags({...old,[key]:e.target.checked}):null)}/></label>)}</div><button disabled={busy} onClick={()=>request(true)} className="rounded bg-terracotta p-3 text-white">Save changes</button><button disabled={busy} onClick={()=>setFlags(resolveFeatureFlags(null))} className="ml-3 rounded border p-3">Restore defaults (unsaved)</button><button disabled={busy} onClick={()=>{setToken("");setFlags(null);setAudit([]);setStatus("");}} className="ml-3 rounded border p-3">Lock</button><button disabled={busy} onClick={loadAudit} className="rounded border p-3">Load audit history</button>{audit.map(event=><details key={event.id} className="rounded border p-2"><summary>{new Date(event.changed_at).toLocaleString()}</summary><pre className="overflow-auto text-xs">{JSON.stringify({before:event.previous_flags,after:event.new_flags},null,2)}</pre></details>)}</>}<p role="status">{status}</p></main>;
}
