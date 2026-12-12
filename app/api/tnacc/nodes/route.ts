import {NextRequest} from "next/server";
import {z} from "zod";
import {createClient} from "@/lib/supabase/server";
export async function GET(){
 const db=await createClient();if(!db)return Response.json({error:"Unavailable"},{status:503});
 const {data:{user}}=await db.auth.getUser();if(!user)return Response.json({error:"Sign in required"},{status:401});
 const {data,error}=await db.rpc("tnacc_my_institutions");
 if(error)return Response.json({error:"Registry unavailable"},{status:503});
 return Response.json({institutions:data},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(req:NextRequest){
 const db=await createClient();if(!db)return Response.json({error:"Unavailable"},{status:503});
 const {data:{user}}=await db.auth.getUser();if(!user)return Response.json({error:"Sign in required"},{status:401});
 const body=z.object({institution:z.string().uuid(),name:z.string().trim().min(1).max(120),endpoint:z.string().url().max(2048).refine(s=>{try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password&&!u.search&&!u.hash;}catch{return false;}}),gpu:z.string().trim().min(1).max(200),vram:z.number().int().min(0).max(100000),capacity:z.number().int().min(1).max(10000),models:z.array(z.object({id:z.string().trim().min(1).max(200),license:z.string().trim().min(1).max(200)})).min(1).max(20)}).safeParse(await req.json().catch(()=>null));
 if(!body.success)return Response.json({error:"Invalid node configuration"},{status:400});
 const b=body.data;
 const {data,error}=await db.rpc("tnacc_node_register",{p_institution:b.institution,p_name:b.name,p_endpoint:b.endpoint,p_gpu:b.gpu,p_vram:b.vram,p_capacity:b.capacity,p_models:b.models});
 if(error)return Response.json({error:"Registration failed"},{status:error.code==="42501"?403:error.code==="23505"?409:400});
 return Response.json({id:data,status:"pending"},{status:201});
}
