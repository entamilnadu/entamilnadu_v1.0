import {createBrowserModelRuntime} from "./browser-model-runtime";
import {readApprovedModels,sameApprovedArtifact,type ApprovedModel} from "./approved-catalogue";
import type {InferenceAdapter} from "./route-policy";
export interface WasmOfflineSession extends InferenceAdapter<string>{close():void;isOpen():boolean}
export interface WasmOptions{
 workerFactory?:()=>Worker;
 bytesReader?:{readVerified(m:ApprovedModel):Promise<ArrayBuffer>};
 timeoutMs?:number;
}
const createWorker=()=>new Worker(new URL("./wasm-inference.worker.ts",import.meta.url),{type:"module"});
export async function prepareApprovedWasm(owner:string,manifest:ApprovedModel,approved:readonly ApprovedModel[],signal:AbortSignal,options:WasmOptions={}):Promise<WasmOfflineSession>{
 if(signal.aborted)throw Error("WASM preparation cancelled");
 const entries=readApprovedModels(approved);
 const entry=entries.find(m=>sameApprovedArtifact(m,manifest));
 if(!entry||!["wasm-abi-v1","onnx-byte-v1"].includes(entry.format)||entry.runtime!=="wasm")throw Error("Model not approved for WASM execution");
 const onnx=entry.format==="onnx-byte-v1";
 const bytes=await (options.bytesReader??createBrowserModelRuntime(owner,entries)).readVerified(entry);
 if(signal.aborted)throw Error("WASM preparation cancelled");
 const worker=options.workerFactory?.()??(onnx?new Worker("/onnx/decoder.worker.mjs",{type:"module"}):createWorker());
 let closed=false,serial=0;
 const pending=new Map<number,{resolve:(s:string)=>void;reject:(e:Error)=>void;timer:ReturnType<typeof setTimeout>;requestSignal?:AbortSignal;abort?:()=>void}>();
 function close(){
  if(closed)return;
  closed=true;worker.terminate();signal.removeEventListener("abort",close);
  for(const [id,p] of pending){clearTimeout(p.timer);p.requestSignal?.removeEventListener("abort",p.abort!);p.reject(Error("WASM session closed"));pending.delete(id);}
 }
 worker.addEventListener("error",close);
 worker.addEventListener("message",(event:MessageEvent<{id:number;ok:boolean;result?:string}>)=>{
  if(closed)return;
  const m=event.data;
  // A worker that returns an unsolicited or malformed message may be compromised;
  // close it rather than allowing stale results to be associated with other requests.
  if(!m||!Number.isSafeInteger(m.id)||typeof m.ok!=="boolean"||!pending.has(m.id)){
   close();return;
  }
  const p=pending.get(m.id)!;
  pending.delete(m.id);clearTimeout(p.timer);p.requestSignal?.removeEventListener("abort",p.abort!);
  if(m.ok&&typeof m.result==="string"&&m.result.length<=8192)p.resolve(m.result);
  else {p.reject(Error("WASM worker error"));close();}
 });
 signal.addEventListener("abort",close,{once:true});
 function ask(type:"init"|"run",value:ArrayBuffer|string,requestSignal?:AbortSignal):Promise<string>{
  if(closed||signal.aborted||requestSignal?.aborted)return Promise.reject(Error("WASM session closed"));
  const id=++serial;
  return new Promise((resolve,reject)=>{
   const abort=()=>{close();reject(Error("WASM request cancelled"));};
   const timer=setTimeout(()=>{close();reject(Error("WASM worker timed out"));},Math.max(10,Math.min(30000,options.timeoutMs??15000)));
   pending.set(id,{resolve,reject,timer,requestSignal,abort});
   requestSignal?.addEventListener("abort",abort,{once:true});
   try{
    if(type==="init")worker.postMessage({type,id,bytes:value},[value as ArrayBuffer]);
    else worker.postMessage({type,id,prompt:value});
   }catch(e){
    clearTimeout(timer);pending.delete(id);requestSignal?.removeEventListener("abort",abort);close();
    reject(e instanceof Error?e:Error("WASM worker request failed"));
   }
  });
 }
 try{if(await ask("init",bytes)!=="ready")throw Error("Invalid runtime handshake");}catch(e){close();throw e;}
 if(signal.aborted){close();throw Error("WASM preparation cancelled");}
 return {isOpen:()=>!closed,close,async run(text,requestSignal){
  const limit=onnx?512:2048;
  if(!text.trim()||new TextEncoder().encode(text).length>limit)throw Error("Prompt must be 1–"+limit+" UTF-8 bytes");
  if(pending.size)throw Error("Runner busy");
  const result=await ask("run",text,requestSignal);
  if(result.length>8192){close();throw Error("WASM response too large");}
  return result;
 }};
}
