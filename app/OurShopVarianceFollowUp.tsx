"use client";

import {useRef,useState} from "react";
import type {CashVarianceFollowUp} from "@/lib/our-shop/cash-variance-follow-up";

export type SaveVarianceFollowUp=(input:CashVarianceFollowUp)=>Promise<void>;

export default function OurShopVarianceFollowUp({closeId,entries,language,save}:{
 closeId:string;entries:readonly CashVarianceFollowUp[];language:"ta"|"en";save:SaveVarianceFollowUp;
}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const statusLabel=(value:CashVarianceFollowUp["status"])=>value==="reviewed"?tr("மதிப்பாய்வு முடிந்தது","Reviewed"):tr("விசாரணை தேவை","Needs investigation");
 const [status,setStatus]=useState<CashVarianceFollowUp["status"]>("investigate");
 const [note,setNote]=useState("");
 const [busy,setBusy]=useState(false);
 const [feedback,setFeedback]=useState<{error:boolean;text:string}|null>(null);
 const pending=useRef<CashVarianceFollowUp|null>(null);
 const saving=useRef(false);
 const history=entries.filter(row=>row.closeId===closeId);

 function revise(){
  pending.current=null;
  setFeedback(null);
 }

 async function submit(event:React.FormEvent){
  event.preventDefault();
  if(saving.current||!note.trim())return;
  const input=pending.current??{id:crypto.randomUUID(),closeId,status,note:note.trim(),createdAt:new Date().toISOString()};
  pending.current=input;
  saving.current=true;setBusy(true);setFeedback(null);
  try{
   await save(input);
   setNote("");pending.current=null;
   setFeedback({error:false,text:tr("குறிப்பு மறையாக்கிச் சேமிக்கப்பட்டது.","Follow-up saved in encrypted history.")});
  }catch{
   setFeedback({error:true,text:tr("குறிப்பைச் சேமிக்க முடியவில்லை. மீண்டும் முயலவும்.","Could not save the follow-up. Try again.")});
  }finally{saving.current=false;setBusy(false);}
 }

 return <section className="space-y-2 border-t pt-3" aria-label={tr("வேறுபாட்டு தொடர் நடவடிக்கை","Variance follow-up")}>
  <h5 className="font-semibold">{tr("வேறுபாட்டு குறிப்புகள்","Variance follow-up")}</h5>
  {history.length>0&&<ol className="max-h-52 space-y-2 overflow-auto">
   {[...history].reverse().map(row=><li className="border-b pb-2" key={row.id}>
    <b>{statusLabel(row.status)}</b>{" · "}
    <time dateTime={row.createdAt}>{new Date(row.createdAt).toLocaleString(language==="ta"?"ta-IN":"en-IN")}</time>
    <p className="whitespace-pre-wrap break-words">{row.note}</p>
   </li>)}
  </ol>}
  <form onSubmit={submit} className="space-y-2">
   <fieldset disabled={busy} className="space-y-2">
    <label className="block">{tr("நடவடிக்கை நிலை","Follow-up status")}{" "}
     <select value={status} onChange={e=>{setStatus(e.target.value==="reviewed"?"reviewed":"investigate");revise();}}>
      <option value="investigate">{statusLabel("investigate")}</option>
      <option value="reviewed">{statusLabel("reviewed")}</option>
     </select>
    </label>
    <label className="block">{tr("மறையாக்கப்பட்ட குறிப்பு","Private variance note")}
     <input className="block w-full rounded border p-2" required maxLength={300} value={note}
      onChange={e=>{setNote(e.target.value);revise();}}/>
    </label>
    <button type="submit" disabled={!note.trim()}>{tr("தொடர் குறிப்பைச் சேமி","Save variance follow-up")}</button>
   </fieldset>
  </form>
  {feedback&&<p role={feedback.error?"alert":"status"}>{feedback.text}</p>}
 </section>;
}
