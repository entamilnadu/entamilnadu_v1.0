import {type Business} from "./business";
import {recordVarianceFollowUp,type CashVarianceFollowUp} from "./cash-variance-follow-up";
import {accountShopStorage,ShopRevisionConflict} from "./account-storage";

/** Reload within the unlocked account so unrelated tab writes survive. */
export async function saveAccountVarianceFollowUp({
 storage,key,input,active,validate
}:{
 storage:ReturnType<typeof accountShopStorage>;key:CryptoKey;input:CashVarianceFollowUp;
 active:()=>boolean;validate:(value:unknown)=>Business;
}){
 for(let attempt=0;attempt<3;attempt++){
  if(!active())throw Error("Shop session locked");
  const snapshot=await storage.readShop();
  if(!snapshot)throw Error("Shop is missing");
  const business=validate(await storage.loadShop(snapshot,key));
  if(!active())throw Error("Shop session locked");
  const next=recordVarianceFollowUp(business,input);
  if(next===business)return {snapshot,business};
  try{
   const saved=await storage.saveShop(snapshot,key,next,active);
   if(!active())throw Error("Shop session locked");
   return {snapshot:saved,business:next};
  }catch(error){if(!(error instanceof ShopRevisionConflict)||attempt===2)throw error;}
 }
 throw Error("Shop changed during variance follow-up");
}
