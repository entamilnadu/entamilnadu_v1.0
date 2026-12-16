import {accountDocumentStorage} from "../tamil-docs/account-storage";
import {exportVaultBackup,inspectVaultBackup} from "./backup";
import {buildCompleteBackup,inspectCompleteBackup,extractDocumentBackup} from "./complete-backup";
import {exportEncryptedAccountDocuments,inspectEncryptedAccountDocuments,importEncryptedAccountDocuments} from "../tamil-docs/account-backup";
import {unlockVault,createVaultKeys,changeVaultPassword} from "./crypto";
import {createVault,restoreVault,finishDocumentRestore,replaceVaultEnvelope,readVault,loadVault,saveVault,hasAccountDocumentRecords,type VaultSnapshot} from "./storage";

/** One instance per mounted, verified account. Never persist the key. */
export class VaultSession {
 private epoch=0;
 private key:CryptoKey|null=null;
 private snapshot:VaultSnapshot|null=null;
 private busy=false;
 private deadline=0;
 private listeners=new Set<()=>void>();
 subscribeLock(listener:()=>void){this.listeners.add(listener);return ()=>{this.listeners.delete(listener);};}
 /** Never expose an unlocked data key without checking idle expiry. Caller must discard it on lock. */
 get documentKey():CryptoKey|null{return this.unlocked?this.key:null;}
 constructor(private readonly owner:string,private readonly idleMs=300000){}
 get ownerId(){return this.owner;}
 /** Invalidate a previously captured data key when the vault locks. */
 get accessEpoch(){return this.unlocked?this.epoch:null;}
 isCurrentEpoch(epoch:number){return epoch===this.epoch&&this.unlocked;}
 lock(){this.epoch++;this.key=null;this.snapshot=null;this.deadline=0;for(const listener of this.listeners)listener();}
 get unlocked(){if(this.key&&Date.now()>=this.deadline)this.lock();return this.key!==null;}
 touch(){if(this.unlocked)this.deadline=Date.now()+this.idleMs;}
 async prepareInitialization(password:string,value:unknown){
  this.lock();
  const epoch=this.epoch;
  const {key,envelope,recoveryKey}=await createVaultKeys(password);
  if(epoch!==this.epoch)throw new Error("Session locked");
  if(await hasAccountDocumentRecords(this.owner))throw new Error("Initialization blocked: encrypted account documents exist");
  if(epoch!==this.epoch)throw new Error("Session locked");
  let used=false;
  // Caller displays recovery material before requesting the one-shot commit.
  return {recoveryKey,commit:async(acknowledged:boolean)=>{
   if(!acknowledged||used||epoch!==this.epoch)throw new Error("Initialization cancelled or recovery key not acknowledged");
   used=true;
   if(await hasAccountDocumentRecords(this.owner))throw new Error("Initialization blocked: encrypted account documents exist");
   if(epoch!==this.epoch)throw new Error("Session locked");
   const snapshot=await createVault(this.owner,envelope,key,value,()=>epoch===this.epoch);
   if(epoch!==this.epoch)throw new Error("Vault created but session locked; unlock with password");
   return snapshot.revision;
  }};
 }
 async unlock(password:string):Promise<unknown>{
  this.lock();
  const epoch=this.epoch;
  let snapshot=await readVault(this.owner);
  if(!snapshot)throw new Error("Vault not initialized");
  const key=await unlockVault(snapshot.envelope,password);
  const value=await loadVault(this.owner,snapshot,key);
  if(epoch!==this.epoch)throw new Error("Session locked");
  if(snapshot.pendingDocumentBackup){
   try{snapshot=await this.resumeDocumentRestore(snapshot,key,epoch);}
   catch{throw Error("Encrypted document recovery is pending. Free browser storage, then unlock again.");}
  }
  if(epoch!==this.epoch)throw Error("Session locked");
  this.key=key;this.snapshot=snapshot;this.deadline=Date.now()+this.idleMs;
  return value;
 }
 async exportBackup(){
  if(!this.unlocked||!this.snapshot)throw new Error("Vault locked");
  const epoch=this.epoch,snapshot=this.snapshot;
  // A second tab can save a newer revision: never silently export an obsolete backup.
  const current=await readVault(this.owner);
  if(!this.isCurrentEpoch(epoch))throw new Error("Session locked during backup");
  if(!current||current.revision!==snapshot.revision)throw new Error("Vault changed in another tab; reopen before exporting");
  this.touch();
  return exportVaultBackup(snapshot);
 }
 /** Single-file account recovery package containing the vault and separately encrypted Tamil Documents. */
 async exportCompleteBackup(){
  if(!this.unlocked||!this.snapshot)throw Error("Vault locked");
  const epoch=this.epoch,revision=this.snapshot.revision;
  const vault=await this.exportBackup();
  if(!this.isCurrentEpoch(epoch))throw Error("Session locked during recovery export");
  const documents=await this.exportDocumentBackup();
  if(!this.isCurrentEpoch(epoch))throw Error("Session locked during recovery export");
  const latest=await readVault(this.owner);
  if(!this.isCurrentEpoch(epoch)||!latest||latest.revision!==revision)
   throw Error("Vault changed during recovery export; reopen and retry");
  const bundle=await buildCompleteBackup(this.owner,vault,documents);
  if(!this.isCurrentEpoch(epoch))throw Error("Session locked during recovery export");
  return bundle;
 }
 async exportDocumentBackup(){
  if(!this.unlocked||!this.key)throw Error("Vault locked");
  const epoch=this.epoch,key=this.key;
  const archive=await exportEncryptedAccountDocuments(this.owner,key,()=>this.isCurrentEpoch(epoch));
  if(!this.isCurrentEpoch(epoch))throw Error("Session locked during document export");
  this.touch();
  return archive;
 }
 async prepareDocumentImport(file:Blob){
  if(!this.unlocked||!this.key)throw Error("Vault locked");
  const epoch=this.epoch,key=this.key;
  const archive=await extractDocumentBackup(this.owner,file);
  if(!this.isCurrentEpoch(epoch))throw Error("Session locked during document inspection");
  const docs=await inspectEncryptedAccountDocuments(this.owner,key,()=>this.isCurrentEpoch(epoch),archive);
  if(!this.isCurrentEpoch(epoch))throw Error("Session locked during document inspection");
  let used=false;
  const existing=await accountDocumentStorage(this.owner,key,()=>this.isCurrentEpoch(epoch)).existingIds(docs.map(d=>d.id));
  if(!this.isCurrentEpoch(epoch))throw Error("Session locked during document inspection");
  const entries=docs.map(({id,title,revision})=>({id,title,revision,conflict:existing.has(id)}));
  return {count:docs.length,entries,commit:async(confirmed:boolean,selection?:{ids:string[];copyConflicts:boolean})=>{
   if(confirmed!==true||used||!this.isCurrentEpoch(epoch))throw Error("Document import cancelled or vault locked");
   let chosen=docs;
   if(selection!==undefined){
    const {ids,copyConflicts}=selection;
    if(!Array.isArray(ids)||!ids.length||ids.length>docs.length||typeof copyConflicts!=="boolean")throw Error("Invalid selection");
    const wanted=new Set(ids);
    chosen=docs.filter(d=>wanted.has(d.id));
    if(chosen.length!==ids.length)throw Error("Unknown or duplicate document");
    chosen=chosen.map(doc=>{
     if(!existing.has(doc.id))return doc;
     if(!copyConflicts)throw Error("Conflict requires copy consent");
     return {...doc,id:crypto.randomUUID(),revision:0,updated:Date.now()};
    });
   }
   used=true;
   const imported=await importEncryptedAccountDocuments(this.owner,key,()=>this.isCurrentEpoch(epoch),chosen);
   if(!this.isCurrentEpoch(epoch))throw Error("Session locked during document import");
   this.touch();
   return imported;
  }};
 }
 private async resumeDocumentRestore(snapshot:VaultSnapshot,key:CryptoKey,epoch:number){
  const active=()=>epoch===this.epoch;
  const archive=snapshot.pendingDocumentBackup;
  if(!archive||!active())throw Error("Document recovery is inactive");
  const documents=await inspectEncryptedAccountDocuments(this.owner,key,active,archive);
  const storage=accountDocumentStorage(this.owner,key,active);
  const existing=await storage.listDocuments();
  const expected=new Map(documents.map(doc=>[doc.id,doc]));
  // A crash after the document commit leaves identical rows. A conflicting row is never replaced.
  for(const row of existing){
   const doc=expected.get(row.id);
   if(!doc||row.title!==doc.title||row.text!==doc.text||row.revision!==doc.revision||row.updated!==doc.updated)
    throw Error("Existing documents conflict with pending recovery");
   expected.delete(row.id);
  }
  if(expected.size)await storage.importDocuments([...expected.values()]);
  if(!active())throw Error("Session locked during recovery");
  return finishDocumentRestore(snapshot,key,active);
 }
 /** Inspect both encrypted components before any write. Existing documents cannot be overwritten. */
 async prepareCompleteRestore(file:Blob,password:string,validate:(value:unknown)=>void){
  this.lock();
  const epoch=this.epoch;
  const current=await readVault(this.owner);
  if(current?.pendingDocumentBackup)throw Error("Unlock to finish pending document recovery before replacing the vault");
  const inspected=await inspectCompleteBackup(this.owner,file,password);
  validate(inspected.value);
  if(epoch!==this.epoch)throw Error("Session locked");
  if(await hasAccountDocumentRecords(this.owner))throw Error("Restore blocked: encrypted documents exist");
  if(epoch!==this.epoch)throw Error("Session locked");
  let used=false;
  return {count:inspected.documents.length,replacesExisting:!!current,commit:async(confirmed:boolean)=>{
   if(!confirmed||used||epoch!==this.epoch)throw Error("Restore cancelled");
   used=true;
   if(await hasAccountDocumentRecords(this.owner))throw Error("Restore blocked: encrypted documents exist");
   if(epoch!==this.epoch)throw Error("Session locked");
   const staged=await restoreVault(this.owner,inspected.snapshot,inspected.key,current?.revision??null,validate,
    ()=>epoch===this.epoch,inspected.documents.length?inspected.documentArchive:undefined);
   if(staged.pendingDocumentBackup){
    try{await this.resumeDocumentRestore(staged,inspected.key,epoch);}
    catch{throw Error("Encrypted document recovery is pending. Free browser storage, then unlock again.");}
   }
   return inspected.documents.length;
  }};
 }
 async prepareRestore(file:Blob,password:string,validate:(value:unknown)=>void){
  this.lock();
  const epoch=this.epoch;
  const current=await readVault(this.owner);
  if(current?.pendingDocumentBackup)throw Error("Unlock to finish pending document recovery before replacing the vault");
  const inspected=await inspectVaultBackup(this.owner,file,password);
  validate(inspected.value);
  if(epoch!==this.epoch)throw new Error("Session locked");
  let used=false;
  if(await hasAccountDocumentRecords(this.owner))throw new Error("Restore blocked: separately encrypted account documents exist");
  if(epoch!==this.epoch)throw new Error("Session locked");
  return {revision:inspected.snapshot.revision,replacesExisting:!!current,commit:async(confirmed:boolean)=>{
   if(!confirmed||used||epoch!==this.epoch)throw new Error("Restore cancelled");
   used=true;
   if(await hasAccountDocumentRecords(this.owner))throw new Error("Restore blocked: separately encrypted account documents exist");
   if(epoch!==this.epoch)throw new Error("Session locked");
   await restoreVault(this.owner,inspected.snapshot,inspected.key,current?.revision??null,validate,()=>epoch===this.epoch);
   if(epoch!==this.epoch)throw new Error("Session locked during restore");
  }};
 }
 async resetPassword(secret:string,newPassword:string,recover=false){
  this.lock();
  const epoch=this.epoch;
  const snapshot=await readVault(this.owner);
  if(!snapshot)throw new Error("Vault not initialized");
  const envelope=await changeVaultPassword(snapshot.envelope,secret,newPassword,recover);
  const key=await unlockVault(envelope,newPassword);
  if(epoch!==this.epoch)throw new Error("Session locked");
  const next=await replaceVaultEnvelope(this.owner,snapshot,envelope,key,()=>epoch===this.epoch);
  if(epoch!==this.epoch)throw new Error("Session locked during password reset");
  this.snapshot=next;
  if(epoch!==this.epoch)throw new Error("Session locked during password reset");
 }
 async save(value:unknown){
  if(!this.unlocked||!this.key||!this.snapshot)throw new Error("Vault locked");
  if(this.busy)throw new Error("Save already in progress");
  const epoch=this.epoch,key=this.key,snapshot=this.snapshot;
  this.busy=true;
  try{
   const next=await saveVault(this.owner,snapshot,key,value,()=>this.isCurrentEpoch(epoch));
   if(epoch!==this.epoch||!this.unlocked)throw new Error("Session locked during save");
   this.snapshot=next;this.touch();
  }catch(error){if(epoch===this.epoch)this.lock();throw error;}
  finally{this.busy=false;}
 }
}
/** Broadcast only a lock event, never keys, passwords, documents or account content.
 * A different tab of the same account must release its local decrypted session.
 * This is cooperation between same-origin tabs, not defense against malicious scripts.
 */
