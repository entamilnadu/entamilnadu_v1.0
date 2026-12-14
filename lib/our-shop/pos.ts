import {appendEntry,summarize,type Business,type Entry} from "./business";

/** One atomic, locally encrypted POS checkout: builds an immutable journal snapshot.
 * The existing account-scoped encrypted store commits this snapshot once with CAS revision.
 * "Paid" is an operator-entered observation, never a payment gateway confirmation.
 */
export type CartLine={productId:string;quantity:number};
export type TenderMethod=Entry["method"];
export type PosCheckout={
 reference:string;date:string;cart:readonly CartLine[];
 paidPaise:number;method:TenderMethod;customerId?:string;
};
export type PosReceipt={
 reference:string;date:string;shop:string;
 lines:{name:string;quantity:number;unitPricePaise:number;totalPaise:number}[];
 totalPaise:number;paidPaise:number;duePaise:number;
 method:TenderMethod;customerName:string|null;
 paymentVerification:"manual-unverified";
};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const paise=(value:number)=>Number.isSafeInteger(value)&&value>=0;
function required(condition:boolean,message:string):asserts condition{if(!condition)throw new Error(message);}
export function createPosCheckout(business:Business,checkout:PosCheckout):{business:Business;receipt:PosReceipt}{
 required(!!business&&Array.isArray(business.products)&&Array.isArray(business.transactions)&&Array.isArray(business.customers),"Invalid business");
 required(uuid.test(checkout.reference),"Invalid receipt reference");
 required(/^\d{4}-\d{2}-\d{2}$/.test(checkout.date),"Invalid checkout date");
 required(["cash","upi","bank"].includes(checkout.method),"Invalid tender method");
 required(Array.isArray(checkout.cart)&&checkout.cart.length>0&&checkout.cart.length<=30,"Checkout requires 1–30 items");
 required(paise(checkout.paidPaise),"Invalid payment amount");
 required(!business.transactions.some(x=>x.id.startsWith(checkout.reference+":")),"Receipt already recorded");
 const stock=summarize(business).stock;
 let total=0;
 const seen=new Set<string>();
 const lines=checkout.cart.map(line=>{
  required(!!line&&typeof line.productId==="string"&&!seen.has(line.productId),"Duplicate or invalid cart item");
  seen.add(line.productId);
  const item=business.products.find(x=>x.id===line.productId);
  required(!!item,"Unknown product");
  required(Number.isSafeInteger(line.quantity)&&line.quantity>0&&line.quantity<=1000,"Invalid quantity");
  required(paise(item.price)&&item.price>0,"Invalid product price");
  required(line.quantity<=(stock[line.productId]??0),"Insufficient stock");
  const subtotal=item.price*line.quantity;
  required(Number.isSafeInteger(subtotal)&&total+subtotal<=Number.MAX_SAFE_INTEGER,"Checkout amount overflow");
  total+=subtotal;
  return {name:item.name,productId:item.id,quantity:line.quantity,unitPricePaise:item.price,totalPaise:subtotal};
 });
 required(total>0&&checkout.paidPaise<=total,"Payment exceeds total");
 const customer=checkout.customerId?business.customers.find(x=>x.id===checkout.customerId):undefined;
 required(!checkout.customerId||(!!customer&&customer.kind==="customer"),"Invalid customer");
 required(checkout.paidPaise===total||!!customer,"Credit checkout requires a customer");
 let remaining=checkout.paidPaise;
 let next=business;
 lines.forEach((line,index)=>{
  const collected=Math.min(remaining,line.totalPaise);
  remaining-=collected;
  next=appendEntry(next,{
   id:checkout.reference+":"+String(index+1),date:checkout.date,kind:"sale",
   amount:line.totalPaise,paid:collected,method:checkout.method,
   productId:line.productId,quantity:line.quantity,partyId:customer?.id,
   note:"POS "+checkout.reference+"; operator-recorded tender; not gateway-verified"
  });
 });
 required(remaining===0,"Invalid payment allocation");
 return {business:next,receipt:{
  reference:checkout.reference,date:checkout.date,shop:business.name,
  lines:lines.map(({name,quantity,unitPricePaise,totalPaise})=>({name,quantity,unitPricePaise,totalPaise})),
  totalPaise:total,paidPaise:checkout.paidPaise,duePaise:total-checkout.paidPaise,
  method:checkout.method,customerName:customer?.name??null,paymentVerification:"manual-unverified"
 }};
}
export function posReceiptText(receipt:PosReceipt,language:"ta"|"en"="ta"):string{
 const ta=language==="ta";
 const format=(n:number)=>"₹"+(n/100).toFixed(2);
 const lines=[
 receipt.shop, (ta?"விற்பனை ரசீது / POS receipt":"POS receipt")+" "+receipt.reference,
 (ta?"நாள்":"Date")+": "+receipt.date,
 ...receipt.lines.map(x=>x.name+" × "+x.quantity+" @ "+format(x.unitPricePaise)+" = "+format(x.totalPaise)),
 (ta?"மொத்தம்":"Total")+": "+format(receipt.totalPaise),
 (ta?"பெற்ற தொகை":"Recorded payment")+": "+format(receipt.paidPaise),
 (ta?"நிலுவை":"Due")+": "+format(receipt.duePaise),
 (ta?"முறை":"Method")+": "+receipt.method,
 ...(receipt.customerName?[(ta?"வாடிக்கையாளர்":"Customer")+": "+receipt.customerName]:[]),
 ta?"குறிப்பு: இந்த ரசீது பணம் வந்ததற்கான வங்கி/UPI உறுதிப்படுத்தல் அல்ல.":"Note: This receipt is not a bank/UPI payment verification."
 ];
 return lines.join("\n");
}
