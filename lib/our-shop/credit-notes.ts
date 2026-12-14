import {z} from "zod";
import {calculateGst} from "./gst";
import {invoiceParticularsSchema} from "./invoice-particulars";
import type {Business,CreditNoteDraft,Entry} from "./business";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isoDate=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const text=z.string().trim().min(1).max(250);
const gstin=z.string().regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/);
const money=z.number().int().nonnegative().safe();
export const creditNoteDraftSchema=z.object({
 id:z.string().regex(uuid),number:z.string().regex(/^[A-Za-z0-9/-]{1,16}$/),date:z.string().refine(isoDate),
 sourceTransactionId:z.string().min(1).max(160),originalInvoiceNumber:z.string().regex(/^[A-Za-z0-9/-]{1,16}$/),originalInvoiceDate:z.string().refine(isoDate),
 sellerName:text,sellerAddress:text,sellerGstin:gstin,buyerName:text,buyerAddress:text,buyerGstin:gstin.optional(),placeOfSupply:z.string().regex(/^\d{2}$/),
 description:text,hsn:z.string().regex(/^\d{4,8}$/),unit:text,quantity:z.number().int().positive().max(1000),
 taxable:money,rateBasisPoints:z.number().int().min(0).max(10000),interState:z.boolean(),cgst:money,sgst:money,igst:money,total:money,
 reason:z.string().trim().min(3).max(200),status:z.literal("draft")
}).strict().refine(d=>d.total===d.taxable+d.cgst+d.sgst+d.igst,"Credit note draft total mismatch")
 .refine(d=>d.interState?d.cgst===0&&d.sgst===0:d.igst===0&&d.cgst===d.sgst,"Credit note draft tax split mismatch")
 .refine(d=>d.date>=d.originalInvoiceDate,"Credit note draft date precedes invoice");
