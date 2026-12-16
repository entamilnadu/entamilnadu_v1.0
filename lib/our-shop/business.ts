import type {CashVarianceFollowUp} from "./cash-variance-follow-up";
import {invoiceParticularsSchema,type InvoiceParticulars} from "./invoice-particulars";
import {calculateGst} from "./gst";
export type EntryGst={taxable:number;rateBasisPoints:number;interState:boolean;cgst:number;sgst:number;igst:number};
export type Party={id:string;name:string;kind:"customer"|"supplier"};
export type Product={id:string;name:string;price:number;cost:number};
export type CreditNoteDraft={id:string;number:string;date:string;sourceTransactionId:string;originalInvoiceNumber:string;originalInvoiceDate:string;sellerName:string;sellerAddress:string;sellerGstin:string;buyerName:string;buyerAddress:string;buyerGstin?:string;placeOfSupply:string;description:string;hsn:string;unit:string;quantity:number;taxable:number;rateBasisPoints:number;interState:boolean;cgst:number;sgst:number;igst:number;total:number;reason:string;status:"draft"};
export type Entry={id:string;date:string;kind:"sale"|"purchase"|"expense"|"receipt"|"payment"|"return";amount:number;paid:number;method:"cash"|"upi"|"bank";partyId?:string;productId?:string;quantity?:number;returnOf?:string;note?:string;gst?:EntryGst;invoice?:InvoiceParticulars;invoiceLineIndex?:number};
export type StorefrontInventoryMapping={storefrontItemId:string;productId:string};
export type InventoryCountLine={productId:string;productName:string;expectedQuantity:number;countedQuantity:number;varianceQuantity:number};
export type InventoryCount={id:string;date:string;createdAt:string;lines:InventoryCountLine[]};
export type InventoryCountFollowUp={id:string;countId:string;status:"investigate"|"reviewed";note:string;createdAt:string};
export type TenderMovement={inPaise:number;outPaise:number};
export type CloseTenderTotals=Record<Entry["method"],TenderMovement>;
export type CashDenominationCount={denominationPaise:number;quantity:number};
export type CashClosure={id:string;date:string;createdAt:string;openingPaise:number;cashMovementPaise:number;expectedPaise:number;countedPaise:number;variancePaise:number;cashTransactionCount:number;ledgerTransactionCount:number;tenders?:CloseTenderTotals;cashCount?:CashDenominationCount[]};
export type Business={name:string;transactions:Entry[];products:Product[];customers:Party[];creditNoteDrafts?:CreditNoteDraft[];cashClosures?:CashClosure[];cashVarianceFollowUps?:CashVarianceFollowUp[];storefrontMappings?:StorefrontInventoryMapping[];inventoryCounts?:InventoryCount[];inventoryCountFollowUps?:InventoryCountFollowUp[]};
const money=(n:number)=>Number.isSafeInteger(n)&&n>=0;
export function signedPaidMovement(entry:Entry){
 return entry.kind==="sale"||entry.kind==="receipt"?entry.paid:-entry.paid;
}
export function summarize(b:Business,from="",to="9999-12-31"){
 const stock:Record<string,number>=Object.create(null),dues:Record<string,number>=Object.create(null),cashbook={cash:0,upi:0,bank:0};let sales=0,returns=0,purchases=0,expenses=0;
 for(const e of b.transactions){
 if(e.productId)stock[e.productId]=(stock[e.productId]??0)+(e.kind==="purchase"||e.kind==="return"?1:-1)*(e.quantity??0);
 if(e.partyId){const delta=e.kind==="sale"?e.amount-e.paid:e.kind==="purchase"?-(e.amount-e.paid):e.kind==="receipt"?-e.paid:e.kind==="payment"?e.paid:0;dues[e.partyId]=(dues[e.partyId]??0)+delta;}
 if(e.date<from||e.date>to)continue;
 cashbook[e.method]+=signedPaidMovement(e);
 if(e.kind==="sale")sales+=e.amount;if(e.kind==="return"){sales-=e.amount;returns+=e.amount;}if(e.kind==="purchase")purchases+=e.amount;if(e.kind==="expense")expenses+=e.amount;
 }
 return {stock,dues,cashbook,sales,returns,purchases,expenses,receivable:Object.values(dues).reduce((s,n)=>s+Math.max(n,0),0),payable:Object.values(dues).reduce((s,n)=>s+Math.max(-n,0),0)};
}
export function appendEntry(b:Business,e:Entry):Business{
 if(!e.id||b.transactions.some(x=>x.id===e.id))throw new Error("Duplicate or missing transaction ID");
 if(!/^\d{4}-\d{2}-\d{2}$/.test(e.date)||!Number.isFinite(Date.parse(e.date))||new Date(e.date).toISOString().slice(0,10)!==e.date)throw new Error("Invalid date");
 if(!["sale","purchase","expense","receipt","payment","return"].includes(e.kind)||!["cash","upi","bank"].includes(e.method)||!money(e.amount)||!money(e.paid)||e.amount===0||e.paid>e.amount)throw new Error("Invalid transaction");
 if(e.invoice){invoiceParticularsSchema.parse(e.invoice);if(!e.gst||e.kind!=="sale")throw Error("Invoice requires GST sale");}
 if(e.invoiceLineIndex!==undefined&&(!e.invoice||e.kind!=="sale"||!Number.isSafeInteger(e.invoiceLineIndex)||e.invoiceLineIndex<0||e.invoiceLineIndex>=e.invoice.lines.length))throw Error("Invalid invoice line reference");
 if(e.gst){const g=e.gst;if(e.kind!=="sale"||typeof g.interState!=="boolean")throw Error("Invalid GST entry");const tax=calculateGst([{quantity:1,unitPrice:g.taxable,rateBasisPoints:g.rateBasisPoints}],g.interState);if(tax.total!==e.amount||tax.cgst!==g.cgst||tax.sgst!==g.sgst||tax.igst!==g.igst)throw Error("Invalid GST totals");}
 if(e.kind==="return"){
  if(!e.returnOf||!e.productId||!Number.isSafeInteger(e.quantity)||!e.quantity||e.quantity<1||e.paid!==e.amount||e.gst||e.invoice)
   throw Error("Invalid return: full manually observed refund and source sale required");
  const source=b.transactions.find(x=>x.id===e.returnOf);
  if(!source||source.kind!=="sale"||source.gst||source.invoice||!source.productId||!source.quantity||source.paid!==source.amount)
   throw Error("Return requires fully paid, non-tax-invoiced original sale");
  if(source.productId!==e.productId||source.partyId!==e.partyId||e.date<source.date||source.amount%source.quantity!==0)
   throw Error("Return does not match original sale");
  const unitPrice=source.amount/source.quantity;
  if(!money(unitPrice)||unitPrice<1||e.amount!==unitPrice*e.quantity)
   throw Error("Return amount must match original sale unit price");
  const previous=b.transactions.filter(x=>x.kind==="return"&&x.returnOf===source.id);
  const alreadyReturned=previous.reduce((sum,x)=>sum+(x.quantity??0),0);
  if(alreadyReturned+e.quantity>source.quantity)throw Error("Return exceeds remaining sold quantity");
 }else if(e.returnOf!==undefined)throw Error("Original sale reference only allowed on returns");
 const party=b.customers.find(p=>p.id===e.partyId),summary=summarize(b);
 if(e.partyId&&!party)throw new Error("Unknown party");
 if((e.kind==="sale"||e.kind==="receipt"||e.kind==="return")&&party&&party.kind!=="customer"||(e.kind==="purchase"||e.kind==="payment")&&party&&party.kind!=="supplier")throw new Error("Invalid party type");
 if(e.kind==="expense"&&(e.partyId||e.paid!==e.amount))throw new Error("Expense must be paid in full");
 if(e.kind==="receipt"||e.kind==="payment"){if(!party||e.paid!==e.amount||e.amount>(e.kind==="receipt"?summary.dues[party.id]??0:-(summary.dues[party.id]??0)))throw new Error("Payment exceeds outstanding balance");}
 if(e.paid<e.amount&&!party)throw new Error("Credit requires a party");
 if(e.productId){if(!b.products.some(p=>p.id===e.productId)||!["sale","purchase","return"].includes(e.kind)||!Number.isSafeInteger(e.quantity)||e.quantity!<=0)throw new Error("Invalid product quantity");if(e.kind==="sale"&&e.quantity!>(summary.stock[e.productId]??0))throw new Error("Insufficient stock");}else if(e.quantity!==undefined)throw new Error("Quantity requires product");
 const next={...b,transactions:[...b.transactions,e]};const totals=summarize(next);if([...Object.values(totals.stock),...Object.values(totals.dues),...Object.values(totals.cashbook),totals.sales,totals.returns,totals.purchases,totals.expenses,totals.receivable,totals.payable].some(n=>!Number.isSafeInteger(n)))throw new Error("Balance exceeds safe range");return next;
}
