import {signedPaidMovement,type Business,type CashClosure,type CloseTenderTotals,type CashDenominationCount} from "./business";
import {countCashDenominations} from "./cash-denominations";

export type CashReconciliationInput={date:string;openingPaise:number;countedPaise:number;cashCount?:CashDenominationCount[]};
export type CashReconciliation={
 date:string;openingPaise:number;cashMovementPaise:number;expectedPaise:number;
 countedPaise:number;variancePaise:number;cashTransactionCount:number;ledgerTransactionCount:number;tenders?:CloseTenderTotals;cashCount?:CashDenominationCount[];
};
const validDate=(date:string)=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date;
const validAmount=(value:number)=>Number.isSafeInteger(value)&&value>=0;

/** Parse a rupee amount without floating-point rounding; all internal values remain paise. */
export function parseRupeesToPaise(value:string):number{
 if(!/^\d{1,12}(\.\d{1,2})?$/.test(value))throw Error("Invalid rupee amount");
 const [whole,fraction=""]=value.split(".");
 const amount=Number(whole)*100+Number(fraction.padEnd(2,"0"));
 if(!Number.isSafeInteger(amount))throw Error("Amount exceeds safe range");
 return amount;
}

/** Read-only close-out calculation over the same ledger used by POS and reports. */
export function calculateCashReconciliation(business:Business,input:CashReconciliationInput):CashReconciliation{
 if(!validDate(input.date))throw Error("Invalid reconciliation date");
 if(!validAmount(input.openingPaise)||!validAmount(input.countedPaise))throw Error("Invalid opening or counted cash amount");
 const tally=input.cashCount===undefined?undefined:countCashDenominations(input.cashCount);
 if(tally&&tally.countedPaise!==input.countedPaise)throw Error("Cash tally does not match counted cash");
 const tenders:CloseTenderTotals={cash:{inPaise:0,outPaise:0},upi:{inPaise:0,outPaise:0},bank:{inPaise:0,outPaise:0}};
 const dayTransactions=business.transactions.filter(entry=>entry.date===input.date);
 for(const entry of dayTransactions){
  const movement=signedPaidMovement(entry);
  const total=tenders[entry.method];
  if(movement>=0)total.inPaise+=movement;
  else total.outPaise-=movement;
  if(!validAmount(total.inPaise)||!validAmount(total.outPaise))throw Error("Tender totals exceed safe range");
 }
 const cashMovementPaise=tenders.cash.inPaise-tenders.cash.outPaise;
 const expectedPaise=input.openingPaise+cashMovementPaise;
 const variancePaise=input.countedPaise-expectedPaise;
 if(!Number.isSafeInteger(cashMovementPaise)||!Number.isSafeInteger(expectedPaise)||!Number.isSafeInteger(variancePaise))throw Error("Cash reconciliation exceeds safe range");
 const cashTransactionCount=dayTransactions.filter(e=>e.method==="cash").length;
 return {date:input.date,openingPaise:input.openingPaise,cashMovementPaise,expectedPaise,countedPaise:input.countedPaise,variancePaise,cashTransactionCount,ledgerTransactionCount:dayTransactions.length,tenders,...(tally?{cashCount:tally.cashCount}:{})};
}

/** Compare a saved or reviewed snapshot with the current business-date ledger. */
export function compareCashClosure(business:Business,review:CashReconciliation){
 const current=calculateCashReconciliation(business,review);
 return {current,changed:!sameCloseTotals(review,current),legacy:review.tenders===undefined};
}

function sameCloseTotals(review:CashReconciliation,current:CashReconciliation){
 return !(review.date!==current.date||review.openingPaise!==current.openingPaise||review.countedPaise!==current.countedPaise||
  review.cashMovementPaise!==current.cashMovementPaise||
  review.cashTransactionCount!==current.cashTransactionCount||review.ledgerTransactionCount!==current.ledgerTransactionCount||
  (review.tenders!==undefined&&(["cash","upi","bank"] as const).some(method=>
   review.tenders![method].inPaise!==current.tenders![method].inPaise||
   review.tenders![method].outPaise!==current.tenders![method].outPaise)));
}

export function findMatchingCashClosure(business:Business,review:CashReconciliation){
 const last=business.cashClosures?.findLast(row=>row.date===review.date);
 if(!last?.tenders||!sameCloseTotals(last,review))return undefined;
 const previous=last.cashCount===undefined?null:countCashDenominations(last.cashCount).cashCount;
 const current=review.cashCount===undefined?null:countCashDenominations(review.cashCount).cashCount;
 return JSON.stringify(previous)===JSON.stringify(current)?last:undefined;
}

