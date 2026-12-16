import {encryptVaultRecord,decryptVaultRecord,type VaultEnvelope,type Sealed} from "./crypto";
export type VaultSnapshot={version:1;owner:string;revision:number;envelope:VaultEnvelope;data:Sealed;pendingDocumentBackup?:Blob};
const STORE="vault";
function connect():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open("entamilnadu-desktop-vault",1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error("Close other desktop tabs"));r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();resolve(r.result);};});}
function ownerKey(owner:string){if(!owner||owner.length>128)throw new Error("Invalid account");return owner;}
function context(owner:string,revision:number){return JSON.stringify([ownerKey(owner),revision]);}
export async function readVault(owner:string):Promise<VaultSnapshot|null>{const id=ownerKey(owner),db=await connect();try{return await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readonly"),r=tx.objectStore(STORE).get(id);tx.oncomplete=()=>resolve(r.result??null);tx.onabort=tx.onerror=()=>reject(tx.error);});}finally{db.close();}}
async function write(next:VaultSnapshot,expected:number|null,isCurrent:()=>boolean=()=>true){
 const id=ownerKey(next.owner),db=await connect();
 try{
  await new Promise<void>((resolve,reject)=>{
   const tx=db.transaction(STORE,"readwrite"),store=tx.objectStore(STORE),r=store.get(id);
   let failure:Error|undefined;
   const guard=()=>{
    try{if(isCurrent())return true;}catch{}
    failure=new Error("Vault session changed before write");tx.abort();return false;
   };
   tx.oncomplete=()=>resolve();
   tx.onabort=tx.onerror=()=>reject(failure??tx.error??new Error("Save failed"));
   r.onsuccess=()=>{
    if(!guard())return;
    if((r.result?.revision??null)!==expected){failure=new Error("Vault changed in another tab");tx.abort();return;}
    try{
     const put=store.put(next,id);
     put.onsuccess=()=>{guard();};
    }catch(error){
     failure=error instanceof Error?error:new Error("Save failed");
     tx.abort();
    }
   };
  });
 }finally{db.close();}
}
export async function createVault(owner:string,envelope:VaultEnvelope,key:CryptoKey,value:unknown,isCurrent:()=>boolean=()=>true){const next:VaultSnapshot={version:1,owner:ownerKey(owner),revision:1,envelope,data:await encryptVaultRecord(key,context(owner,1),value)};await write(next,null,isCurrent);return next;}
export async function loadVault(owner:string,current:VaultSnapshot,key:CryptoKey){if(current.owner!==owner||current.version!==1||!Number.isSafeInteger(current.revision)||current.revision<1)throw new Error("Invalid vault snapshot");return decryptVaultRecord(key,context(owner,current.revision),current.data);}
export async function saveVault(owner:string,current:VaultSnapshot,key:CryptoKey,value:unknown,isCurrent:()=>boolean=()=>true){await loadVault(owner,current,key);const revision=current.revision+1;if(!Number.isSafeInteger(revision))throw new Error("Invalid revision");const next={...current,revision,data:await encryptVaultRecord(key,context(owner,revision),value)};await write(next,current.revision,isCurrent);return next;}

/** Replace wrapping credentials without changing the data key. Caller must authenticate first. */
export async function replaceVaultEnvelope(
 owner:string,
 current:VaultSnapshot,
 envelope:VaultEnvelope,
 key:CryptoKey,
 isCurrent:()=>boolean=()=>true
){
 const value=await loadVault(owner,current,key);
 if(!isCurrent())throw new Error("Vault session changed during password reset");
 const revision=current.revision+1;
 if(!Number.isSafeInteger(revision))throw new Error("Invalid revision");
 const next:VaultSnapshot={...current,envelope,revision,data:await encryptVaultRecord(key,context(owner,revision),value)};
 if(!isCurrent())throw new Error("Vault session changed during password reset");
 await write(next,current.revision,isCurrent);
 return next;
}
/** Restore only after explicit user confirmation and successful authenticated decryption. */
export async function restoreVault(owner:string,snapshot:VaultSnapshot,key:CryptoKey,expectedRevision:number|null,validate:(value:unknown)=>void,isCurrent:()=>boolean=()=>true,pendingDocumentBackup?:Blob){
 const value=await loadVault(owner,snapshot,key);
 validate(value);
 const revision=Math.max(snapshot.revision,expectedRevision??0)+1;
 if(!Number.isSafeInteger(revision)||pendingDocumentBackup&&revision===Number.MAX_SAFE_INTEGER)throw new Error("Invalid backup revision");
 const next:VaultSnapshot={version:1,owner:ownerKey(owner),revision,envelope:snapshot.envelope,data:await encryptVaultRecord(key,context(owner,revision),value),...(pendingDocumentBackup?{pendingDocumentBackup}:{})};
 await write(next,expectedRevision,isCurrent);
 return next;
}
/** Clear the encrypted recovery journal only after its documents have committed. */
export async function finishDocumentRestore(current:VaultSnapshot,key:CryptoKey,isCurrent:()=>boolean){
 if(!current.pendingDocumentBackup)throw Error("No pending document recovery");
 const value=await loadVault(current.owner,current,key);
 const revision=current.revision+1;
 if(!Number.isSafeInteger(revision))throw Error("Invalid backup revision");
 const next:VaultSnapshot={version:1,owner:current.owner,revision,envelope:current.envelope,
  data:await encryptVaultRecord(key,context(current.owner,revision),value)};
 await write(next,current.revision,isCurrent);
 return next;
}

/** Account-scoped encrypted document records are stored in a separate database.
 * Restoring a vault with a different data key would permanently orphan them.
 * Check without decrypting private documents; fail closed on blocked/unavailable storage.
 */
export async function hasAccountDocumentRecords(owner:string):Promise<boolean>{
 const id=ownerKey(owner);
 const name="entamilnadu-tamil-docs-account-v1:"+encodeURIComponent(id);
 return new Promise<boolean>((resolve,reject)=>{
  const request=indexedDB.open(name,1);
  let created=false;
  request.onupgradeneeded=()=>{created=true;request.result.createObjectStore("documents",{keyPath:"id"});};
  request.onblocked=()=>reject(new Error("Close other document tabs"));
  request.onerror=()=>reject(request.error??new Error("Document storage unavailable"));
  request.onsuccess=()=>{
   const db=request.result;db.onversionchange=()=>db.close();
   if(created){db.close();resolve(false);return;}
   try{
    if(!db.objectStoreNames.contains("documents"))throw new Error("Invalid document storage");
    const tx=db.transaction("documents","readonly");
    const count=tx.objectStore("documents").count();
    tx.oncomplete=()=>{db.close();resolve(count.result>0);};
    tx.onabort=tx.onerror=()=>{db.close();reject(tx.error??new Error("Document storage unavailable"));};
   }catch(error){db.close();reject(error);}
  };
 });
}
export type VaultStorageManagerLike={persisted?:()=>Promise<boolean>;persist?:()=>Promise<boolean>;estimate?:()=>Promise<{quota?:number;usage?:number}>};
export type VaultStorageStatus={persisted:boolean|null;quota:number|null;usage:number|null;available:number|null};
function storageManager(injected?:VaultStorageManagerLike):VaultStorageManagerLike|undefined{
 if(injected)return injected;
 try{return typeof navigator!=="undefined"?navigator.storage:undefined;}catch{return undefined;}
}
/** Read browser storage protection and capacity without touching encrypted records. */
export async function inspectVaultStorage(injected?:VaultStorageManagerLike):Promise<VaultStorageStatus>{
 const manager=storageManager(injected);
 if(!manager)return {persisted:null,quota:null,usage:null,available:null};
 let persisted:boolean|null=null,quota:number|null=null,usage:number|null=null;
 try{if(manager.persisted)persisted=await manager.persisted();}catch{}
 try{const estimate=manager.estimate?await manager.estimate():{};
  if(typeof estimate.quota==="number"&&Number.isFinite(estimate.quota)&&estimate.quota>=0)quota=Math.floor(estimate.quota);
  if(typeof estimate.usage==="number"&&Number.isFinite(estimate.usage)&&estimate.usage>=0)usage=Math.floor(estimate.usage);
 }catch{}
 return {persisted,quota,usage,available:quota!==null&&usage!==null?Math.max(0,quota-usage):null};
}
/** Must be called from an explicit user gesture; browsers may decline the request. */
export async function requestVaultPersistence(injected?:VaultStorageManagerLike):Promise<boolean>{
 const manager=storageManager(injected);
 if(!manager?.persist)return false;
 try{if(manager.persisted&&await manager.persisted())return true;}catch{}
 try{return await manager.persist();}catch{return false;}
}
