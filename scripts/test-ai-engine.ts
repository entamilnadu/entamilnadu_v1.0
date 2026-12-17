import assert from "node:assert/strict";
import {createHash,webcrypto} from "node:crypto";
import {approvedModelSchema,readApprovedModels,allowedModelUrl} from "../lib/ai-engine/approved-catalogue";
import {decideRoute,executeInference} from "../lib/ai-engine/route-policy";
import {createBrowserModelRuntime,modelInventory,removeRetiredModels} from "../lib/ai-engine/browser-model-runtime";
import {ApprovedCatalogueLease} from "../lib/ai-engine/catalogue-lease";
import {assessModel,verifyModelBytes} from "../lib/ai-engine/browser-capabilities";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {runServerInference} from "../lib/ai-engine/server-gateway";
async function main(){
 if(!globalThis.crypto)Object.defineProperty(globalThis,"crypto",{value:webcrypto});
const revision="a".repeat(40);
const url="https://huggingface.co/owner/model/resolve/"+revision+"/weights.onnx";
const content=new TextEncoder().encode("verified small model fixture");
const sha256=createHash("sha256").update(content).digest("hex");
const m=approvedModelSchema.parse({id:"tiny-test",revision:"r1",runtime:"wasm",bytes:content.length,sha256,url,label:"Local fixture"});
assert.equal(allowedModelUrl(url),true);
assert.equal(m.format,"artifact");
for(const evil of ["http://huggingface.co/a/b/resolve/"+revision+"/file","https://huggingface.co/a/b/resolve/main/file","https://evil.com/a/b/resolve/"+revision+"/file","https://huggingface.co/a/b/resolve/"+revision+"/file?token=x","https://user:pass@huggingface.co/a/b/resolve/"+revision+"/file"])assert.equal(allowedModelUrl(evil),false);
assert.throws(()=>readApprovedModels([m,m]),/Duplicate/);
assert.equal(assessModel(m,{webgpu:false,wasm:true,memoryGiB:null,freeStorageBytes:1024}),"candidate");
assert.equal(await verifyModelBytes(m,content.buffer),true);
assert.equal(await verifyModelBytes(m,new Uint8Array(content.length).buffer),false);
assert.equal(readApprovedModels([m]).length,1);
const route=(mode:"AUTO"|"Offline"|"Shared"|"Cloud",override:Record<string,unknown>={})=>decideRoute({mode,sensitivity:"private",offlineReady:false,sharedApproved:false,cloudApproved:false,consentNetwork:false,...override});
assert.equal(route("AUTO").mode,null);
for(const override of [{mode:"unknown"},{sensitivity:null},{consentNetwork:"false"},{cloudApproved:1},{offlineReady:"true"}]){
 assert.equal(route("AUTO",{sensitivity:"public",cloudApproved:true,consentNetwork:true,...override}).mode,null);
}
assert.equal(route("AUTO",{offlineReady:true}).mode,"Offline");
assert.equal(route("AUTO",{sensitivity:"private",sharedApproved:true,cloudApproved:true,consentNetwork:true}).mode,null);
assert.equal(route("AUTO",{sensitivity:"public",sharedApproved:true,consentNetwork:true}).mode,"Shared");
assert.equal(route("Cloud",{cloudApproved:true,consentNetwork:true}).mode,"Cloud");
assert.equal(route("Cloud",{cloudApproved:true}).mode,null);
assert.equal(route("Shared",{sharedApproved:true,consentNetwork:true,sensitivity:"private"}).mode,null);
let invoked=0;
await assert.rejects(executeInference({mode:"AUTO",sensitivity:"private",offlineReady:false,sharedApproved:false,cloudApproved:true,consentNetwork:true},"secret",new AbortController().signal,{Cloud:{run:async()=>{invoked++;return "leaked";}}}));
assert.equal(invoked,0);
assert.equal(await executeInference({mode:"Offline",sensitivity:"private",offlineReady:true,sharedApproved:false,cloudApproved:false,consentNetwork:false},"hi",new AbortController().signal,{Offline:{run:async q=>q.toUpperCase()}}),"HI");
let gatewayCalls=0;
const serverMessages=[{role:"user" as const,content:"தமிழில் பதில்"}];
const gateway=await runServerInference(serverMessages,new AbortController().signal,async(messages,signal)=>{
 gatewayCalls++;assert.deepEqual(messages,serverMessages);assert.equal(signal?.aborted,false);
 return {response:new Response("mock stream"),provider:"fixture",model:"fixture-model"};
});
assert.equal(gateway.provider,"fixture");assert.equal(gatewayCalls,1);
const cancelledGateway=new AbortController();cancelledGateway.abort();
await assert.rejects(runServerInference(serverMessages,cancelledGateway.signal,async()=>{
 gatewayCalls++;return {response:new Response("late"),provider:"fixture",model:"fixture-model"};
}),/cancelled/i);
assert.equal(gatewayCalls,1,"A cancelled engine request cannot open the provider gateway");
for(const route of ["app/api/chat/route.ts","app/api/ai/infer/route.ts"]){
 const source=readFileSync(join(process.cwd(),route),"utf8");
 assert.match(source,/runServerInference\(/,`${route} must use the shared engine server gateway`);
 assert.doesNotMatch(source,/streamAI\(/,`${route} must not bypass the shared engine gateway`);
}
const forgedLabel={...m,label:"Unreviewed replacement"};
const forgedFormat={...m,format:"wasm-abi-v1" as const};
const forgedUrl={...m,url:"https://huggingface.co/elsewhere/model/resolve/"+revision+"/weights.onnx"};
const lease=new ApprovedCatalogueLease();
assert.deepEqual((await lease.refresh(async()=>[m])).revoked,[]);
assert.equal(lease.contains(m),true);
assert.equal(lease.contains(forgedLabel),false);
const revoke=await lease.refresh(async()=>[]);
assert.equal(revoke.revoked.length,1);
assert.equal(lease.contains(m),false);
await lease.refresh(async()=>[m]);
await assert.rejects(lease.refresh(async()=>{throw Error("Catalogue service unavailable");}),/unavailable/);
assert.equal(lease.contains(m),false,"Catalogue errors must clear prior approval authority");
await lease.refresh(async()=>[m]);
let completePending:(()=>void)|undefined;
const stale=lease.refresh(async()=>{await new Promise<void>(resolve=>{completePending=resolve;});return [m];});
lease.clear();completePending?.();
await assert.rejects(stale,/superseded/);
assert.equal(lease.contains(m),false,"A superseded response must never resurrect authority");
await lease.refresh(async()=>[m]);
const changed=await lease.refresh(async()=>[forgedLabel]);
assert.equal(changed.revoked.length,1,"Changing a display name revokes the previous approved artifact identity");
lease.clear();
const blobs=new Map<string,Uint8Array>();
const store={
 keys:async()=>Array.from(blobs.keys(),url=>new Request(url)),
 match:async(req:Request)=>blobs.has(req.url)?new Response(new Blob([blobs.get(req.url)!.buffer as ArrayBuffer])):undefined,
 put:async(req:Request,res:Response)=>{blobs.set(req.url,new Uint8Array(await res.arrayBuffer()));},
 delete:async(req:Request)=>blobs.delete(req.url)
};
Object.defineProperty(globalThis,"caches",{value:{open:async()=>store},configurable:true});
let downloads=0;
const fakeFetch=(async (_url:string,opts:RequestInit)=>{downloads++;assert.equal(opts.credentials,"omit");assert.equal(opts.redirect,"error");return new Response(new Blob([content.buffer as ArrayBuffer]),{status:200,headers:{"content-length":String(content.length)}});}) as typeof fetch;
const runtime=createBrowserModelRuntime("account-1",[m],fakeFetch);
assert.equal((await runtime.inspect(m)).status,"absent");
const progress:string[]=[];
await runtime.install(m,new AbortController().signal,x=>progress.push(x.status));
assert.ok(progress.includes("verifying"));
assert.equal((await runtime.inspect(m)).status,"ready");
assert.deepEqual(new Uint8Array(await runtime.readVerified(m)),content);
await assert.rejects(runtime.readVerified({...m,id:"not-approved"}),/approved/);
await assert.rejects(runtime.readVerified(forgedLabel),/approved/);
await assert.rejects(runtime.readVerified(forgedFormat),/approved|WASM ABI/);
await assert.rejects(runtime.readVerified(forgedUrl),/approved/);
await assert.rejects(runtime.install(forgedLabel,new AbortController().signal,()=>{}),/approved/);
await runtime.install(m,new AbortController().signal,()=>{});
assert.equal(downloads,1);
await assert.rejects(runtime.install({...m,id:"not-approved"},new AbortController().signal,()=>{}),/approved/);
for(const key of blobs.keys())blobs.set(key,new Uint8Array(content.length));
await assert.rejects(runtime.readVerified(m),/integrity/);
assert.equal((await runtime.inspect(m)).status,"absent");
const corruptFetch=(async()=>new Response(new Blob([new Uint8Array(content.length)]),{headers:{"content-length":String(content.length)}})) as typeof fetch;
await assert.rejects(createBrowserModelRuntime("account-1",[m],corruptFetch).install(m,new AbortController().signal,()=>{}),/integrity/);
assert.equal(blobs.size,0);
const abort=new AbortController();abort.abort();
await assert.rejects(runtime.install(m,abort.signal,()=>{}),/cancelled/);
await runtime.install(m,new AbortController().signal,()=>{});
await assert.rejects(runtime.remove(forgedLabel),/approved/);
await runtime.remove(m);
assert.equal((await runtime.inspect(m)).status,"absent");

const signal=new AbortController().signal;
const states:string[]=[];
await assert.rejects(runtime.install(m,signal,state=>states.push(state.status),async()=>{throw Error("revoked");}),/revoked/);
assert.equal(states.includes("ready"),false);
assert.equal(blobs.size,0,"Approval failure rolls back new bytes");
await runtime.install(m,signal,()=>{});
await assert.rejects(runtime.install(m,signal,()=>{},async()=>{throw Error("unavailable");}),/unavailable/);
const summary=await modelInventory("account-1",[m]);
assert.deepEqual(summary,{installed:1,approvedBytes:m.bytes,unused:[]});
const retired=await modelInventory("account-1",[]);
assert.equal(retired.unused.length,1);
const cleanup=(load:()=>Promise<typeof m[]>)=>removeRetiredModels("account-1",retired.unused,load,signal);
await assert.rejects(cleanup(async()=>{throw Error("offline");}),/offline/);
assert.equal(await cleanup(async()=>[m]),0,"Reapproved after preview");
const extra=retired.unused[0].replace("/tiny-test/","/later/");
blobs.set(extra,content);blobs.set("https://example.com/private",content);
assert.equal(await cleanup(async()=>[]),1);
assert.ok(blobs.has(extra)&&blobs.has("https://example.com/private"));

// A delayed browser Cache.put must not resurrect a model removed while install
// was still in progress. The mutex is shared across separate runtime instances.
const deferredBytes=new Map<string,Uint8Array>();
let enteredWrite:()=>void=()=>{},releaseWrite:()=>void=()=>{};
const writeStarted=new Promise<void>(resolve=>{enteredWrite=resolve;});
const writeGate=new Promise<void>(resolve=>{releaseWrite=resolve;});
const deferredCache={
 match:async(req:Request)=>deferredBytes.has(req.url)?new Response(new Blob([deferredBytes.get(req.url)!.buffer as ArrayBuffer])):undefined,
 put:async(req:Request,res:Response)=>{enteredWrite();await writeGate;deferredBytes.set(req.url,new Uint8Array(await res.arrayBuffer()));},
 delete:async(req:Request)=>deferredBytes.delete(req.url)
};
Object.defineProperty(globalThis,"caches",{value:{open:async()=>deferredCache},configurable:true});
const delayed=createBrowserModelRuntime("account-delayed",[m],fakeFetch);
const cancelled=new AbortController();
const pendingInstall=delayed.install(m,cancelled.signal,()=>{});
await writeStarted;
const pendingRemoval=createBrowserModelRuntime("account-delayed",[m],fakeFetch).remove(m);
cancelled.abort();releaseWrite();
await assert.rejects(pendingInstall,/cancelled/);
await pendingRemoval;
assert.equal((await delayed.inspect(m)).status,"absent","Late Cache.put cannot resurrect a removed model");
const beforeConcurrent=downloads;
await Promise.all([
 delayed.install(m,new AbortController().signal,()=>{}),
 createBrowserModelRuntime("account-delayed",[m],fakeFetch).install(m,new AbortController().signal,()=>{})
]);
assert.equal(downloads,beforeConcurrent+1,"Concurrent runtime instances must download only once");
assert.equal((await delayed.inspect(m)).status,"ready");
await delayed.remove(m);
assert.equal((await delayed.inspect(m)).status,"absent");
console.log("AI Engine policy, catalogue, verified cache and lifecycle tests passed");

}
main().catch(e=>{console.error(e);process.exitCode=1;});
