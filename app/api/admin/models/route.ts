import {timingSafeEqual,createHash} from "node:crypto";
import {checkRateLimit} from "@/lib/rate-limit";
import {createAdminClient} from "@/lib/supabase/admin";
import {approvedModelSchema} from "@/lib/ai-engine/approved-catalogue";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store"};
function authorized(req:Request){
 const secret=process.env.PLATFORM_ADMIN_TOKEN;
 if(!secret||secret.length<32)return false;
 const hash=(s:string)=>createHash("sha256").update(s).digest();
 return timingSafeEqual(hash(req.headers.get("authorization")||""),hash("Bearer "+secret));
}
async function auth(req:Request){
 if(authorized(req))return null;
 const ip=req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown";
 const quota=await checkRateLimit("admin-models-failed:"+ip,20);
 return Response.json({error:quota.allowed?"Unauthorized":"Too many attempts"},{status:quota.allowed?401:429,headers});
}
export async function GET(req:Request){
 const reject=await auth(req);if(reject)return reject;
 const db=createAdminClient();if(!db)return Response.json({error:"Unavailable"},{status:503,headers});
 const {data,error}=await db.from("platform_approved_models").select("id,revision,runtime,format,bytes,sha256,label,url,approved,updated_at").order("updated_at",{ascending:false}).limit(30);
 return Response.json(error?{error:"Catalogue unavailable"}:{models:data},{status:error?503:200,headers});
}
export async function POST(req:Request){
 const reject=await auth(req);if(reject)return reject;
 const payload=await req.json().catch(()=>null);
 const result=approvedModelSchema.safeParse(payload?.model);
 if(!result.success||typeof payload?.approved!=="boolean")return Response.json({error:"Invalid model manifest"},{status:400,headers});
 const db=createAdminClient();if(!db)return Response.json({error:"Unavailable"},{status:503,headers});
 const current=await db.from("platform_approved_models").select("runtime,format,bytes,sha256,url,label").eq("id",result.data.id).eq("revision",result.data.revision).maybeSingle();
 if(current.error)return Response.json({error:"Catalogue unavailable"},{status:503,headers});
 const old=current.data;
 if(old&&(old.runtime!==result.data.runtime||old.format!==result.data.format||old.bytes!==result.data.bytes||old.sha256.toLowerCase()!==result.data.sha256.toLowerCase()||old.url!==result.data.url||old.label!==result.data.label))return Response.json({error:"Immutable model revision: submit a new revision ID"},{status:409,headers});
 const {error}=await db.from("platform_approved_models").upsert({...result.data,approved:payload.approved,updated_at:new Date().toISOString()},{onConflict:"id,revision"});
 return Response.json(error?{error:"Save failed"}:{saved:true},{status:error?503:200,headers});
}
export async function DELETE(req:Request){
 const reject=await auth(req);if(reject)return reject;
 const body=await req.json().catch(()=>null);
 if(typeof body?.id!=="string"||!/^[A-Za-z0-9._-]{1,128}$/.test(body.id)||typeof body?.revision!=="string"||!/^[A-Za-z0-9._-]{1,128}$/.test(body.revision))return Response.json({error:"Invalid model ID"},{status:400,headers});
 const db=createAdminClient();if(!db)return Response.json({error:"Unavailable"},{status:503,headers});
 const {error}=await db.from("platform_approved_models").update({approved:false,updated_at:new Date().toISOString()}).eq("id",body.id).eq("revision",body.revision);
 return Response.json(error?{error:"Revoke failed"}:{revoked:true},{status:error?503:200,headers});
}
