import {NextRequest} from "next/server";
import {z} from "zod";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";

const schema=z.object({confirmation:z.literal("DELETE_MY_ACCOUNT")});

export async function DELETE(req:NextRequest){
 const supabase=await createClient();
 if(!supabase)return Response.json({error:"Supabase is not configured."},{status:503});
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)return Response.json({error:"Sign in required."},{status:401});
 const body=schema.safeParse(await req.json().catch(()=>null));
 if(!body.success)return Response.json({error:"Account deletion confirmation is required."},{status:400});
 const signedInAt=user.last_sign_in_at?Date.parse(user.last_sign_in_at):NaN;
 if(!Number.isFinite(signedInAt)||Date.now()-signedInAt>15*60*1000)return Response.json({error:"For your security, sign out and sign in again before deleting your account."},{status:403});
 const admin=createAdminClient();
 if(!admin)return Response.json({error:"Account deletion is not configured. Add SUPABASE_SERVICE_ROLE_KEY on the server; never expose it in browser settings."},{status:503});
 const {error}=await admin.auth.admin.deleteUser(user.id);
 if(error)return Response.json({error:"Could not delete account. Please try again or contact support."},{status:500});
 return Response.json({ok:true});
}
