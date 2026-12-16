"use client";

import {useEffect,useMemo,useState} from "react";
import {summarize,type Business} from "@/lib/our-shop/business";
import {inventoryCountChanges,recordInventoryCount} from "@/lib/our-shop/inventory-reconciliation";
import OurShopInventoryCountFollowUp from "./OurShopInventoryCountFollowUp";

export default function OurShopInventoryCount({business,save,language,onPendingChanges}:{business:Business;save:(next:Business)=>Promise<void>;language:"ta"|"en";onPendingChanges?:(pending:boolean)=>void}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const [date,setDate]=useState(today),[counts,setCounts]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const [followUpPending,setFollowUpPending]=useState(false);
 const stock=useMemo(()=>summarize(business).stock,[business]);
 const products=[...business.products].sort((a,b)=>a.name.localeCompare(b.name));
 const selected=products.filter(row=>Object.prototype.hasOwnProperty.call(counts,row.id)&&counts[row.id]!=="");
 const hasPending=selected.length>0;
 useEffect(()=>{onPendingChanges?.(hasPending||followUpPending);return()=>onPendingChanges?.(false);},[hasPending,followUpPending,onPendingChanges]);
 const invalid=selected.some(row=>!/^\d{1,7}$/.test(counts[row.id])||Number(counts[row.id])>9999999);
 const tooMany=selected.length>200;
 async function submit(event:React.FormEvent){
  event.preventDefault();if(busy||!selected.length||invalid||tooMany)return;setBusy(true);setMessage("");
  try{
   const next=recordInventoryCount(business,{id:crypto.randomUUID(),date,createdAt:new Date().toISOString(),lines:selected.map(row=>({productId:row.id,countedQuantity:Number(counts[row.id])}))});
   await save(next);setCounts({});setMessage(tr("சரக்கிருப்பு எண்ணிக்கை மறையாக்கி சேமிக்கப்பட்டது.","Encrypted stocktake saved."));
  }catch{setMessage(tr("சரக்கிருப்பு மாறியிருக்கலாம். கடையைப் புதுப்பித்து மீண்டும் எண்ணவும்.","Stocktake could not be saved. Reopen the Shop and recount against the latest ledger."));}
  finally{setBusy(false);}
 }
 return <details className="space-y-3 rounded-lg border p-3">
  <summary className="cursor-pointer font-semibold">{tr("உடல் சரக்கிருப்பு எண்ணிக்கை","Physical inventory count")}</summary>
  <p className="text-xs">{tr("தற்போதைய தனிப்பட்ட பதிவேட்டு இருப்புடன் நேரடி எண்ணிக்கையை ஒப்பிட்டு மறையாக்க வரலாற்றில் சேமிக்கவும். இது பதிவேடு, சரக்கிருப்பு அல்லது பணத்தை மாற்றாது.","Compare a physical count with current private ledger stock. The encrypted snapshot changes no ledger, inventory or money.")}</p>
  <form onSubmit={event=>void submit(event)} className="space-y-3">
   <label className="block text-sm">{tr("எண்ணிய வணிகத் தேதி","Count business date")}<input type="date" className="ml-2 rounded border bg-transparent p-2" value={date} disabled={busy} onChange={event=>setDate(event.target.value)}/></label>
   {!products.length?<p>{tr("முதலில் பதிவேட்டில் ஒரு பொருளைச் சேர்க்கவும்.","Add a product to the Shop ledger before counting stock.")}</p>:<div className="max-h-80 overflow-auto"><table className="w-full text-left text-sm"><thead><tr><th>{tr("பொருள்","Product")}</th><th>{tr("பதிவேட்டு இருப்பு","Ledger stock")}</th><th>{tr("எண்ணியது","Counted")}</th></tr></thead><tbody>
    {products.map(product=><tr key={product.id} className="border-t"><th scope="row">{product.name}</th><td>{stock[product.id]??0}</td><td><input className="w-28 rounded border bg-transparent p-2" type="number" min="0" max="9999999" step="1" inputMode="numeric" aria-label={tr("எண்ணிய அளவு","Counted quantity")+" "+product.name} placeholder={tr("தவிர்","Skip")} value={counts[product.id]??""} disabled={busy} onChange={event=>setCounts(current=>({...current,[product.id]:event.target.value}))}/></td></tr>)}
   </tbody></table></div>}
   <p className="text-xs">{tr("வெற்று அளவு எண்ணிக்கையில் சேராது. வேறுபாடு இருந்தால் தனியே சரிபார்த்து, அனுமதிக்கப்பட்ட பதிவேட்டு நடவடிக்கையைப் பதிவு செய்யவும்.","Blank quantities are skipped. Investigate differences and record any authorized ledger adjustment separately.")}</p>
   {invalid&&<p role="alert">{tr("0 முதல் 9,999,999 வரை முழு எண்ணை உள்ளிடவும்.","Enter whole quantities from 0 to 9,999,999.")}</p>}
   {tooMany&&<p role="alert">{tr("ஒரு எண்ணிக்கையில் அதிகபட்சம் 200 பொருட்கள்.","A stocktake can include at most 200 products.")}</p>}
   <button type="submit" disabled={busy||!selected.length||invalid||tooMany} className="rounded border px-3 py-2">{busy?tr("சேமிக்கிறது…","Saving…"):tr("மறையாக்கிய எண்ணிக்கையைச் சேமி","Save encrypted stocktake")}</button>
  </form>
  {message&&<p role="status">{message}</p>}
  {(business.inventoryCounts??[]).length>0&&<section className="space-y-2 border-t pt-3"><h4 className="font-semibold">{tr("சேமித்த எண்ணிக்கைகள்","Saved stocktakes")}</h4><ul className="space-y-2">{[...(business.inventoryCounts??[])].slice(-10).reverse().map(count=>{
   const changed=inventoryCountChanges(business,count).filter(row=>row.changed).length;
   const differences=count.lines.filter(line=>line.varianceQuantity!==0).length;
   return <li key={count.id} className="rounded border p-2"><p><strong>{count.date}</strong> · {count.lines.length} {tr("பொருட்கள் எண்ணப்பட்டன","products counted")} · {differences} {tr("வேறுபாடுகள்","variances")}</p>
    {changed>0&&<p className="text-xs">{changed} {tr("எதிர்பார்ப்பு எண்ணிக்கைக்குப் பிறகு பதிவேடு மாறியது; வரலாறு மாற்றமில்லை.","ledger expectations changed since this stocktake; history is unchanged.")}</p>}
    <details className="mt-1"><summary>{tr("விவரங்களைக் காண்க","View count details")}</summary><ul className="text-sm">{count.lines.map(line=><li key={line.productId}>{line.productName}: {line.expectedQuantity} → {line.countedQuantity} ({line.varianceQuantity>0?"+":""}{line.varianceQuantity})</li>)}</ul>
     {differences>0&&<OurShopInventoryCountFollowUp business={business} count={count} save={save} language={language} onPendingChanges={setFollowUpPending}/>}
    </details>
   </li>;
  })}</ul><p className="text-xs">{tr("எண்ணிக்கை வரலாறு கடையின் மறையாக்கப்பட்ட காப்புநகலில் சேர்க்கப்படும்.","Stocktake history is included in encrypted Shop backups.")}</p></section>}
 </details>;
}
