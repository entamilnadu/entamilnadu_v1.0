"use client";
import TamilTextReview from "../TamilTextReview";
import {useEffect,useRef,useState} from "react";
import {CLOUD_BODY_LIMIT,readCloudAnswer} from "@/lib/ai-engine/cloud-inference";
import {decideRoute,executeInference,type EngineMode,type LocalRunner,type RoutingContext} from "@/lib/ai-engine/route-policy";

export default function InferencePanel({owner,language,mode,enabled,runners}:{
 owner:string;language:"ta"|"en";mode:EngineMode;enabled:boolean;runners:LocalRunner[];
}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [choice,choose]=useState<LocalRunner|null>(null);
 const [input,setInput]=useState(""),[answer,setAnswer]=useState(""),[error,setError]=useState("");
 const [consent,setConsent]=useState(false),[busy,setBusy]=useState(false);
 const [register,setRegister]=useState<"pechu"|"senthamizh">("pechu");
 const active=useRef<AbortController|null>(null);
 const cloud=mode==="Cloud";
 const local=mode==="Offline"||mode==="AUTO";
 // A manually selected model disappearing must never silently redirect a draft to another runner.
 const runner=local?(choice?(runners.includes(choice)?choice:null):runners[0]??null):null;
 const limit=runner?.limit??4000;
 const policy:RoutingContext={mode,sensitivity:"private",offlineReady:!!runner,
  sharedApproved:false,cloudApproved:enabled,consentNetwork:cloud&&consent};
 const route=decideRoute(policy);
 const byteCount=runner?.byteLimit?new TextEncoder().encode(input).length:0;
 const oversized=!!runner?.byteLimit&&byteCount>runner.byteLimit;
 const valid=!!route.mode&&!!input.trim()&&input.length<=limit&&!oversized&&!busy;
 function cancel(){
  active.current?.abort();active.current=null;
  setBusy(false);setAnswer("");setConsent(false);
 }
 useEffect(()=>{
  const clear=()=>{cancel();setInput("");setError("");};
  const hide=()=>{if(document.visibilityState!=="visible")clear();};
  clear();
  document.addEventListener("visibilitychange",hide);
  document.addEventListener("freeze",clear);
  window.addEventListener("pagehide",clear);
  return ()=>{
   active.current?.abort();active.current=null;
   document.removeEventListener("visibilitychange",hide);
   document.removeEventListener("freeze",clear);
   window.removeEventListener("pagehide",clear);
  };
 },[runner,owner,mode,enabled]);
 async function run(){
  if(!valid||active.current||document.visibilityState!=="visible")return;
  setError("");setAnswer("");setConsent(false);
  if(cloud&&!window.confirm(tr("இந்தக் கேள்வியை எங்கள் சேவையகம் வழியாக வெளிப்புற AI நிறுவனத்திற்கு அனுப்பவா?",
   "Send this specific prompt through our server to a third-party AI provider?")))return;
  const job=new AbortController();
  active.current=job;setBusy(true);
  const current=()=>active.current===job&&!job.signal.aborted;
  try{
   const text=await executeInference<string>(policy,input,job.signal,{
    Offline:runner??undefined,
    Cloud:{async run(prompt,signal){
     const body=JSON.stringify({expectedAccountId:owner,mode:"Cloud",sensitivity:"private",consent:true,prompt,register});
     if(new TextEncoder().encode(body).length>CLOUD_BODY_LIMIT)throw Error("size");
     const response=await fetch("/api/ai/infer",{method:"POST",credentials:"same-origin",cache:"no-store",
      redirect:"error",signal,headers:{"Content-Type":"application/json"},body});
     if(!response.ok||!response.body)throw Error(response.status===429?"quota":response.status===409?"account":"unavailable");
     return readCloudAnswer(response.body,signal,partial=>{if(current())setAnswer(partial);});
    }}
   });
   if(!text.trim())throw Error("empty");
   if(current())setAnswer(text);
  }catch(e){
   if(current()){
    setAnswer("");
    const cause=e instanceof Error?e.message:"";
    setError(cause==="quota"?tr("இன்றைய பயன்பாட்டு வரம்பு முடிந்தது.","Daily cloud quota exhausted."):
     cause==="account"?tr("கணக்கு மாறிவிட்டது. மீண்டும் உள்நுழையவும்.","Account changed. Reopen Desktop and verify your account."):
     cause==="size"?tr("கேள்வியைச் சுருக்கவும்.","Shorten the prompt to fit the Cloud byte limit."):
     tr("பதில் கிடைக்கவில்லை. மீண்டும் முயலவும்.","Request failed. Check the selected runtime and try again."));
   }
  }finally{if(current()){active.current=null;setBusy(false);}}
 }
 return <section className="space-y-3 rounded border p-3" aria-label={tr("AI கேள்வி","AI prompt")}>
  {local&&runners.length>0&&<label className="block">{tr("உள்ளக மாதிரி","Local model")}
   <select className="block rounded border p-2" value={runner?runners.indexOf(runner):-1} disabled={busy}
    onChange={e=>choose(runners[Number(e.target.value)]??null)}>
    {!runner&&<option value={-1}>{tr("மாதிரியைத் தேர்ந்தெடுக்கவும்","Select a model")}</option>}
    {runners.map((r,i)=><option key={i} value={i}>{r.label}</option>)}
   </select>
  </label>}
  <p role="status">{mode==="Shared"?tr("பகிரப்பட்ட இயக்கத்திற்கு இன்னும் அனுமதி இல்லை.","Shared compute is awaiting approval."):
   cloud?enabled?tr("ஒவ்வொரு கேள்விக்கும் தனி ஒப்புதல் தேவை. ரகசியங்களைப் பகிர வேண்டாம்.","Each Cloud prompt needs separate consent. Keep confidential data off Cloud."):
    tr("Cloud இயக்கத்தை நிர்வாகி முடக்கியுள்ளார்.","Cloud is disabled by the Super Admin."):
   runner?tr("இந்தச் சாதனத்தில் மட்டும் இயங்கும். ","Runs only on this device. ")+runner.label:
    tr("முதலில் உள்ளக மாதிரியைத் தயாரிக்கவும்.","Prepare or select a local model first.")}</p>
  {(runner||cloud&&enabled)&&<>
   {cloud&&<label className="block">{tr("தமிழ் நடை","Tamil response register")}
    <select disabled={busy} value={register} onChange={e=>{setRegister(e.target.value as typeof register);setConsent(false);}}>
     <option value="pechu">{tr("பேச்சுத் தமிழ்","Conversational Tamil")}</option>
     <option value="senthamizh">{tr("செந்தமிழ்","Formal Tamil")}</option>
    </select>
   </label>}
   <label className="block">{tr("கேள்வி","Prompt")}
    <textarea className="block w-full rounded border p-2" rows={4} maxLength={limit} disabled={busy} value={input} aria-invalid={oversized}
     onChange={e=>{setInput(e.target.value);setConsent(false);setAnswer("");setError("");}}/>
   </label>
   {!!input&&<TamilTextReview language={language} text={input} disabled={busy} apply={value=>{
    if(active.current||document.visibilityState!=="visible")return;
    setConsent(false);setAnswer("");
    if(value.length>limit){setError(tr("மாற்றிய உரை மாதிரி வரம்பை மீறுகிறது.","The transformed text exceeds the model limit."));return;}
    setInput(value);setError("");
   }}/>}
   {runner?.byteLimit&&<p className="text-xs" role={oversized?"alert":undefined}>{byteCount}/{runner.byteLimit} UTF-8 {tr("பைட்டுகள்","bytes")} {oversized&&tr("கேள்வியைச் சுருக்கவும்.","Shorten the prompt.")}</p>}
   {cloud&&<label className="block"><input type="checkbox" checked={consent} disabled={busy||!input.trim()}
    onChange={e=>setConsent(e.target.checked)}/> {tr("இந்தக் கேள்வியை வெளிப்புற AI நிறுவனத்திற்கு அனுப்ப ஒப்புக்கொள்கிறேன்.","I consent to sending this prompt to an external AI provider.")}</label>}
   <button className="rounded border p-2" disabled={!valid} onClick={()=>void run()}>{cloud?tr("ஒப்புதலுடன் அனுப்பு","Send with consent"):tr("உள்ளகமாக இயக்கு","Run locally")}</button>
   {busy&&<button className="rounded border p-2" onClick={cancel}>{tr("நிறுத்து","Cancel")}</button>}
   {answer&&<pre aria-live="polite" className="whitespace-pre-wrap break-words">{answer}</pre>}
  </>}
  {error&&<p role="alert">{error}</p>}
 </section>;
}