const closureId=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Validate the append-only close history stored inside the encrypted account Shop. */
export function validateCashClosures(business:Business):Business{
 const rows=business.cashClosures??[];
 if(!Array.isArray(rows)||rows.length>500)throw Error("Invalid cash close history");
 const ids=new Set<string>();
 for(const row of rows){
  if(!row||!closureId.test(row.id)||ids.has(row.id)||!validDate(row.date)||!Number.isFinite(Date.parse(row.createdAt))||new Date(row.createdAt).toISOString()!==row.createdAt)throw Error("Invalid cash close record identity");
  ids.add(row.id);
  if(row.cashCount!==undefined&&countCashDenominations(row.cashCount).countedPaise!==row.countedPaise)
   throw Error("Saved cash tally does not match counted cash");
  if(row.tenders!==undefined){
   if(!row.tenders||Object.keys(row.tenders).length!==3)throw Error("Invalid close tender totals");
   for(const method of ["cash","upi","bank"] as const){
    const total=row.tenders[method];
    if(!total||Object.keys(total).length!==2||!validAmount(total.inPaise)||!validAmount(total.outPaise))
     throw Error("Invalid close tender totals");
   }
   if(row.cashMovementPaise!==row.tenders.cash.inPaise-row.tenders.cash.outPaise)throw Error("Invalid close cash movement");
  }
  for(const amount of [row.openingPaise,row.countedPaise])if(!validAmount(amount))throw Error("Invalid cash close amount");
  for(const amount of [row.cashMovementPaise,row.expectedPaise,row.variancePaise])if(!Number.isSafeInteger(amount))throw Error("Invalid cash close calculation");
  if(!Number.isSafeInteger(row.cashTransactionCount)||row.cashTransactionCount<0||!Number.isSafeInteger(row.ledgerTransactionCount)||row.ledgerTransactionCount<row.cashTransactionCount||row.ledgerTransactionCount<0||row.expectedPaise!==row.openingPaise+row.cashMovementPaise||row.variancePaise!==row.countedPaise-row.expectedPaise)throw Error("Invalid cash close totals");
 }
 return business;
}
/** Persist an immutable, idempotency-keyed close snapshot; never alters the sales ledger. */
export function recordCashClosure(business:Business,result:CashReconciliation,id:string,createdAt:string):Business{
 validateCashClosures(business);
 if(!closureId.test(id)||(business.cashClosures??[]).some(row=>row.id===id))throw Error("Duplicate or invalid close ID");
 if((business.cashClosures??[]).length>=500)throw Error("Cash close history limit reached; export and archive before continuing");
 const {changed,current}=compareCashClosure(business,result);
 if(changed)throw Error("Reconciliation totals changed; review the current ledger");
 if(result.expectedPaise!==current.expectedPaise||result.variancePaise!==current.variancePaise)throw Error("Invalid cash close totals");
 const next={...business,cashClosures:[...(business.cashClosures??[]),{...current,id,createdAt}]};
 validateCashClosures(next);
 return next;
}
const format=(paise:number)=>"₹"+(paise/100).toFixed(2);
export function cashReconciliationText(result:CashReconciliation,language:"ta"|"en"="ta"){
 const ta=language==="ta";
 return [
  ta?"ரொக்கப் பெட்டி நாள் முடிப்பு":"Cash drawer close-out",
  (ta?"தேதி":"Date")+": "+result.date,
  (ta?"தொடக்க ரொக்கம்":"Opening float")+": "+format(result.openingPaise),
  (ta?"பதிவேட்டின் நிகர ரொக்க இயக்கம்":"Ledger net cash movement")+": "+format(result.cashMovementPaise),
  (ta?"எதிர்பார்க்கப்படும் ரொக்கம்":"Expected cash")+": "+format(result.expectedPaise),
  (ta?"எண்ணிய ரொக்கம்":"Counted cash")+": "+format(result.countedPaise),
  (ta?"வேறுபாடு (எண்ணியது − எதிர்பார்ப்பு)":"Variance (counted − expected)")+": "+format(result.variancePaise),
  ...(result.cashCount===undefined?[]:[
   ta?"நாணயம் மற்றும் நோட்டு எண்ணிக்கை":"Denomination tally",
   ...(result.cashCount.length?result.cashCount.map(row=>format(row.denominationPaise)+" × "+row.quantity+" = "+format(row.denominationPaise*row.quantity)):["0"])
  ]),
  ...(!result.tenders?[]:(["cash","upi","bank"] as const).map((method,index)=>{
   const {inPaise,outPaise}=result.tenders![method];
   const label=(ta?["ரொக்கம்","UPI","வங்கி"]:["Cash","UPI","Bank"])[index];
   return label+" · "+(ta?"வரவு":"In")+" "+format(inPaise)+" · "+(ta?"செலவு":"Out")+" "+format(outPaise);
  })),
  (ta?"ரொக்கப் பதிவுகள்":"Cash transactions")+": "+result.cashTransactionCount,
  ta?"குறிப்பு: இது பதிவேட்டு ஒப்பீடு மட்டுமே; வங்கி/UPI உறுதிப்படுத்தல் அல்ல.":"Note: This is a ledger comparison only, not bank-verified.",
  ta?"இந்தக் கோப்பு மறையாக்கம் செய்யப்படவில்லை.":"This export is not encrypted."
 ].join("\n");
}
