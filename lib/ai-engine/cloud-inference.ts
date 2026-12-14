import {z} from "zod";
import {executeInference,type InferenceAdapter} from "./route-policy";

export const cloudRequestSchema=z.object({
 mode:z.literal("Cloud"),
 sensitivity:z.literal("private"),
 consent:z.literal(true),
 prompt:z.string().min(1).max(4000).refine(v=>v.trim().length>0,"Prompt required"),
 register:z.enum(["pechu","senthamizh"]).default("pechu")
}).strict();
export type CloudRequest=z.infer<typeof cloudRequestSchema>;
export const CLOUD_BODY_LIMIT=8192;
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Vary":"Cookie, Origin"};
const json=(error:string,status:number)=>Response.json({error},{status,headers});

export type CloudDependencies={
 enabled:boolean;
 accountId:string|null;
 durableQuota:boolean;
 quota:(accountId:string)=>Promise<boolean>;
 infer:(prompt:string,register:"pechu"|"senthamizh",signal:AbortSignal)=>Promise<ReadableStream<Uint8Array>>;
};
async function boundedBody(req:Request){
 if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))throw Error("Invalid Content-Type");
 const declared=req.headers.get("content-length");
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>CLOUD_BODY_LIMIT))throw Error("Oversized request");
 const reader=req.body?.getReader();if(!reader)throw Error("Missing request");
 const chunks:Uint8Array[]=[];let total=0;
 try{
  for(;;){
   const next=await reader.read();if(next.done)break;
   total+=next.value.byteLength;
   if(total>CLOUD_BODY_LIMIT)throw Error("Oversized request");
   chunks.push(next.value);
  }
 }catch(error){void reader.cancel().catch(()=>{});throw error;}
 const buf=new Uint8Array(total);let offset=0;
 for(const chunk of chunks){buf.set(chunk,offset);offset+=chunk.byteLength;}
 return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(buf)) as unknown;
}
function originAllowed(req:Request){
 if(req.headers.get("sec-fetch-site")==="cross-site")return false;
 const origin=req.headers.get("origin");
 if(!origin)return true;
 try{return new URL(origin).origin===new URL(req.url).origin;}catch{return false;}
}
/** Shared testable HTTP privacy boundary. The real route supplies verified Supabase identity
 * and the existing provider/orchestrator adapter, never browser-supplied credentials.
 */
export async function handleCloudInference(req:Request,dependencies:CloudDependencies):Promise<Response>{
 if(!dependencies.enabled)return json("Cloud inference disabled",404);
 if(!dependencies.accountId)return json("Account authentication required",401);
 if(!dependencies.durableQuota)return json("Durable rate limiting unavailable",503);
 if(req.method!=="POST")return new Response(null,{status:405,headers:{...headers,Allow:"POST"}});
 if(!originAllowed(req))return json("Forbidden origin",403);
 let value:unknown;
 try{value=await boundedBody(req);}catch(e){return json("Invalid or oversized JSON",e instanceof Error&&e.message==="Oversized request"?413:400);}
 const parsed=cloudRequestSchema.safeParse(value);
 if(!parsed.success)return json("Cloud mode and explicit one-time consent are required",400);
 const input=parsed.data;
 let allowed=false;
 try{allowed=await dependencies.quota(dependencies.accountId);}catch{return json("Rate limiting unavailable",503);}
 if(!allowed)return json("Cloud inference quota exhausted",429);
 try{
  const adapter:InferenceAdapter<ReadableStream<Uint8Array>>={run:(_,signal)=>dependencies.infer(input.prompt,input.register,signal)};
  const body=await executeInference({
   mode:input.mode,sensitivity:input.sensitivity,offlineReady:false,
   sharedApproved:false,cloudApproved:true,consentNetwork:input.consent
  },input.prompt,req.signal,{Cloud:adapter});
  return new Response(body,{status:200,headers:{...headers,"Content-Type":"text/event-stream; charset=utf-8"}});
 }catch{
  return json("Configured provider unavailable",502);
 }
}

/** Bounded parser for the existing OpenAI-compatible provider stream. */
export function createCloudStreamDecoder(){
 let pending="",count=0,finished=false;
 return {push(chunk:string):{text:string;done:boolean}{
  if(finished)return {text:"",done:true};
  pending+=chunk;
  if(pending.length>8192)throw Error("Cloud event exceeds limit");
  const parts=pending.split(/\r?\n\r?\n/);
  pending=parts.pop()??"";
  let text="";
  for(const event of parts){
   const payload=event.split(/\r?\n/).filter(x=>x.startsWith("data:")).map(x=>x.slice(5).trimStart()).join("\n").trim();
   if(payload==="[DONE]"){finished=true;pending="";break;}
   if(!payload)continue;
   let parsed:unknown;
   try{parsed=JSON.parse(payload);}catch{continue;}
   if(!parsed||typeof parsed!=="object")continue;
   const data=parsed as Record<string,unknown>;
   if(data.error)throw Error("AI provider error");
   const choices=data.choices;
   if(!Array.isArray(choices)||!choices.length)continue;
   const choice=choices[0] as {delta?:{content?:unknown}};
   const delta=choice?.delta?.content;
   if(typeof delta==="string"){
    count+=delta.length;if(count>16000)throw Error("Cloud response exceeds limit");
    text+=delta;
   }
  }
  return {text,done:finished};
 }};
}
