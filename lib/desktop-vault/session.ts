import {exportVaultBackup,inspectVaultBackup} from "./backup";
import {exportEncryptedAccountDocuments,inspectEncryptedAccountDocuments,importEncryptedAccountDocuments} from "../tamil-docs/account-backup";
import {unlockVault,createVaultKeys,changeVaultPassword} from "./crypto";
import {createVault,restoreVault,replaceVaultEnvelope,readVault,loadVault,saveVault,hasAccountDocumentRecords,type VaultSnapshot} from "./storage";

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
   const snapshot=await createVault(this.owner,envelope,key,value);
   if(epoch!==this.epoch)throw new Error("Vault created but session locked; unlock with password");
   return snapshot.revision;
  }};
 }
 async unlock(password:string):Promise<unknown>{
  this.lock();
  const epoch=this.epoch;
  const snapshot=await readVault(this.owner);
  if(!snapshot)throw new Error("Vault not initialized");
  const key=await unlockVault(snapshot.envelope,password);
  const value=await loadVault(this.owner,snapshot,key);
  if(epoch!==this.epoch)throw new Error("Session locked");
  this.key=key;this.snapshot=snapshot;this.deadline=Date.now()+this.idleMs;
  return value;
 }
 async exportBackup(){
  if(!this.unlocked||!this.snapshot)throw new Error("Vault locked");
  return exportVaultBackup(this.snapshot);
 }
 /** Separate encrypted Tamil Documents archive: the vault snapshot alone omits documents. */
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
  const docs=await inspectEncryptedAccountDocuments(this.owner,key,()=>this.isCurrentEpoch(epoch),file);
  if(!this.isCurrentEpoch(epoch))throw Error("Session locked during document inspection");
  let used=false;
  return {count:docs.length,commit:async(confirmed:boolean)=>{
   if(!confirmed||used||!this.isCurrentEpoch(epoch))throw Error("Document import cancelled or vault locked");
   used=true;
   const imported=await importEncryptedAccountDocuments(this.owner,key,()=>this.isCurrentEpoch(epoch),docs);
   if(!this.isCurrentEpoch(epoch))throw Error("Session locked during document import");
   this.touch();
   return imported;
  }};
 }
 async prepareRestore(file:Blob,password:string,validate:(value:unknown)=>void){
  this.lock();
  const epoch=this.epoch;
  const current=await readVault(this.owner);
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
   await restoreVault(this.owner,inspected.snapshot,inspected.key,current?.revision??null,validate);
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
  await replaceVaultEnvelope(this.owner,snapshot,envelope,key);
  if(epoch!==this.epoch)throw new Error("Session locked during password reset");
 }
 async save(value:unknown){
  if(!this.unlocked||!this.key||!this.snapshot)throw new Error("Vault locked");
  if(this.busy)throw new Error("Save already in progress");
  const epoch=this.epoch,key=this.key,snapshot=this.snapshot;
  this.busy=true;
  try{
   const next=await saveVault(this.owner,snapshot,key,value);
   if(epoch!==this.epoch||!this.unlocked)throw new Error("Session locked during save");
   this.snapshot=next;this.touch();
  }catch(error){if(epoch===this.epoch)this.lock();throw error;}
  finally{this.busy=false;}
 }
}
/** Attach only in a mounted account shell. onLock must clear all decrypted UI state. */
export function bindVaultLock(session:VaultSession,onLock:()=>void){
 const unsubscribe=session.subscribeLock(onLock);
 const lock=()=>session.lock();
 const visibility=()=>{if(document.visibilityState!=="visible")lock();};
 const activity=()=>session.touch();
 // A vault must never remain unlocked in a tab that was already hidden when bound.
 visibility();
 const timer=window.setInterval(()=>{void session.unlocked;},250);
 document.addEventListener("visibilitychange",visibility);
 window.addEventListener("pagehide",lock);
 window.addEventListener("pointerdown",activity);
 window.addEventListener("keydown",activity);
 return ()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",visibility);window.removeEventListener("pagehide",lock);window.removeEventListener("pointerdown",activity);window.removeEventListener("keydown",activity);unsubscribe();session.lock();};
}
