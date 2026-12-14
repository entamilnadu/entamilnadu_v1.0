import assert from "node:assert/strict";
import {createHash,webcrypto} from "node:crypto";
import {approvedModelSchema,readApprovedModels,allowedModelUrl} from "../lib/ai-engine/approved-catalogue";
import {decideRoute,executeInference} from "../lib/ai-engine/route-policy";
import {createBrowserModelRuntime} from "../lib/ai-engine/browser-model-runtime";
import {assessModel,verifyModelBytes} from "../lib/ai-engine/browser-capabilities";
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
const blobs=new Map<string,Uint8Array>();
const store={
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
await assert.rejects(runtime.readVerified({...m,label:"Unreviewed replacement"}),/approved/);
await assert.rejects(runtime.readVerified({...m,format:"wasm-abi-v1"}),/approved|WASM ABI/);
await assert.rejects(runtime.readVerified({...m,url:"https://huggingface.co/elsewhere/model/resolve/"+revision+"/weights.onnx"}),/approved/);
await assert.rejects(runtime.install({...m,label:"Unreviewed replacement"},new AbortController().signal,()=>{}),/approved/);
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
await assert.rejects(runtime.remove({...m,label:"Unreviewed replacement"}),/approved/);
await runtime.remove(m);
assert.equal((await runtime.inspect(m)).status,"absent");
console.log("AI Engine policy, catalogue, verified cache and lifecycle tests passed");

}
main().catch(e=>{console.error(e);process.exitCode=1;});