export type VaultLockChannel=Pick<BroadcastChannel,"postMessage"|"addEventListener"|"removeEventListener"|"close">;
const vaultLockChannelName=(owner:string)=>"entamilnadu-desktop-vault-lock-v1:"+encodeURIComponent(owner);
const vaultLockStorageKey=(owner:string)=>"entamilnadu-desktop-vault-lock-v1:"+encodeURIComponent(owner);
export function bindVaultCrossTabLock(
 session:VaultSession,
 factory:(name:string)=>VaultLockChannel|null=(name)=>typeof BroadcastChannel==="undefined"?null:new BroadcastChannel(name)
){
 const name=vaultLockChannelName(session.ownerId);
 let channel:VaultLockChannel|null=null;
 try{channel=factory(name);}catch{}
 if(channel){
  const link=channel;
  let suppressed=false,disposed=false;
  const onMessage=(event:MessageEvent)=>{
   if(disposed||!event.data||typeof event.data!=="object"||event.data.type!=="lock")return;
   suppressed=true;
   try{session.lock();}finally{suppressed=false;}
  };
  link.addEventListener("message",onMessage);
  const unsubscribe=session.subscribeLock(()=>{
   if(!disposed&&!suppressed)try{link.postMessage({type:"lock"});}catch{}
  });
  return ()=>{
   disposed=true;unsubscribe();link.removeEventListener("message",onMessage);link.close();
  };
 }
 // Best-effort fallback for browsers without BroadcastChannel. Storage events are
 // delivered only to other tabs; the owner-scoped payload contains no account data.
 let storage:Storage;
 try{storage=window.localStorage;}catch{return ()=>{};}
 let disposed=false,suppressed=false,sequence=0;
 const onStorage=(event:StorageEvent)=>{
  if(disposed||event.key!==vaultLockStorageKey(session.ownerId)||!event.newValue)return;
  try{
   const message:unknown=JSON.parse(event.newValue);
   if(!message||typeof message!=="object"||(message as {type?:unknown}).type!=="lock")return;
  }catch{return;}
  suppressed=true;
  try{session.lock();}finally{suppressed=false;}
 };
 try{window.addEventListener("storage",onStorage);}catch{return ()=>{};}
 const unsubscribe=session.subscribeLock(()=>{
  if(disposed||suppressed)return;
  try{storage.setItem(vaultLockStorageKey(session.ownerId),JSON.stringify({type:"lock",nonce:Date.now().toString(36)+":"+(++sequence)}));}catch{}
 });
 return ()=>{
  disposed=true;unsubscribe();
  try{window.removeEventListener("storage",onStorage);}catch{}
 };
}
/** Attach only in a mounted account shell. onLock must clear all decrypted UI state. */
export function bindVaultLock(session:VaultSession,onLock:()=>void){
 const unsubscribe=session.subscribeLock(onLock);
 const unbindCrossTab=bindVaultCrossTabLock(session);
 const lock=()=>session.lock();
 const visibility=()=>{if(document.visibilityState!=="visible")lock();};
 const activity=()=>session.touch();
 const pageShow=(event:PageTransitionEvent)=>{if(event.persisted)lock();};
 // A vault must never remain unlocked in a tab that was already hidden when bound.
 visibility();
 const timer=window.setInterval(()=>{void session.unlocked;},250);
 document.addEventListener("visibilitychange",visibility);
 window.addEventListener("pagehide",lock);
 window.addEventListener("pageshow",pageShow);
 document.addEventListener("freeze",lock);
 window.addEventListener("pointerdown",activity);
 window.addEventListener("keydown",activity);
 return ()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",visibility);window.removeEventListener("pagehide",lock);window.removeEventListener("pageshow",pageShow);document.removeEventListener("freeze",lock);window.removeEventListener("pointerdown",activity);window.removeEventListener("keydown",activity);session.lock();unbindCrossTab();unsubscribe();};
}
