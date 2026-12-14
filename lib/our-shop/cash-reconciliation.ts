import {summarize,type Business,type CashClosure} from "./business";

export type CashReconciliationInput={date:string;openingPaise:number;countedPaise:number};
export type CashReconciliation={
 date:string;openingPaise:number;cashMovementPaise:number;expectedPaise:number;
 countedPaise:number;variancePaise:number;cashTransactionCount:number;ledgerTransactionCount:number;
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
 const totals=summarize(business,input.date,input.date);
 const cashMovementPaise=totals.cashbook.cash;
 const expectedPaise=input.openingPaise+cashMovementPaise;
 const variancePaise=input.countedPaise-expectedPaise;
 if(!Number.isSafeInteger(cashMovementPaise)||!Number.isSafeInteger(expectedPaise)||!Number.isSafeInteger(variancePaise))throw Error("Cash reconciliation exceeds safe range");
 const dayTransactions=business.transactions.filter(e=>e.date===input.date);
 const cashTransactionCount=dayTransactions.filter(e=>e.method==="cash").length;
 return {date:input.date,openingPaise:input.openingPaise,cashMovementPaise,expectedPaise,countedPaise:input.countedPaise,variancePaise,cashTransactionCount,ledgerTransactionCount:dayTransactions.length};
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
 const next={...business,cashClosures:[...(business.cashClosures??[]),{...result,id,createdAt}]};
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
  (ta?"ரொக்கப் பதிவுகள்":"Cash transactions")+": "+result.cashTransactionCount,
  ta?"குறிப்பு: இது பதிவேட்டு ஒப்பீடு மட்டுமே; வங்கி/UPI உறுதிப்படுத்தல் அல்ல.":"Note: This is a ledger comparison only, not bank-verified.",
  ta?"இந்தக் கோப்பு மறையாக்கம் செய்யப்படவில்லை.":"This export is not encrypted."
 ].join("\n");
}
