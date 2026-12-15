import {readApprovedModels,sameApprovedArtifact,type ApprovedModel} from "./approved-catalogue";
import {validManifest,verifyModelBytes} from "./browser-capabilities";
import type {BrowserModelRuntime,ModelManifest,ModelState} from "./model-manager";

/** One writer per account, including cleanup. Fall back to tab-local serialization. */
const cacheOperations=new Map<string,Promise<void>>();
async function withCacheLock<T>(key:string,work:()=>Promise<T>):Promise<T>{
 if(typeof navigator!=="undefined"&&navigator.locks)return navigator.locks.request(key,work);
 const previous=cacheOperations.get(key)??Promise.resolve();
 let unlock:()=>void=()=>{};
 const gate=new Promise<void>(resolve=>{unlock=resolve;});
 const tail=previous.then(()=>gate,()=>gate);
 cacheOperations.set(key,tail);
 await previous.catch(()=>{});
 try{return await work();}
 finally{unlock();if(cacheOperations.get(key)===tail)cacheOperations.delete(key);}
}

const prefix="https://entamilnadu.local/__model_cache__/";
function namespace(owner:string){
 if(!owner||owner.length>128)throw Error("Invalid account");
 return "entamilnadu-approved-models-v1:"+encodeURIComponent(owner);
}
const request=(m:ModelManifest)=>new Request(prefix+encodeURIComponent(m.id)+"/"+encodeURIComponent(m.revision)+"/"+m.sha256.toLowerCase());

/** Enumerate keys only. Never read or execute orphaned bytes to determine eligibility. */
export async function modelInventory(owner:string,approved:readonly ApprovedModel[]){
 const name=namespace(owner);
 const keep=new Map(readApprovedModels(approved).filter(m=>m.format!=="gguf").map(m=>[request(m).url,m.bytes]));
 const cache=await caches.open(name);
 const unused:string[]=[];
 let approvedBytes=0,installed=0;
 for(const entry of await cache.keys()){
  if(!entry.url.startsWith(prefix)||!/^[-\w.]{1,128}\/[-\w.]{1,128}\/[a-f0-9]{64}$/.test(entry.url.slice(prefix.length)))continue;
  const size=keep.get(entry.url);
  if(size===undefined)unused.push(entry.url);
  else{approvedBytes+=size;installed++;}
 }
 return {unused,installed,approvedBytes};
}

export async function removeRetiredModels(owner:string,shown:readonly string[],refresh:()=>Promise<ApprovedModel[]>,signal:AbortSignal){
 const selected=new Set(shown);
 const name=namespace(owner);
 return withCacheLock(name,async()=>{
  signal.throwIfAborted();
  const current=await refresh();
  const inventory=await modelInventory(owner,current);
  const cache=await caches.open(name);
  let removed=0;
  for(const url of inventory.unused){
   signal.throwIfAborted();
   if(selected.has(url)&&await cache.delete(new Request(url)))removed++;
  }
  return removed;
 });
}

/** No model payload leaves the browser. The cache contains ONLY authenticated public model bytes.
 * Cache namespaces are account-scoped so installation metadata does not leak across Desktop logins.
 */
