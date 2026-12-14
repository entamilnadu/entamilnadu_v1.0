"use client";
import {useEffect,useRef,useState} from "react";
import {createCloudStreamDecoder} from "@/lib/ai-engine/cloud-inference";
import type {EngineMode} from "@/lib/ai-engine/route-policy";

/** Nothing is sent until Cloud mode, an explicit checkbox and a second confirmation.
 * The underlying server rechecks account, feature policy, per-request consent and quota.
 */
export default function CloudInferencePanel({owner,language,mode,enabled}:{owner:string;language:"ta"|"en";mode:EngineMode;enabled:boolean}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [input,setInput]=useState(""),[answer,setAnswer]=useState(""),[error,setError]=useState("");
 const [consented,setConsented]=useState(false),[register,setRegister]=useState<"pechu"|"senthamizh">("pechu"),[busy,setBusy]=useState(false);
 const active=useRef<AbortController|null>(null),generation=useRef(0);
 const available=enabled&&mode==="Cloud";
 useEffect(()=>{
  generation.current++;
  active.current?.abort();active.current=null;
  setInput("");setAnswer("");setError("");setBusy(false);setConsented(false);
 },[owner,enabled]);
 useEffect(()=>{
  generation.current++;active.current?.abort();active.current=null;
  setInput("");setAnswer("");setError("");setConsented(false);setBusy(false);
 },[mode]);
 useEffect(()=>{
  const hide=()=>{if(document.visibilityState!=="visible"){
   generation.current++;active.current?.abort();active.current=null;
   setInput("");setAnswer("");setError("");setBusy(false);setConsented(false);
  }};
  const pageHide=()=>{
   generation.current++;active.current?.abort();active.current=null;
   setInput("");setAnswer("");setError("");setConsented(false);setBusy(false);
  };
  const unload=()=>{generation.current++;active.current?.abort();active.current=null;};
  document.addEventListener("visibilitychange",hide);
  window.addEventListener("pagehide",pageHide);
  return()=>{unload();document.removeEventListener("visibilitychange",hide);window.removeEventListener("pagehide",pageHide);};
 },[]);
 async function run(){
  if(!available||busy||!consented||!input.trim())return;
  const agreed=window.confirm(tr(
   "இந்தக் கோரிக்கை உங்கள் சாதனத்தை விட்டு வெளியேறி, எங்கள் சேவையகத்திலிருந்து அங்கீகரிக்கப்பட்ட மூன்றாம் தரப்பு AI வழங்குநருக்கு அனுப்பப்படும். தனிப்பட்ட தகவலைப் பகிர விரும்புகிறீர்களா?",
   "Your prompt will leave this device and be transmitted by our server to a configured third-party AI provider. Do you consent to sending this specific prompt?"
  ));
  setConsented(false);
  if(!agreed)return;
  const job=new AbortController();active.current?.abort();active.current=job;
  const requestId=++generation.current;
  setAnswer("");setError("");setBusy(true);
  try{
   const response=await fetch("/api/ai/infer",{method:"POST",credentials:"same-origin",cache:"no-store",signal:job.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:"Cloud",sensitivity:"private",consent:true,prompt:input,register})});
   if(!response.ok||!response.body)throw Error(response.status===429?"quota":response.status===503?"unavailable":"rejected");
   const reader=response.body.getReader();
   const decoder=new TextDecoder("utf-8",{fatal:true});
   const events=createCloudStreamDecoder();
   let text="",done=false;
   try{
    while(!done){
     const next=await reader.read();
     if(next.done)break;
     if(job.signal.aborted||generation.current!==requestId)throw Error("cancelled");
     const chunk=events.push(decoder.decode(next.value,{stream:true}));
     text+=chunk.text;done=chunk.done;
     setAnswer(text);
    }
    if(!done){
     const final=events.push(decoder.decode());text+=final.text;done=final.done;
    }
    if(!done&&!job.signal.aborted)throw Error("incomplete");
    if(!text.trim())throw Error("empty");
    if(!job.signal.aborted&&generation.current===requestId)setAnswer(text);
   }finally{
    if(!done)void reader.cancel().catch(()=>{});
    reader.releaseLock();
   }
  }catch(e){
   if(!job.signal.aborted&&generation.current===requestId){
    setAnswer("");
    const cause=e instanceof Error?e.message:"rejected";
    setError(cause==="quota"?tr("இன்றைய வரம்பு முடிந்தது.","Daily cloud quota exhausted."):
      tr("மேக AI கோரிக்கை தோல்வி. அனுமதி, வழங்குநர் அல்லது இணைப்பைச் சரிபார்க்கவும்.","Cloud request failed or was incomplete. Check permissions, configured provider or connection."));
   }
  }finally{
   if(generation.current===requestId){setBusy(false);active.current=null;}
  }
 }
 return <section className="space-y-3 rounded border p-3" aria-label={tr("மேக AI தனியுரிமை","Cloud AI consent")}>
  <h3 className="font-semibold">{tr("மேக AI — வெளி சேவைக்கு அனுப்பு","Cloud AI — third-party transmission")}</h3>
  <p className="text-sm">{tr(
   "Offline/AUTO முறையில் இந்தத் தகவல் வெளியே அனுப்பப்படாது. Cloud முறையில் மட்டுமே, ஒவ்வொரு முறையும் உங்கள் வெளிப்படையான ஒப்புதலுக்குப் பிறகு, கோரிக்கை மூன்றாம் தரப்பு AI சேவைக்குச் செல்கிறது. கடவுச்சொற்கள் அல்லது தனிப்பட்ட ஆவணங்களை உள்ளிட வேண்டாம்.",
   "Offline/AUTO never transmits this prompt. In Cloud mode, each prompt is sent through our server to a configured third-party AI provider only after your explicit consent. Do not paste passwords or confidential documents."
  )}</p>
  {!enabled?<p className="text-xs">{tr("சூப்பர் நிர்வாகி Cloud AI-ஐ அனுமதிக்கவில்லை.","Super Admin has not enabled Cloud inference.")}</p>:
  <div className="space-y-3">
   <label className="block text-sm">{tr("பதில் நடை","Tamil response register")}
    <select value={register} disabled={busy} onChange={e=>setRegister(e.target.value as "pechu"|"senthamizh")} className="block rounded border p-2">
     <option value="pechu">{tr("பேச்சுத் தமிழ்","Conversational Tamil")}</option>
     <option value="senthamizh">{tr("செந்தமிழ்","Formal Tamil")}</option>
    </select>
   </label>
   <label className="block text-sm">{tr("மேக AI கோரிக்கை","Cloud prompt")}
    <textarea className="mt-1 w-full rounded border p-2" rows={4} value={input} maxLength={4000} disabled={busy||mode!=="Cloud"}
     onChange={e=>{setInput(e.target.value);setConsented(false);setAnswer("");}}/>
   </label>
   <label className="flex gap-2 text-sm">
    <input type="checkbox" disabled={busy||mode!=="Cloud"||!input.trim()} checked={consented} onChange={e=>setConsented(e.target.checked)}/>
    <span>{tr("இந்தக் கோரிக்கையை மூன்றாம் தரப்பு AI சேவைக்கு அனுப்ப ஒப்புக்கொள்கிறேன்.","I consent to sending this specific prompt to an external AI provider.")}</span>
   </label>
   <button type="button" className="rounded border px-3 py-2" disabled={!available||busy||!input.trim()||!consented} onClick={()=>void run()}>{busy?tr("பதில் பெறப்படுகிறது…","Generating…"):tr("ஒப்புதலுடன் அனுப்பு","Send with consent")}</button>
   {busy&&<button type="button" className="ml-2 rounded border px-3 py-2" onClick={()=>{generation.current++;active.current?.abort();active.current=null;setBusy(false);setAnswer("");}}>{tr("நிறுத்து","Cancel")}</button>}
   {mode!=="Cloud"&&<p className="text-xs">{tr("வெளி சேவையைப் பயன்படுத்த Cloud முறையைத் தேர்வு செய்யவும்.","Select Cloud mode to enable external transmission.")}</p>}
   {answer&&<pre aria-live="polite" className="whitespace-pre-wrap break-words rounded border p-2 text-sm">{answer}</pre>}
   {error&&<p role="alert" className="text-sm">{error}</p>}
  </div>}
 </section>;
}
