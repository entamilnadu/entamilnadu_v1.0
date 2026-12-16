import {z} from "zod";
import type {Business,InventoryCountFollowUp} from "./business";

export const inventoryCountFollowUpSchema=z.object({
 id:z.string().uuid(),
 countId:z.string().uuid(),
 status:z.enum(["investigate","reviewed"]),
 note:z.string().trim().min(1).max(300).refine(value=>!/[\u0000-\u001f\u007f]/.test(value)),
 createdAt:z.string().datetime({precision:3})
}).strict();
export const MAX_INVENTORY_COUNT_FOLLOW_UPS=1000;

export function validateInventoryCountFollowUps(business:Business){
 const rows=z.array(inventoryCountFollowUpSchema).max(MAX_INVENTORY_COUNT_FOLLOW_UPS).parse(business.inventoryCountFollowUps??[]);
 const counts=new Map((business.inventoryCounts??[]).map(count=>[count.id,count]));
 const ids=new Set<string>();
 for(const row of rows){
  const count=counts.get(row.countId);
  if(!count||!count.lines.some(line=>line.varianceQuantity!==0)||ids.has(row.id))throw Error("Invalid inventory count follow-up reference");
  ids.add(row.id);
 }
 return business;
}

/** Append a private review event for a discrepant physical stocktake; never changes inventory. */
export function recordInventoryCountFollowUp(business:Business,input:InventoryCountFollowUp){
 const row=inventoryCountFollowUpSchema.parse(input);
 const history=business.inventoryCountFollowUps??[];
 const previous=history.find(item=>item.id===row.id);
 if(previous){
  if(previous.countId===row.countId&&previous.status===row.status&&previous.note===row.note&&previous.createdAt===row.createdAt)return business;
  throw Error("Inventory count follow-up ID already in use");
 }
 if(history.length>=MAX_INVENTORY_COUNT_FOLLOW_UPS)throw Error("Inventory count follow-up history limit reached");
 return validateInventoryCountFollowUps({...business,inventoryCountFollowUps:[...history,row]});
}

export function latestInventoryCountFollowUp(rows:readonly InventoryCountFollowUp[],countId:string){
 return rows.filter(row=>row.countId===countId).reduce<InventoryCountFollowUp|undefined>((latest,row)=>!latest||row.createdAt>=latest.createdAt?row:latest,undefined);
}
