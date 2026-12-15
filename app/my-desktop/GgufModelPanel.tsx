"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import type {Wllama as WllamaEngine} from "@wllama/wllama";
import {readApprovedModels,sameApprovedArtifact,type ApprovedModel} from "@/lib/ai-engine/approved-catalogue";
import {assessGgufModel,type DeviceCapabilities} from "@/lib/ai-engine/browser-capabilities";
import {verifyGgufBlobs} from "@/lib/ai-engine/gguf-runtime";
import type {EngineMode,LocalRunner} from "@/lib/ai-engine/route-policy";

function sizeLabel(bytes:number){return bytes>=1024*1024*1024?(bytes/1024/1024/1024).toFixed(2)+" GiB":(bytes/1024/1024).toFixed(0)+" MiB";}

export default function GgufModelPanel({models,device,owner,language,mode,onReadyChange}:{models:ApprovedModel[];device:DeviceCapabilities|null;owner:string;language:"ta"|"en";mode:EngineMode;onReadyChange:(ready:LocalRunner|null)=>void}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [selected,setSelected]=useState("");
 const [cached,setCached]=useState<{key:string;bytes:number}|null>(null);
 const [removing,setRemoving]=useState(false);
 const [cacheVersion,rescan]=useState(0);
 const [phase,setPhase]=useState<"idle"|"downloading"|"verifying"|"loading"|"ready"|"generating">("idle");
 const [progress,setProgress]=useState({loaded:0,total:0});
 const [error,setError]=useState("");
 const engine=useRef<WllamaEngine|null>(null);
 const operation=useRef<AbortController|null>(null);
 const alive=useRef(true);
 const generation=useRef(0);
 const activeModel=models.find(m=>m.id+"@"+m.revision===selected)??models[0];
 const opfsAvailable=typeof navigator!=="undefined"&&typeof navigator.storage?.getDirectory==="function";
 const readiness=device&&activeModel?(opfsAvailable?assessGgufModel(activeModel.bytes,device):"incompatible"):"unknown";
 const ready=phase==="ready"||phase==="generating";
 const activeKey=JSON.stringify(activeModel);
 const stored=cached?.key===activeKey?cached:null;
 const reuse=!!stored&&stored.bytes===activeModel?.bytes;
 const key=(m:ApprovedModel)=>m.id+"@"+m.revision;

 const stop=useCallback(async()=>{
  generation.current++;
  operation.current?.abort();
  operation.current=null;
  const instance=engine.current;
  engine.current=null;
  if(instance){try{await instance.exit();}catch{}}
  if(alive.current){setPhase("idle");setProgress({loaded:0,total:0});onReadyChange(null);}
 },[onReadyChange]);

 async function checkApproval(manifest:ApprovedModel,signal:AbortSignal){
  const response=await fetch("/api/ai/models?purpose=execute",{headers:{"X-Desktop-Account":owner},redirect:"error",cache:"no-store",credentials:"same-origin",signal});
  if(!response.ok)throw Error("Approved model catalogue could not be revalidated");
  const payload:unknown=await response.json();
  if(!payload||typeof payload!=="object"||!("models" in payload))throw Error("Malformed model catalogue");
  const current=readApprovedModels((payload as {models:unknown}).models);
  if(!current.some(m=>sameApprovedArtifact(m,manifest)&&m.format==="gguf"))throw Error("Super Admin approval has been revoked");
 }

 useEffect(()=>{
  let live=true;
  if(!activeModel||!opfsAvailable||phase!=="idle")return;
  const url=activeModel.url;
  void (async()=>{
   const {CacheManager}=await import("@wllama/wllama");
   const cache=new CacheManager();
   const name=await cache.getNameFromURL(url);
   const file=await cache.open(name);
   if(live)setCached(file?{key:activeKey,bytes:file.size}:null);
  })().catch(()=>{if(live)setCached(null);});
  return()=>{live=false;};
 },[activeKey,phase,opfsAvailable,cacheVersion]);

 async function removeCached(){
  if(!stored||phase!=="idle"||removing||!activeModel)return;
  if(!window.confirm(tr("இந்த உலாவியில் எல்லாக் கணக்குகளும் பயன்படுத்தும் இந்த GGUF கோப்பை மட்டும் அகற்றவா?",
   "Remove this GGUF file shared by all accounts in this browser?")+" "+activeModel.label))return;
  const task=generation.current;
  setRemoving(true);setError("");
  try{
   const {CacheManager}=await import("@wllama/wllama");
   const cache=new CacheManager();
   const name=await cache.getNameFromURL(activeModel.url);
   if(!alive.current||task!==generation.current)return;
   await cache.deleteMany(entry=>entry.name===name);
   if(await cache.open(name))throw Error("File still cached");
   if(alive.current&&task===generation.current)setCached(null);
  }catch{
   if(alive.current&&task===generation.current)setError(tr("மற்ற தாவல்களில் இயக்கியை மூடி மீண்டும் முயலவும்.","Close other runners and retry removing this file."));
  }finally{if(alive.current){setRemoving(false);rescan(n=>n+1);}}
 }
 async function start(){
  if(removing)return;
  if(!activeModel||!device||readiness!=="candidate"||phase!=="idle"||!(mode==="AUTO"||mode==="Offline"))return;
  if(!window.confirm(reuse?tr("சேமித்த மாதிரியைச் சரிபார்த்து இயக்கவா?","Verify and run the cached model without downloading weights?"):
   tr("அங்கீகரிக்கப்பட்ட GGUF மாதிரியை இந்த உலாவியில் பதிவிறக்கி உள்ளகமாக இயக்கவா? பெரிய பதிவிறக்கம் மற்றும் RAM பயன்பாடு ஏற்படும்.","Download this Super Admin-approved GGUF model to this browser and run it locally? This can use substantial bandwidth, storage and RAM.")))return;
  const task=++generation.current;
  const control=new AbortController();operation.current=control;
  setError("");setPhase("downloading");setProgress({loaded:0,total:activeModel.bytes});
  let instance:WllamaEngine|null=null;
  try{
   await checkApproval(activeModel,control.signal);
   const {Wllama}=await import("@wllama/wllama");
   if(control.signal.aborted||task!==generation.current)throw Error("Loading cancelled");
   instance=new Wllama({default:"/wllama/wllama.wasm"},{suppressNativeLog:true,parallelDownloads:1,allowOffline:false});
   engine.current=instance;
   let files:Blob[];
   if(reuse){
    const cache=instance.cacheManager;
    const file=await cache.open(await cache.getNameFromURL(activeModel.url));
    if(!file)throw Error("Cached file unavailable");
    files=[file];
   }else{
    const model=await instance.modelManager.downloadModel(activeModel.url,{
     signal:control.signal,
     progressCallback:({loaded,total})=>{if(alive.current&&!control.signal.aborted&&task===generation.current)setProgress({loaded,total});}
    });
    if(model.size!==activeModel.bytes)throw Error("Downloaded GGUF size differs from the approved manifest");
    files=await model.open();
   }
   if(control.signal.aborted||task!==generation.current)throw Error("Model download cancelled");
   setPhase("verifying");
   if(!(await verifyGgufBlobs(files,activeModel)))throw Error("GGUF SHA-256 or file header did not match the approved manifest");
   await checkApproval(activeModel,control.signal);
   if(control.signal.aborted||task!==generation.current)throw Error("Model loading cancelled");
   setPhase("loading");
   await instance.loadModel(files,{n_ctx:2048,n_batch:128,n_threads:1,n_gpu_layers:0});
   await checkApproval(activeModel,control.signal);
   if(control.signal.aborted||task!==generation.current)throw Error("Model approval changed during loading");
   const runner=instance;
   setPhase("ready");
   onReadyChange({
    label:activeModel.label+" (GGUF)",limit:4000,
    async run(input,signal){
     const check=async()=>{
      await checkApproval(activeModel,signal);
      if(signal.aborted||engine.current!==runner||task!==generation.current)throw Error("Generation cancelled");
     };
     try{
      await check();
      setPhase("generating");
      const stream=await runner.createChatCompletion({
       messages:[
        {role:"system",content:"You are EnTamilNadu's private offline assistant. Reply in the user's language. Prefer clear Tamil for Tamil questions. Do not claim access to current online information."},
        {role:"user",content:input}
       ],
       stream:true,abortSignal:signal,temperature:0.25,max_tokens:256
      });
      let text="";
      for await(const chunk of stream){
       if(signal.aborted||task!==generation.current)throw Error("Generation cancelled");
       const delta=chunk.choices?.[0]?.delta?.content;
       if(typeof delta==="string")text+=delta;
       if(text.length>12000)throw Error("Response exceeded the local output limit");
      }
      // Keep output private until the catalogue confirms approval after generation.
      await check();
      setPhase("ready");
      return text;
     }catch(error){if(engine.current===runner)await stop();throw error;}
    }
   });
  }catch(e){
   if(instance){try{await instance.exit();}catch{}}
   if(engine.current===instance)engine.current=null;
    if(alive.current&&task===generation.current){setPhase("idle");setError(e instanceof Error?e.message:"Local GGUF runtime unavailable");onReadyChange(null);}
  }finally{if(task===generation.current)operation.current=null;}
 }


 useEffect(()=>{
  alive.current=true;
  setError("");setPhase("idle");setProgress({loaded:0,total:0});onReadyChange(null);
  const poll=async()=>{
   if(!engine.current||!activeModel||document.visibilityState!=="visible")return;
   const control=new AbortController();
   try{await checkApproval(activeModel,control.signal);}
   catch{await stop();if(alive.current)setError(tr("அங்கீகாரம் சரிபார்க்கப்படவில்லை; உள்ளக இயக்கி நிறுத்தப்பட்டது.","Approval could not be revalidated; local runner stopped."));}
  };
  const visible=()=>{if(document.visibilityState==="hidden")void stop();else void poll();};
  document.addEventListener("visibilitychange",visible);
  const timer=window.setInterval(()=>void poll(),60000);
  return()=>{alive.current=false;generation.current++;operation.current?.abort();operation.current=null;const instance=engine.current;engine.current=null;if(instance)void instance.exit();onReadyChange(null);document.removeEventListener("visibilitychange",visible);window.clearInterval(timer);};
 },[owner,activeKey,onReadyChange,stop]);
 useEffect(()=>{if(mode!=="AUTO"&&mode!=="Offline"&&phase!=="idle")void stop();},[mode,phase,stop]);


 return <section className="space-y-3 rounded border p-3" aria-label={tr("GGUF உள்ளக மொழி மாதிரி","GGUF local language model")}>
  <h3 className="font-semibold">{tr("உள்ளக GGUF மொழி மாதிரி","Local GGUF language model")}</h3>
  <p className="text-xs">{tr("மாதிரி கோப்புகள் Hugging Face-இலிருந்து நேரடியாக இந்த உலாவியின் உள்ளக மாதிரி சேமிப்பகத்தில் பதிவிறக்கப்படும். கேள்விகளும் பதில்களும் இந்தச் சாதனத்திலேயே செயலாக்கப்படும்; எங்கள் சேவையகத்திற்கோ AI வழங்குநருக்கோ அனுப்பப்படாது.","Model bytes download directly from the pinned Hugging Face source into this browser's OPFS cache. Prompts and outputs run locally and are not sent to EnTamilNadu servers or an AI provider.")}</p>
  <label className="block text-sm">{tr("அங்கீகரிக்கப்பட்ட மாதிரி","Approved model")}
   <select className="mt-1 w-full rounded border p-2" value={key(activeModel)} disabled={removing||phase!=="idle"} onChange={e=>setSelected(e.target.value)}>
    {models.map(m=><option key={key(m)} value={key(m)}>{m.label} · {sizeLabel(m.bytes)}</option>)}
   </select>
  </label>
  <p className="text-xs">{activeModel?.id}@{activeModel?.revision} · {activeModel?sizeLabel(activeModel.bytes):""} · {readiness}</p>
  {!opfsAvailable&&<p role="alert" className="text-sm">{tr("இந்த உலாவி பாதுகாப்பான OPFS சேமிப்பகத்தை வழங்கவில்லை; GGUF பதிவிறக்கம் தடுக்கப்பட்டுள்ளது.","This browser does not expose secure OPFS storage; GGUF download is blocked.")}</p>}
  {readiness==="incompatible"&&opfsAvailable&&<p role="alert" className="text-sm">{tr("இந்தச் சாதனத்தில் போதிய RAM அல்லது சேமிப்பிடம் இல்லை.","This device does not meet the conservative RAM/storage requirements.")}</p>}
  {readiness==="unknown"&&<p className="text-sm">{tr("சாதன RAM/சேமிப்பிட மதிப்பீடு கிடைக்கவில்லை; பதிவிறக்கம் தடுக்கப்பட்டுள்ளது.","Device RAM/storage estimates are unavailable; download is blocked.")}</p>}
  {phase==="downloading"||phase==="verifying"||phase==="loading"?<div className="space-y-2"><p className="text-sm">{phase==="downloading"?tr("பதிவிறக்கப்படுகிறது","Downloading"):phase==="verifying"?tr("SHA-256 சரிபார்க்கப்படுகிறது","Verifying SHA-256") :tr("WASM மாதிரி ஏற்றப்படுகிறது","Loading WASM model")}</p><progress className="w-full" max={Math.max(1,progress.total)} value={Math.min(progress.loaded,progress.total||0)}/><p className="text-xs">{sizeLabel(progress.loaded)} / {sizeLabel(progress.total||activeModel?.bytes||0)}</p><button className="rounded border p-2" onClick={()=>void stop()}>{tr("நிறுத்து","Cancel")}</button></div>:null}
  {phase==="idle"?<button className="rounded border p-2" disabled={removing||readiness!=="candidate"||!(mode==="AUTO"||mode==="Offline")} onClick={()=>void start()}>{reuse?tr("சேமித்த மாதிரியைச் சரிபார்த்து இயக்கு","Verify & load cached model"):tr("பதிவிறக்கி உள்ளகமாக இயக்கவும்","Download & load locally")}</button>:null}
  {ready&&<button className="rounded border p-2" onClick={()=>void stop()}>{tr("இயக்கியை நிறுத்து","Unload runner")}</button>}
  {stored&&phase==="idle"&&<button disabled={removing} className="rounded border p-2" onClick={()=>void removeCached()}>{tr("GGUF கோப்பை அகற்று","Remove cached GGUF")} · {sizeLabel(stored.bytes)}</button>}
  <p className="text-xs">{tr("GGUF கோப்பு இந்த உலாவியில் பகிரப்படுகிறது. தளத் தரவை அழித்தால் பெட்டகமும் ஆவணங்களும் அழியும்.","GGUF storage is shared in this browser. Clearing site data can erase your vault and documents.")}</p>
  {error&&<p role="alert" className="text-sm">{error}</p>}
 </section>;
}
