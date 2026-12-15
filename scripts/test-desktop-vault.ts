import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import {webcrypto} from "node:crypto";
import {createVaultKeys,unlockVault,changeVaultPassword} from "../lib/desktop-vault/crypto";
import {createVault,loadVault,saveVault,readVault,restoreVault,replaceVaultEnvelope,hasAccountDocumentRecords} from "../lib/desktop-vault/storage";
import {accountDocumentStorage} from "../lib/tamil-docs/account-storage";
import {exportVaultBackup,inspectVaultBackup} from "../lib/desktop-vault/backup";
import {VaultSession,bindVaultLock,bindVaultCrossTabLock,type VaultLockChannel} from "../lib/desktop-vault/session";
if(!globalThis.crypto)Object.defineProperty(globalThis,"crypto",{value:webcrypto});
async function main(){
 const password="test-password-123",nextPassword="new-password-456";
 const {key,envelope,recoveryKey}=await createVaultKeys(password);
 const initial=await createVault("account-a",envelope,key,{note:"private"});
 assert.equal(await readVault("account-b"),null);
 await assert.rejects(loadVault("account-b",initial,key));
 await assert.rejects(unlockVault(envelope,"incorrect"));
 assert.deepEqual(await loadVault("account-a",initial,await unlockVault(envelope,password)),{note:"private"});
 await assert.rejects(loadVault("account-a",{...initial,revision:2},key));
 const updated=await saveVault("account-a",initial,key,{note:"updated"});
 await assert.rejects(saveVault("account-a",initial,key,{}));
 const backup=exportVaultBackup(updated);
 assert.ok(!(await backup.text()).includes("updated"));
 await assert.rejects(inspectVaultBackup("account-b",backup,password));
 await assert.rejects(inspectVaultBackup("account-a",backup,"wrong"));
 assert.deepEqual((await inspectVaultBackup("account-a",backup,password)).value,{note:"updated"});
 await assert.rejects(inspectVaultBackup("account-a",new Blob(["{}"]),password));
 const rotated=await changeVaultPassword(envelope,recoveryKey,nextPassword,true);
 const replaced=await replaceVaultEnvelope("account-a",updated,rotated,key);
 await assert.rejects(unlockVault(replaced.envelope,password));
 assert.deepEqual(await loadVault("account-a",replaced,await unlockVault(rotated,nextPassword)),{note:"updated"});
 await assert.rejects(restoreVault("account-b",initial,key,null,()=>{}));
 await assert.rejects(restoreVault("account-a",initial,key,replaced.revision,()=>{throw Error("invalid");}));
 const restored=await restoreVault("account-a",initial,key,replaced.revision,()=>{});
 assert.ok(restored.revision>replaced.revision);
 assert.deepEqual(await loadVault("account-a",restored,key),{note:"private"});
 // Complete recovery packages authenticate both ciphertext components before any write.
 const completeOwner="account-complete";
 const completeSetup=new VaultSession(completeOwner);
 const completeDraft=await completeSetup.prepareInitialization(password,{version:1,note:"secret-text"});
 await completeDraft.commit(true);
 await completeSetup.unlock(password);
 const completeDocs=accountDocumentStorage(completeOwner,completeSetup.documentKey!,()=>completeSetup.unlocked);
 await completeDocs.saveDocument({id:"123e4567-e89b-42d3-a456-426614174002",title:"மறைவு",text:"private-document",updated:0,revision:0},null);
 const completeArchive=await completeSetup.exportCompleteBackup();
 const completeJson=await completeArchive.text();
 assert.ok(!completeJson.includes("secret-text")&&!completeJson.includes("private-document")&&!completeJson.includes("மறைவு"),"No plaintext private data in complete backup");
 const {inspectCompleteBackup}=await import("../lib/desktop-vault/complete-backup");
 const completeInspected=await inspectCompleteBackup(completeOwner,completeArchive,password);
 assert.equal(completeInspected.documents.length,1);
 assert.equal(completeInspected.documents[0].text,"private-document");
 await assert.rejects(inspectCompleteBackup("another-owner",completeArchive,password));
 await assert.rejects(inspectCompleteBackup(completeOwner,completeArchive,"bad-password"));
 const modified=JSON.parse(completeJson);
 modified.documents.data.ciphertext=modified.documents.data.ciphertext.replace(/^../,"ff");
 await assert.rejects(inspectCompleteBackup(completeOwner,new Blob([JSON.stringify(modified)]),password));
 const badOwner=JSON.parse(completeJson);badOwner.documents.owner="another-owner";
 await assert.rejects(inspectCompleteBackup(completeOwner,new Blob([JSON.stringify(badOwner)]),password));
 await assert.rejects(completeSetup.prepareCompleteRestore(completeArchive,password,()=>{}),/documents exist/);
 const otherAccountRestore=new VaultSession("another-owner");
 await assert.rejects(otherAccountRestore.prepareCompleteRestore(completeArchive,password,()=>{}),/account/i);
 assert.equal(await readVault("another-owner"),null,"Rejected foreign recovery must not initialize another account");
 // Simulate another device with this account's vault but no document database.
 const documentsDatabase="entamilnadu-tamil-docs-account-v1:"+encodeURIComponent(completeOwner);
 async function clearDocumentDatabase(){
  await new Promise<void>((resolve,reject)=>{
   const request=indexedDB.deleteDatabase(documentsDatabase);
   request.onsuccess=()=>resolve();
   request.onerror=()=>reject(request.error??new Error("Document database deletion failed"));
   request.onblocked=()=>reject(new Error("Document database still open"));
  });
 }
 await clearDocumentDatabase();
 const recovery=await completeSetup.prepareCompleteRestore(completeArchive,password,value=>{
  assert.equal((value as {note:string}).note,"secret-text");
 });
 assert.equal(recovery.count,1);
 assert.equal(recovery.replacesExisting,true);
 assert.equal(await recovery.commit(true),1);
 await completeSetup.unlock(password);
 const recovered=await accountDocumentStorage(completeOwner,completeSetup.documentKey!,()=>completeSetup.unlocked).listDocuments();
 assert.equal(recovered.length,1);
 assert.equal(recovered[0].text,"private-document");
 assert.equal(recovered[0].title,"மறைவு");
 assert.deepEqual((await completeSetup.unlock(password) as {version:number;note:string}),{version:1,note:"secret-text"});
 await assert.rejects(completeSetup.prepareCompleteRestore(completeArchive,password,()=>{}),/documents exist/);
 // On interrupted post-vault document import, the SAME complete file is an accepted source.
 await completeSetup.unlock(password);
 await clearDocumentDatabase();
 const retry=await completeSetup.prepareDocumentImport(completeArchive);
 assert.equal(retry.count,1);
 assert.equal(await retry.commit(true),1);
 await assert.rejects(retry.commit(true),/cancelled|locked/i,"Document recovery is one-shot");
 assert.equal((await accountDocumentStorage(completeOwner,completeSetup.documentKey!,()=>completeSetup.unlocked).listDocuments()).length,1);
 const repeat=await completeSetup.prepareDocumentImport(completeArchive);
 await assert.rejects(repeat.commit(true),/conflict/i,"Repeated imports cannot replace existing documents");
 completeSetup.lock();
 const emptyOwner="account-complete-empty";
 const emptySetup=new VaultSession(emptyOwner);
 const emptyDraft=await emptySetup.prepareInitialization(password,{version:1,note:"original"});
 await emptyDraft.commit(true);await emptySetup.unlock(password);
 const emptyBundle=await emptySetup.exportCompleteBackup();
 await emptySetup.save({version:1,note:"newer"});
 const concurrentExporter=new VaultSession(emptyOwner);
 await concurrentExporter.unlock(password);
 await emptySetup.save({version:1,note:"newest"});
 await assert.rejects(concurrentExporter.exportCompleteBackup(),/changed in another tab/);
 concurrentExporter.lock();
 const restoreReady=await emptySetup.prepareCompleteRestore(emptyBundle,password,value=>{assert.equal((value as {note:string}).note,"original");});
 assert.equal(restoreReady.count,0);
 await assert.rejects(restoreReady.commit(false));
 // A rejected confirmation is single-use; run a fresh, explicitly approved inspection.
 const approved=await emptySetup.prepareCompleteRestore(emptyBundle,password,()=>{});
 assert.equal(await approved.commit(true),0);
 assert.equal((await emptySetup.unlock(password) as {note:string}).note,"original");
 emptySetup.lock();
 const setup=new VaultSession("account-c");
 const draft=await setup.prepareInitialization(password,{note:"new"});
 assert.equal(await readVault("account-c"),null);
 await assert.rejects(draft.commit(false));
 assert.equal(await readVault("account-c"),null);
 assert.equal(await draft.commit(true),1);
 await assert.rejects(draft.commit(true));
 assert.equal(setup.unlocked,false);
 // A stale live tab must not produce a misleading older encrypted backup.
 const staleExporter=new VaultSession("account-c");
 await staleExporter.unlock(password);
 const latestC=await readVault("account-c");
 assert.ok(latestC);
 await saveVault("account-c",latestC!,await unlockVault(latestC!.envelope,password),{note:"changed in other tab"});
 await assert.rejects(staleExporter.exportBackup(),/changed in another tab/);
 staleExporter.lock();
 // Export must also be revoked if a lock races with asynchronous storage inspection.
 const cancelled=await new VaultSession("account-d").prepareInitialization(password,{});
 const interrupted=new VaultSession("account-e");
 const pendingSetup=await interrupted.prepareInitialization(password,{});
 interrupted.lock();await assert.rejects(pendingSetup.commit(true));
 assert.equal(await readVault("account-e"),null);
 assert.equal(await readVault("account-d"),null);
 assert.equal(cancelled.recoveryKey.length,64);
 const session=new VaultSession("account-a");
 const pending=session.unlock(password);session.lock();await assert.rejects(pending);
 assert.equal(session.unlocked,false);
 await session.unlock(password);await session.save({note:"session"});session.lock();
 await assert.rejects(session.save({}));
 // A stale password reset cannot update a vault after its session is revoked.
 const revokedOwner="account-password-reset-revoked";
 const revokedKeys=await createVaultKeys(password);
 await createVault(revokedOwner,revokedKeys.envelope,revokedKeys.key,{note:"preserve"});
 const revokedSnapshot=await readVault(revokedOwner);
 assert.ok(revokedSnapshot);
 const changedEnvelope=await changeVaultPassword(revokedKeys.envelope,password,nextPassword);
 await assert.rejects(replaceVaultEnvelope(revokedOwner,revokedSnapshot!,changedEnvelope,revokedKeys.key,()=>false),/session changed/);
 // Revoke at the final IndexedDB request callback, after the put was queued.
 let guardCalls=0;
 await assert.rejects(replaceVaultEnvelope(revokedOwner,revokedSnapshot!,changedEnvelope,revokedKeys.key,()=>++guardCalls<4),/session changed/);
 assert.equal(guardCalls,4);
 await assert.rejects(saveVault(revokedOwner,revokedSnapshot!,revokedKeys.key,{note:"discard"},()=>false),/session changed/);
 await assert.rejects(restoreVault(revokedOwner,revokedSnapshot!,revokedKeys.key,revokedSnapshot!.revision,()=>{},()=>false),/session changed/);
 await assert.rejects(createVault("revoked-create",revokedKeys.envelope,revokedKeys.key,{},()=>false),/session changed/);
 assert.equal(await readVault("revoked-create"),null);
 const stillCurrent=await readVault(revokedOwner);
 assert.ok(stillCurrent);
 assert.deepEqual(await loadVault(revokedOwner,stillCurrent!,await unlockVault(stillCurrent!.envelope,password)),{note:"preserve"});
 await session.resetPassword(recoveryKey,nextPassword,true);
 await assert.rejects(session.unlock(password));
 await session.unlock(nextPassword);
 assert.ok(session.documentKey);
 const activeEpoch=session.accessEpoch;
 assert.equal(typeof activeEpoch,"number");
 assert.equal(session.isCurrentEpoch(activeEpoch!),true);
 const captured=session.documentKey;
 assert.equal(captured?.extractable,false);
 session.lock();
 assert.equal(session.isCurrentEpoch(activeEpoch!),false);
 assert.equal(session.accessEpoch,null);
 assert.equal(session.documentKey,null);
 await session.resetPassword(nextPassword,password);
 const expiring=new VaultSession("account-a",0);await expiring.unlock(password);assert.equal(expiring.documentKey,null);assert.equal(expiring.accessEpoch,null);assert.equal(expiring.unlocked,false);

 // A user can restore an empty account but never replace a live key over separately encrypted Docs.
 assert.equal(await hasAccountDocumentRecords("account-c"),false);
 const existingDocs=accountDocumentStorage("account-a",key,()=>true);
 await existingDocs.saveDocument({id:crypto.randomUUID(),title:"தமிழ்",text:"Private",updated:0,revision:0},null);
 assert.equal(await hasAccountDocumentRecords("account-a"),true);
 const incompatible=new VaultSession("account-a");
 await assert.rejects(incompatible.prepareRestore(exportVaultBackup(restored),password,()=>{}),/documents exist/);
 assert.deepEqual(await loadVault("account-a",(await readVault("account-a"))!,await unlockVault((await readVault("account-a"))!.envelope,password)),{note:"session"});
 // Even a draft approved before Docs were created must recheck on commit.
 const isolated=new VaultSession("account-f");
 const initialized=await isolated.prepareInitialization(password,{version:1});
 await initialized.commit(true);
 const restoreDraft=await isolated.prepareRestore(exportVaultBackup((await readVault("account-f"))!),password,()=>{});
 const otherKey=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
 await accountDocumentStorage("account-f",otherKey,()=>true).saveDocument({id:crypto.randomUUID(),title:"Guard",text:"Private",updated:0,revision:0},null);
 await assert.rejects(restoreDraft.commit(true),/documents exist/);
 assert.equal(await hasAccountDocumentRecords("account-f"),true);

 // Orphaned account documents can survive vault row deletion. Never initialize or
 // restore a different key over them, including between preparation and commit.
 const orphanOwner="account-orphaned-docs",orphanDocumentKey=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
 await accountDocumentStorage(orphanOwner,orphanDocumentKey,()=>true).saveDocument({id:crypto.randomUUID(),title:"Orphaned",text:"Preserve",updated:0,revision:0},null);
 assert.equal(await readVault(orphanOwner),null);
 assert.equal(await hasAccountDocumentRecords(orphanOwner),true);
 await assert.rejects(new VaultSession(orphanOwner).prepareInitialization(password,{version:1}),/documents exist/);
 assert.equal(await readVault(orphanOwner),null);
 const lateOwner="account-documents-created-during-init";
 const lateDraft=await new VaultSession(lateOwner).prepareInitialization(password,{version:1});
 await accountDocumentStorage(lateOwner,orphanDocumentKey,()=>true).saveDocument({id:crypto.randomUUID(),title:"Late",text:"Preserve",updated:0,revision:0},null);
 await assert.rejects(lateDraft.commit(true),/documents exist/);
 assert.equal(await readVault(lateOwner),null);
 // Generate an authentic self-account encrypted snapshot without creating a vault record.
 const orphanCredentials=await createVaultKeys(password);
 const {encryptVaultRecord}=await import("../lib/desktop-vault/crypto");
 const orphanSnapshot={version:1 as const,owner:orphanOwner,revision:1,envelope:orphanCredentials.envelope,data:await encryptVaultRecord(orphanCredentials.key,JSON.stringify([orphanOwner,1]),{version:1})};
 await assert.rejects(new VaultSession(orphanOwner).prepareRestore(exportVaultBackup(orphanSnapshot),password,()=>{}),/documents exist/);
 assert.equal(await readVault(orphanOwner),null);

 // Same-account cross-tab revocation: only a lock signal is ever broadcast.
 const channelMembers=new Map<string,Set<FakeChannel>>();
 const transmitted:unknown[]=[];
 class FakeChannel {
  readonly handlers=new Set<(event:MessageEvent)=>void>();
  constructor(readonly name:string){if(!channelMembers.has(name))channelMembers.set(name,new Set());channelMembers.get(name)!.add(this);}
  addEventListener(type:string,listener:(event:MessageEvent)=>void){if(type==="message")this.handlers.add(listener);}
  removeEventListener(type:string,listener:(event:MessageEvent)=>void){if(type==="message")this.handlers.delete(listener);}
  postMessage(data:unknown){
   transmitted.push(data);
   for(const peer of channelMembers.get(this.name)??[])if(peer!==this)for(const handler of peer.handlers)queueMicrotask(()=>handler({data} as MessageEvent));
  }
  close(){channelMembers.get(this.name)?.delete(this);this.handlers.clear();}
 }
 const makeChannel=(name:string)=>new FakeChannel(name) as unknown as VaultLockChannel;
 const tabPassword="password-cross-tab-123";
 const tabKeys=await createVaultKeys(tabPassword);
 await createVault("account-cross-tab",tabKeys.envelope,tabKeys.key,{version:1});
 const otherKeys=await createVaultKeys(tabPassword);
 await createVault("account-cross-tab-other",otherKeys.envelope,otherKeys.key,{version:1});
 const tabA=new VaultSession("account-cross-tab"),tabB=new VaultSession("account-cross-tab"),unrelatedTab=new VaultSession("account-cross-tab-other");
 await tabA.unlock(tabPassword);
 await tabB.unlock(tabPassword);
 await unrelatedTab.unlock(tabPassword);
 const tabBepoch=tabB.accessEpoch!;
 const stopA=bindVaultCrossTabLock(tabA,makeChannel);
 const stopB=bindVaultCrossTabLock(tabB,makeChannel);
 const stopUnrelated=bindVaultCrossTabLock(unrelatedTab,makeChannel);
 let revoked=0;
 const unlisten=tabB.subscribeLock(()=>revoked++);
 tabA.lock();
 await new Promise<void>(resolve=>queueMicrotask(()=>resolve()));
 assert.equal(tabB.unlocked,false,"Same-account remote tab must drop decrypted state");
 assert.equal(tabB.isCurrentEpoch(tabBepoch),false,"Captured document key epoch must be revoked");
 assert.equal(tabB.documentKey,null);
 assert.equal(revoked,1);
 assert.equal(unrelatedTab.unlocked,true,"Lock events are owner scoped");
 assert.deepEqual(transmitted,[{type:"lock"}],"No keys, document titles, passwords or account payloads may cross tabs");
 stopA();stopB();stopUnrelated();unlisten();
 // If BroadcastChannel is unavailable, the owner-scoped storage-event fallback
 // still revokes same-account tabs without echoing a lock back to the sender.
 const savedWindow=Object.getOwnPropertyDescriptor(globalThis,"window");
 const values=new Map<string,string>();
 const fallbackWindow=new EventTarget();
 const fakeStorage={setItem:(key:string,value:string)=>{
  values.set(key,value);
  const event=new Event("storage");
  Object.defineProperties(event,{key:{value:key},newValue:{value},storageArea:{value:fakeStorage}});
  fallbackWindow.dispatchEvent(event);
 }};
 Object.defineProperty(fallbackWindow,"localStorage",{configurable:true,value:fakeStorage});
 const fallbackKeys=await createVaultKeys(tabPassword);
 await createVault("account-fallback",fallbackKeys.envelope,fallbackKeys.key,{version:1});
 const fallbackOtherKeys=await createVaultKeys(tabPassword);
 await createVault("account-fallback-other",fallbackOtherKeys.envelope,fallbackOtherKeys.key,{version:1});
 const fallbackA=new VaultSession("account-fallback"),fallbackB=new VaultSession("account-fallback"),fallbackOther=new VaultSession("account-fallback-other");
 await fallbackA.unlock(tabPassword);await fallbackB.unlock(tabPassword);await fallbackOther.unlock(tabPassword);
 try{
  Object.defineProperty(globalThis,"window",{configurable:true,value:fallbackWindow});
  const unbindA=bindVaultCrossTabLock(fallbackA,()=>null);
  const unbindB=bindVaultCrossTabLock(fallbackB,()=>null);
  const unbindOther=bindVaultCrossTabLock(fallbackOther,()=>null);
  fallbackA.lock();
  assert.equal(fallbackA.unlocked,false);
  assert.equal(fallbackB.unlocked,false,"Storage-event fallback must revoke same-account tab");
  assert.equal(fallbackOther.unlocked,true,"Storage-event fallback must remain account scoped");
  const fallbackPayload=[...values.entries()];
  assert.equal(fallbackPayload.length,1);
  assert.match(fallbackPayload[0][0],/account-fallback$/);
  assert.deepEqual(JSON.parse(fallbackPayload[0][1]).type,"lock");
  assert.equal(Object.keys(JSON.parse(fallbackPayload[0][1])).sort().join(","),"nonce,type");
  unbindA();unbindB();unbindOther();
 }finally{
  if(savedWindow)Object.defineProperty(globalThis,"window",savedWindow);else Reflect.deleteProperty(globalThis,"window");
 }
 // Hidden tabs, pagehide and browser freeze release keys without user input.
 const previousDoc=Object.getOwnPropertyDescriptor(globalThis,"document");
 const previousWindow=Object.getOwnPropertyDescriptor(globalThis,"window");
 let visibility="visible",alerts=0;
 const fakeDoc=new EventTarget();
 Object.defineProperty(fakeDoc,"visibilityState",{configurable:true,get:()=>visibility});
 const fakeWindow=new EventTarget();
 Object.assign(fakeWindow,{setInterval:()=>42,clearInterval:()=>{}});
 Object.defineProperty(globalThis,"document",{configurable:true,value:fakeDoc});
 Object.defineProperty(globalThis,"window",{configurable:true,value:fakeWindow});
 const eventTab=new VaultSession("account-cross-tab");
 try{
  await eventTab.unlock(tabPassword);
  const detach=bindVaultLock(eventTab,()=>alerts++);
  assert.equal(eventTab.unlocked,true);
  visibility="hidden";
  fakeDoc.dispatchEvent(new Event("visibilitychange"));
  assert.equal(eventTab.unlocked,false,"Hidden document must lock synchronously");
  await eventTab.unlock(tabPassword);
  visibility="visible";
  fakeDoc.dispatchEvent(new Event("freeze"));
  assert.equal(eventTab.unlocked,false,"Frozen page must lock synchronously");
  await eventTab.unlock(tabPassword);
  fakeWindow.dispatchEvent(new Event("pagehide"));
  assert.equal(eventTab.unlocked,false,"Pagehide must lock synchronously");
  await eventTab.unlock(tabPassword);
  const restoredEvent=new Event("pageshow");
  Object.defineProperty(restoredEvent,"persisted",{value:true});
  fakeWindow.dispatchEvent(restoredEvent);
  assert.equal(eventTab.unlocked,false,"Back/forward cache restoration must lock");
  assert.ok(alerts>=4);
  detach();
 }finally{
  if(previousDoc)Object.defineProperty(globalThis,"document",previousDoc);
  else Reflect.deleteProperty(globalThis,"document");
  if(previousWindow)Object.defineProperty(globalThis,"window",previousWindow);
  else Reflect.deleteProperty(globalThis,"window");
 }
 console.log("Desktop vault regression checks passed");
}
main().catch(error=>{console.error(error);process.exitCode=1;});
