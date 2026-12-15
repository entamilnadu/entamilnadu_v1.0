import {z} from "zod";
import {executeInference,type InferenceAdapter} from "./route-policy";

export const cloudRequestSchema=z.object({
 expectedAccountId:z.string().uuid(),
 mode:z.literal("Cloud"),
 sensitivity:z.literal("private"),
 consent:z.literal(true),
 prompt:z.string().min(1).max(4000).refine(v=>v.trim().length>0,"Prompt required"),
 register:z.enum(["pechu","senthamizh"]).default("pechu")
}).strict();
export type CloudRequest=z.infer<typeof cloudRequestSchema>;
export const CLOUD_BODY_LIMIT=8192;
export const CLOUD_STREAM_LIMIT=256*1024; // transport ceiling, even for malformed/non-text SSE
export const CLOUD_IDLE_TIMEOUT_MS=15000;
export const CLOUD_TOTAL_TIMEOUT_MS=45000;
const CLOUD_EVENT_LIMIT=8192;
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
 // Request.signal can be aborted before the handler attaches any event listener.
 if(req.signal.aborted)return json("Cloud request cancelled",502);
 let value:unknown;
 try{value=await boundedBody(req);}catch(e){return json("Invalid or oversized JSON",e instanceof Error&&e.message==="Oversized request"?413:400);}
 const parsed=cloudRequestSchema.safeParse(value);
 if(!parsed.success)return json("Cloud mode and explicit one-time consent are required",400);
 const input=parsed.data;
 // Consent was collected in a specific Desktop session. Cookies can change in another tab.
 if(input.expectedAccountId!==dependencies.accountId)return json("Desktop account changed",409);
 if(req.signal.aborted)return json("Cloud request cancelled",502);
 let allowed=false;
 try{allowed=await dependencies.quota(dependencies.accountId);}catch{return json("Rate limiting unavailable",503);}
 if(req.signal.aborted)return json("Cloud request cancelled",502);
 if(!allowed)return json("Cloud inference quota exhausted",429);
 try{
  const upstreamController=new AbortController();
  const abort=()=>upstreamController.abort();
  req.signal.addEventListener("abort",abort,{once:true});
  if(req.signal.aborted)abort();
  try{
   const adapter:InferenceAdapter<ReadableStream<Uint8Array>>={
    run:(_,signal)=>{
     if(req.signal.aborted||signal.aborted)throw Error("Cloud request cancelled");
     return dependencies.infer(input.prompt,input.register,signal);
    }
   };
   const upstream=await executeInference({
    mode:input.mode,sensitivity:input.sensitivity,offlineReady:false,
    sharedApproved:false,cloudApproved:true,consentNetwork:input.consent
   },input.prompt,upstreamController.signal,{Cloud:adapter});
   if(req.signal.aborted||upstreamController.signal.aborted)throw Error("Cloud request cancelled");
   const body=relayCloudEvents(upstream,upstreamController,()=>req.signal.removeEventListener("abort",abort));
   return new Response(body,{status:200,headers:{...headers,"Content-Type":"text/event-stream; charset=utf-8"}});
  }catch(error){
   upstreamController.abort();
   req.signal.removeEventListener("abort",abort);
   throw error;
  }
 }catch{
  return json("Configured provider unavailable",502);
 }
}

/** Client disconnect, account navigation, and consumer cancellation all abort the
 * actual upstream inference signal. No provider error messages or raw malformed
 * events are stored or returned as a completed response.
 */
