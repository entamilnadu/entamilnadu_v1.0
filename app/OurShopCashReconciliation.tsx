"use client";
import OurShopVarianceFollowUp,{type SaveVarianceFollowUp} from "./OurShopVarianceFollowUp";
import OurShopCashVariance from "./OurShopCashVariance";
import {useRef,useState} from "react";
import {CASH_DENOMINATIONS,MAX_NOTES_PER_DENOMINATION,countCashDenominations} from "@/lib/our-shop/cash-denominations";
import type {Business} from "@/lib/our-shop/business";
import {calculateCashReconciliation,cashReconciliationText,compareCashClosure,type CashReconciliation,parseRupeesToPaise} from "@/lib/our-shop/cash-reconciliation";

import type {CashCloseSaveResult} from "@/lib/our-shop/account-cash-close";

export type SaveCashClose=(review:CashReconciliation,id:string,createdAt:string)=>Promise<CashCloseSaveResult>;
export default function OurShopCashReconciliation({business,saveCashClose,saveVarianceFollowUp,language}:{business:Business;saveCashClose:SaveCashClose;saveVarianceFollowUp?:SaveVarianceFollowUp;language:"ta"|"en"}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const [date,setDate]=useState(today),[opening,setOpening]=useState(""),[counted,setCounted]=useState(""),[error,setError]=useState("");
 const [result,setResult]=useState<ReturnType<typeof calculateCashReconciliation>|null>(null),[saving,setSaving]=useState(false),[saveError,setSaveError]=useState(""),[savedId,setSavedId]=useState("");
 const [countMode,setCountMode]=useState<"manual"|"tally">("manual");
 const [quantities,setQuantities]=useState<Record<number,string>>({});
 const tallyEntries=CASH_DENOMINATIONS.flatMap(denominationPaise=>{
  const quantity=quantities[denominationPaise];
  return quantity? [{denominationPaise,quantity}]:[];
 });
 const tallyInvalid=tallyEntries.some(({quantity})=>!/^\d{1,6}$/.test(quantity)||Number(quantity)>MAX_NOTES_PER_DENOMINATION);
 const tally=countMode==="tally"&&!tallyInvalid&&tallyEntries.length?countCashDenominations(
  tallyEntries.filter(row=>Number(row.quantity)>0).map(row=>({...row,quantity:Number(row.quantity)}))):null;
 const archivePanel=useRef<HTMLDivElement>(null);
 const saveInFlight=useRef(false);
 const [historyId,setHistoryId]=useState("");
 const archived=(business.cashClosures??[]).find(row=>row.id===historyId);
 const shown=archived??result;
 let comparison:ReturnType<typeof compareCashClosure>|null=null;
 if(shown){try{comparison=compareCashClosure(business,shown);}catch{}}
 const stale=!!shown&&(!comparison||comparison.changed);
 const field="w-full rounded-lg border border-line bg-transparent p-2";
 const fmt=(n:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n/100);
 const canCalculate=opening.trim()!==""&&(countMode==="manual"?counted.trim()!=="":!!tally);
 function invalidate(){
  setResult(null);setSavedId("");setHistoryId("");setError("");setSaveError("");
 }
 function calculate(){
  setHistoryId("");setSaveError("");
  try{const next=calculateCashReconciliation(business,{date,openingPaise:parseRupeesToPaise(opening),countedPaise:tally?.countedPaise??parseRupeesToPaise(counted),cashCount:tally?.cashCount});setResult(next);setSavedId("");setError("");}
  catch{setResult(null);setError(tr("தேதி மற்றும் தொகைகளைச் சரிபார்க்கவும். அதிகபட்சம் இரண்டு தசம இடங்கள் மட்டுமே.","Check the date and amounts. Use at most two decimal places."));}
 }
 async function saveClose(){
  if(!result||archived||savedId||stale||saveInFlight.current)return;
  saveInFlight.current=true;setSaving(true);setSaveError("");
  try{
   const saved=await saveCashClose(result,crypto.randomUUID(),new Date().toISOString());
   if(saved.status==="changed"){
    setResult(saved.current);
    setSaveError(tr("வேறு தாவலில் பதிவேடு மாறியது. புதுப்பித்த தொகைகளைச் சரிபார்த்து மீண்டும் சேமிக்கவும்.","The ledger changed in another tab. Review the updated amounts and save again."));
   }else{
    setSavedId(saved.id);
    if(saved.reused)setSaveError(tr("இந்த முடிப்பு ஏற்கனவே சேமிக்கப்பட்டுள்ளது.","This close was already saved."));
   }
  }
  catch{setSaveError(tr("முடிப்பு வரலாற்றைச் சேமிக்க முடியவில்லை. கடையை மீண்டும் திறந்து முயற்சிக்கவும்.","Could not save close history. Reopen the Shop and retry."));}
  finally{saveInFlight.current=false;setSaving(false);}
 }
 function openClose(id:string){
  setHistoryId(id);setResult(null);setSavedId("");setSaveError("");setError("");
  requestAnimationFrame(()=>archivePanel.current?.focus());
 }
 function exportResult(report:CashReconciliation){
  if(!window.confirm(tr("இந்த முடிப்பு அறிக்கை மறையாக்கம் செய்யப்படாது. பதிவிறக்கவா?","This close-out report is unencrypted. Download?")))return;
  const url=URL.createObjectURL(new Blob([cashReconciliationText(report,language)],{type:"text/plain;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download="POS-cash-close-"+report.date+".txt";link.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <details className="space-y-3 rounded-lg border p-3">
  <summary className="cursor-pointer font-semibold">{tr("ரொக்கப் பெட்டி நாள் முடிப்பு","Cash drawer close-out")}</summary>
  <p className="text-xs">{tr("தொடக்க ரொக்கம் மற்றும் கையால் எண்ணிய முடிவு ரொக்கத்தை உள்ளிடவும். பதிவேட்டின் அன்றைய ரொக்க இயக்கத்துடன் ஒப்பிடப்படும்; எந்தப் பதிவும் மாற்றப்படாது.","Enter opening float and physically counted closing cash. The result compares them with that day's ledger cash movement; no ledger entries are changed.")}</p>
  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
   <label className="text-sm">{tr("தேதி","Date")}<input className={field} disabled={saving} type="date" value={date} onChange={e=>{setDate(e.target.value);setCounted("");setQuantities({});invalidate();}}/></label>
   <label className="text-sm">{tr("தொடக்க ரொக்கம் ₹","Opening float ₹")}<input className={field} disabled={saving} inputMode="decimal" value={opening} onChange={e=>{setOpening(e.target.value);invalidate();}} placeholder="0.00"/></label>
   {countMode==="manual"&&<label className="text-sm">{tr("எண்ணிய ரொக்கம் ₹","Counted cash ₹")}<input className={field} disabled={saving} inputMode="decimal" value={counted} onChange={e=>{setCounted(e.target.value);invalidate();}} placeholder="0.00"/></label>}
  </div>
  <label className="block text-sm">{tr("ரொக்கம் எண்ணும் முறை","Cash count method")}
   <select className={field} value={countMode} disabled={saving} onChange={e=>{
    setCountMode(e.target.value==="tally"?"tally":"manual");setCounted("");setQuantities({});invalidate();
   }}>
    <option value="manual">{tr("மொத்தத் தொகை","Manual total")}</option>
    <option value="tally">{tr("நாணயங்கள் மற்றும் நோட்டுகள்","Denomination tally")}</option>
   </select>
  </label>
  {countMode==="tally"&&<fieldset disabled={saving} className="space-y-2">
   <legend>{tr("நாணயம் மற்றும் நோட்டு எண்ணிக்கை","Denomination counts")}</legend>
   <p className="text-xs">{tr("இல்லாத மதிப்புகளை வெறுமையாக விடவும். பெட்டி காலியாக இருந்தால் ஒரு புலத்தில் 0 இடவும்.","Leave unused denominations blank. Enter 0 in one field for an empty drawer.")}</p>
   <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
    {CASH_DENOMINATIONS.map(value=><label key={value} className="text-sm">
     {fmt(value)}
     <input className={field} inputMode="numeric" maxLength={6} aria-label={tr("எண்ணிக்கை","Quantity")+" "+fmt(value)}
      value={quantities[value]??""} onChange={e=>{
       setQuantities({...quantities,[value]:e.target.value});invalidate();
      }}/>
    </label>)}
   </div>
   {tallyInvalid&&<p role="alert">{tr("எண்ணிக்கை 0 முதல் 999,999 வரை முழு எண்ணாக இருக்க வேண்டும்.","Enter whole counts from 0 to 999,999.")}</p>}
   {tally&&<p role="status">{tr("எண்ணிய மொத்தம்","Tallied cash")} · {fmt(tally.countedPaise)}</p>}
  </fieldset>}
  <button type="button" className="rounded border px-3 py-2 text-sm" disabled={!canCalculate||saving} onClick={calculate}>{tr("ரொக்கத்தை ஒப்பிடு","Reconcile cash")}</button>
  {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
  {shown&&<div ref={archivePanel} tabIndex={-1} className="space-y-2 rounded border p-3 text-sm" aria-live="polite">
   <div className="grid grid-cols-2 gap-2">
    <p>{tr("தொடக்க ரொக்கம்","Opening")}: <strong>{fmt(shown.openingPaise)}</strong></p>
    <p>{tr("நிகர ரொக்க இயக்கம்","Net movement")}: <strong>{fmt(shown.cashMovementPaise)}</strong></p>
    <p>{tr("எதிர்பார்ப்பு","Expected")}: <strong>{fmt(shown.expectedPaise)}</strong></p>
    <p>{tr("எண்ணியது","Counted")}: <strong>{fmt(shown.countedPaise)}</strong></p>
   </div>
   <p>{tr("வேறுபாடு (எண்ணியது − எதிர்பார்ப்பு)","Variance (counted − expected)")}: <strong>{fmt(shown.variancePaise)}</strong></p>
   <p className="text-xs">{shown.cashTransactionCount} {tr("ரொக்கப் பதிவுகள்","cash ledger entries")}</p>
   <p className="text-xs">{tr("இது வங்கி/UPI உறுதிப்படுத்தல் அல்ல; முடிப்பு அறிக்கை மறையாக்கம் செய்யப்படாது.","Not bank/UPI verification; the exported close-out report is unencrypted.")}</p>
   {shown.cashCount!==undefined&&<div>
    <p>{tr("நாணயம் மற்றும் நோட்டு எண்ணிக்கை","Denomination tally")}</p>
    {shown.cashCount.length?<ul>{shown.cashCount.map(({denominationPaise,quantity})=>
     <li key={denominationPaise}>{fmt(denominationPaise)} × {quantity} = {fmt(denominationPaise*quantity)}</li>
    )}</ul>:<p>{tr("பெட்டி காலி","Empty drawer")}</p>}
   </div>}
   {shown.tenders&&<table className="w-full text-left">
    <thead><tr><th>{tr("முறை","Method")}</th><th>{tr("வரவு","In")}</th><th>{tr("செலவு","Out")}</th></tr></thead>
    <tbody>{(["cash","upi","bank"] as const).map((method,index)=>{
     const row=shown.tenders![method];
     return <tr key={method}><th scope="row">{[tr("ரொக்கம்","Cash"),"UPI",tr("வங்கி","Bank")][index]}</th>
      <td>{fmt(row.inPaise)}</td><td>{fmt(row.outPaise)}</td></tr>;
    })}</tbody>
   </table>}
   {archived&&<p>{archived.date} · {tr("சேமித்த முடிப்பு","Saved close")} · <time dateTime={archived.createdAt}>{new Date(archived.createdAt).toLocaleString(language==="ta"?"ta-IN":"en-IN")}</time></p>}
   {archived&&comparison?.legacy&&<p>{tr("இந்த பழைய முடிப்பில் முறைவாரித் தொகைகள் இல்லை.","This earlier close stores cash and entry counts only.")}</p>}
   {stale&&<p role="status">{tr("பதிவேடு மாறியுள்ளது. தற்போதைய தொகைகளை மீண்டும் கணக்கிடவும்.","Ledger totals changed. Reconcile again to review the current amounts.")}</p>}
   {stale&&comparison&&<p>{tr("தற்போதைய எதிர்பார்ப்பு","Current expected")}: {fmt(comparison.current.expectedPaise)} · {tr("தற்போதைய வேறுபாடு","Current variance")}: {fmt(comparison.current.variancePaise)}</p>}
   {archived&&comparison&&<button type="button" className="rounded border px-3 py-2" onClick={()=>{
    setDate(archived.date);setOpening((archived.openingPaise/100).toFixed(2));setCounted((archived.countedPaise/100).toFixed(2));
    setCountMode(archived.cashCount===undefined?"manual":"tally");
    setQuantities(archived.cashCount?.length?Object.fromEntries(archived.cashCount.map(row=>[row.denominationPaise,String(row.quantity)])):
     archived.cashCount?{100:"0"}:{});
    setResult(comparison.current);setHistoryId("");setSavedId("");setSaveError("");
   }}>{tr("தற்போதைய முடிப்பைச் சரிபார்","Review current close")}</button>}
   {!archived&&<button type="button" className="rounded border px-3 py-2" disabled={saving||stale||!!savedId} onClick={()=>void saveClose()}>{saving?tr("சேமிக்கிறது…","Saving…"):savedId?tr("முடிப்பு சேமிக்கப்பட்டது","Close saved"):tr("மறையாக்கப்பட்ட வரலாற்றில் சேமி","Save encrypted close record")}</button>}
   {saveError&&<p role="alert" className="text-sm text-red-700">{saveError}</p>}
   <button type="button" className="rounded border px-3 py-2" disabled={!archived&&stale} onClick={()=>exportResult(shown)}>{tr("முடிப்பு அறிக்கையைப் பதிவிறக்கு","Download close-out report")}</button>
   {archived&&archived.variancePaise!==0&&saveVarianceFollowUp&&<OurShopVarianceFollowUp key={archived.id}
    closeId={archived.id} entries={business.cashVarianceFollowUps??[]} language={language} save={saveVarianceFollowUp}/>}
  </div>}
  {(business.cashClosures??[]).length>0&&<section className="space-y-2 border-t pt-3"><h5 className="text-sm font-semibold">{tr("சேமித்த முடிப்பு வரலாறு","Saved close history")}</h5><ul className="space-y-2 text-xs">{[...(business.cashClosures??[])].slice(-10).reverse().map(row=><li key={row.id} className="flex flex-wrap justify-between gap-2"><button type="button" disabled={saving} onClick={()=>openClose(row.id)}>{tr("முடிப்பைப் பார்","View close")} · {row.date} · {tr("எண்ணிய ரொக்கம்","Counted")}: {fmt(row.countedPaise)}</button><strong>{tr("வேறுபாடு","Variance")}: {fmt(row.variancePaise)}</strong></li>)}</ul><p className="text-xs">{tr("இந்த வரலாறு கடையின் மறையாக்கப்பட்ட காப்புநகலுடன் சேர்க்கப்படும்.","History is included in the encrypted Shop backup.")}</p></section>}
  <OurShopCashVariance history={business.cashClosures??[]} followUps={business.cashVarianceFollowUps??[]} today={today} language={language} disabled={saving} openClose={openClose}/>
 </details>;
}
