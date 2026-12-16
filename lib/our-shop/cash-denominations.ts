import type {CashDenominationCount} from "./business";

/** Drawer denominations offered by the tally UI, in paise. Manual totals remain available. */
export const CASH_DENOMINATIONS=[200000,50000,20000,10000,5000,2000,1000,500,200,100,50] as const;
export const MAX_NOTES_PER_DENOMINATION=999999;

export function countCashDenominations(rows:readonly CashDenominationCount[]){
 if(!Array.isArray(rows)||rows.length>CASH_DENOMINATIONS.length)throw Error("Invalid cash denomination tally");
 const quantities=new Map<number,number>();
 for(const row of rows){
  if(!row||!CASH_DENOMINATIONS.some(value=>value===row.denominationPaise)||
    quantities.has(row.denominationPaise)||!Number.isSafeInteger(row.quantity)||
    row.quantity<1||row.quantity>MAX_NOTES_PER_DENOMINATION)
   throw Error("Invalid cash denomination tally");
  quantities.set(row.denominationPaise,row.quantity);
 }
 const cashCount=CASH_DENOMINATIONS.flatMap(denominationPaise=>{
  const quantity=quantities.get(denominationPaise);
  return quantity===undefined?[]:[{denominationPaise,quantity}];
 });
 const countedPaise=cashCount.reduce((sum,row)=>sum+row.denominationPaise*row.quantity,0);
 if(!Number.isSafeInteger(countedPaise))throw Error("Cash tally exceeds safe range");
 return {cashCount,countedPaise};
}
