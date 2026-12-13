import {checkRateLimit} from "@/lib/rate-limit";
import {timingSafeEqual,createHash} from "node:crypto";
import {createAdminClient} from "@/lib/supabase/admin";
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
 if(!authorized(req)){const ip=req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown";const quota=await checkRateLimit("admin-failed:"+ip,20);return Response.json({error:quota.allowed?"Unauthorized":"Too many attempts"},{status:quota.allowed?401:429,headers});}
 const db=createAdminClient();
 if(!db)return Response.json({error:"Configuration unavailable"},{status:503,headers});
 if(new URL(req.url).searchParams.get("audit")==="1"){const {data,error}=await db.from("platform_feature_audit").select("id,previous_flags,new_flags,changed_at").order("id",{ascending:false}).limit(50);return Response.json(error?{error:"Audit unavailable"}:{events:data},{status:error?503:200,headers});}
 const {data,error}=await db.from("platform_features").select("flags,updated_at").eq("id",1).single();
 if(error||!data)return Response.json({error:"Configuration unavailable"},{status:503,headers});
 return Response.json({flags:resolveFeatureFlags(data.flags),revision:data.updated_at},{headers});
}
export async function PUT(req:Request){
 if(!authorized(req)){const ip=req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown";const quota=await checkRateLimit("admin-failed:"+ip,20);return Response.json({error:quota.allowed?"Unauthorized":"Too many attempts"},{status:quota.allowed?401:429,headers});}
 const payload=await req.json().catch(()=>null);
 const body=payload?.flags;
 if(typeof payload?.revision!=="string")return Response.json({error:"Revision required"},{status:400,headers});
 if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).length!==Object.keys(FEATURE_DEFAULTS).length||Object.keys(FEATURE_DEFAULTS).some(k=>typeof body[k]!=="boolean"))return Response.json({error:"Invalid flags"},{status:400,headers});
 const db=createAdminClient();
 if(!db)return Response.json({error:"Configuration unavailable"},{status:503,headers});
 const flags=resolveFeatureFlags(body);
 const {data,error}=await db.from("platform_features").update({flags,updated_at:new Date().toISOString()}).eq("id",1).eq("updated_at",payload.revision).select("updated_at").maybeSingle();
 if(error)return Response.json({error:"Save failed"},{status:503,headers});
 if(!data)return Response.json({error:"Configuration changed; reload before saving"},{status:409,headers});
 return Response.json({flags,revision:data.updated_at},{headers});
}
