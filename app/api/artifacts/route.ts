import {getFeatureFlags} from "@/lib/server-feature-flags";
import {NextRequest} from "next/server";
import {z} from "zod";
import {createClient} from "@/lib/supabase/server";
import {artifactSchema as schema} from "@/lib/artifact-validation";
const fields="id,name,content,versions,updated_at";
export async function GET(){const flags=await getFeatureFlags();if(!(flags.login && flags.artifactLibrary && flags.cloudSync))return Response.json({error:"Feature disabled"},{status:403,headers:{"Cache-Control":"no-store"}});
 const db=await createClient();if(!db)return Response.json({error:"Storage unavailable"},{status:503});
 const {data:{user}}=await db.auth.getUser();if(!user)return Response.json({error:"Sign in required"},{status:401});
 const {data,error}=await db.from("artifacts").select(fields).eq("user_id",user.id).order("updated_at",{ascending:false}).limit(100);
 if(error)return Response.json({error:"Could not load artifacts"},{status:500});
 return Response.json({artifacts:data},{headers:{"Cache-Control":"no-store"}});
}
export async function PUT(req:NextRequest){const flags=await getFeatureFlags();if(!(flags.login && flags.artifactLibrary && flags.cloudSync))return Response.json({error:"Feature disabled"},{status:403,headers:{"Cache-Control":"no-store"}});
 const db=await createClient();if(!db)return Response.json({error:"Storage unavailable"},{status:503});
 const {data:{user}}=await db.auth.getUser();if(!user)return Response.json({error:"Sign in required"},{status:401});
 const parsed=schema.safeParse(await req.json().catch(()=>null));if(!parsed.success)return Response.json({error:"Invalid artifact"},{status:400});
 const {id,name,text,versions,expectedUpdatedAt}=parsed.data;
 const changes={name,content:text,versions,updated_at:new Date().toISOString()};
 const {data,error}=expectedUpdatedAt?await db.from("artifacts").update(changes).eq("user_id",user.id).eq("id",id).eq("updated_at",expectedUpdatedAt).select(fields).maybeSingle():await db.from("artifacts").insert({user_id:user.id,id,...changes}).select(fields).single();
 if(error?.code==="23505"||(!error&&!data))return Response.json({error:"Artifact conflict. Cloud copy has changed."},{status:409});
 if(error)return Response.json({error:"Could not save artifact"},{status:500});
 return Response.json({artifact:data});
}
export async function DELETE(req:NextRequest){const flags=await getFeatureFlags();if(!(flags.login && flags.artifactLibrary && flags.cloudSync))return Response.json({error:"Feature disabled"},{status:403,headers:{"Cache-Control":"no-store"}});
 const db=await createClient();if(!db)return Response.json({error:"Storage unavailable"},{status:503});
 const {data:{user}}=await db.auth.getUser();if(!user)return Response.json({error:"Sign in required"},{status:401});
 const parsed=z.object({id:z.string().uuid()}).safeParse(await req.json().catch(()=>null));if(!parsed.success)return Response.json({error:"Invalid artifact ID"},{status:400});
 const {error}=await db.from("artifacts").delete().eq("user_id",user.id).eq("id",parsed.data.id);
 if(error)return Response.json({error:"Could not delete artifact"},{status:500});
 return Response.json({ok:true});
}
