import {invoiceParticularsSchema,type InvoiceParticulars} from "./invoice-particulars";
import {calculateGst} from "./gst";
export type EntryGst={taxable:number;rateBasisPoints:number;interState:boolean;cgst:number;sgst:number;igst:number};
export type Party={id:string;name:string;kind:"customer"|"supplier"};
export type Product={id:string;name:string;price:number;cost:number};
export type Entry={id:string;date:string;kind:"sale"|"purchase"|"expense"|"receipt"|"payment";amount:number;paid:number;method:"cash"|"upi"|"bank";partyId?:string;productId?:string;quantity?:number;note?:string;gst?:EntryGst;invoice?:InvoiceParticulars};
export type Business={name:string;transactions:Entry[];products:Product[];customers:Party[]};
const money=(n:number)=>Number.isSafeInteger(n)&&n>=0;
export function summarize(b:Business,from="",to="9999-12-31"){
 const stock:Record<string,number>=Object.create(null),dues:Record<string,number>=Object.create(null),cashbook={cash:0,upi:0,bank:0};let sales=0,purchases=0,expenses=0;
 for(const e of b.transactions){const sign=e.kind==="sale"||e.kind==="receipt"?1:-1;
 if(e.productId)stock[e.productId]=(stock[e.productId]??0)+(e.kind==="purchase"?1:-1)*(e.quantity??0);
 if(e.partyId){const delta=e.kind==="sale"?e.amount-e.paid:e.kind==="purchase"?-(e.amount-e.paid):e.kind==="receipt"?-e.paid:e.kind==="payment"?e.paid:0;dues[e.partyId]=(dues[e.partyId]??0)+delta;}
 if(e.date<from||e.date>to)continue;
 cashbook[e.method]+=sign*e.paid;
 if(e.kind==="sale")sales+=e.amount;if(e.kind==="purchase")purchases+=e.amount;if(e.kind==="expense")expenses+=e.amount;
 }
 return {stock,dues,cashbook,sales,purchases,expenses,receivable:Object.values(dues).reduce((s,n)=>s+Math.max(n,0),0),payable:Object.values(dues).reduce((s,n)=>s+Math.max(-n,0),0)};
}
export function appendEntry(b:Business,e:Entry):Business{
 if(!e.id||b.transactions.some(x=>x.id===e.id))throw new Error("Duplicate or missing transaction ID");
 if(!/^\d{4}-\d{2}-\d{2}$/.test(e.date)||!Number.isFinite(Date.parse(e.date))||new Date(e.date).toISOString().slice(0,10)!==e.date)throw new Error("Invalid date");
 if(!["sale","purchase","expense","receipt","payment"].includes(e.kind)||!["cash","upi","bank"].includes(e.method)||!money(e.amount)||!money(e.paid)||e.amount===0||e.paid>e.amount)throw new Error("Invalid transaction");
 if(e.invoice){invoiceParticularsSchema.parse(e.invoice);if(!e.gst||e.kind!=="sale")throw Error("Invoice requires GST sale");}
 if(e.gst){const g=e.gst;if(e.kind!=="sale"||typeof g.interState!=="boolean")throw Error("Invalid GST entry");const tax=calculateGst([{quantity:1,unitPrice:g.taxable,rateBasisPoints:g.rateBasisPoints}],g.interState);if(tax.total!==e.amount||tax.cgst!==g.cgst||tax.sgst!==g.sgst||tax.igst!==g.igst)throw Error("Invalid GST totals");}
 const party=b.customers.find(p=>p.id===e.partyId),summary=summarize(b);
 if(e.partyId&&!party)throw new Error("Unknown party");
 if((e.kind==="sale"||e.kind==="receipt")&&party&&party.kind!=="customer"||(e.kind==="purchase"||e.kind==="payment")&&party&&party.kind!=="supplier")throw new Error("Invalid party type");
 if(e.kind==="expense"&&(e.partyId||e.paid!==e.amount))throw new Error("Expense must be paid in full");
 if(e.kind==="receipt"||e.kind==="payment"){if(!party||e.paid!==e.amount||e.amount>(e.kind==="receipt"?summary.dues[party.id]??0:-(summary.dues[party.id]??0)))throw new Error("Payment exceeds outstanding balance");}
 if(e.paid<e.amount&&!party)throw new Error("Credit requires a party");
 if(e.productId){if(!b.products.some(p=>p.id===e.productId)||!["sale","purchase"].includes(e.kind)||!Number.isSafeInteger(e.quantity)||e.quantity!<=0)throw new Error("Invalid product quantity");if(e.kind==="sale"&&e.quantity!>(summary.stock[e.productId]??0))throw new Error("Insufficient stock");}else if(e.quantity!==undefined)throw new Error("Quantity requires product");
 const next={...b,transactions:[...b.transactions,e]};const totals=summarize(next);if([...Object.values(totals.stock),...Object.values(totals.dues),...Object.values(totals.cashbook),totals.sales,totals.purchases,totals.expenses,totals.receivable,totals.payable].some(n=>!Number.isSafeInteger(n)))throw new Error("Balance exceeds safe range");return next;
}
