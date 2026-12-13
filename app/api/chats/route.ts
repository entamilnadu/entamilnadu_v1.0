import {getFeatureFlags} from "@/lib/server-feature-flags";
import {NextRequest} from "next/server";import {z} from "zod";import {createClient} from "@/lib/supabase/server";import {createAdminClient} from "@/lib/supabase/admin";const schema=z.object({title:z.string().min(1).max(100),messages:z.array(z.object({role:z.enum(["user","assistant"]),content:z.string().max(20000)})).min(1).max(60)});export async function GET(){const flags=await getFeatureFlags();if(!(flags.login && flags.chatHistory && flags.cloudSync))return Response.json({error:"Feature disabled"},{status:403,headers:{"Cache-Control":"no-store"}});const supabase=await createClient();if(!supabase)return Response.json({error:"Supabase is not configured."},{status:503});const {data:{user}}=await supabase.auth.getUser();if(!user)return Response.json({error:"Sign in required."},{status:401});const {data,error}=await supabase.from("chat_threads").select("id,title,messages,is_saved,updated_at").eq("user_id",user.id).order("updated_at",{ascending:false}).limit(30);if(error)return Response.json({error:"Could not load chats."},{status:500});return Response.json({threads:data||[]});}export async function POST(req:NextRequest){const flags=await getFeatureFlags();if(!(flags.login && flags.chatHistory && flags.cloudSync))return Response.json({error:"Feature disabled"},{status:403,headers:{"Cache-Control":"no-store"}});const supabase=await createClient();if(!supabase)return Response.json({error:"Supabase is not configured."},{status:503});const {data:{user}}=await supabase.auth.getUser();if(!user)return Response.json({error:"Sign in required."},{status:401});const body=schema.safeParse(await req.json().catch(()=>null));if(!body.success)return Response.json({error:"Invalid chat payload."},{status:400});const {data,error}=await supabase.from("chat_threads").insert({user_id:user.id,title:body.data.title,messages:body.data.messages}).select("id,title,messages,is_saved,updated_at").single();if(error)return Response.json({error:"Could not save chat."},{status:500});return Response.json({thread:data},{status:201});}const updateSchema=z.object({
 id:z.string().uuid(),
 is_saved:z.boolean().optional(),
 title:z.string().trim().min(1).max(100).optional(),
 messages:z.array(z.object({role:z.enum(["user","assistant"]),content:z.string().max(20000)})).min(1).max(60).optional(),
}).refine(body=>body.is_saved!==undefined||body.title!==undefined||body.messages!==undefined);
export async function PATCH(req:NextRequest){const flags=await getFeatureFlags();if(!(flags.login && flags.chatHistory && flags.cloudSync))return Response.json({error:"Feature disabled"},{status:403,headers:{"Cache-Control":"no-store"}});
 const supabase=await createClient();
 if(!supabase)return Response.json({error:"Supabase is not configured."},{status:503});
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return Response.json({error:"Sign in required."},{status:401});
 const body=updateSchema.safeParse(await req.json().catch(()=>null));
 if(!body.success)return Response.json({error:"Invalid chat update."},{status:400});
 if(body.data.is_saved!==undefined&&!flags.bookmarks)return Response.json({error:"Bookmarks disabled"},{status:403,headers:{"Cache-Control":"no-store"}});
 const {id,...changes}=body.data;
 const update={...changes,updated_at:new Date().toISOString()};
 const {data,error}=await supabase.from("chat_threads").update(update).eq("id",id).eq("user_id",user.id).select("id,title,messages,is_saved").maybeSingle();
 if(error)return Response.json({error:"Could not update chat."},{status:500});
 if(!data)return Response.json({error:"Chat not found."},{status:404});
 return Response.json({thread:data});
}
export async function DELETE(req:NextRequest){const flags=await getFeatureFlags();if(!(flags.login && flags.chatHistory && flags.cloudSync))return Response.json({error:"Feature disabled"},{status:403,headers:{"Cache-Control":"no-store"}});
 const supabase=await createClient();
 if(!supabase)return Response.json({error:"Supabase is not configured."},{status:503});
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return Response.json({error:"Sign in required."},{status:401});
 const body=z.union([z.object({id:z.string().uuid()}),z.object({all:z.literal(true)})]).safeParse(await req.json().catch(()=>null));
 if(!body.success)return Response.json({error:"Invalid chat delete request."},{status:400});
 if("all" in body.data){
  const {count}=await supabase.from("chat_threads").select("id",{count:"exact",head:true}).eq("user_id",user.id);
  const admin=createAdminClient();if(admin)await admin.from("privacy_audit_events").insert({actor_id:user.id,event_type:"chats.bulk_deleted",metadata:{requested_count:count||0}});
  const {data,error}=await supabase.from("chat_threads").delete().eq("user_id",user.id).select("id");
  if(error)return Response.json({error:"Could not delete account chats."},{status:500});
  return Response.json({ok:true,deleted:data?.length||0});
 }
 const {data,error}=await supabase.from("chat_threads").delete().eq("id",body.data.id).eq("user_id",user.id).select("id").maybeSingle();
 if(error)return Response.json({error:"Could not delete chat."},{status:500});
 if(!data)return Response.json({error:"Chat not found."},{status:404});
 return Response.json({ok:true,deleted:1});
}
