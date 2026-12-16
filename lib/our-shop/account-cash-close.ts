import {accountShopStorage,ShopRevisionConflict,type StoredShop} from "./account-storage";
import type {Business} from "./business";
import {compareCashClosure,findMatchingCashClosure,recordCashClosure,type CashReconciliation} from "./cash-reconciliation";

export type CashCloseSaveResult=
 | {status:"saved";id:string;reused:boolean}
 | {status:"changed";current:CashReconciliation};

/** Reconcile against the latest encrypted snapshot in this browser.
 * Compare-and-swap also covers changes committed while the snapshot is being verified.
 */
export async function saveAccountCashClosure({
 storage,key,review,active,validate,id,createdAt
}:{
 storage:ReturnType<typeof accountShopStorage>;key:CryptoKey;review:CashReconciliation;
 active:()=>boolean;validate:(value:unknown)=>Business;id:string;createdAt:string;
}):Promise<CashCloseSaveResult&{snapshot:StoredShop;business:Business}>{
 for(let attempt=0;attempt<3;attempt++){
  if(!active())throw Error("Shop session locked");
  const snapshot=await storage.readShop();
  if(!snapshot)throw Error("Shop is missing");
  const business=validate(await storage.loadShop(snapshot,key));
  if(!active())throw Error("Shop session locked");
  const {current,changed}=compareCashClosure(business,review);
  if(changed)return {status:"changed",current,snapshot,business};
  const existing=findMatchingCashClosure(business,current);
  if(existing)return {status:"saved",id:existing.id,reused:true,snapshot,business};
  const next=recordCashClosure(business,review,id,createdAt);
  try{
   const saved=await storage.saveShop(snapshot,key,next,active);
   if(!active())throw Error("Shop session locked");
   return {status:"saved",id,reused:false,snapshot:saved,business:next};
  }catch(error){if(!(error instanceof ShopRevisionConflict)||attempt===2)throw error;}
 }
 throw Error("Shop changed during close-out");
}
