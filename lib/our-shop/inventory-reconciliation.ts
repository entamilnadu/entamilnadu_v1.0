import {summarize,type Business,type InventoryCount,type InventoryCountLine} from "./business";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validDate=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
const quantity=(value:number)=>Number.isSafeInteger(value)&&value>=0&&value<=9999999;

export type InventoryCountInput={id:string;date:string;createdAt:string;lines:readonly {productId:string;countedQuantity:number}[]};

/** Save a private, append-only physical stocktake snapshot without posting an adjustment. */
export function recordInventoryCount(business:Business,input:InventoryCountInput):Business{
 validateInventoryCounts(business);
 if(!uuid.test(input.id)||(business.inventoryCounts??[]).some(row=>row.id===input.id))throw Error("Duplicate or invalid inventory count ID");
 if((business.inventoryCounts??[]).length>=500)throw Error("Inventory count history limit reached");
 if(!validDate(input.date)||!Number.isFinite(Date.parse(input.createdAt))||new Date(input.createdAt).toISOString()!==input.createdAt)throw Error("Invalid inventory count date");
 if(!Array.isArray(input.lines)||input.lines.length<1||input.lines.length>200)throw Error("Count at least one product");
 const stock=summarize(business).stock,seen=new Set<string>();
 const lines:InventoryCountLine[]=input.lines.map(line=>{
  if(!line||typeof line.productId!=="string"||seen.has(line.productId)||!quantity(line.countedQuantity))throw Error("Invalid or duplicate counted product");
  seen.add(line.productId);
  const product=business.products.find(row=>row.id===line.productId);
  if(!product)throw Error("Counted product no longer exists");
  const expectedQuantity=stock[product.id]??0;
  if(!quantity(expectedQuantity))throw Error("Ledger stock is outside the supported count range");
  return {productId:product.id,productName:product.name,expectedQuantity,countedQuantity:line.countedQuantity,varianceQuantity:line.countedQuantity-expectedQuantity};
 });
 return validateInventoryCounts({...business,inventoryCounts:[...(business.inventoryCounts??[]),{id:input.id,date:input.date,createdAt:input.createdAt,lines}]});
}

/** Validate snapshots at unlock/restore while retaining historical expected counts. */
export function validateInventoryCounts(business:Business):Business{
 const rows=business.inventoryCounts??[];
 if(!Array.isArray(rows)||rows.length>500)throw Error("Invalid inventory count history");
 const ids=new Set<string>();
 for(const row of rows){
  if(!row||!uuid.test(row.id)||ids.has(row.id)||!validDate(row.date)||!Number.isFinite(Date.parse(row.createdAt))||new Date(row.createdAt).toISOString()!==row.createdAt||!Array.isArray(row.lines)||row.lines.length<1||row.lines.length>200)throw Error("Invalid inventory count record");
  ids.add(row.id);
  const products=new Set<string>();
  for(const line of row.lines){
   if(!line||typeof line.productId!=="string"||!line.productId||products.has(line.productId)||typeof line.productName!=="string"||!line.productName.trim()||line.productName.length>120||!quantity(line.expectedQuantity)||!quantity(line.countedQuantity)||!Number.isSafeInteger(line.varianceQuantity)||line.varianceQuantity!==line.countedQuantity-line.expectedQuantity)throw Error("Invalid inventory count line");
   products.add(line.productId);
  }
 }
 return business;
}

/** Re-check whether saved expectations still match today's private ledger stock. */
export function inventoryCountChanges(business:Business,count:InventoryCount){
 const stock=summarize(business).stock;
 return count.lines.map(line=>({line,currentExpectedQuantity:stock[line.productId]??0,changed:(stock[line.productId]??0)!==line.expectedQuantity}));
}
