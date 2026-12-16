"use client";

import {useEffect,useRef,useState} from "react";
import type {Business,InventoryCount} from "@/lib/our-shop/business";
import {latestInventoryCountFollowUp,recordInventoryCountFollowUp} from "@/lib/our-shop/inventory-count-follow-up";

export default function OurShopInventoryCountFollowUp({business,count,save,language,onPendingChanges}:{business:Business;count:InventoryCount;save:(next:Business)=>Promise<void>;language:"ta"|"en";onPendingChanges?:(pending:boolean)=>void}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const history=(business.inventoryCountFollowUps??[]).filter(row=>row.countId===count.id).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
 const latest=latestInventoryCountFollowUp(history,count.id);
 const [status,setStatus]=useState<"investigate"|"reviewed">("investigate"),[note,setNote]=useState(""),[busy,setBusy]=useState(false),[feedback,setFeedback]=useState<{error:boolean;text:string}|null>(null);
 const pending=useRef<Business|null>(null),saving=useRef(false);
 useEffect(()=>{onPendingChanges?.(!!note.trim());return()=>onPendingChanges?.(false);},[note,onPendingChanges]);
 function revise(){pending.current=null;setFeedback(null);}
 async function submit(event:React.FormEvent){
  event.preventDefault();if(saving.current||!note.trim())return;
  const input={id:crypto.randomUUID(),countId:count.id,status,note:note.trim(),createdAt:new Date().toISOString()};
  const next=pending.current??recordInventoryCountFollowUp(business,input);pending.current=next;
  saving.current=true;setBusy(true);setFeedback(null);
  try{await save(next);setNote("");pending.current=null;setFeedback({error:false,text:tr("குறிப்பு மறையாக்கி சேமிக்கப்பட்டது.","Follow-up saved in encrypted history.")});}
  catch{setFeedback({error:true,text:tr("குறிப்பைச் சேமிக்க முடியவில்லை. கடையை மீண்டும் திறந்து முயலவும்.","Could not save the follow-up. Reopen the Shop and retry.")});}
  finally{saving.current=false;setBusy(false);}
 }
 const label=(value:"investigate"|"reviewed")=>value==="reviewed"?tr("மதிப்பாய்வு முடிந்தது","Reviewed"):tr("விசாரணை தேவை","Needs investigation");
 return <section className="space-y-2 border-t pt-2" aria-label={tr("சரக்கிருப்பு வேறுபாட்டு ஆய்வு","Inventory variance review")}>
  <h5 className="font-semibold">{tr("வேறுபாட்டு ஆய்வு","Variance review")}{latest&&<span className="ml-2 text-xs">· {label(latest.status)}</span>}</h5>
  {history.length>0&&<ol className="max-h-40 space-y-2 overflow-auto">{[...history].reverse().map(row=><li key={row.id} className="border-b pb-2 text-sm"><strong>{label(row.status)}</strong>{" · "}<time dateTime={row.createdAt}>{new Date(row.createdAt).toLocaleString(language==="ta"?"ta-IN":"en-IN")}</time><p className="whitespace-pre-wrap break-words">{row.note}</p></li>)}</ol>}
  <form onSubmit={event=>void submit(event)} className="space-y-2">
   <fieldset disabled={busy} className="space-y-2">
    <label className="block text-sm">{tr("நடவடிக்கை நிலை","Review status")} <select className="rounded border bg-transparent p-1" value={status} onChange={event=>{setStatus(event.target.value==="reviewed"?"reviewed":"investigate");revise();}}><option value="investigate">{label("investigate")}</option><option value="reviewed">{label("reviewed")}</option></select></label>
    <label className="block text-sm">{tr("மறையாக்கப்பட்ட குறிப்பு","Private note")}<input className="block w-full rounded border bg-transparent p-2" required maxLength={300} value={note} onChange={event=>{setNote(event.target.value);revise();}}/></label>
    <button type="submit" disabled={!note.trim()} className="rounded border px-3 py-2 text-sm">{busy?tr("சேமிக்கிறது…","Saving…"):tr("ஆய்வு குறிப்பைச் சேமி","Save review note")}</button>
   </fieldset>
  </form>
  {feedback&&<p role={feedback.error?"alert":"status"}>{feedback.text}</p>}
  <p className="text-xs">{tr("குறிப்புகள் மறையாக்கப்பட்டு எண்ணிக்கையுடன் இணைக்கப்படும். இவை சரக்கிருப்பு அல்லது பதிவேட்டை மாற்றாது.","Notes are encrypted and tied to this stocktake. They never change stock or the ledger.")}</p>
 </section>;
}
