"use client";
import {useEffect,useMemo,useState} from "react";
import type {Business,CreditNoteDraft} from "@/lib/our-shop/business";
import {createGstCreditNoteDraft,creditNoteDraftText,discardGstCreditNoteDraft} from "@/lib/our-shop/credit-notes";
const fmt=(n:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n/100);
function available(b:Business,id:string){const source=b.transactions.find(x=>x.id===id);if(!source?.quantity)return 0;const used=(b.creditNoteDrafts??[]).filter(d=>d.sourceTransactionId===id).reduce((n,d)=>n+d.quantity,0);return Math.max(0,source.quantity-used);}
function today(){const p=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const v=(k:string)=>p.find(x=>x.type===k)?.value??"";return v("year")+"-"+v("month")+"-"+v("day");}
export default function OurShopGstCreditNotes({business,save,language,onPendingChanges}:{business:Business;save:(next:Business)=>Promise<void>;language:"ta"|"en";onPendingChanges?:(pending:boolean)=>void}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [sourceId,setSourceId]=useState(""),[quantity,setQuantity]=useState("1"),[number,setNumber]=useState(""),[date,setDate]=useState(today),[reason,setReason]=useState("");
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[receipt,setReceipt]=useState<CreditNoteDraft|null>(null);
 useEffect(()=>{onPendingChanges?.(!!sourceId||!!number.trim()||!!reason.trim());return()=>onPendingChanges?.(false);},[sourceId,number,reason,onPendingChanges]);
 const candidates=useMemo(()=>business.transactions.filter(t=>t.kind==="sale"&&!!t.gst&&!!t.invoice&&t.invoiceLineIndex!==undefined&&available(business,t.id)>0).slice(-100).reverse(),[business]);
 const source=candidates.find(t=>t.id===sourceId),remaining=source?available(business,source.id):0,count=Number(quantity);
 const line=source?.invoice?.lines[source.invoiceLineIndex??-1];
 const field="w-full rounded-lg border border-line bg-transparent p-2";
 async function submit(e:React.FormEvent){
  e.preventDefault();if(busy||!source||!line)return;setBusy(true);setError("");setReceipt(null);
  try{const result=createGstCreditNoteDraft(business,{id:crypto.randomUUID(),number,date,sourceTransactionId:source.id,quantity:count,reason});await save(result.business);setReceipt(result.draft);setSourceId("");setQuantity("1");setNumber("");setReason("");}
  catch(err){setError(err instanceof Error?err.message:tr("வரைவை உருவாக்க முடியவில்லை.","Could not create draft."));}
  finally{setBusy(false);}
 }
 function download(draft:CreditNoteDraft){
  if(!window.confirm(tr("இந்தக் கோப்பில் GSTIN மற்றும் வாடிக்கையாளர் விவரங்கள் உள்ளன; மறையாக்கமற்ற உரைக் கோப்பாகப் பதிவிறக்கவா? இது வெளியிடப்படாத வரைவு மட்டுமே.","This file contains GSTIN and customer details. Download as unencrypted text? It is only an unissued draft.")))return;
  const url=URL.createObjectURL(new Blob([creditNoteDraftText(draft,language)],{type:"text/plain;charset=utf-8"})),a=document.createElement("a");a.href=url;a.download="GST-credit-note-draft-"+draft.number+".txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 async function discard(draft:CreditNoteDraft){
  if(busy||!window.confirm(tr("இந்த வெளியிடப்படாத வரைவை நீக்கவா?","Discard this unissued draft?")))return;
  setBusy(true);setError("");try{await save(discardGstCreditNoteDraft(business,draft.id));if(receipt?.id===draft.id)setReceipt(null);}catch{setError(tr("வரைவை நீக்க முடியவில்லை.","Could not discard draft."));}finally{setBusy(false);}
 }
 const drafts=business.creditNoteDrafts??[];
 return <details className="space-y-3 rounded-lg border p-3">
  <summary className="font-semibold">{tr("GST கடன் குறிப்பு — உள் வரைவு","GST credit notes — internal drafts")}</summary>
  <p className="text-sm">{tr("விரிவான GST விலைப்பட்டியல் விவரங்களுடன் பதிவு செய்த விற்பனை வரிகளுக்கு மட்டுமே. இது வெளியிடப்படாத உள் வரைவு; சட்டப்பூர்வ ஆவணம் அல்ல, GSTN-க்கு தாக்கல் செய்யப்படாது. பதிவேடு, சரக்கிருப்பு அல்லது பணம் மாற்றப்படாது. வெளியீட்டிற்கு கணக்காளர் ஆய்வு மற்றும் அனுமதிக்கப்பட்ட பங்கு/அனுமதி நடைமுறை தேவை.","Available only for sale lines with detailed GST invoice particulars. This creates an unissued internal draft—not a statutory document and not filed with GSTN. It does not change the ledger, stock or money. Issuance requires accountant review and an authorized role workflow.")}</p>
  <form onSubmit={e=>void submit(e)} className="space-y-3">
   <fieldset disabled={busy} className="space-y-3">
    <label className="block text-sm">{tr("மூல GST விலைப்பட்டியல் வரி","Original GST invoice line")}
     <select className={field} value={sourceId} onChange={e=>{setSourceId(e.target.value);setReceipt(null);setQuantity("1");}}>
      <option value="">{tr("விற்பனை வரியைத் தேர்வு செய்","Select an invoiced sale line")}</option>
      {candidates.map(t=><option key={t.id} value={t.id}>{t.invoice?.number} · {t.date} · {business.products.find(p=>p.id===t.productId)?.name??t.productId} · {tr("மீதம்","remaining")} {available(business,t.id)}</option>)}
     </select>
    </label>
    {!candidates.length&&<p className="text-xs">{tr("விரிவான GST விலைப்பட்டியல் மற்றும் HSN/SAC விவரங்களுடன் பதிவு செய்த விற்பனை இல்லை. Billing-இல் வரி முறையையும் கூடுதல் விலைப்பட்டியல் விவரங்களையும் தேர்வு செய்யவும்.","No eligible detailed GST invoice lines. In Billing, select a GST tax mode and enter detailed invoice particulars including HSN/SAC.")}</p>}
    <label className="block text-sm">{tr("கடன் குறிப்பு எண்","Credit note number")}<input className={field} maxLength={16} value={number} onChange={e=>setNumber(e.target.value)}/></label>
    <label className="block text-sm">{tr("தேதி","Date")}<input className={field} type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
    <label className="block text-sm">{tr("திரும்பிய எண்ணிக்கை","Returned quantity")}<input className={field} type="number" min="1" max={remaining||1} step="1" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>
    <label className="block text-sm">{tr("காரணம்","Reason")}<textarea className={field} rows={2} maxLength={200} value={reason} onChange={e=>setReason(e.target.value)}/></label>
    {source?.gst&&line&&<p className="text-xs">{line.description} · HSN/SAC {line.hsn} · {source.gst.rateBasisPoints/100}% · {source.gst.interState?"IGST":"CGST + SGST"}</p>}
    <button className="rounded border px-3 py-2" disabled={!source||!number.trim()||!reason.trim()||!Number.isSafeInteger(count)||count<1||count>remaining||busy}>{busy?tr("சேமிக்கிறது…","Saving…"):tr("உள் வரைவை உருவாக்கு","Create internal draft")}</button>
   </fieldset>
  </form>
  {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
  {receipt&&<div className="space-y-2 rounded border p-3"><pre className="whitespace-pre-wrap break-words text-xs">{creditNoteDraftText(receipt,language)}</pre><button type="button" className="rounded border px-3 py-2" onClick={()=>download(receipt)}>{tr("வரைவைப் பதிவிறக்கு","Download draft")}</button></div>}
  {drafts.length>0&&<div className="space-y-2"><h4 className="font-semibold">{tr("சேமித்த வரைவு குறிப்புகள்","Saved draft credit notes")}</h4>{drafts.map(d=><div key={d.id} className="rounded border p-2 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><strong>{d.number} · {d.originalInvoiceNumber}</strong><span>{fmt(d.total)} · {tr("வெளியிடப்படவில்லை","Unissued draft")}</span></div><p>{d.description} × {d.quantity} · {d.reason}</p><div className="flex gap-2"><button type="button" className="rounded border px-2 py-1" onClick={()=>download(d)}>{tr("பதிவிறக்கு","Download")}</button><button type="button" disabled={busy} className="rounded border px-2 py-1" onClick={()=>void discard(d)}>{tr("நீக்கு","Discard")}</button></div></div>)}</div>}
 </details>;
}
