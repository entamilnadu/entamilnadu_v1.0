import "server-only";
import {createAdminClient} from "@/lib/supabase/admin";
import {resolveFeatureFlags,type FeatureFlags} from "@/lib/feature-flags";
export async function getFeatureFlags():Promise<FeatureFlags>{
 try{
  const db=createAdminClient();
  if(!db)return resolveFeatureFlags(null);
  const {data,error}=await db.from("platform_features").select("flags").eq("id",1).maybeSingle();
  return resolveFeatureFlags(error?null:data?.flags);
 }catch{return resolveFeatureFlags(null);}
}
