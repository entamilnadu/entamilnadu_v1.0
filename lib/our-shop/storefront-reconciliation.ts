import {appendEntry,type Business,type Entry} from "./business";
import {validateStorefrontInventoryMappings} from "./storefront-inventory";

type StorefrontOrderLine={id:string;catalog_item_id:string;item_name:string;item_type:"product"|"service";quantity:number;line_total_paise:number};
type FulfilledStorefrontOrder={id:string;buyer_name:string;subtotal_paise:number;order_status:string;payment_status:string;storefront_order_items:StorefrontOrderLine[]};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Explicitly posts a fulfilled, still-unpaid online order as a credit sale in the private ledger. */
export function reconcileFulfilledStorefrontOrder(business:Business,order:FulfilledStorefrontOrder,date:string):{business:Business;alreadyRecorded:boolean}{
 if(!uuid.test(order.id)||order.order_status!=="fulfilled")throw Error("Only a valid fulfilled storefront order can be reconciled");
 if(order.payment_status!=="unpaid")throw Error("Only unpaid storefront orders are supported; reconcile payment separately");
 if(!order.buyer_name.trim()||order.buyer_name.length>100||!Array.isArray(order.storefront_order_items)||order.storefront_order_items.length<1||order.storefront_order_items.length>20)throw Error("Invalid storefront order details");
 const mappings=validateStorefrontInventoryMappings(business.storefrontMappings);
 const mappingByItem=new Map(mappings.map(m=>[m.storefrontItemId,m.productId]));
 let total=0;
 for(const line of order.storefront_order_items){
  if(!uuid.test(line.id)||!uuid.test(line.catalog_item_id)||!["product","service"].includes(line.item_type)||!Number.isSafeInteger(line.quantity)||line.quantity<1||line.quantity>99||!Number.isSafeInteger(line.line_total_paise)||line.line_total_paise<1)throw Error("Invalid storefront order line");
  total+=line.line_total_paise;if(!Number.isSafeInteger(total))throw Error("Storefront order total exceeds safe range");
  if(line.item_type==="product"&&!mappingByItem.has(line.catalog_item_id))throw Error("A product in this order is not mapped to private inventory");
 }
 if(!Number.isSafeInteger(order.subtotal_paise)||order.subtotal_paise!==total)throw Error("Storefront order subtotal does not match its item snapshots");
 const entryIds=order.storefront_order_items.map(line=>"storefront-order-item:"+line.id);
 const present=entryIds.filter(id=>business.transactions.some(entry=>entry.id===id)).length;
 if(present===entryIds.length)return {business,alreadyRecorded:true};
 if(present>0)throw Error("Storefront order is partially present in the private ledger; inspect it before retrying");
 const partyId="storefront-order-buyer:"+order.id;
 const existingParty=business.customers.find(p=>p.id===partyId);
 if(existingParty&&existingParty.kind!=="customer")throw Error("Storefront buyer ID conflicts with an existing supplier");
 let next:Business=existingParty?business:{...business,customers:[...business.customers,{id:partyId,name:order.buyer_name.trim(),kind:"customer"}]};
 for(const line of order.storefront_order_items){
  const entry:Entry={id:"storefront-order-item:"+line.id,date,kind:"sale",amount:line.line_total_paise,paid:0,method:"cash",partyId,note:"One2 order "+order.id+"; item "+line.id+"; unpaid; payment not verified."};
  if(line.item_type==="product"){
   const productId=mappingByItem.get(line.catalog_item_id)!;
   entry.productId=productId;entry.quantity=line.quantity;
  }
  next=appendEntry(next,entry);
 }
 return {business:next,alreadyRecorded:false};
}
