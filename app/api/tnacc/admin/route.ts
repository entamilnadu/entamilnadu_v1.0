import {NextRequest} from "next/server";
import {z} from "zod";
import {createClient} from "@/lib/supabase/server";
export async function GET(){
 const db=await createClient();if(!db)return Response.json({error:"Unavailable"},{status:503});
 const {data:{user}}=await db.auth.getUser();if(!user)return Response.json({error:"Sign in required"},{status:401});
 const {data,error}=await db.rpc("tnacc_review_list");
 if(error)return Response.json({error:"Review unavailable"},{status:error.code==="42501"?403:503});
 return Response.json({applications:data},{headers:{"Cache-Control":"no-store"}});
}
export async function PATCH(req:NextRequest){
 const db=await createClient();if(!db)return Response.json({error:"Unavailable"},{status:503});
 const {data:{user}}=await db.auth.getUser();if(!user)return Response.json({error:"Sign in required"},{status:401});
 const parsed=z.object({id:z.string().uuid(),expected:z.enum(["pending","approved","suspended"]),status:z.enum(["approved","rejected","suspended"])}).safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return Response.json({error:"Invalid request"},{status:400});
 const {error}=await db.rpc("tnacc_review",{p_id:parsed.data.id,p_expected:parsed.data.expected,p_status:parsed.data.status});
 if(error)return Response.json({error:"Review failed; refresh and verify permissions"},{status:error.code==="42501"?403:error.code==="40001"?409:400});
 return Response.json({ok:true});
}
