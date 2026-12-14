"use client";
import {useMemo,useState} from "react";
import type {Business} from "@/lib/our-shop/business";
import {calculateCashReconciliation,cashReconciliationText,parseRupeesToPaise} from "@/lib/our-shop/cash-reconciliation";

export default function OurShopCashReconciliation({business,language}:{business:Business;language:"ta"|"en"}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const [date,setDate]=useState(today),[opening,setOpening]=useState(""),[counted,setCounted]=useState(""),[error,setError]=useState("");
 const [result,setResult]=useState<ReturnType<typeof calculateCashReconciliation>|null>(null);
 const field="w-full rounded-lg border border-line bg-transparent p-2";
 const fmt=(n:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n/100);
 const canCalculate=useMemo(()=>opening.trim()!==""&&counted.trim()!=="",[opening,counted]);
 function calculate(){
  try{const next=calculateCashReconciliation(business,{date,openingPaise:parseRupeesToPaise(opening),countedPaise:parseRupeesToPaise(counted)});setResult(next);setSavedId("");setError("");}
  catch{setResult(null);setError(tr("தேதி மற்றும் தொகைகளைச் சரிபார்க்கவும். அதிகபட்சம் இரண்டு தசம இடங்கள் மட்டுமே.","Check the date and amounts. Use at most two decimal places."));}
 }
 function exportResult(){
  if(!result||!window.confirm(tr("இந்த முடிப்பு அறிக்கை மறையாக்கம் செய்யப்படாது. பதிவிறக்கவா?","This close-out report is unencrypted. Download?")))return;
  const url=URL.createObjectURL(new Blob([cashReconciliationText(result,language)],{type:"text/plain;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download="POS-cash-close-"+result.date+".txt";link.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <details className="space-y-3 rounded-lg border p-3">
  <summary className="cursor-pointer font-semibold">{tr("ரொக்கப் பெட்டி நாள் முடிப்பு","Cash drawer close-out")}</summary>
  <p className="text-xs">{tr("தொடக்க ரொக்கம் மற்றும் கையால் எண்ணிய முடிவு ரொக்கத்தை உள்ளிடவும். பதிவேட்டின் அன்றைய ரொக்க இயக்கத்துடன் ஒப்பிடப்படும்; எந்தப் பதிவும் மாற்றப்படாது.","Enter opening float and physically counted closing cash. The result compares them with that day's ledger cash movement; no ledger entries are changed.")}</p>
  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
   <label className="text-sm">{tr("தேதி","Date")}<input className={field} type="date" value={date} onChange={e=>{setDate(e.target.value);setResult(null);setSavedId("");}}/></label>
   <label className="text-sm">{tr("தொடக்க ரொக்கம் ₹","Opening float ₹")}<input className={field} inputMode="decimal" value={opening} onChange={e=>{setOpening(e.target.value);setResult(null);setSavedId("");}} placeholder="0.00"/></label>
   <label className="text-sm">{tr("எண்ணிய ரொக்கம் ₹","Counted cash ₹")}<input className={field} inputMode="decimal" value={counted} onChange={e=>{setCounted(e.target.value);setResult(null);setSavedId("");}} placeholder="0.00"/></label>
  </div>
  <button type="button" className="rounded border px-3 py-2 text-sm" disabled={!canCalculate} onClick={calculate}>{tr("ரொக்கத்தை ஒப்பிடு","Reconcile cash")}</button>
  {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
  {result&&<div className="space-y-2 rounded border p-3 text-sm" aria-live="polite">
   <div className="grid grid-cols-2 gap-2">
    <p>{tr("தொடக்க ரொக்கம்","Opening")}: <strong>{fmt(result.openingPaise)}</strong></p>
    <p>{tr("நிகர ரொக்க இயக்கம்","Net movement")}: <strong>{fmt(result.cashMovementPaise)}</strong></p>
    <p>{tr("எதிர்பார்ப்பு","Expected")}: <strong>{fmt(result.expectedPaise)}</strong></p>
    <p>{tr("எண்ணியது","Counted")}: <strong>{fmt(result.countedPaise)}</strong></p>
   </div>
   <p>{tr("வேறுபாடு (எண்ணியது − எதிர்பார்ப்பு)","Variance (counted − expected)")}: <strong>{fmt(result.variancePaise)}</strong></p>
   <p className="text-xs">{result.cashTransactionCount} {tr("ரொக்கப் பதிவுகள்","cash ledger entries")}</p>
   <p className="text-xs">{tr("இது வங்கி/UPI உறுதிப்படுத்தல் அல்ல; முடிப்பு அறிக்கை மறையாக்கம் செய்யப்படாது.","Not bank/UPI verification; the exported close-out report is unencrypted.")}</p>
   <button type="button" className="rounded border px-3 py-2" onClick={exportResult}>{tr("முடிப்பு அறிக்கையைப் பதிவிறக்கு","Download close-out report")}</button>
  </div>}
 </details>;
}
