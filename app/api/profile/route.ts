import {getFeatureFlags} from "@/lib/server-feature-flags";
import {NextRequest} from "next/server";
import {z} from "zod";
import {createClient} from "@/lib/supabase/server";

export async function GET(){const flags=await getFeatureFlags();if(!(flags.login && flags.profiles))return Response.json({error:"Feature disabled"},{status:403,headers:{"Cache-Control":"no-store"}});
 const supabase=await createClient();
 if(!supabase)return Response.json({error:"Supabase is not configured."},{status:503});
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return Response.json({error:"Sign in required."},{status:401});
 const {data,error}=await supabase.from("profiles").select("id,email,full_name,preferred_register,created_at,updated_at").eq("id",user.id).maybeSingle();
 if(error)return Response.json({error:"Could not load profile."},{status:500});
 return Response.json({profile:data??{id:user.id,email:user.email??"",full_name:"",preferred_register:"pechu"}});
}

export async function PATCH(req:NextRequest){const flags=await getFeatureFlags();if(!(flags.login && flags.profiles))return Response.json({error:"Feature disabled"},{status:403,headers:{"Cache-Control":"no-store"}});
 const supabase=await createClient();
 if(!supabase)return Response.json({error:"Supabase is not configured."},{status:503});
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return Response.json({error:"Sign in required."},{status:401});
 const body=z.object({
  full_name:z.string().trim().max(80),
  preferred_register:z.enum(["pechu","senthamizh"]),
 }).safeParse(await req.json().catch(()=>null));
 if(!body.success)return Response.json({error:"Invalid profile settings."},{status:400});
 const {data,error}=await supabase.from("profiles").update({
  full_name:body.data.full_name,
  preferred_register:body.data.preferred_register,
  updated_at:new Date().toISOString(),
 }).eq("id",user.id).select("id,email,full_name,preferred_register,updated_at").maybeSingle();
 if(error)return Response.json({error:"Could not save profile settings."},{status:500});
 if(!data)return Response.json({error:"Profile not found. Please sign in again."},{status:404});
 return Response.json({profile:data});
}