export function createBrowserModelRuntime(owner:string,approved:readonly ApprovedModel[],fetcher:typeof fetch=fetch):BrowserModelRuntime{
 if(!owner||owner.length>128)throw Error("Invalid account");
 const entries=readApprovedModels(approved);
 const authorised=(m:ModelManifest)=>{
  // Never allow a previous catalogue entry with an identical id and checksum to
  // impersonate a newly approved executable, source or execution format.
  const parsed=readApprovedModels([m]);
  const e=entries.find(x=>sameApprovedArtifact(x,parsed[0]));
  if(!e||!validManifest(m))throw Error("Model not centrally approved");
  return e;
 };
 const cacheName=namespace(owner);
 // Earlier cache entries were keyed without format/source. Reverification before use
 // remains mandatory, and disallowed manifests must never access even public bytes.
 const storage=async()=>{if(typeof caches==="undefined")throw Error("Browser model storage unavailable");return caches.open(cacheName);};
 const absent=(m:ModelManifest):ModelState=>({status:"absent",receivedBytes:0,totalBytes:m.bytes});
 async function inspectUnlocked(m:ModelManifest):Promise<ModelState>{
  authorised(m);
  const cache=await storage(),req=request(m),saved=await cache.match(req);
  if(!saved)return absent(m);
  try{
   const bytes=await saved.arrayBuffer();
   if(await verifyModelBytes(m,bytes))return {status:"ready",receivedBytes:m.bytes,totalBytes:m.bytes};
  }catch{}
  await cache.delete(req);return absent(m);
 }
 const inspect=(m:ModelManifest)=>withCacheLock(cacheName,()=>inspectUnlocked(m));
 async function install(m:ModelManifest,signal:AbortSignal,onProgress:(state:ModelState)=>void,revalidate?:()=>Promise<void>){
  const entry=authorised(m);
  return withCacheLock(cacheName,async()=>{
  if(signal.aborted)throw Error("Model installation cancelled");
  if((await inspectUnlocked(m)).status==="ready"){
   await revalidate?.();
   signal.throwIfAborted();
   onProgress({status:"ready",receivedBytes:m.bytes,totalBytes:m.bytes});return;
  }
  // Redirects are forbidden: an approved immutable origin may not silently redirect to an unreviewed mirror.
  const response=await fetcher(entry.url,{method:"GET",mode:"cors",credentials:"omit",redirect:"error",cache:"no-store",referrerPolicy:"no-referrer",signal});
  if(!response.ok||response.type==="opaque"||!response.body)throw Error("Approved model source unavailable");
  const contentLength=response.headers.get("content-length");
  if(contentLength!==null&&Number(contentLength)!==m.bytes)throw Error("Unexpected model size");
  const reader=response.body.getReader();
  const chunks:Uint8Array[]=[];
  let received=0;
  try{
   for(;;){
    if(signal.aborted)throw Error("Model installation cancelled");
    const next=await reader.read();
    if(next.done)break;
    received+=next.value.byteLength;
    if(received>m.bytes)throw Error("Model exceeds approved size");
    chunks.push(next.value);
    onProgress({status:"downloading",receivedBytes:received,totalBytes:m.bytes});
   }
  }catch(error){
   try{await reader.cancel();}catch{}
   throw error;
  }finally{reader.releaseLock();}
  if(signal.aborted||received!==m.bytes)throw Error("Incomplete model download");
  const bytes=new Uint8Array(received);let offset=0;
  for(const part of chunks){bytes.set(part,offset);offset+=part.byteLength;}
  onProgress({status:"verifying",receivedBytes:received,totalBytes:m.bytes});
  if(!(await verifyModelBytes(m,bytes.buffer)))throw Error("Model integrity check failed");
  if(signal.aborted)throw Error("Model installation cancelled");
  const out=await storage();
  if(signal.aborted)throw Error("Model installation cancelled");
  await out.put(request(m),new Response(new Blob([bytes]),{headers:{"Content-Type":"application/octet-stream"}}));
  try{
   if(signal.aborted)throw Error("Model installation cancelled");
   await revalidate?.();
   if(signal.aborted)throw Error("Model installation cancelled");
  }catch(error){
   await out.delete(request(m));
   throw error;
  }
  // The caller can revoke the operation during asynchronous cache persistence.
  onProgress({status:"ready",receivedBytes:m.bytes,totalBytes:m.bytes});
  });
 }
 async function readVerified(m:ModelManifest):Promise<ArrayBuffer>{
  authorised(m);
  const cache=await storage(),req=request(m);
  const saved=await cache.match(req);
  if(!saved)throw Error("Approved model not installed");
  const bytes=await saved.arrayBuffer();
  if(!(await verifyModelBytes(m,bytes))){
   await cache.delete(req);
   throw Error("Stored model failed integrity verification");
  }
  return bytes;
 }
 async function remove(m:ModelManifest){
  authorised(m);
  await withCacheLock(cacheName,async()=>{await(await storage()).delete(request(m));});
 }
 return {inspect,install,remove,readVerified:m=>withCacheLock(cacheName,()=>readVerified(m))};
}
