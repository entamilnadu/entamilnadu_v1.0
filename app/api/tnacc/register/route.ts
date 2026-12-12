import {NextRequest} from "next/server";
import {z} from "zod";
import {createClient} from "@/lib/supabase/server";
export async function POST(req:NextRequest){
 const supabase=await createClient();
 if(!supabase)return Response.json({error:"Unavailable"},{status:503});
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return Response.json({error:"Sign in required"},{status:401});
 const body=z.object({name:z.string().trim().min(2).max(200),district:z.string().trim().min(2).max(100),official_email:z.string().email().max(254),website:z.string().url().max(500).startsWith("https://"),authorized:z.literal("yes")}).safeParse(await req.json().catch(()=>null));
 if(!body.success)return Response.json({error:"Invalid application"},{status:400});
 const {data,error}=await supabase.rpc("tnacc_register",{p_name:body.data.name,p_district:body.data.district,p_email:body.data.official_email,p_website:body.data.website});
 if(error)return Response.json({error:"Application could not be submitted"},{status:error.code==="23505"?409:503});
 return Response.json({id:data,status:"pending"},{status:201});
}
