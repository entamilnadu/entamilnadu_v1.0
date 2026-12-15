"use client";
import {useEffect,useRef,useState} from "react";
import {readLocalDocument} from "@/lib/tamil-docs/local-import";
import TamilTextReview from "./TamilTextReview";

type Draft={title:string;text:string};
export default function LocalDocumentReview({language,disabled,active,apply,byteLimit}:{
 language:"ta"|"en";disabled:boolean;active:()=>boolean;
 apply:(draft:Draft)=>boolean;byteLimit?:number;
}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [draft,setDraft]=useState<Draft|null>(null);
 const [loading,setLoading]=useState(false),[error,setError]=useState(false);
 const input=useRef<HTMLTextAreaElement>(null),sequence=useRef(0);
 useEffect(()=>()=>{sequence.current++;},[]);
 function discard(){
  sequence.current++;setLoading(false);setDraft(null);setError(false);
 }
 async function read(file:File){
  if(disabled||!active())return;
  const ticket=++sequence.current;
  setLoading(true);setError(false);
  try{
   const next=await readLocalDocument(file);
   if(ticket===sequence.current&&active())setDraft(next);
  }catch{if(ticket===sequence.current&&active())setError(true);}
  finally{if(ticket===sequence.current)setLoading(false);}
 }
 const bytes=draft?new TextEncoder().encode(draft.text).length:0;
 return <div className="space-y-2">
  {!draft&&!loading&&<label>{byteLimit?tr("ஆவண உரையைப் பகிர்","Extract document text"):tr("கோப்பைத் திற","Import file")}
   <input type="file" accept=".txt,.json,.docx" disabled={disabled} onChange={e=>{
    const file=e.target.files?.[0];e.target.value="";if(file)void read(file);
   }}/>
  </label>}
  {loading&&<p role="status">{tr("படிக்கிறது…","Reading…")}</p>}
  {error&&<p role="alert">{tr("கோப்பைத் திறக்க முடியவில்லை","Unable to import file")}</p>}
  {draft&&<>
   <p>{byteLimit?tr("உரையை மட்டும் சரிபார்க்கவும். பகிரும் பெயர் shared.txt.","Review text only. The shared filename will be shared.txt."):
    tr("புதிய நகலைத் திறந்தால் தானியங்கு சேமிப்பு பொருந்தும்.","Opening a new copy uses your autosave setting.")}</p>
   <p>{tr("வடிவமைப்பும் படங்களும் சேராது.","Formatting and images are omitted.")}</p>
   <textarea className="w-full" rows={6} ref={input} readOnly aria-label={tr("இறக்குமதி முன்னோட்டம்","Import preview")} value={draft.text}/>
   <p>{bytes}{byteLimit?"/"+byteLimit:""} UTF-8 {tr("பைட்டுகள்","bytes")}</p>
   <button type="button" disabled={disabled} onClick={()=>{
    const el=input.current;
    if(el&&active()&&el.selectionStart!==el.selectionEnd)setDraft({...draft,text:el.value.slice(el.selectionStart,el.selectionEnd)});
   }}>{tr("தேர்வை மட்டும் வைத்திரு","Keep only selection")}</button>
   <TamilTextReview language={language} disabled={disabled} text={draft.text} apply={text=>setDraft({...draft,text})}/>
   <button type="button" disabled={disabled||!!byteLimit&&(bytes>byteLimit||!draft.text.trim())}
    onClick={()=>{if(active()&&apply(draft))discard();}}>
    {byteLimit?tr("உரைக் கோப்பைத் தயார் செய்","Prepare text file"):tr("புதிய நகலைத் திற","Open as new copy")}
   </button>
  </>}
  {(draft||loading)&&<button type="button" onClick={discard}>{tr("இறக்குமதியை ரத்து செய்","Discard import")}</button>}
 </div>;
}