export type CreditNoteDraftInput={id:string;number:string;date:string;sourceTransactionId:string;quantity:number;reason:string};
function require(condition:boolean,message:string):asserts condition{if(!condition)throw Error(message);}
function validSource(business:Business,sourceId:string){
 const source=business.transactions.find(x=>x.id===sourceId);
 require(!!source&&source.kind==="sale"&&!!source.productId&&!!source.quantity&&!!source.gst&&!!source.invoice&&source.invoiceLineIndex!==undefined,"Credit note draft requires a GST-invoiced sale line");
 const invoice=invoiceParticularsSchema.parse(source.invoice);
 const line=invoice.lines[source.invoiceLineIndex!];
 require(!!line,"Original invoice line is unavailable");
 return {source:source as Entry&{gst:NonNullable<Entry["gst"]>;invoice:NonNullable<Entry["invoice"]>;quantity:number;productId:string;invoiceLineIndex:number},invoice,line};
}
function roundRatio(total:number,part:number,whole:number){
 const value=Number((BigInt(total)*BigInt(part)+BigInt(whole)/2n)/BigInt(whole));
 require(Number.isSafeInteger(value),"Credit note amount overflow");
 return value;
}
function calculateDraftTax(source:ReturnType<typeof validSource>["source"],previous:CreditNoteDraft[],quantity:number){
 const already=previous.reduce((n,d)=>n+d.quantity,0),cumulative=already+quantity;
 require(Number.isSafeInteger(quantity)&&quantity>0&&quantity<=1000&&cumulative<=source.quantity,"Credit note draft exceeds unreturned quantity");
 const cumulativeTaxable=cumulative===source.quantity?source.gst.taxable:roundRatio(source.gst.taxable,cumulative,source.quantity);
 const previousTaxable=previous.reduce((n,d)=>n+d.taxable,0);
 const target=calculateGst([{quantity:1,unitPrice:cumulativeTaxable,rateBasisPoints:source.gst.rateBasisPoints}],source.gst.interState);
 const taxable=cumulativeTaxable-previousTaxable;
 const cgst=target.cgst-previous.reduce((n,d)=>n+d.cgst,0);
 const sgst=target.sgst-previous.reduce((n,d)=>n+d.sgst,0);
 const igst=target.igst-previous.reduce((n,d)=>n+d.igst,0);
 const total=taxable+cgst+sgst+igst;
 require([taxable,cgst,sgst,igst,total].every(Number.isSafeInteger)&&taxable>=0&&cgst>=0&&sgst>=0&&igst>=0&&total>0,"Invalid credit note tax allocation");
 return {taxable,cgst,sgst,igst,total};
}
function recalculateDrafts(business:Business,drafts:CreditNoteDraft[]):CreditNoteDraft[]{
 const priorBySource=new Map<string,CreditNoteDraft[]>();
 return drafts.map(draft=>{
  const {source}=validSource(business,draft.sourceTransactionId);
  const previous=priorBySource.get(source.id)??[];
  const tax=calculateDraftTax(source,previous,draft.quantity);
  const updated={...draft,...tax};
  previous.push(updated);priorBySource.set(source.id,previous);
  return updated;
 });
}
export function validateCreditNoteDrafts(business:Business):Business{
 const drafts=business.creditNoteDrafts??[];
 require(drafts.length<=100,"Too many credit note drafts");
 const seenIds=new Set<string>(),seenNumbers=new Set<string>(),priorBySource=new Map<string,CreditNoteDraft[]>();
 for(const raw of drafts){
  const draft=creditNoteDraftSchema.parse(raw);
  require(!seenIds.has(draft.id),"Duplicate credit note draft ID");seenIds.add(draft.id);
  const {source,invoice,line}=validSource(business,draft.sourceTransactionId);
  require(draft.date>=source.date&&draft.originalInvoiceNumber===invoice.number&&draft.originalInvoiceDate===source.date,"Credit note draft does not match original invoice");
  require(draft.sellerName===invoice.sellerName&&draft.sellerAddress===invoice.sellerAddress&&draft.sellerGstin===invoice.sellerGstin&&draft.buyerName===invoice.buyerName&&draft.buyerAddress===invoice.buyerAddress&&draft.buyerGstin===invoice.buyerGstin&&draft.placeOfSupply===invoice.placeOfSupply,"Credit note draft party details mismatch");
  require(draft.description===line.description&&draft.hsn===line.hsn&&draft.unit===line.unit&&draft.interState===source.gst.interState&&draft.rateBasisPoints===source.gst.rateBasisPoints,"Credit note draft line/tax details mismatch");
  const key=invoice.sellerGstin+"|"+draft.number;
  require(!seenNumbers.has(key),"Duplicate credit note number");seenNumbers.add(key);
  const previous=priorBySource.get(source.id)??[];
  const expected=calculateDraftTax(source,previous,draft.quantity);
  require(draft.taxable===expected.taxable&&draft.cgst===expected.cgst&&draft.sgst===expected.sgst&&draft.igst===expected.igst&&draft.total===expected.total,"Credit note draft tax calculation mismatch");
  previous.push(draft);priorBySource.set(source.id,previous);
 }
 return business;
}
export function createGstCreditNoteDraft(business:Business,input:CreditNoteDraftInput):{business:Business;draft:CreditNoteDraft}{
 require(uuid.test(input.id),"Invalid credit note draft ID");
 require(/^[A-Za-z0-9/-]{1,16}$/.test(input.number),"Invalid credit note number");
 require(isoDate(input.date),"Invalid credit note date");
 require(typeof input.reason==="string"&&input.reason.trim().length>=3&&input.reason.trim().length<=200,"Credit note reason must be 3–200 characters");
 validateCreditNoteDrafts(business);
 const {source,invoice,line}=validSource(business,input.sourceTransactionId);
 require(input.date>=source.date,"Credit note date precedes original invoice");
 const drafts=business.creditNoteDrafts??[];
 require(!drafts.some(d=>d.id===input.id),"Duplicate credit note draft ID");
 require(!drafts.some(d=>d.sellerGstin===invoice.sellerGstin&&d.number===input.number),"Duplicate credit note number");
 const previous=drafts.filter(d=>d.sourceTransactionId===source.id);
 const tax=calculateDraftTax(source,previous,input.quantity);
 const draft:CreditNoteDraft=creditNoteDraftSchema.parse({
  id:input.id,number:input.number,date:input.date,sourceTransactionId:source.id,
  originalInvoiceNumber:invoice.number,originalInvoiceDate:source.date,
  sellerName:invoice.sellerName,sellerAddress:invoice.sellerAddress,sellerGstin:invoice.sellerGstin,
  buyerName:invoice.buyerName,buyerAddress:invoice.buyerAddress,...(invoice.buyerGstin?{buyerGstin:invoice.buyerGstin}:{}),placeOfSupply:invoice.placeOfSupply,
  description:line.description,hsn:line.hsn,unit:line.unit,quantity:input.quantity,
  taxable:tax.taxable,rateBasisPoints:source.gst.rateBasisPoints,interState:source.gst.interState,
  cgst:tax.cgst,sgst:tax.sgst,igst:tax.igst,total:tax.total,reason:input.reason.trim(),status:"draft"
 });
 const next={...business,creditNoteDrafts:[...drafts,draft]};
 validateCreditNoteDrafts(next);
 return {business:next,draft};
}
export function discardGstCreditNoteDraft(business:Business,draftId:string):Business{
 validateCreditNoteDrafts(business);
 const drafts=business.creditNoteDrafts??[];
 require(drafts.some(d=>d.id===draftId),"Credit note draft not found");
 const remaining=drafts.filter(d=>d.id!==draftId);
 const next={...business,creditNoteDrafts:recalculateDrafts(business,remaining)};
 return validateCreditNoteDrafts(next);
}
export function creditNoteDraftText(draft:CreditNoteDraft,language:"ta"|"en"="ta"){
 const t=(ta:string,en:string)=>language==="ta"?ta:en,fmt=(n:number)=>"₹"+(n/100).toFixed(2);
 return [
  t("வரைவு கடன் குறிப்பு — வெளியிடப்படவில்லை","DRAFT GST CREDIT NOTE — NOT ISSUED"),
  t("உள் ஆய்வுக்கான வரைவு மட்டும்; சட்டப்பூர்வ ஆவணம் அல்ல; GSTN-க்கு தாக்கல் செய்யப்படவில்லை.","Internal draft only; not a statutory document and not filed with GSTN."),
  t("கடன் குறிப்பு எண்","Credit note number")+": "+draft.number,
  t("நாள்","Date")+": "+draft.date,
  t("மூல விலைப்பட்டியல்","Original invoice")+": "+draft.originalInvoiceNumber,
  t("மூல விலைப்பட்டியல் நாள்","Original invoice date")+": "+draft.originalInvoiceDate,
  t("விற்பனையாளர்","Supplier")+": "+draft.sellerName+" · "+draft.sellerGstin,
  t("வாங்குபவர்","Recipient")+": "+draft.buyerName+(draft.buyerGstin?" · "+draft.buyerGstin:""),
  t("வழங்கல் மாநிலம்","Place of supply")+": "+draft.placeOfSupply,
  t("விவரம்","Description")+": "+draft.description+" · HSN/SAC "+draft.hsn+" · "+draft.unit+" × "+draft.quantity,
  t("வரி அடிப்படை","Taxable value")+": "+fmt(draft.taxable),
  t("வரி விகிதம்","Tax rate")+": "+(draft.rateBasisPoints/100)+"%",
  ...(draft.interState?["IGST: "+fmt(draft.igst)]:["CGST: "+fmt(draft.cgst),"SGST: "+fmt(draft.sgst)]),
  t("மொத்த வரைவு","Draft total")+": "+fmt(draft.total),
  t("காரணம்","Reason")+": "+draft.reason,
  t("நிலை","Status")+": "+t("வெளியிடப்படாத வரைவு; கணக்காளர் ஆய்வு நிலுவை.","Unissued draft; accountant review pending."),
  t("முக்கியம்","Important")+": "+t("இந்த வரைவு பதிவேடு, சரக்கிருப்பு அல்லது பணப் பரிவர்த்தனையை மாற்றாது. எந்தத் திருப்பித் தொகையும் செய்யப்படவில்லை அல்லது சரிபார்க்கப்படவில்லை.","This draft does not change the ledger or stock. No refund has been made or verified.")
 ].join("\n");
}
