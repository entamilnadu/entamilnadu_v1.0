import {getFeatureFlags} from "@/lib/server-feature-flags";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {readApprovedModels} from "@/lib/ai-engine/approved-catalogue";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","Vary":"Cookie"};
export async function GET(req:Request){
 try{
  const flags=await getFeatureFlags();
  if(!flags.login||!flags.myDesktop||!flags.modelManager)return Response.json({models:[]},{status:403,headers});
  const client=await createClient();if(!client)return Response.json({models:[]},{status:503,headers});
  const {data:{user},error}=await client.auth.getUser();
  if(error||!user)return Response.json({models:[]},{status:401,headers});
  if(new URL(req.url).searchParams.get("purpose")==="execute"&&
   (!flags.externalWasmInference||req.headers.get("X-Desktop-Account")!==user.id))
   return Response.json({models:[]},{status:403,headers});
  const db=createAdminClient();if(!db)return Response.json({models:[]},{status:503,headers});
  const rows=await db.from("platform_approved_models").select("id,revision,runtime,format,bytes,sha256,label,url").eq("approved",true).limit(30);
  if(rows.error)return Response.json({models:[]},{status:503,headers});
  return Response.json({models:readApprovedModels(rows.data??[])},{headers});
 }catch{return Response.json({models:[]},{status:503,headers});}
}
