import {getFeatureFlags} from "@/lib/server-feature-flags";
import {createClient} from "@/lib/supabase/server";
import {checkRateLimit} from "@/lib/rate-limit";
import {streamAI,tamilSystemPrompt} from "@/lib/orchestrator";
import {handleCloudInference} from "@/lib/ai-engine/cloud-inference";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const unavailable=()=>Response.json({error:"Cloud inference unavailable"},{status:503,headers:{"Cache-Control":"private, no-store"}});
export async function POST(req:Request){
 try{
  const flags=await getFeatureFlags();
  if(!flags.login||!flags.myDesktop||!flags.modelManager||!flags.cloudInference)
   return Response.json({error:"Cloud inference disabled"},{status:404,headers:{"Cache-Control":"private, no-store"}});
  const client=await createClient();
  if(!client)return unavailable();
  const {data,error}=await client.auth.getUser();
  if(error||!data.user)return Response.json({error:"Account authentication required"},{status:401,headers:{"Cache-Control":"private, no-store"}});
  return handleCloudInference(req,{
   enabled:true,accountId:data.user.id,
   durableQuota:!!process.env.UPSTASH_REDIS_REST_URL&&!!process.env.UPSTASH_REDIS_REST_TOKEN,
   quota:async accountId=>{
    // Provider requests must never fall back to process-local rate limits.
    const result=await checkRateLimit("desktop-cloud-inference:"+accountId,20,{durable:true});
    return result.allowed;
   },
   infer:async(prompt,register,signal)=>{
    const result=await streamAI([
     {role:"system",content:tamilSystemPrompt(register)},
     {role:"user",content:prompt}
    ],signal);
    if(!result.response.body)throw Error("AI provider stream unavailable");
    return result.response.body;
   }
  });
 }catch{return unavailable();}
}
