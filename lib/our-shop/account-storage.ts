import {unlockShop,encryptShopRecord,decryptShopRecord,type ShopEnvelope,type Sealed} from "./crypto";
export type StoredShop={version:1;revision:number;envelope:ShopEnvelope;data:Sealed};
export class ShopRevisionConflict extends Error {
 constructor(){super("Shop changed in another tab; reopen before saving");}
}
const DB="entamilnadu-our-shop-account-v1",STORE="vault";
export function accountShopStorage(owner:string){
 if(!owner||owner.length>128)throw new Error("Invalid account");
 const ID=owner;
 const context=(revision:number)=>JSON.stringify(["account-shop",owner,revision]);
function connect():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE);};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error("Close other shop tabs"));r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();resolve(r.result);};});}
async function readShop():Promise<StoredShop|null>{const db=await connect();try{return await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readonly");const r=tx.objectStore(STORE).get(ID);tx.oncomplete=()=>resolve(r.result??null);tx.onabort=tx.onerror=()=>reject(tx.error);});}finally{db.close();}}
async function write(next:StoredShop,expected:number|null,active:()=>boolean){if(!active())throw Error("Shop session locked");const db=await connect();try{if(!active())throw Error("Shop session locked");await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");const store=tx.objectStore(STORE);const r=store.get(ID);let conflict=false,revoked=false;r.onsuccess=()=>{if(!active()){revoked=true;tx.abort();return;}if((r.result?.revision??null)!==expected){conflict=true;tx.abort();return;}const put=store.put(next,ID);put.onsuccess=()=>{if(!active()){revoked=true;tx.abort();}};};tx.oncomplete=()=>{if(active())resolve();else reject(Error("Shop session locked"));};tx.onabort=tx.onerror=()=>reject(revoked?Error("Shop session locked"):conflict?new ShopRevisionConflict():tx.error??new Error("Save failed"));});}finally{db.close();}}
async function createShop(envelope:ShopEnvelope,key:CryptoKey,value:unknown,active:()=>boolean=()=>true){const next:StoredShop={version:1,revision:1,envelope,data:await encryptShopRecord(key,context(1),value)};await write(next,null,active);return next;}
async function saveShop(current:StoredShop,key:CryptoKey,value:unknown,active:()=>boolean=()=>true){const revision=current.revision+1;if(!Number.isSafeInteger(revision))throw new Error("Invalid revision");await loadShop(current,key);const next:StoredShop={...current,revision,data:await encryptShopRecord(key,context(revision),value)};await write(next,current.revision,active);return next;}
async function loadShop(current:StoredShop,key:CryptoKey){if(current.version!==1||!Number.isSafeInteger(current.revision)||current.revision<1)throw new Error("Unsupported shop format");return decryptShopRecord(key,context(current.revision),current.data);}
async function replaceEnvelope(current:StoredShop,envelope:ShopEnvelope,key:CryptoKey,active:()=>boolean=()=>true){const value=await loadShop(current,key);return saveShop({...current,envelope},key,value,active);}
async function requestShopPersistence(){try{return await navigator.storage.persisted()||await navigator.storage.persist();}catch{return false;}}

/** Restore only after successful decryption and explicit replacement confirmation by caller. */
async function restoreShop(snapshot:StoredShop,key:CryptoKey,expectedRevision:number|null,validate:(value:unknown)=>void,active:()=>boolean=()=>true){
 const value=await loadShop(snapshot,key);
 validate(value);
 const revision=Math.max(snapshot.revision,expectedRevision??0)+1;
 if(!Number.isSafeInteger(revision))throw new Error("Invalid backup revision");
 const next:StoredShop={version:1,revision,envelope:snapshot.envelope,data:await encryptShopRecord(key,context(revision),value)};
 await write(next,expectedRevision,active);
 return next;
}

 async function inspectBackup(file:Blob,password:string){
 if(file.size>20*1024*1024)throw new Error("Backup too large");
 const backup=JSON.parse(await file.text());
 if(backup?.format!=="account-shop-v1"||backup.owner!==owner||!backup.snapshot||typeof backup.snapshot!=="object")throw new Error("Wrong backup account");
 const snapshot=backup.snapshot as StoredShop;
 const key=await unlockShop(snapshot.envelope,password);
 const value=await loadShop(snapshot,key);
 return {snapshot,key,value};
 }
 function exportBackup(snapshot:StoredShop){if(snapshot.version!==1||!Number.isSafeInteger(snapshot.revision)||snapshot.revision<1)throw new Error("Invalid backup");const blob=new Blob([JSON.stringify({format:"account-shop-v1",owner,snapshot})],{type:"application/json"});if(blob.size>20*1024*1024)throw new Error("Backup too large");return blob;}
 return {inspectBackup,exportBackup,readShop,createShop,saveShop,loadShop,replaceEnvelope,requestShopPersistence,restoreShop};
}
