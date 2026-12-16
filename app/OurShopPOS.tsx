"use client";
import {useEffect,useMemo,useState} from "react";
import {summarize,type Business,type Entry} from "@/lib/our-shop/business";
import {createPosCheckout,posReceiptText,type CartLine,type PosReceipt} from "@/lib/our-shop/pos";
import OurShopRefunds from "./OurShopRefunds";
import OurShopGstCreditNotes from "./OurShopGstCreditNotes";
import type {SaveVarianceFollowUp} from "./OurShopVarianceFollowUp";
import OurShopCashReconciliation,{type SaveCashClose} from "./OurShopCashReconciliation";
import OurShopInventoryCount from "./OurShopInventoryCount";

function toPaise(s:string):number{
 if(!/^\d{1,12}(\.\d{1,2})?$/.test(s))throw Error("Invalid payment amount");
 const [whole,fraction=""]=s.split(".");
 const amount=Number(whole)*100+Number(fraction.padEnd(2,"0"));
 if(!Number.isSafeInteger(amount))throw Error("Payment is too large");
 return amount;
}
const format=(n:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n/100);
/** Uses the SAME encrypted account Shop snapshot and CAS save as purchasing and billing.
 * No payment SDK or provider confirmation exists: all tender is manually observed.
 */
export default function OurShopPOS({business,save,saveCashClose,saveVarianceFollowUp,language,onPendingChanges}:{business:Business;save:(next:Business)=>Promise<void>;saveCashClose:SaveCashClose;saveVarianceFollowUp:SaveVarianceFollowUp;language:"ta"|"en";onPendingChanges?:(pending:boolean)=>void}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [product,setProduct]=useState("");
 const [quantity,setQuantity]=useState("1");
 const [cart,setCart]=useState<CartLine[]>([]);
 const [customerId,setCustomerId]=useState("");
 const [method,setMethod]=useState<Entry["method"]>("cash");
 const [paid,setPaid]=useState("");
 const [confirmed,setConfirmed]=useState(false);
 const [receipt,setReceipt]=useState<PosReceipt|null>(null);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 const [refundPending,setRefundPending]=useState(false);
 const [creditNotePending,setCreditNotePending]=useState(false);
 const [inventoryCountPending,setInventoryCountPending]=useState(false);
 useEffect(()=>{onPendingChanges?.(cart.length>0||refundPending||creditNotePending||inventoryCountPending);return()=>onPendingChanges?.(false);},[cart.length,refundPending,creditNotePending,inventoryCountPending,onPendingChanges]);
 const stock=useMemo(()=>summarize(business).stock,[business]);
 const total=cart.reduce((sum,line)=>{
  const item=business.products.find(p=>p.id===line.productId);
  return sum+(item?.price??0)*line.quantity;
 },0);
 const available=business.products.filter(item=>item.price>0&&(stock[item.id]??0)>0);
 const field="w-full rounded-lg border border-line bg-transparent p-2";
 function add(){
  if(busy)return;
  const count=Number(quantity),item=available.find(x=>x.id===product);
  if(!item||!Number.isSafeInteger(count)||count<1||count>1000){setError(tr("சரியான பொருள் மற்றும் எண்ணிக்கையைத் தேர்ந்தெடுக்கவும்.","Select a stocked product and positive integer quantity."));return;}
  const current=cart.find(x=>x.productId===item.id)?.quantity??0;
  if(current+count>(stock[item.id]??0)||current+count>1000){setError(tr("போதிய சரக்கிருப்பு இல்லை.","Insufficient inventory."));return;}
  setCart(c=>c.some(x=>x.productId===item.id)?c.map(x=>x.productId===item.id?{...x,quantity:x.quantity+count}:x):[...c,{productId:item.id,quantity:count}]);
  setReceipt(null);setError("");
 }
 async function submit(event:React.FormEvent){
  event.preventDefault();
  if(busy||cart.length===0)return;
  if(!confirmed){setError(tr("பெற்ற பணத்தை கைமுறையாக உறுதிப்படுத்தவும்.","Confirm that you personally observed the payment before recording it."));return;}
  setBusy(true);setError("");setReceipt(null);
  try{
   const paise=paid.trim()?toPaise(paid):total;
   const date=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
   const result=createPosCheckout(business,{reference:crypto.randomUUID(),date,cart,paidPaise:paise,method,customerId:customerId||undefined});
   // One encrypted IndexedDB compare-and-swap save; all lines commit together or none.
   await save(result.business);
   setReceipt(result.receipt);setCart([]);setPaid("");setConfirmed(false);setCustomerId("");
  }catch{
   setError(tr("விற்பனைப் பதிவு தோல்வி. சரக்கிருப்பு, வாடிக்கையாளர், செலுத்திய தொகை அல்லது வேறு சாளர மாற்றத்தைச் சரிபார்க்கவும்.","Checkout failed. Check stock, credit customer, payment and concurrent shop edits. Reopen the shop if another tab changed it."));
  }finally{setBusy(false);}
 }
 function exportReceipt(){
  if(!receipt||!window.confirm(tr("இந்த ரசீது மறையாக்கம் செய்யப்படாது. பதிவிறக்கவா?","This receipt is unencrypted. Download?")))return;
  const blob=new Blob([posReceiptText(receipt,language)],{type:"text/plain;charset=utf-8"});
  const url=URL.createObjectURL(blob),link=document.createElement("a");
  link.href=url;link.download="POS-"+receipt.reference+".txt";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <section className="space-y-4 rounded-lg border border-line p-4">
  <h3 className="text-lg font-semibold">{tr("விற்பனை முனையம் / POS","Point of Sale / POS")}</h3>
  <p className="text-sm">{tr("விற்பனை மற்றும் சரக்கிருப்புப் பதிவுகள் கணக்குடன் இணைக்கப்பட்ட மறையாக்க சேமிப்பில் மட்டுமே இருக்கும். UPI/வங்கி பரிவர்த்தனை இந்தச் செயலியில் சரிபார்க்கப்படாது.","Sales and inventory are recorded in the same encrypted, account-scoped Shop ledger. No UPI or bank payment is verified by this app.")}</p>
  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_110px_auto]">
   <label className="text-sm">{tr("பொருள்","Product")}
    <select className={field} value={available.some(x=>x.id===product)?product:""} onChange={e=>setProduct(e.target.value)} disabled={busy}>
     <option value="">{tr("பொருளைத் தேர்வு செய்","Choose a product")}</option>
     {available.map(item=><option key={item.id} value={item.id}>{item.name} · {format(item.price)} · {tr("இருப்பு","Stock")} {stock[item.id]}</option>)}
    </select>
   </label>
   <label className="text-sm">{tr("எண்ணிக்கை","Quantity")}<input type="number" min="1" max="1000" step="1" className={field} value={quantity} disabled={busy} onChange={e=>setQuantity(e.target.value)}/></label>
   <button type="button" className="self-end rounded-lg border p-2" onClick={add} disabled={busy}>{tr("கூட்டவும்","Add")}</button>
  </div>
  {!available.length&&<p className="text-sm">{tr("விற்பனை செய்ய பொருட்களும் கொள்முதல் சரக்கிருப்பும் தேவை. கீழே உள்ள கடை பதிவேட்டில் சேர்க்கவும்.","Add products and purchase stock in the Shop ledger below before checkout.")}</p>}
  <div className="space-y-2" aria-label={tr("விற்பனைப் பட்டியல்","Checkout cart")}>
   {cart.length===0?<p className="text-sm">{tr("பொருட்கள் சேர்க்கப்படவில்லை.","Cart is empty.")}</p>:cart.map(line=>{
    const item=business.products.find(p=>p.id===line.productId);
    return <div key={line.productId} className="flex items-center justify-between gap-2 rounded border p-2 text-sm"><span>{item?.name} × {line.quantity} · {format((item?.price??0)*line.quantity)}</span><button type="button" className="rounded border p-2" disabled={busy} onClick={()=>setCart(c=>c.filter(x=>x.productId!==line.productId))}>{tr("நீக்கு","Remove")}</button></div>;
   })}
  </div>
  <strong className="block text-lg">{tr("மொத்தம்","Total")}: {format(total)}</strong>
  <form onSubmit={e=>void submit(e)} className="space-y-3">
   <fieldset disabled={busy} className="space-y-3">
    <label className="block text-sm">{tr("வாடிக்கையாளர் (கடன் விற்பனைக்கு அவசியம்)","Customer (required for credit)")}
     <select className={field} value={customerId} onChange={e=>setCustomerId(e.target.value)}>
      <option value="">{tr("நேரடி விற்பனை","Walk-in")}</option>
      {business.customers.filter(c=>c.kind==="customer").map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
     </select>
    </label>
    <label className="block text-sm">{tr("பணம் பெறும் முறை","Tender type")}
     <select className={field} value={method} onChange={e=>setMethod(e.target.value as Entry["method"])}>
      <option value="cash">{tr("ரொக்கம்","Cash")}</option><option value="upi">UPI ({tr("கைமுறை பதிவு","manual")})</option><option value="bank">{tr("வங்கி (கைமுறை பதிவு)","Bank (manual)")}</option>
     </select>
    </label>
    <label className="block text-sm">{tr("பெற்ற தொகை ₹ (வெற்றெனில் முழுத் தொகை)","Observed payment ₹ (blank means full payment)")}
     <input className={field} inputMode="decimal" value={paid} maxLength={15} onChange={e=>setPaid(e.target.value)} placeholder={(total/100).toFixed(2)}/>
    </label>
    <label className="flex gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/><span>{tr("இந்தத் தொகையை நான் கைமுறையாகப் பெற்றதாகப் பதிவு செய்கிறேன். UPI/வங்கி சரிபார்ப்பு இந்தச் செயலியில் இல்லை.","I manually confirm the amount observed. This app does not verify UPI or bank settlement.")}</span></label>
    <button type="submit" disabled={!cart.length||!confirmed||busy} className="rounded bg-terracotta px-4 py-2 text-white">{busy?tr("பதிவாகிறது…","Recording…"):tr("விற்பனையைப் பதிவு செய்","Record sale")}</button>
   </fieldset>
  </form>
  {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
  {receipt&&<section className="space-y-2 rounded-lg border p-3" aria-label={tr("ரசீது","Receipt")}>
   <h4 className="font-semibold">{tr("விற்பனை ரசீது","Sale receipt")}</h4>
   <pre className="whitespace-pre-wrap break-all text-sm">{posReceiptText(receipt,language)}</pre>
   <button type="button" className="rounded border px-3 py-2" onClick={exportReceipt}>{tr("ரசீதைக் பதிவிறக்கு","Download receipt")}</button>
  </section>}
  <OurShopCashReconciliation business={business} saveCashClose={saveCashClose} saveVarianceFollowUp={saveVarianceFollowUp} language={language}/>
  <OurShopInventoryCount business={business} save={save} language={language} onPendingChanges={setInventoryCountPending}/>
  <OurShopRefunds business={business} save={save} language={language} onPendingChanges={setRefundPending}/>
  <OurShopGstCreditNotes business={business} save={save} language={language} onPendingChanges={setCreditNotePending}/>
 </section>;
}
