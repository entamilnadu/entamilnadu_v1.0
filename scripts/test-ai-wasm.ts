import assert from "node:assert/strict";
import {createHash,webcrypto} from "node:crypto";
import {approvedModelSchema} from "../lib/ai-engine/approved-catalogue";
import {loadWasmTextRunner} from "../lib/ai-engine/wasm-abi";
import {prepareApprovedWasm} from "../lib/ai-engine/wasm-runtime";
import {executeInference,decideRoute} from "../lib/ai-engine/route-policy";
async function main(){
 if(!globalThis.crypto)Object.defineProperty(globalThis,"crypto",{value:webcrypto});
 // 370-byte C fixture compiled to wasm32 with no imports: ASCII uppercase text transform.
 // ABI integration test, NOT LLM quality evidence.
 const fixture="AGFzbQEAAAABEANgAX8Bf2ACf38Bf2AAAX8DBAMAAQIEBQFwAQEBBQQBAQIQBggBfwFBkKgECwcqBAZtZW1vcnkCAAVhbGxvYwAABWluZmVyAAENcmVzdWx0X2xlbmd0aAACCowCAxEAQQBBgIiAgAAgAEGAEEsbC+sBAQR/QQAhAgJAIABBgIiAgABHDQAgAUGAEEsNAAJAIAFFDQAgAUEBcSEDQQAhAgJAIAFBAUYNACABQf4fcSEEQQAhAgNAAkAgAkGAiICAAGoiAC0AACIFQZ9/akH/AXFBGUsNACAAIAVBYGo6AAALAkAgAkGBiICAAGoiAC0AACIFQZ9/akH/AXFBGUsNACAAIAVBYGo6AAALIAQgAkECaiICRw0ACwsgA0UNACACQYCIgIAAaiICLQAAIgBBn39qQf8BcUEZSw0AIAIgAEFgajoAAAtBACABNgKAqICAAEGAiICAACECCyACCwsAQQAoAoCogIAACw==";
 const bytes=Uint8Array.from(Buffer.from(fixture,"base64"));
 const buffer=bytes.buffer as ArrayBuffer;
 const sha256=createHash("sha256").update(bytes).digest("hex");
 const rev="b".repeat(40);
 const manifest=approvedModelSchema.parse({id:"fixture",revision:"r1",runtime:"wasm",format:"wasm-abi-v1",bytes:bytes.length,sha256,label:"WASM test",url:"https://huggingface.co/owner/model/resolve/"+rev+"/fixture.wasm"});
 const core=await loadWasmTextRunner(buffer);
 assert.equal(core.infer("tamil test"),"TAMIL TEST");
 assert.throws(()=>core.infer("x".repeat(2049)),/large/);
 await assert.rejects(loadWasmTextRunner(new Uint8Array([1,2,3]).buffer),/size/);
 assert.throws(()=>approvedModelSchema.parse({...manifest,runtime:"webgpu"}));
 assert.throws(()=>approvedModelSchema.parse({...manifest,url:manifest.url.replace(".wasm",".onnx")}));
 let workers=0,terminated=0;
 class FakeWorker{
  private handlers=new Map<string,Set<(event:any)=>void>>();
  private core:Awaited<ReturnType<typeof loadWasmTextRunner>>|null=null;
  addEventListener(event:string,handler:(event:any)=>void){if(!this.handlers.has(event))this.handlers.set(event,new Set());this.handlers.get(event)!.add(handler);}
  removeEventListener(event:string,handler:(event:any)=>void){this.handlers.get(event)?.delete(handler);}
  terminate(){terminated++;}
  postMessage(m:any){
   void (async()=>{
    try{
     if(m.type==="init")this.core=await loadWasmTextRunner(m.bytes);
     const result=m.type==="init"?"ready":this.core!.infer(m.prompt);
     for(const handler of this.handlers.get("message")??[])handler({data:{id:m.id,ok:true,result}});
    }catch{for(const handler of this.handlers.get("message")??[])handler({data:{id:m.id,ok:false}});}
   })();
  }
 }
 const options={workerFactory:()=>{workers++;return new FakeWorker() as unknown as Worker;},bytesReader:{readVerified:async()=>buffer}};
 const abort=new AbortController();
 await assert.rejects(prepareApprovedWasm("account",manifest,[],abort.signal,options),/not approved/);
 assert.equal(workers,0);
 await assert.rejects(prepareApprovedWasm("account",{...manifest,format:"artifact"},[manifest],abort.signal,options),/not approved/);
 await assert.rejects(prepareApprovedWasm("account",{...manifest,label:"Replaced executable"},[manifest],abort.signal,options),/not approved/);
 await assert.rejects(prepareApprovedWasm("account",{...manifest,url:manifest.url.replace("owner/model","another/model")},[manifest],abort.signal,options),/not approved/);
 assert.equal(workers,0);
 const session=await prepareApprovedWasm("account",manifest,[manifest],abort.signal,options);
 assert.equal(session.isOpen(),true);
 let leaked=0;
 const route={mode:"AUTO" as const,sensitivity:"private" as const,offlineReady:true,sharedApproved:false,cloudApproved:false,consentNetwork:false};
 assert.equal(decideRoute(route).mode,"Offline");
 assert.equal(await executeInference(route,"tamil",new AbortController().signal,{Offline:session,Cloud:{run:async()=>{leaked++;return "leak";}}}),"TAMIL");
 assert.equal(leaked,0);
 await assert.rejects(session.run("x".repeat(2049),new AbortController().signal),/2048/);
 abort.abort();assert.equal(session.isOpen(),false);assert.equal(terminated,1);
 await assert.rejects(session.run("hi",new AbortController().signal),/closed/);
 const cancelled=new AbortController();cancelled.abort();
 await assert.rejects(prepareApprovedWasm("account",manifest,[manifest],cancelled.signal,options),/cancelled/);
 class SilentWorker extends FakeWorker{postMessage(_m:any){}}
 const before=terminated;
 await assert.rejects(prepareApprovedWasm("account",manifest,[manifest],new AbortController().signal,{...options,workerFactory:()=>new SilentWorker() as unknown as Worker,timeoutMs:20}),/timed out|closed/);
 assert.equal(terminated,before+1);
 // A cancellation after worker initialization must not produce a runnable session.
 const stopDuringInit=new AbortController();
 let sawInit:()=>void=()=>{},releaseInit:()=>void=()=>{};
 const started=new Promise<void>(resolve=>{sawInit=resolve;});
 const gate=new Promise<void>(resolve=>{releaseInit=resolve;});
 class DelayedWorker extends FakeWorker{
  postMessage(m:any){if(m.type==="init"){sawInit();void gate.then(()=>super.postMessage(m));}else super.postMessage(m);}
 }
 const late=prepareApprovedWasm("account",manifest,[manifest],stopDuringInit.signal,{...options,workerFactory:()=>new DelayedWorker() as unknown as Worker});
 await started;stopDuringInit.abort();releaseInit();
 await assert.rejects(late,/closed|cancelled/);
 // A malformed/unsolicited reply must close the worker and reject the pending request.
 let injectedWorker:FakeWorker|null=null;
 class ProtocolWorker extends FakeWorker{
  private listeners=new Set<(event:any)=>void>();
  addEventListener(event:string,handler:(event:any)=>void){
   super.addEventListener(event,handler);
   if(event==="message")this.listeners.add(handler);
  }
  sendMalformed(){for(const handler of this.listeners)handler({data:{id:99999,ok:true,result:"forged"}});}
 }
 const protocol=await prepareApprovedWasm("account",manifest,[manifest],new AbortController().signal,{
  ...options,workerFactory:()=>{injectedWorker=new ProtocolWorker();return injectedWorker as unknown as Worker;}
 });
 assert.equal(protocol.isOpen(),true);
 (injectedWorker as ProtocolWorker|null)?.sendMalformed();
 assert.equal(protocol.isOpen(),false);
 await assert.rejects(protocol.run("private",new AbortController().signal),/closed/);
 // Worker failures must never be presented as successful inference output.
 class FailedRunWorker extends FakeWorker{
  postMessage(m:any){
   if(m.type==="run")this.fail(m.id);
   else super.postMessage(m);
  }
  private fail(_id:number){/* The runner times out and revokes this worker. */}
 }
 const failed=await prepareApprovedWasm("account",manifest,[manifest],new AbortController().signal,{
  ...options,workerFactory:()=>new FailedRunWorker() as unknown as Worker,timeoutMs:20
 });
 await assert.rejects(failed.run("private",new AbortController().signal),/timed out|closed/);
 assert.equal(failed.isOpen(),false);
 console.log("WASM ABI, worker lifecycle, routing isolation and timeout checks passed");
}
main().catch(error=>{console.error(error);process.exitCode=1;});
