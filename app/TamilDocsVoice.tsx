"use client";

import {useEffect,useRef,useState} from "react";

type RecognitionResult={isFinal:boolean;0?:{transcript:string}};
type Recognition={
 lang:string;
 continuous:boolean;
 interimResults:boolean;
 processLocally?:boolean;
 onresult:((event:{resultIndex:number;results:ArrayLike<RecognitionResult>})=>void)|null;
 onend:(()=>void)|null;
 onerror:(()=>void)|null;
 start:()=>void;
 abort:()=>void;
};
type RecognitionConstructor={
 new():Recognition;
 available?:(options:{langs:string[];processLocally:boolean})=>Promise<string>;
};

type VoiceProps={
 dictation:boolean;readAloud:boolean;text:string;append:(value:string)=>void;
 language:"ta"|"en";disabled:boolean;onListening:(active:boolean)=>void;
 privateDocument:boolean;active:()=>boolean;subscribeLock?:(callback:()=>void)=>()=>void;
};

export default function TamilDocsVoice(props:VoiceProps){
 const {dictation,readAloud,text,language,disabled,privateDocument}=props;
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const latest=useRef(props);
 latest.current=props;
 const recognition=useRef<Recognition|null>(null);
 const utterance=useRef<SpeechSynthesisUtterance|null>(null);
 const pending=useRef<AbortController|null>(null);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const [listening,setListening]=useState(false);
 const [checking,setChecking]=useState(false);
 const [reading,setReading]=useState(false);
 const [error,setError]=useState("");

 function canUse(feature:"dictation"|"readAloud"){
  const current=latest.current;
  return current[feature]&&!current.disabled&&current.active()&&document.visibilityState==="visible";
 }

 function stopMic(){
  pending.current?.abort();
  pending.current=null;
  setChecking(false);
  const current=recognition.current;
  recognition.current=null;
  if(timer.current)clearTimeout(timer.current);
  timer.current=null;
  if(current){
   current.onresult=current.onend=current.onerror=null;
   try{current.abort();}catch{}
   latest.current.onListening(false);
  }
  setListening(false);
 }

 function stopRead(){
  const current=utterance.current;
  utterance.current=null;
  if(current){
   current.onend=current.onerror=null;
   speechSynthesis.cancel();
  }
  setReading(false);
 }

 useEffect(()=>{
  const stop=()=>{stopMic();stopRead();setError("");};
  const hide=()=>{if(document.visibilityState!=="visible")stop();};
  const detach=latest.current.subscribeLock?.(stop);
  document.addEventListener("visibilitychange",hide);
  document.addEventListener("freeze",stop);
  window.addEventListener("pagehide",stop);
  return()=>{
   detach?.();
   stopMic();stopRead();
   document.removeEventListener("visibilitychange",hide);
   document.removeEventListener("freeze",stop);
   window.removeEventListener("pagehide",stop);
  };
 },[]);
 useEffect(()=>{
  if(!dictation||disabled)stopMic();
  if(!readAloud||disabled)stopRead();
 },[dictation,readAloud,disabled]);
 useEffect(()=>{stopRead();},[text]);

 async function dictate(){
  if(!canUse("dictation"))return;
  if(recognition.current||pending.current){stopMic();return;}
  const browser=window as Window&{SpeechRecognition?:RecognitionConstructor;webkitSpeechRecognition?:RecognitionConstructor};
  const Constructor=browser.SpeechRecognition??browser.webkitSpeechRecognition;
  const localUnavailable=tr("சாதனத்தில் தமிழ் குரல் உள்ளீடு கிடைக்கவில்லை.","On-device Tamil dictation is unavailable.");
  if(!Constructor||(privateDocument&&typeof Constructor.available!=="function")){
   setError(privateDocument?localUnavailable:tr("குரல் உள்ளீடு கிடைக்கவில்லை","Speech recognition unavailable"));
   return;
  }
  if(!privateDocument&&!confirm(tr("உங்கள் குரல் உலாவி சேவைக்கு அனுப்பப்படலாம். தொடரவா?","Your audio may be sent to the browser speech service. Continue?")))return;
  stopRead();setError("");
  const check=new AbortController();
  pending.current=check;
  setChecking(true);
  try{
   if(privateDocument){
    const availability=await Constructor.available!({langs:["ta-IN"],processLocally:true});
    if(check.signal.aborted||!canUse("dictation"))return;
    if(availability!=="available"){setError(localUnavailable);return;}
   }
   if(check.signal.aborted||!canUse("dictation"))return;
   const current=new Constructor();
   if(privateDocument){
    if(!("processLocally" in current)){setError(localUnavailable);return;}
    current.processLocally=true;
    if(current.processLocally!==true){setError(localUnavailable);return;}
   }
   recognition.current=current;
   current.lang="ta-IN";
   current.continuous=true;
   current.interimResults=false;
   current.onresult=event=>{
    if(recognition.current!==current||!canUse("dictation"))return;
    const transcript:string[]=[];
    for(let i=event.resultIndex;i<event.results.length;i++){
     const result=event.results[i];
     if(result.isFinal&&result[0]?.transcript)transcript.push(result[0].transcript.trim());
    }
    const value=transcript.filter(Boolean).join(" ");
    if(value)latest.current.append(value);
   };
   current.onend=()=>{if(recognition.current===current)stopMic();};
   current.onerror=()=>{
    if(recognition.current!==current)return;
    stopMic();setError(tr("குரல் உள்ளீடு தோல்வி","Dictation failed"));
   };
   current.start();
   if(recognition.current!==current)return;
   setListening(true);
   latest.current.onListening(true);
   timer.current=setTimeout(stopMic,120000);
  }catch{
   if(!check.signal.aborted){
    stopMic();
    setError(privateDocument?localUnavailable:tr("குரல் உள்ளீடு தோல்வி","Dictation failed"));
   }
  }finally{
   if(pending.current===check){pending.current=null;setChecking(false);}
  }
 }

 function speak(){
  if(!canUse("readAloud"))return;
  if(utterance.current){stopRead();return;}
  if(!("speechSynthesis" in window)||!("SpeechSynthesisUtterance" in window)){
   setError(tr("வாசிப்பு கிடைக்கவில்லை","Speech synthesis unavailable"));return;
  }
  const voice=speechSynthesis.getVoices().find(item=>/^ta(?:-|$)/i.test(item.lang)&&(!privateDocument||item.localService===true));
  if(!voice){
   setError(privateDocument?tr("சாதனத்தில் தமிழ் குரல் கிடைக்கவில்லை.","On-device Tamil voice is unavailable."):
    tr("தமிழ் குரல் கிடைக்கவில்லை","Tamil voice unavailable"));
   return;
  }
  if(text.length>10000){setError(tr("10,000 எழுத்துகள் வரை வாசிக்கலாம்","Read aloud supports up to 10,000 characters"));return;}
  if(!privateDocument&&!voice.localService&&!confirm(tr("உரை குரல் சேவைக்கு அனுப்பப்படலாம். தொடரவா?","Text may be sent to the speech service. Continue?")))return;
  stopMic();setError("");
  try{
   const current=new SpeechSynthesisUtterance(text);
   current.voice=voice;
   current.lang=voice.lang;
   utterance.current=current;
   current.onend=()=>{if(utterance.current===current)stopRead();};
   current.onerror=()=>{
    if(utterance.current!==current)return;
    stopRead();setError(tr("வாசிப்பு தோல்வி","Read aloud failed"));
   };
   setReading(true);
   speechSynthesis.speak(current);
  }catch{
   stopRead();setError(tr("வாசிப்பு தோல்வி","Read aloud failed"));
  }
 }

 return <div role="group" aria-label={tr("தமிழ் குரல் கட்டுப்பாடுகள்","Tamil voice controls")} className="flex flex-wrap gap-3">
  {dictation&&<button type="button" disabled={disabled} onClick={()=>void dictate()}>
   {listening||checking?tr("குரலை நிறுத்து","Stop dictation"):tr("குரல் உள்ளீடு","Voice typing")}
  </button>}
  {readAloud&&<button type="button" disabled={disabled||!text.trim()} onClick={speak}>
   {reading?tr("வாசிப்பை நிறுத்து","Stop reading"):tr("உரக்க வாசி","Read aloud")}
  </button>}
  {checking&&<span role="status">{tr("சாதன ஆதரவைச் சரிபார்க்கிறது…","Checking on-device support…")}</span>}
  {error&&<span role="alert">{error}</span>}
 </div>;
}
