import {z} from "zod";
import type {Business} from "./business";

export const cashVarianceFollowUpSchema=z.object({
 id:z.string().uuid(),
 closeId:z.string().uuid(),
 status:z.enum(["investigate","reviewed"]),
 note:z.string().trim().min(1).max(300).refine(value=>!/[\u0000-\u001f\u007f]/.test(value)),
 createdAt:z.string().datetime({precision:3})
}).strict();
export type CashVarianceFollowUp=z.infer<typeof cashVarianceFollowUpSchema>;
export const MAX_VARIANCE_FOLLOW_UPS=1000;

export function validateVarianceFollowUps(business:Business){
 const rows=z.array(cashVarianceFollowUpSchema).max(MAX_VARIANCE_FOLLOW_UPS).parse(business.cashVarianceFollowUps??[]);
 const closes=new Set(business.cashClosures?.filter(close=>close.variancePaise!==0).map(close=>close.id));
 const ids=new Set<string>();
 for(const row of rows){
  if(!closes.has(row.closeId)||ids.has(row.id))throw Error("Invalid variance follow-up reference");
  ids.add(row.id);
 }
 return business;
}

/** Record investigation history against a specific immutable close. */
export function recordVarianceFollowUp(business:Business,input:CashVarianceFollowUp){
 const note=cashVarianceFollowUpSchema.parse(input);
 const history=business.cashVarianceFollowUps??[];
 const previous=history.find(row=>row.id===note.id);
 if(previous){
  if(previous.closeId===note.closeId&&previous.status===note.status&&previous.note===note.note&&previous.createdAt===note.createdAt)
   return business;
  throw Error("Variance follow-up ID already in use");
 }
 return validateVarianceFollowUps({...business,cashVarianceFollowUps:[...history,note]});
}
