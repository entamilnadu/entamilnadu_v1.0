"use client";
import {useEffect,useRef,useState} from "react";
import type {VaultSession} from "@/lib/desktop-vault/session";
import {accountDocumentStorage} from "@/lib/tamil-docs/account-storage";
import {validPeerText} from "@/lib/my-connect/peer-text";
import TamilTextReview from "../TamilTextReview";

export default function DocumentExcerpt({session,active,language,close,stage,limits}:{
 session:VaultSession;active:()=>boolean;language:"ta"|"en";close:()=>void;stage:(value:string)=>void;
 limits?:{characters:number;bytes?:number};
}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [titles,setTitles]=useState<{id:string;title:string;revision:number}[]>([]);
 const [status,setStatus]=useState<"loading"|"ready"|"error">("loading");
 const [source,setSource]=useState(""),[excerpt,setExcerpt]=useState("");
 const byteCount=new TextEncoder().encode(excerpt).length;
 const canStage=limits?!!excerpt.trim()&&excerpt.length<=limits.characters&&byteCount<=(limits.bytes??Infinity):validPeerText(excerpt);
 const input=useRef<HTMLTextAreaElement>(null);
 const mounted=useRef(false);
 function storage(){
  if(!session.documentKey)throw Error("Locked");
  return accountDocumentStorage(session.ownerId,session.documentKey,()=>mounted.current&&active());
 }
 useEffect(()=>{
  mounted.current=true;
  let disposed=false;
  async function load(){
   try{
    const docs=await storage().listDocuments();
    if(!disposed&&active()){
     setTitles(docs.map(({id,title,revision})=>({id,title,revision})));
     setStatus("ready");
    }
   }catch{if(!disposed&&active())setStatus("error");}
  }
  void load();
  return ()=>{disposed=true;mounted.current=false;};
 },[session]);
 async function choose(id:string){
  setSource("");setExcerpt("");
  if(!id)return;
  setStatus("loading");
  try{
   const [doc]=await storage().readDocuments([id]);
   if(!doc||doc.revision!==titles.find(t=>t.id===id)?.revision)throw Error("Changed");
   if(mounted.current&&active()){setSource(doc.text);setStatus("ready");}
  }catch{if(mounted.current&&active())setStatus("error");}
 }
 return <div className="space-y-2 rounded border p-2">
  <p>{tr("உள்ளூர் ஆவணத்தில் உரையைத் தேர்ந்தெடுக்கவும். பயன்படுத்துமுன் தேர்வைச் சரிபார்க்கவும்.","Select text in a local document. Review the selection before using it.")}</p>
  {status==="loading"&&<p role="status">{tr("படிக்கிறது…","Reading…")}</p>}
  {status==="error"&&<p role="alert">{tr("ஆவணத்தை மீண்டும் திறக்கவும்.","Document changed or unavailable. Reopen the picker.")}</p>}
  {status==="ready"&&!titles.length&&<p>{tr("ஆவணங்கள் இல்லை","No saved documents")}</p>}
  {!!titles.length&&<select className="w-full" aria-label={tr("உள்ளூர் ஆவணம்","Local document")} disabled={status!=="ready"} onChange={e=>void choose(e.target.value)}>
   <option value="">{tr("தேர்ந்தெடு","Choose")}</option>
   {titles.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}
  </select>}
  {source&&<>
   <textarea ref={input} className="w-full" rows={6} readOnly aria-label={tr("மூல உரை","Source text")} value={source}/>
   <button onClick={()=>{
    const el=input.current;
    if(el&&active())setExcerpt(el.value.slice(el.selectionStart,el.selectionEnd));
   }}>{tr("தேர்வைச் சரிபார்","Review selection")}</button>
  </>}
  {excerpt&&<div key={excerpt}>
   <pre className="max-h-36 overflow-auto whitespace-pre-wrap break-words">{excerpt}</pre>
   <p>{limits?.bytes===undefined&&limits?excerpt.length+"/"+limits.characters:byteCount+"/"+(limits?.bytes??8192)+" UTF-8"}</p>
   <TamilTextReview language={language} text={excerpt} disabled={false} apply={setExcerpt}/>
   <button disabled={!canStage} onClick={()=>{if(active())stage(excerpt);}}>{tr("வரைவில் இடு","Use as draft")}</button>
  </div>}
  <button onClick={close}>{tr("மூடு","Close documents")}</button>
 </div>;
}
