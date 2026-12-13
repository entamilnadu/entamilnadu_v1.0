import {timingSafeEqual,createHash} from "node:crypto";
import {createAdminClient} from "@/lib/supabase/admin";
import {getFeatureFlags} from "@/lib/server-feature-flags";
import {FEATURE_DEFAULTS,resolveFeatureFlags} from "@/lib/feature-flags";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"no-store"};
function authorized(req:Request){
 const secret=process.env.PLATFORM_ADMIN_TOKEN;
 if(!secret||secret.length<32)return false;
 const token=req.headers.get("authorization")||"";
 const hash=(s:string)=>createHash("sha256").update(s).digest();
 return timingSafeEqual(hash(token),hash("Bearer "+secret));
}
export async function GET(req:Request){
 if(!authorized(req))return Response.json({error:"Unauthorized"},{status:401,headers});
 return Response.json(await getFeatureFlags(),{headers});
}
export async function PUT(req:Request){
 if(!authorized(req))return Response.json({error:"Unauthorized"},{status:401,headers});
 const body=await req.json().catch(()=>null);
 if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==Object.keys(FEATURE_DEFAULTS).length||Object.keys(FEATURE_DEFAULTS).some(k=>typeof body[k]!=="boolean"))return Response.json({error:"Invalid flags"},{status:400,headers});
 const db=createAdminClient();
 if(!db)return Response.json({error:"Configuration unavailable"},{status:503,headers});
 const flags=resolveFeatureFlags(body);
 const {error}=await db.from("platform_features").upsert({id:1,flags,updated_at:new Date().toISOString()});
 if(error)return Response.json({error:"Save failed"},{status:503,headers});
 return Response.json(flags,{headers});
}
