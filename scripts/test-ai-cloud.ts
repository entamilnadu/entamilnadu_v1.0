import assert from "node:assert/strict";
import {handleCloudInference,cloudRequestSchema,createCloudStreamDecoder,relayCloudEvents,readCloudAnswer,CLOUD_STREAM_LIMIT,type CloudDependencies} from "../lib/ai-engine/cloud-inference";
import {checkRateLimit} from "../lib/rate-limit";
import {streamAI} from "../lib/orchestrator";
import {decideRoute} from "../lib/ai-engine/route-policy";
import {resolveFeatureFlags} from "../lib/feature-flags";
import {configuredAIProviders,configuredAITimeoutMs,DEFAULT_AI_TIMEOUT_MS,MAX_AI_TIMEOUT_MS,MIN_AI_TIMEOUT_MS} from "../lib/ai-engine/provider-config";
import {getAIProviderHealth,resetAIProviderHealthForTests} from "../lib/ai-engine/provider-health";
import {readFileSync} from "node:fs";
import {GET as getAdminAIHealth} from "../app/api/admin/ai-health/route";

const owner="123e4567-e89b-42d3-a456-426614174000";
const origin="https://entamilnadu.test";
const valid={expectedAccountId:owner,mode:"Cloud",sensitivity:"private",consent:true,prompt:"தமிழில் பதில் சொல்லுங்கள்",register:"pechu"};
function request(body:unknown,headers:Record<string,string>={"Content-Type":"application/json"}){
 return new Request(origin+"/api/ai/infer",{method:"POST",headers,body:JSON.stringify(body)});
}
function stream(...events:string[]){
 const encoder=new TextEncoder();
 return new ReadableStream<Uint8Array>({start(c){for(const e of events)c.enqueue(encoder.encode(e));c.close();}});
}
async function main(){
 const configured=configuredAIProviders({GROQ_API_KEYS:" key-a, ,key-b ",GOOGLE_AI_STUDIO_KEYS:"google",OPENROUTER_API_KEYS:"router"});
 assert.deepEqual(configured.map(provider=>provider.id),["groq","google-ai-studio","openrouter"]);
 assert.deepEqual(configured[0].keys,["key-a","key-b"]);
 assert.ok(configured.every(provider=>provider.endpoint.startsWith("https://")&&!provider.endpoint.includes("${")));
 assert.equal(configuredAITimeoutMs(undefined),DEFAULT_AI_TIMEOUT_MS);
 assert.equal(configuredAITimeoutMs(String(MIN_AI_TIMEOUT_MS)),MIN_AI_TIMEOUT_MS);
 assert.equal(configuredAITimeoutMs(String(MAX_AI_TIMEOUT_MS)),MAX_AI_TIMEOUT_MS);
 for(const invalid of ["0","999","120001","NaN","1e4","-1","9999999"])assert.equal(configuredAITimeoutMs(invalid),DEFAULT_AI_TIMEOUT_MS);
 resetAIProviderHealthForTests();
 assert.equal(cloudRequestSchema.parse(valid).prompt,valid.prompt);
 assert.equal(resolveFeatureFlags(null).cloudInference,false);
 assert.equal(decideRoute({mode:"AUTO",sensitivity:"private",offlineReady:false,cloudApproved:true,sharedApproved:false,consentNetwork:true}).mode,null);
 assert.equal(decideRoute({mode:"Cloud",sensitivity:"private",offlineReady:false,cloudApproved:true,sharedApproved:false,consentNetwork:true}).mode,"Cloud");
 let quotaCalls=0,providers=0,received="",register="";
 const providerEvents='data: {"choices":[{"delta":{"content":"வணக்கம்"}}]}\n\n';
 const doneEvent="data: [DONE]\n\n";
 const deps:CloudDependencies={
  enabled:true,accountId:owner,durableQuota:true,
  quota:async actual=>{assert.equal(actual,owner);quotaCalls++;return true;},
  infer:async(prompt,selected)=>{providers++;received=prompt;register=selected;return stream(providerEvents,doneEvent);}
 };
 let response=await handleCloudInference(request(valid),deps);
 assert.equal(response.status,200);assert.match(response.headers.get("content-type")??"",/text\/event-stream/);
 assert.equal(response.headers.get("cache-control"),"private, no-store");
 assert.equal(await response.text(),providerEvents+doneEvent);
 assert.equal(providers,1);assert.equal(quotaCalls,1);assert.equal(received,valid.prompt);assert.equal(register,"pechu");
 // Verify real byte-fragmentation (including split Tamil UTF-8 code points).
 const splitBytes=new TextEncoder().encode(providerEvents+doneEvent);
 const fragments=new ReadableStream<Uint8Array>({start(c){
  for(const byte of splitBytes)c.enqueue(Uint8Array.of(byte));
  c.close();
 }});
 response=await handleCloudInference(request(valid),{...deps,infer:async()=>fragments});
 assert.equal(await response.text(),providerEvents+doneEvent);
 const withCrLf=(providerEvents+doneEvent).replace(/\n/g,"\r\n");
 response=await handleCloudInference(request(valid),{...deps,infer:async()=>stream(withCrLf)});
 assert.equal(await response.text(),withCrLf,"CRLF SSE frames must be recognized and preserved");
 const baselineProviders=providers,baselineQuota=quotaCalls;
 assert.equal((await handleCloudInference(request({...valid,expectedAccountId:undefined}),deps)).status,400);
 assert.equal((await handleCloudInference(request({...valid,expectedAccountId:owner.slice(0,-1)+"1"}),deps)).status,409);
 assert.equal(quotaCalls,baselineQuota);
 assert.equal(providers,baselineProviders);
 response=await handleCloudInference(request(valid),{...deps,enabled:false});
 assert.equal(response.status,404);
 response=await handleCloudInference(request(valid),{...deps,accountId:null});
 assert.equal(response.status,401);
 response=await handleCloudInference(request(valid),{...deps,durableQuota:false});
 assert.equal(response.status,503);
 response=await handleCloudInference(request(valid,{...{"Content-Type":"application/json"},Origin:"https://evil.test"}),deps);
 assert.equal(response.status,403);
 response=await handleCloudInference(request(valid,{"Content-Type":"application/json","Sec-Fetch-Site":"cross-site"}),deps);
 assert.equal(response.status,403);
 response=await handleCloudInference(request({...valid,consent:false}),deps);
 assert.equal(response.status,400);
 response=await handleCloudInference(request({...valid,mode:"AUTO"}),deps);
 assert.equal(response.status,400);
 response=await handleCloudInference(request({...valid,mode:"Shared"}),deps);
 assert.equal(response.status,400);
 response=await handleCloudInference(request({...valid,extra:"unapproved"}),deps);
 assert.equal(response.status,400);
 response=await handleCloudInference(request({...valid,prompt:" "}),deps);
 assert.equal(response.status,400);
 response=await handleCloudInference(request({...valid,prompt:"x".repeat(5000)}),deps);
 assert.equal(response.status,400);
 response=await handleCloudInference(request({...valid,register:"english"}),deps);
 assert.equal(response.status,400);
 response=await handleCloudInference(new Request(origin+"/api/ai/infer",{method:"POST",headers:{"Content-Type":"text/plain"},body:JSON.stringify(valid)}),deps);
 assert.equal(response.status,400);
 response=await handleCloudInference(new Request(origin+"/api/ai/infer",{method:"POST",headers:{"Content-Type":"application/json"},body:"{"}),deps);
 assert.equal(response.status,400);
 response=await handleCloudInference(new Request(origin+"/api/ai/infer",{method:"POST",headers:{"Content-Type":"application/json"},body:"x".repeat(8300)}),deps);
 assert.equal(response.status,413);
 response=await handleCloudInference(new Request(origin+"/api/ai/infer"),deps);
 assert.equal(response.status,405);
 assert.equal(providers,baselineProviders);
 assert.equal(quotaCalls,baselineQuota,"No provider quota should be used before validating explicit consent and inputs");
 response=await handleCloudInference(request(valid),{...deps,quota:async()=>false});
 assert.equal(response.status,429);
 response=await handleCloudInference(request(valid),{...deps,quota:async()=>{throw Error("Redis unavailable");}});
 assert.equal(response.status,503);
 response=await handleCloudInference(request(valid),{...deps,infer:async()=>{throw Error("Private provider secret");}});
 assert.equal(response.status,502);
 assert.equal(JSON.stringify(await response.json()).includes("Private provider secret"),false);
 const abort=new AbortController();abort.abort();
 response=await handleCloudInference(new Request(origin+"/api/ai/infer",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(valid),signal:abort.signal}),deps);
 assert.equal(response.status,502);
 assert.equal(providers,baselineProviders,"Cancelled request never invokes provider");
 // Cancellation after quota approval but before the provider returns must also fail closed.
 const raceAbort=new AbortController();
 const pendingQuota=handleCloudInference(
  new Request(origin+"/api/ai/infer",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(valid),signal:raceAbort.signal}),
  {...deps,quota:async()=>{raceAbort.abort();return true;}}
 );
 assert.equal((await pendingQuota).status,502);
 assert.equal(providers,baselineProviders);
 // No upstream connection may open when the abort precedes provider resolution.
 let lateProviderCalled=false;
 const closed=new AbortController();
 closed.abort();
 response=await handleCloudInference(
  new Request(origin+"/api/ai/infer",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(valid),signal:closed.signal}),
  {...deps,infer:async()=>{lateProviderCalled=true;return stream(providerEvents,doneEvent);}}
 );
 assert.equal(response.status,502);
 assert.equal(lateProviderCalled,false);

 const parser=createCloudStreamDecoder();
 assert.deepEqual(parser.push('data: {"choices":[{"delta":{"content":"வண'),{text:"",done:false});
 assert.deepEqual(parser.push('க்கம்"}}]}\n\n'),{text:"வணக்கம்",done:false});
 assert.deepEqual(parser.push('data: {"choices":[{"delta":{"content":" தமிழ்"}}]}\n\n'),{text:" தமிழ்",done:false});
 assert.deepEqual(parser.push("data: [DONE]\n\n"),{text:"",done:true});
 assert.deepEqual(parser.push(providerEvents),{text:"",done:true});
 assert.throws(()=>createCloudStreamDecoder().push("x".repeat(8200)),/limit/);
 const grouped=createCloudStreamDecoder();
 assert.deepEqual(grouped.push(providerEvents.repeat(100)),{text:"வணக்கம்".repeat(100),done:false},"Multiple complete SSE events in a single chunk remain bounded by event size");
 assert.throws(()=>createCloudStreamDecoder().push('data: {"error":{"message":"private"}}\n\n'),/provider error/);
 assert.throws(()=>createCloudStreamDecoder().push('data: {"choices":[{"delta":{"content":"'+ "x".repeat(16001)+'"}}]}\n\n'),/limit/);

 // Invalid/incomplete provider responses must fail closed after successful consent.
 let upstreamAbort:AbortSignal|null=null;
 response=await handleCloudInference(request(valid),{...deps,infer:async(_p,_r,signal)=>{
  upstreamAbort=signal;return stream(providerEvents);
 }});
 await assert.rejects(response.text(),/Cloud stream interrupted/);
 assert.equal((upstreamAbort as AbortSignal|null)?.aborted,true);
 let cancelledSource=false,requestSignal:AbortSignal|null=null;
 const controlled=new ReadableStream<Uint8Array>({pull(){return new Promise<void>(()=>{});},cancel(){cancelledSource=true;}});
 response=await handleCloudInference(request(valid),{...deps,infer:async(_p,_r,signal)=>{requestSignal=signal;return controlled;}});
 await response.body!.cancel();
 assert.equal((requestSignal as AbortSignal|null)?.aborted,true);
 await new Promise<void>(resolve=>setImmediate(resolve));
 assert.equal(cancelledSource,true);
 const badProvider=await handleCloudInference(request(valid),{...deps,infer:async()=>stream('data: {"error":{"message":"SECRET"}}\n\n')});
 await assert.rejects(badProvider.text(),/Cloud stream interrupted/);
 const malformed=await handleCloudInference(request(valid),{...deps,infer:async()=>stream("data: not-json\n\n")});
 await assert.rejects(malformed.text(),/Cloud stream interrupted/);
 // The verified terminal event must discard any subsequent untrusted provider bytes.
 const trailing=await handleCloudInference(request(valid),{...deps,infer:async()=>stream(providerEvents+doneEvent+'data: {"error":{"message":"SECRET AFTER DONE"}}\n\n')});
 assert.equal(await trailing.text(),providerEvents+doneEvent);
 // A raw incomplete event is never forwarded, even before the provider ends.
 const partial=await handleCloudInference(request(valid),{...deps,infer:async()=>stream("data: INCOMPLETE")});
 await assert.rejects(partial.text(),/Cloud stream interrupted/);
 const overLimit=new ReadableStream<Uint8Array>({start(c){c.enqueue(new Uint8Array(CLOUD_STREAM_LIMIT+1));c.close();}});
 const oversized=relayCloudEvents(overLimit,new AbortController());
 await assert.rejects(new Response(oversized).text(),/Cloud stream interrupted/);

 // Browser reader consumes split Tamil UTF-8, emits only active-request text,
 // and rejects incomplete, malformed, empty and cancelled streams.
 const bytes=new TextEncoder().encode(providerEvents+doneEvent);
 const chunks=new ReadableStream<Uint8Array>({start(c){
  for(const byte of bytes)c.enqueue(Uint8Array.of(byte));
  c.close();
 }});
 const updates:string[]=[];
 assert.equal(await readCloudAnswer(chunks,new AbortController().signal,part=>updates.push(part)),"வணக்கம்");
 assert.deepEqual(updates,["வணக்கம்"]);
 await assert.rejects(readCloudAnswer(stream(providerEvents),new AbortController().signal),/Incomplete/);
 await assert.rejects(readCloudAnswer(stream(doneEvent),new AbortController().signal),/Incomplete/);
 await assert.rejects(readCloudAnswer(stream('data: {"error":"SECRET"}\n\n'),new AbortController().signal),/provider error/);
 const preAborted=new AbortController();preAborted.abort();
 await assert.rejects(readCloudAnswer(stream(providerEvents,doneEvent),preAborted.signal),/cancelled/);
 let cancelledBody=false,waitingRead=false;
 const hanging=new ReadableStream<Uint8Array>({
  pull(){waitingRead=true;return new Promise<void>(()=>{});},
  cancel(){cancelledBody=true;}
 });
 const abortReader=new AbortController();
 const blocked=readCloudAnswer(hanging,abortReader.signal);
 await Promise.resolve();
 assert.equal(waitingRead,true);
 abortReader.abort();
 await assert.rejects(blocked,/cancelled/);
 assert.equal(cancelledBody,true);
 // Idle time and absolute response deadline terminate a hung upstream stream.
 let idleCancelled=false;
 const idleSource=new ReadableStream<Uint8Array>({
  pull(){return new Promise<void>(()=>{});},
  cancel(){idleCancelled=true;}
 });
 const idleController=new AbortController();
 const idleRelay=relayCloudEvents(idleSource,idleController,()=>{},{idleMs:10,totalMs:60});
 await assert.rejects(new Response(idleRelay).text(),/cancelled/);
 assert.equal(idleController.signal.aborted,true);
 assert.equal(idleCancelled,true);
 let absoluteCancelled=false;
 const trickle=new ReadableStream<Uint8Array>({
  pull(controller){controller.enqueue(new TextEncoder().encode(": heartbeat\n\n"));return new Promise<void>(()=>{});},
  cancel(){absoluteCancelled=true;}
 });
 const totalController=new AbortController();
 const totalRelay=relayCloudEvents(trickle,totalController,()=>{},{idleMs:200,totalMs:10});
 await assert.rejects(new Response(totalRelay).text(),/cancelled/);
 assert.equal(totalController.signal.aborted,true);
 assert.equal(absoluteCancelled,true);

 const beforeUrl=process.env.UPSTASH_REDIS_REST_URL,beforeToken=process.env.UPSTASH_REDIS_REST_TOKEN,previousFetch=globalThis.fetch;
 try{
  delete process.env.UPSTASH_REDIS_REST_URL;delete process.env.UPSTASH_REDIS_REST_TOKEN;
  assert.equal((await checkRateLimit("test-durable",2,{durable:true})).allowed,false,"Missing Redis must reject cloud");
  assert.equal((await checkRateLimit("test-legacy",2)).allowed,true,"Existing best-effort callers retain backwards compatibility");
  process.env.UPSTASH_REDIS_REST_URL="https://upstash.example.test";process.env.UPSTASH_REDIS_REST_TOKEN="fake-test-token";
  let counter=0;
  globalThis.fetch=(async(_input:RequestInfo|URL,options?:RequestInit)=>{counter++;assert.equal(options?.method,"POST");return Response.json([{result:counter},{result:1}]);}) as typeof fetch;
  assert.equal((await checkRateLimit("test-durable",2,{durable:true})).allowed,true);
  assert.equal((await checkRateLimit("test-durable",2,{durable:true})).allowed,true);
  assert.equal((await checkRateLimit("test-durable",2,{durable:true})).allowed,false);
  globalThis.fetch=(async()=>new Response(null,{status:503})) as typeof fetch;
  assert.equal((await checkRateLimit("test-durable",2,{durable:true})).allowed,false);
  globalThis.fetch=(async()=>{throw Error("Redis down");}) as typeof fetch;
  assert.equal((await checkRateLimit("test-durable",2,{durable:true})).allowed,false);
 }finally{
  globalThis.fetch=previousFetch;
  if(beforeUrl===undefined)delete process.env.UPSTASH_REDIS_REST_URL;else process.env.UPSTASH_REDIS_REST_URL=beforeUrl;
  if(beforeToken===undefined)delete process.env.UPSTASH_REDIS_REST_TOKEN;else process.env.UPSTASH_REDIS_REST_TOKEN=beforeToken;
 }
 // The existing server orchestrator must not retry an aborted private prompt
 // with another provider; legitimate rate-limit fallback remains available.
 const oldKeys={
  groq:process.env.GROQ_API_KEYS,google:process.env.GOOGLE_AI_STUDIO_KEYS,
  router:process.env.OPENROUTER_API_KEYS,timeout:process.env.AI_TIMEOUT_MS
 };
 const beforeProviderFetch=globalThis.fetch;
 try{
  process.env.GROQ_API_KEYS="fake-groq";
  process.env.GOOGLE_AI_STUDIO_KEYS="fake-google";
  delete process.env.OPENROUTER_API_KEYS;
  let networkCalls=0;
  globalThis.fetch=(async()=>{networkCalls++;return new Response("data: [DONE]\n\n");}) as typeof fetch;
  const alreadyStopped=new AbortController();alreadyStopped.abort();
  await assert.rejects(streamAI([{role:"user",content:"private"}],alreadyStopped.signal),/cancelled/);
  assert.equal(networkCalls,0,"Already cancelled requests cannot contact providers");
  const abortDuringFetch=new AbortController();
  globalThis.fetch=(async()=>{
   networkCalls++;abortDuringFetch.abort();
   return new Response("data: [DONE]\n\n");
  }) as typeof fetch;
  await assert.rejects(streamAI([{role:"user",content:"private"}],abortDuringFetch.signal),/cancelled/);
  assert.equal(networkCalls,1,"Cancelled prompts must not be retried with a second provider");
  globalThis.fetch=(async(input:RequestInfo|URL)=>{
   networkCalls++;
   return String(input).includes("api.groq.com")?
    new Response(null,{status:429}):new Response("data: [DONE]\n\n",{status:200});
  }) as typeof fetch;
  const failover=await streamAI([{role:"user",content:"பதில்"}]);
  assert.equal(failover.provider,"google-ai-studio","429 retry uses an approved configured provider");
  assert.equal(networkCalls,3);
  const health=getAIProviderHealth();
  assert.equal(health.find(row=>row.provider==="groq")?.rateLimited,1);
  assert.equal(health.find(row=>row.provider==="google-ai-studio")?.successes,1);
  assert.equal(health.reduce((sum,row)=>sum+row.attempts,0),2);
  assert.equal(JSON.stringify(health).includes("fake-google"),false,"Provider telemetry excludes credentials");
  assert.equal(JSON.stringify(health).includes("பதில்"),false,"Provider telemetry excludes prompt text");

  process.env.OPENROUTER_API_KEYS="fake-router";
  process.env.AI_TIMEOUT_MS="1000";
  globalThis.fetch=(async(input:RequestInfo|URL,init?:RequestInit)=>{
   const endpoint=String(input),providerSignal=init?.signal as AbortSignal;
   networkCalls++;
   if(endpoint.includes("generativelanguage.googleapis.com"))return new Promise<Response>((_resolve,reject)=>providerSignal.addEventListener("abort",()=>reject(Error("timed out")),{once:true}));
   return new Response("data: [DONE]\n\n");
  }) as typeof fetch;
  const timeoutRequest=streamAI([{role:"user",content:"சோதனை"}]);
  await new Promise(resolve=>setTimeout(resolve,1100)); // AbortSignal.timeout uses an unref'd timer in Node.
  const afterTimeout=await timeoutRequest;
  assert.equal(afterTimeout.provider,"openrouter","A bounded provider timeout can fall through to another configured provider");
  const timedHealth=getAIProviderHealth();
  assert.equal(timedHealth.find(row=>row.provider==="google-ai-studio")?.timeouts,1);
  assert.equal(timedHealth.find(row=>row.provider==="openrouter")?.successes,1);
  const healthRoute=readFileSync("app/api/admin/ai-health/route.ts","utf8");
  assert.match(healthRoute,/isValidPlatformAdminRequest/);
  assert.match(healthRoute,/Cache-Control":"private, no-store/);
  assert.match(healthRoute,/getAIProviderHealth/);
  assert.match(healthRoute,/This server instance only/);
  assert.doesNotMatch(healthRoute,/prompt|GROQ_API_KEYS|GOOGLE_AI_STUDIO_KEYS|OPENROUTER_API_KEYS/i,"Health endpoint contains no prompt or provider credential fields");
  const previousAdminToken=process.env.PLATFORM_ADMIN_TOKEN;
  try{
   delete process.env.PLATFORM_ADMIN_TOKEN;
   assert.equal((await getAdminAIHealth(new Request("https://example.test/api/admin/ai-health"))).status,401);
   process.env.PLATFORM_ADMIN_TOKEN="admin-health-test-token-is-at-least-thirty-two-characters";
   const adminResponse=await getAdminAIHealth(new Request("https://example.test/api/admin/ai-health",{headers:{authorization:`Bearer ${process.env.PLATFORM_ADMIN_TOKEN}`}}));
   assert.equal(adminResponse.status,200);
   assert.equal(adminResponse.headers.get("cache-control"),"private, no-store");
   const adminHealth=await adminResponse.json();
   assert.equal(adminHealth.providers.find((row:{provider:string})=>row.provider==="google-ai-studio").timeouts,1);
   assert.doesNotMatch(JSON.stringify(adminHealth),/fake-google|fake-router|பதில்|சோதனை/);
  }finally{if(previousAdminToken===undefined)delete process.env.PLATFORM_ADMIN_TOKEN;else process.env.PLATFORM_ADMIN_TOKEN=previousAdminToken;}
 }finally{
  globalThis.fetch=beforeProviderFetch;
  for(const [key,value] of [
   ["GROQ_API_KEYS",oldKeys.groq],
   ["GOOGLE_AI_STUDIO_KEYS",oldKeys.google],
   ["OPENROUTER_API_KEYS",oldKeys.router],
   ["AI_TIMEOUT_MS",oldKeys.timeout]
  ] as const){
   if(value===undefined)delete process.env[key];else process.env[key]=value;
  }
 }
 console.log("W02 private Cloud AI: consent, cancellation, validated SSE, provider failover and quota passed");
}
main().catch(e=>{console.error(e);process.exitCode=1;});
