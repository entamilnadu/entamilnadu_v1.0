"use client";

import {useMemo,useState} from "react";
import type {CashVarianceFollowUp} from "@/lib/our-shop/cash-variance-follow-up";
import type {CashClosure} from "@/lib/our-shop/business";
import {cashVarianceCsv,cashVarianceReportRows,firstVarianceDate,formatCashVariance,reviewCashVariance} from "@/lib/our-shop/cash-variance-review";

export default function OurShopCashVariance({history,followUps,today,language,disabled,openClose}:{
 history:readonly CashClosure[];followUps:readonly CashVarianceFollowUp[];today:string;language:"ta"|"en";disabled:boolean;openClose:(id:string)=>void;
}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const dayCount=(days:number)=>days+" "+tr("நாட்கள்",days===1?"day":"days");
 const [from,setFrom]=useState(()=>firstVarianceDate(today));
 const [to,setTo]=useState(today);
 const review=useMemo(()=>{
  try{return reviewCashVariance(history,from,to);}catch{return null;}
 },[history,from,to]);

 const reportRows=review?cashVarianceReportRows(review.rows,followUps):[];
 function download(){
  if(!review?.rows.length||disabled||!window.confirm(tr(
   "இந்த அறிக்கையில் குறிப்பு உரை இல்லாத வேறுபாடு மற்றும் தொடர் நிலைகள் உள்ளன. கோப்பு மறையாக்கம் செய்யப்படாது. பதிவிறக்கவா?",
   "This unencrypted report includes variance and follow-up status, but no private note text. Download?"
  )))return;
  const blob=new Blob([cashVarianceCsv(review.rows,followUps)],{type:"text/csv;charset=utf-8"});
  const url=URL.createObjectURL(blob);
  const link=document.createElement("a");
  link.href=url;
  link.download="POS-variance-"+from+"-"+to+".csv";
  try{link.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}
 }

 return <details className="space-y-3 rounded-lg border p-3">
  <summary className="cursor-pointer font-semibold">{tr("தேதி வரம்பின் ரொக்க வேறுபாடு","Cash variance by business date")}</summary>
  <p className="text-xs">{tr(
   "ஒவ்வொரு வணிகத் தேதிக்கும் கடைசியாகச் சேமித்த முடிப்பு பயன்படுத்தப்படுகிறது. CSV-யில் தொடர் நிலை மட்டும் இருக்கும்; தனிப்பட்ட குறிப்புகள் இடம்பெறாது.",
   "Each business date uses its most recently saved close. CSV includes follow-up status, never private note text."
  )}</p>
  <div className="flex flex-wrap gap-3">
   <label>{tr("முதல் வணிகத் தேதி","From business date")}{" "}
    <input type="date" value={from} onChange={event=>setFrom(event.target.value)}/>
   </label>
   <label>{tr("கடைசி வணிகத் தேதி","To business date")}{" "}
    <input type="date" value={to} onChange={event=>setTo(event.target.value)}/>
   </label>
  </div>
  {!review?<p role="alert">{tr("செல்லுபடியாகும் வரிசையான தேதிகளைத் தேர்ந்தெடுக்கவும்.","Choose valid dates in chronological order.")}</p>:<>
   <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3" aria-live="polite">
    <div><dt>{tr("பற்றாக்குறை","Total shortage")}</dt><dd>{formatCashVariance(review.shortagePaise)} · {dayCount(review.shortageDays)}</dd></div>
    <div><dt>{tr("உபரி","Total overage")}</dt><dd>{formatCashVariance(review.overagePaise)} · {dayCount(review.overageDays)}</dd></div>
    <div><dt>{tr("நிகர வேறுபாடு","Net variance")}</dt><dd>{formatCashVariance(review.netPaise)}</dd></div>
    <div><dt>{tr("சமமான நாட்கள்","Balanced dates")}</dt><dd>{review.balancedDays}</dd></div>
    <div><dt>{tr("முடிப்பு இல்லாத நாட்கள்","Dates without a close")}</dt><dd>{review.missingDays}</dd></div>
   </dl>
   {!review.rows.length?<p>{tr("இந்த வரம்பில் முடிப்புகள் இல்லை.","No saved closes in this range.")}</p>:<>
    <div className="max-h-80 overflow-auto">
     <table className="w-full text-left text-sm">
      <thead><tr>
       <th>{tr("வணிகத் தேதி","Business date")}</th><th>{tr("எதிர்பார்ப்பு","Expected")}</th>
       <th>{tr("எண்ணியது","Counted")}</th><th>{tr("வேறுபாடு","Variance")}</th>
       <th>{tr("சேமித்த முடிப்புகள்","Saved closes")}</th><th>{tr("தொடர் நடவடிக்கை","Follow-up")}</th>
      </tr></thead>
      <tbody>{reportRows.map(({close,closeCount,followUpStatus})=><tr key={close.id} className="border-t">
       <th scope="row"><button type="button" disabled={disabled} className="underline" onClick={()=>openClose(close.id)}>
        {close.date}
       </button></th>
       <td>{formatCashVariance(BigInt(close.expectedPaise))}</td>
       <td>{formatCashVariance(BigInt(close.countedPaise))}</td>
       <td>{formatCashVariance(BigInt(close.variancePaise))}</td>
       <td>{closeCount}</td>
       <td>{followUpStatus==="balanced"?"—":followUpStatus==="reviewed"?tr("மதிப்பாய்வு முடிந்தது","Reviewed"):
        followUpStatus==="investigate"?tr("விசாரணை தேவை","Needs investigation"):tr("மதிப்பாய்வு செய்யப்படவில்லை","Unreviewed")}</td>
      </tr>)}</tbody>
     </table>
    </div>
    <button type="button" disabled={disabled} onClick={download}>{tr("வேறுபாட்டு CSV பதிவிறக்கு","Download variance CSV")}</button>
   </>}
  </>}
 </details>;
}
