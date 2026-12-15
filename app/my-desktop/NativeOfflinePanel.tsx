"use client";
import {useEffect,useRef,useState} from "react";
import {checkNativeAvailability,prepareNativeOffline,type NativeAvailability,type NativeOfflineSession} from "@/lib/ai-engine/browser-native-inference";
import type {EngineMode,LocalRunner} from "@/lib/ai-engine/route-policy";

export default function NativeOfflinePanel({owner,language,enabled,mode,onReadyChange}:{owner:string;language:"ta"|"en";enabled:boolean;mode:EngineMode;onReadyChange:(ready:LocalRunner|null)=>void}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [availability,setAvailability]=useState<NativeAvailability>("unavailable");
 const [ready,setReady]=useState(false);
 const [busy,setBusy]=useState<"prepare"|null>(null);
 const [progress,setProgress]=useState<number|null>(null);
 const [error,setError]=useState("");
 const session=useRef<NativeOfflineSession|null>(null);
 const preparation=useRef<AbortController|null>(null);
 const alive=useRef(false),epoch=useRef(0),previousMode=useRef(mode);
 useEffect(()=>{
  let current=true;alive.current=true;
  const currentEpoch=++epoch.current;
  setReady(false);setAvailability("unavailable");
  onReadyChange(null);
  if(enabled)void checkNativeAvailability().then(value=>{if(current&&currentEpoch===epoch.current)setAvailability(value);});
  const release=()=>{
   epoch.current++;preparation.current?.abort();session.current?.close();
   preparation.current=null;session.current=null;
   if(current){setBusy(null);setReady(false);setProgress(null);onReadyChange(null);}
  };
  const hide=()=>{if(document.visibilityState!=="visible")release();};
  const pagehide=()=>release();
  document.addEventListener("visibilitychange",hide);
  window.addEventListener("pagehide",pagehide);
  return()=>{current=false;alive.current=false;document.removeEventListener("visibilitychange",hide);window.removeEventListener("pagehide",pagehide);release();};
 },[owner,enabled,onReadyChange]);
 useEffect(()=>{
  if(previousMode.current!==mode){
   previousMode.current=mode;
   // Stop both model preparation and running prompts on any routing change.
   unload();
  }
 },[mode]);
 function unload(){
  epoch.current++;preparation.current?.abort();session.current?.close();
  preparation.current=null;session.current=null;
  setReady(false);onReadyChange(null);setProgress(null);setBusy(null);
 }
 async function prepare(){
  if(!enabled||busy||ready||mode==="Cloud"||mode==="Shared")return;
  const task=epoch.current;
  const state=await checkNativeAvailability();
  if(!alive.current||task!==epoch.current)return;
  setAvailability(state);
  if(state==="unavailable"){setError(tr("உலாவியில் உள்ளக AI இல்லை.","Built-in on-device AI is unavailable in this browser."));return;}
  const allowDownload=state==="downloadable"?window.confirm(tr("உலாவி இந்த சாதனத்தில் AI மாதிரியைப் பதிவிறக்கலாம். தொடரவா?","Your browser may download an on-device AI model. Continue?")):false;
  if(state==="downloadable"&&!allowDownload)return;
  const signal=new AbortController();preparation.current=signal;
  const generation=++epoch.current;
  setBusy("prepare");setError("");setProgress(null);
  try{
   const runtime=await prepareNativeOffline(signal.signal,allowDownload,p=>{if(alive.current&&generation===epoch.current)setProgress(Math.round(p*100));});
   if(!alive.current||signal.signal.aborted||generation!==epoch.current){runtime.close();return;}
   session.current=runtime;setReady(true);onReadyChange({
    label:"Browser AI",limit:4000,
    async run(input,signal){
     if(session.current!==runtime||signal.aborted)throw Error("Session closed");
     try{return await runtime.run(input,signal);}
     catch(error){if(session.current===runtime)unload();throw error;}
    }
   });
  }catch{if(alive.current&&generation===epoch.current)setError(tr("AI மாதிரியைத் திறக்க முடியவில்லை.","Could not initialize on-device AI."));}
  finally{if(alive.current&&generation===epoch.current){setBusy(null);if(!session.current)preparation.current=null;}}
 }
 if(!enabled)return <p className="text-xs">{tr("உள்ளக AI-க்கு சூப்பர் நிர்வாகி அனுமதி தேவை.","Built-in offline inference requires separate Super Admin approval.")}</p>;
 return <section className="space-y-2 rounded border p-3" aria-label={tr("உலாவியின் உள்ளக AI","Browser-native offline AI")}>
  <h3 className="font-semibold">{tr("உலாவியின் உள்ளக AI","Browser-native offline AI")}</h3>
  <p className="text-xs">{tr("இது பதிவிறக்கப்பட்ட வெளிப்புற மாதிரிகளிலிருந்து வேறானது. உரைகள் இந்தச் சாளரத்தில் மட்டுமே இருக்கும்; சேமிக்கப்படாது. மறுபயன்பாட்டுக்கு உலாவி மொழிமாதிரி வசதி தேவை.","This uses your browser's built-in local model, NOT downloaded catalogue weights. Prompts and responses are not saved or sent to our server. Browser Prompt API support is required.")}</p>
  <p className="text-xs">{tr("நிலை","Availability")}: {availability}; {tr("தயார்","Ready")}: {ready?tr("ஆம்","Yes"):tr("இல்லை","No")}</p>
  {!ready?<button type="button" disabled={!!busy||mode==="Cloud"||mode==="Shared"||availability==="unavailable"} onClick={()=>void prepare()} className="rounded border p-2">{tr("உள்ளக AI தொடங்கு","Prepare on-device AI")}</button>:<button type="button" onClick={unload} className="rounded border p-2">{tr("நினைவிலிருந்து அகற்று","Unload session")}</button>}
  {progress!==null&&<p role="status" className="text-xs">{tr("பதிவிறக்க முன்னேற்றம்","Browser download progress")}: {progress}%</p>}
  {error&&<p role="alert" className="text-sm">{error}</p>}
 </section>;
}
