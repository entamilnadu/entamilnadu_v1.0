"use client";
import {useEffect,useMemo,useState} from "react";
import {type Business,type Entry} from "@/lib/our-shop/business";
import {createPosReturn,returnableQuantity,posRefundReceiptText,type PosRefundReceipt} from "@/lib/our-shop/pos";
const rupees=(amount:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(amount/100);
/** Operator-recorded refunds only. No card, UPI or bank settlement is verified. */
export default function OurShopRefunds({business,save,language,onPendingChanges}:{business:Business;save:(next:Business)=>Promise<void>;language:"ta"|"en";onPendingChanges?:(pending:boolean)=>void}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [sourceId,setSourceId]=useState(""),[quantity,setQuantity]=useState("1");
 const [method,setMethod]=useState<Entry["method"]>("cash"),[acknowledged,setAcknowledged]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[receipt,setReceipt]=useState<PosRefundReceipt|null>(null);
 useEffect(()=>{onPendingChanges?.(sourceId.length>0);return()=>onPendingChanges?.(false);},[sourceId,onPendingChanges]);
 const candidates=useMemo(()=>business.transactions.filter(t=>t.kind==="sale"&&returnableQuantity(business,t.id)>0).slice(-100).reverse(),[business]);
 const selected=candidates.find(t=>t.id===sourceId);
 const available=selected?returnableQuantity(business,selected.id):0;
 const count=Number(quantity);
 const value=selected?.quantity&&Number.isInteger(count)&&count>0&&count<=available?selected.amount/selected.quantity*count:null;
 const field="w-full rounded-lg border border-line bg-transparent p-2";
 async function submit(event:React.FormEvent){
  event.preventDefault();
  if(busy||!selected||!acknowledged)return;
  setBusy(true);setError("");setReceipt(null);
  try{
   const fields=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
   const value=(name:string)=>fields.find(x=>x.type===name)?.value??"";
   const date=value("year")+"-"+value("month")+"-"+value("day");
   const next=createPosReturn(business,{reference:crypto.randomUUID(),date,sourceTransactionId:selected.id,quantity:Number(quantity),method,acknowledged});
   await save(next.business); // Single encrypted account-shop compare-and-swap revision.
   setReceipt(next.receipt);setSourceId("");setQuantity("1");setAcknowledged(false);
  }catch{
   setError(tr("திருப்பிய தொகை சேமிக்கப்படவில்லை. மூல விற்பனை, திரும்பக்கூடிய எண்ணிக்கை அல்லது வேறு சாளர மாற்றத்தைச் சரிபார்க்கவும்.","Refund was not recorded. Check eligible sale, return quantity or concurrent Shop edits."));
  }finally{setBusy(false);}
 }
 function download(){
  if(!receipt||!window.confirm(tr("இந்த ரசீது மறையாக்கம் செய்யப்படாது. பதிவிறக்கவா?","This receipt is unencrypted. Download?")))return;
  const url=URL.createObjectURL(new Blob([posRefundReceiptText(receipt,language)],{type:"text/plain;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download="POS-refund-"+receipt.reference+".txt";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <details className="space-y-3 rounded-lg border p-3">
  <summary className="font-semibold">{tr("பொருள் திருப்பல் / திருப்பித் தொகை","Returns / refunds")}</summary>
  <p className="text-sm">{tr("முழுவதும் பணம் பெற்ற, GST விலைப்பட்டியல் இல்லாத விற்பனைப் பொருட்களுக்கு மட்டும். பகுதி கடன் விற்பனைக்கும் GST ரசீதுக்கும் தனி அங்கீகார நடைமுறை தேவை.","Only fully paid non-GST sale lines. Credit-sale returns, GST credit notes and actual payment-gateway refunds require separately approved workflows.")}</p>
  <form onSubmit={e=>void submit(e)} className="space-y-3">
   <fieldset disabled={busy} className="space-y-3">
    <label className="block text-sm">{tr("மூல விற்பனை","Original sale")}
     <select value={sourceId} className={field} onChange={e=>{setSourceId(e.target.value);setReceipt(null);setAcknowledged(false);setQuantity("1");}}>
      <option value="">{tr("விற்பனையைத் தேர்வு செய்","Select an eligible sale")}</option>
      {candidates.map(t=>{
       const name=business.products.find(p=>p.id===t.productId)?.name??t.productId;
       return <option key={t.id} value={t.id}>{t.date} · {name} · {tr("மீதம்","remaining")} {returnableQuantity(business,t.id)} · {t.id.slice(-8)}</option>;
      })}
     </select>
    </label>
    <label className="block text-sm">{tr("திரும்பிய எண்ணிக்கை","Return quantity")}
     <input className={field} type="number" min={1} max={available||1} step={1} value={quantity} onChange={e=>{setQuantity(e.target.value);setAcknowledged(false);}}/>
    </label>
    <p>{tr("திருப்ப வேண்டிய தொகை","Refund amount")}: <strong>{value===null?"—":rupees(value)}</strong></p>
    <label className="block text-sm">{tr("பணம் திருப்பும் முறை (கைமுறை பதிவு)","Refund method (manual record only)")}
     <select className={field} value={method} onChange={e=>{setMethod(e.target.value as Entry["method"]);setAcknowledged(false);}}>
      <option value="cash">{tr("ரொக்கம்","Cash")}</option>
      <option value="upi">UPI ({tr("கைமுறை","manual")})</option>
      <option value="bank">{tr("வங்கி கைமுறை","Bank manual")}</option>
     </select>
    </label>
    <label className="flex gap-2 text-sm"><input type="checkbox" checked={acknowledged} onChange={e=>setAcknowledged(e.target.checked)}/>
     <span>{tr("பணத்தை திருப்பியதை நான் நேரடியாக உறுதி செய்கிறேன். UPI/வங்கி திருப்பல் சரிபார்க்கப்படவில்லை.","I personally confirm the refund has been made. Bank/UPI settlement is NOT verified by the app.")}</span>
    </label>
    <button type="submit" className="rounded border px-3 py-2" disabled={!selected||value===null||!acknowledged||busy}>{busy?tr("பதிவாகிறது","Recording"):tr("திருப்பலைப் பதிவு செய்","Record refund")}</button>
   </fieldset>
  </form>
  {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
  {receipt&&<div className="space-y-2 rounded border p-3">
   <pre className="whitespace-pre-wrap break-words text-sm">{posRefundReceiptText(receipt,language)}</pre>
   <button type="button" className="rounded border px-3 py-2" onClick={download}>{tr("ரசீதைப் பதிவிறக்கு","Download refund receipt")}</button>
  </div>}
 </details>;
}