export function relayCloudEvents(source:ReadableStream<Uint8Array>,upstream:AbortController,onFinish:()=>void=()=>{},
 limits:{idleMs?:number;totalMs?:number}={}){
 const reader=source.getReader();
 const decoder=new TextDecoder("utf-8",{fatal:true});
 const encoder=new TextEncoder();
 const validate=createCloudStreamDecoder();
 let stopped=false,cleaned=false,total=0,pending="";
 let idleTimer:ReturnType<typeof setTimeout>|null=null;
 let deadlineTimer:ReturnType<typeof setTimeout>|null=null;
 const idleMs=limits.idleMs??CLOUD_IDLE_TIMEOUT_MS;
 const totalMs=limits.totalMs??CLOUD_TOTAL_TIMEOUT_MS;
 const clearTimers=()=>{
  if(idleTimer!==null){clearTimeout(idleTimer);idleTimer=null;}
  if(deadlineTimer!==null){clearTimeout(deadlineTimer);deadlineTimer=null;}
 };
 let streamController:ReadableStreamDefaultController<Uint8Array>|null=null;
 const cleanup=()=>{
  if(cleaned)return;
  cleaned=true;
  clearTimers();
  upstream.signal.removeEventListener("abort",onAbort);
  onFinish();
 };
 const stop=()=>{
  if(stopped)return;
  stopped=true;
  upstream.abort();
  void reader.cancel().catch(()=>{});
  cleanup();
 };
 const onAbort=()=>{
  if(stopped)return;
  stop();
  streamController?.error(Error("Cloud stream cancelled"));
 };
 // Never relay raw bytes before the corresponding SSE event is validated.
 // This also drops any provider data following a terminal [DONE].
 function consume(controller:ReadableStreamDefaultController<Uint8Array>):boolean{
  for(;;){
   const boundary=/\r?\n\r?\n/.exec(pending);
   if(!boundary)break;
   const end=boundary.index+boundary[0].length;
   const event=pending.slice(0,end);
   pending=pending.slice(end);
   if(event.length>CLOUD_EVENT_LIMIT)throw Error("Cloud event exceeds limit");
   const checked=validate.push(event);
   if(stopped)return false;
   controller.enqueue(encoder.encode(event));
   if(checked.done)return true;
  }
  if(pending.length>CLOUD_EVENT_LIMIT)throw Error("Cloud event exceeds limit");
  return false;
 }
 return new ReadableStream<Uint8Array>({
  start(controller){
   streamController=controller;
   if(upstream.signal.aborted){onAbort();return;}
   upstream.signal.addEventListener("abort",onAbort,{once:true});
   if(upstream.signal.aborted){onAbort();return;}
   // A provider can return HTTP 200 but never finish its SSE stream.
   // Both limits also cover a provider which slowly trickles bytes forever.
   const bounded=(value:number)=>Number.isSafeInteger(value)&&value>0&&value<=120000;
   if(!bounded(idleMs)||!bounded(totalMs)){
    onAbort();return;
   }
   const resetIdle=()=>{
    if(idleTimer!==null)clearTimeout(idleTimer);
    idleTimer=setTimeout(onAbort,idleMs);
   };
   resetIdle();
   deadlineTimer=setTimeout(onAbort,totalMs);
   void (async()=>{
    try{
     let finished=false;
     while(!stopped&&!finished){
      const next=await reader.read();
      if(next.done)break;
      if(!(next.value instanceof Uint8Array))throw Error("Invalid provider stream");
      resetIdle();
      total+=next.value.byteLength;
      if(total>CLOUD_STREAM_LIMIT)throw Error("Cloud stream exceeded limit");
      pending+=decoder.decode(next.value,{stream:true});
      finished=consume(controller);
     }
     if(stopped)return;
     if(!finished){
      pending+=decoder.decode();
      finished=consume(controller);
     }
     if(!finished)throw Error("Incomplete provider stream");
     controller.close();
     // Stop providers that continue sending after the terminal SSE event.
     stop();
    }catch{
     if(!stopped){
      controller.error(Error("Cloud stream interrupted"));
      stop();
     }
    }
   })();
  },
  cancel(){stop();}
 });
}

/** Bounded parser for the existing OpenAI-compatible provider stream. */
export function createCloudStreamDecoder(){
 let pending="",count=0,finished=false;
 return {push(chunk:string):{text:string;done:boolean}{
  if(finished)return {text:"",done:true};
  pending+=chunk;
  if(pending.length>CLOUD_STREAM_LIMIT)throw Error("Cloud event exceeds limit");
  const parts=pending.split(/\r?\n\r?\n/);
  pending=parts.pop()??"";
  if(pending.length>CLOUD_EVENT_LIMIT)throw Error("Cloud event exceeds limit");
  let text="";
  for(const event of parts){
   if(event.length>CLOUD_EVENT_LIMIT)throw Error("Cloud event exceeds limit");
   const payload=event.split(/\r?\n/).filter(x=>x.startsWith("data:")).map(x=>x.slice(5).trimStart()).join("\n").trim();
   if(payload==="[DONE]"){finished=true;pending="";break;}
   if(!payload)continue;
   let parsed:unknown;
   try{parsed=JSON.parse(payload);}catch{throw Error("Malformed provider event");}
   if(!parsed||typeof parsed!=="object")throw Error("Malformed provider event");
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

/** A bounded client reader for the verified Cloud SSE stream. No partial output
 * may be committed after a mode/account change or an aborted request.
 * It never stores prompt text or results outside the caller's in-memory UI.
 */
export async function readCloudAnswer(body:ReadableStream<Uint8Array>,signal:AbortSignal,
 onPartial:(text:string)=>void=()=>{}):Promise<string>{
 if(signal.aborted)throw Error("Cloud request cancelled");
 const reader=body.getReader();
 const decoder=new TextDecoder("utf-8",{fatal:true});
 const events=createCloudStreamDecoder();
 let answer="",done=false;
 const cancel=()=>{void reader.cancel().catch(()=>{});};
 signal.addEventListener("abort",cancel,{once:true});
 try{
  for(;;){
   if(signal.aborted)throw Error("Cloud request cancelled");
   const next=await reader.read();
   if(signal.aborted)throw Error("Cloud request cancelled");
   if(next.done)break;
   if(!(next.value instanceof Uint8Array))throw Error("Invalid Cloud stream");
   const part=events.push(decoder.decode(next.value,{stream:true}));
   answer+=part.text;
   done=part.done;
   if(part.text&&!signal.aborted)onPartial(answer);
   if(done)break;
  }
  if(!done){
   const part=events.push(decoder.decode());
   answer+=part.text;
   done=part.done;
   if(part.text&&!signal.aborted)onPartial(answer);
  }
  if(signal.aborted)throw Error("Cloud request cancelled");
  if(!done||!answer.trim())throw Error("Incomplete Cloud response");
  return answer;
 }finally{
  signal.removeEventListener("abort",cancel);
  if(!done||signal.aborted)await reader.cancel().catch(()=>{});
  reader.releaseLock();
 }
}
