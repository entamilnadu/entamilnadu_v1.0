"use client";
import {useEffect,useRef,useState} from "react";
import {VaultSession,bindVaultLock} from "@/lib/desktop-vault/session";
import {readVault,hasAccountDocumentRecords,inspectVaultStorage,requestVaultPersistence,type VaultStorageStatus} from "@/lib/desktop-vault/storage";
type Draft=Awaited<ReturnType<VaultSession["prepareInitialization"]>>;
export default function VaultSettings({owner,language,onDocumentKey,hasUnsavedDocuments=false}:{owner:string;language:"ta"|"en";onDocumentKey?:(key:CryptoKey|null,session?:VaultSession)=>void;hasUnsavedDocuments?:boolean}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [session]=useState(()=>new VaultSession(owner));
 const [exists,setExists]=useState<boolean|null>(null),[password,setPassword]=useState(""),[confirm,setConfirm]=useState("");
 const [draft,setDraft]=useState<Draft|null>(null),[ack,setAck]=useState(false),[unlocked,setUnlocked]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(false);
 const [recover,setRecover]=useState(false),[newPassword,setNewPassword]=useState("");
 const [resetDone,setResetDone]=useState(false);
 const [importing,setImporting]=useState(false),[file,setFile]=useState<File|null>(null);
 const [restore,setRestore]=useState<Awaited<ReturnType<VaultSession["prepareRestore"]>>|null>(null);
 const [restoreBlocked,setRestoreBlocked]=useState(false);
 const [storageStatus,setStorageStatus]=useState<VaultStorageStatus|null>(null),[storageBusy,setStorageBusy]=useState(false),[storageMessage,setStorageMessage]=useState("");
 const [docFile,setDocFile]=useState<File|null>(null);
 const [chosen,setChosen]=useState<string[]>([]);
 const [copyConflicts,setCopyConflicts]=useState(false);
 const [docDraft,setDocDraft]=useState<Awaited<ReturnType<VaultSession["prepareDocumentImport"]>>|null>(null);
 const [docMessage,setDocMessage]=useState("");
 const [bundleImporting,setBundleImporting]=useState(false),[bundleFile,setBundleFile]=useState<File|null>(null);
 const [bundleDraft,setBundleDraft]=useState<Awaited<ReturnType<VaultSession["prepareCompleteRestore"]>>|null>(null);
 const [bundleMessage,setBundleMessage]=useState("");
 const live=useRef(false),generation=useRef(0);
 useEffect(()=>{
  live.current=true;
  const detach=bindVaultLock(session,()=>{onDocumentKey?.(null);setResetDone(false);generation.current++;setDraft(null);setAck(false);setUnlocked(false);setPassword("");setConfirm("");setNewPassword("");setRecover(false);setImporting(false);setFile(null);setRestore(null);setRestoreBlocked(false);setDocFile(null);setDocDraft(null);setChosen([]);setCopyConflicts(false);setDocMessage("");setBundleImporting(false);setBundleFile(null);setBundleDraft(null);});
  return ()=>{live.current=false;generation.current++;detach();onDocumentKey?.(null);};
 },[owner,session]);
 const [attempt,retry]=useState(0);
 const [unavailable,setUnavailable]=useState(false);
 useEffect(()=>{
  let active=true;
  setUnavailable(false);
  // A blocked open can eventually succeed after the user retries.
  const timeout=setTimeout(()=>{active=false;setUnavailable(true);},10000);
  void readVault(owner).then(snapshot=>{
   if(active)setExists(!!snapshot);
  },()=>{
   if(active)setUnavailable(true);
  }).finally(()=>clearTimeout(timeout));
  return ()=>{active=false;clearTimeout(timeout);};
 },[owner,attempt]);
 useEffect(()=>{
  if(!unlocked){setStorageStatus(null);setStorageMessage("");return;}
  let active=true;
  void inspectVaultStorage().then(status=>{if(active)setStorageStatus(status);});
  return ()=>{active=false;};
 },[unlocked]);
 async function protectStorage(){
  if(storageBusy)return;
  const epoch=session.accessEpoch;if(epoch===null)return;
  setStorageBusy(true);setStorageMessage("");
  try{
   const granted=await requestVaultPersistence();
   const status=await inspectVaultStorage();
   if(live.current&&session.isCurrentEpoch(epoch)){setStorageStatus(status);setStorageMessage(granted?tr("இந்த உலாவி சேமிப்பை நீக்காமல் பாதுகாக்க முயலும்; காப்புப்பிரதி இன்னும் அவசியம்.","The browser will try to retain this site data; backups are still required."):tr("உலாவி நிரந்தர சேமிப்பை வழங்கவில்லை. மறையாக்கக் காப்பைத் தனியாக வைத்திருங்கள்.","The browser did not grant persistent storage. Keep an encrypted backup separately."));}
  }finally{if(live.current)setStorageBusy(false);}
 }
 function formatStorageBytes(value:number|null){if(value===null)return tr("தெரியவில்லை","Unavailable");if(value<1024*1024)return Math.round(value/1024)+" KB";return (value/(1024*1024)).toFixed(1)+" MB";}
 const pendingRecovery=()=>tr("ஆவண மீட்பு நிலுவையில் உள்ளது. இந்தத் தளத்தின் தரவை அழிக்காமல் இடம் விடுவித்து மீண்டும் திறக்கவும்.","Encrypted document recovery is pending. Free space without clearing this site's data, then unlock again.");
 async function submit(){
  if(busy||exists===null)return;
  const secret=password;
  if(!exists&&(secret.length<12||secret!==confirm)){setError(true);return;}
  setBusy(true);setError(false);setBundleMessage("");setPassword("");setConfirm("");
  try{
   // Session methods synchronously lock before starting; capture generation afterwards.
   if(exists){const pending=session.unlock(secret),g=generation.current;await pending;if(live.current&&g===generation.current&&session.unlocked){setUnlocked(true);onDocumentKey?.(session.documentKey,session);}}
   else{const pending=session.prepareInitialization(secret,{version:1}),g=generation.current;const next=await pending;if(live.current&&g===generation.current)setDraft(next);}
  }catch(e){if(live.current){if(e instanceof Error&&e.message.includes("recovery is pending"))setBundleMessage(pendingRecovery());else if(e instanceof Error&&e.message.includes("documents exist"))setRestoreBlocked(true);else setError(true);}}
  finally{if(live.current)setBusy(false);}
 }
 async function download(){
  try{const blob=await session.exportBackup();if(!live.current||!session.unlocked)return;
   const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="desktop-vault-encrypted.json";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch{if(live.current)setError(true);}
 }
 async function downloadComplete(){
  if(busy||hasUnsavedDocuments)return;
  setBusy(true);setError(false);
  try{
   const archive=await session.exportCompleteBackup();
   if(!live.current||!session.unlocked)return;
   const url=URL.createObjectURL(archive),a=document.createElement("a");
   a.href=url;a.download="entamilnadu-encrypted-complete-backup.json";a.click();
   window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch{if(live.current)setError(true);}
  finally{if(live.current)setBusy(false);}
 }
 async function inspectBundle(){
  if(busy||!bundleFile)return;
  setBusy(true);setError(false);setBundleMessage("");
  const g=generation.current;
  try{
   const prepared=await session.prepareCompleteRestore(bundleFile,password,value=>{
    if(!value||typeof value!=="object"||Array.isArray(value)||(value as {version?:unknown}).version!==1)
     throw Error("Unsupported vault data");
   });
   if(live.current&&generation.current===g+1)setBundleDraft(prepared);
  }catch(e){if(live.current){if(e instanceof Error&&e.message.includes("documents exist"))setRestoreBlocked(true);else setError(true);}}
  finally{if(live.current)setBusy(false);}
 }
 async function applyBundleRestore(){
  if(busy||!bundleDraft)return;
  setBusy(true);setError(false);
  try{
   const imported=await bundleDraft.commit(true);
   if(live.current)setBundleMessage(tr("முழுக் காப்பு மீட்கப்பட்டது. ஆவணங்கள்: ","Complete encrypted backup restored. Documents: ")+imported);
  }catch(e){if(live.current){
   if(e instanceof Error&&e.message.includes("documents exist"))setRestoreBlocked(true);
   else if(e instanceof Error&&e.message.includes("recovery is pending"))setBundleMessage(pendingRecovery());
   else setError(true);
  }}finally{if(live.current){session.lock();try{const current=await readVault(owner);if(live.current)setExists(!!current);}catch{if(live.current)setError(true);}if(live.current)setBundleDraft(null);if(live.current)setBusy(false);}}
 }
 async function downloadDocuments(){
  if(busy||!session.unlocked||hasUnsavedDocuments)return;
  setBusy(true);setError(false);
  try{
   const archive=await session.exportDocumentBackup();
   if(!live.current||!session.unlocked)return;
   const url=URL.createObjectURL(archive),a=document.createElement("a");
   a.href=url;a.download="tamil-documents-encrypted.json";a.click();
   window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch{if(live.current)setError(true);}
  finally{if(live.current)setBusy(false);}
 }
 async function inspectDocuments(){
  if(busy||!docFile||!session.unlocked)return;
  setBusy(true);setError(false);setDocMessage("");
  const g=generation.current;
  try{
   const next=await session.prepareDocumentImport(docFile);
   if(live.current&&g===generation.current){setDocDraft(next);setCopyConflicts(false);setChosen(next.entries.filter(e=>!e.conflict).map(e=>e.id));}
  }catch{if(live.current&&g===generation.current)setError(true);}
  finally{if(live.current)setBusy(false);}
 }
 async function applyDocumentImport(){
  if(busy||!docDraft||!chosen.length||hasUnsavedDocuments)return;
  setBusy(true);setError(false);
  const g=generation.current;
  try{
   const imported=await docDraft.commit(true,{ids:chosen,copyConflicts});
   if(live.current&&g===generation.current){
    setDocMessage(tr("மறையாக்கப்பட்ட ஆவணங்கள் மீட்டமைக்கப்பட்டன. ஆவணங்கள் சாளரத்தை மீண்டும் திறக்கவும்.","Encrypted documents restored. Reopen the Documents window to refresh the list.")+" ("+imported+")");
    setDocDraft(null);setChosen([]);setCopyConflicts(false);setDocFile(null);
   }
  }catch{if(live.current&&g===generation.current){setDocDraft(null);setChosen([]);setCopyConflicts(false);setError(true);}}
  finally{if(live.current)setBusy(false);}
 }
 async function inspect(){
  if(!file||busy)return;
  setBusy(true);setError(false);
  try{if(await hasAccountDocumentRecords(owner)){if(live.current)setRestoreBlocked(true);return;}
   const pending=session.prepareRestore(file,password,value=>{
   if(!value||typeof value!=="object"||Array.isArray(value)||(value as {version?:unknown}).version!==1)throw Error("Unsupported vault data");
  }),g=generation.current;const next=await pending;if(live.current&&g===generation.current)setRestore(next);}
  catch(e){if(live.current){if(e instanceof Error&&e.message.includes("documents exist"))setRestoreBlocked(true);else setError(true);}}
  finally{if(live.current)setBusy(false);}
 }
 async function applyRestore(){
  if(!restore||busy)return;
  setBusy(true);setError(false);
  try{await restore.commit(true);}
  catch(e){if(live.current){if(e instanceof Error&&e.message.includes("documents exist"))setRestoreBlocked(true);else setError(true);}}
  finally{if(live.current){session.lock();try{const current=await readVault(owner);if(live.current)setExists(!!current);}catch{if(live.current)setError(true);}if(live.current)setBusy(false);}}
 }
 async function reset(){
  if(busy||newPassword.length<12||newPassword!==confirm){setError(true);return;}
  const secret=password,next=newPassword;
  setBusy(true);setError(false);
  try{
   await session.resetPassword(secret,next,true);
   if(live.current)setResetDone(true);
  }
  catch{if(live.current)setError(true);}
  finally{if(live.current)setBusy(false);}
 }
 async function commit(){
  if(!draft||!ack||busy)return;
  const g=generation.current;setBusy(true);setError(false);
  try{await draft.commit(true);}
  catch(e){if(live.current){if(e instanceof Error&&e.message.includes("documents exist"))setRestoreBlocked(true);else setError(true);}}
  finally{if(live.current){if(g===generation.current){setDraft(null);setAck(false);}try{const current=await readVault(owner);if(live.current)setExists(!!current);}catch{if(live.current)setError(true);}if(live.current)setBusy(false);}}
 }
 return <section className="space-y-3 border-t border-line pt-3">
 <h3 className="font-semibold">{tr("மறையாக்கப் பெட்டகம்","Encrypted vault")}</h3>
 <p>{tr("சோதனை அம்சம். முக்கியத் தகவல்களைச் சேமிக்க வேண்டாம்.","Experimental. Do not store sensitive data.")}</p>
 <p className="text-sm">{tr("முழுக் காப்பு பெட்டகத்தையும் மறையாக்கப்பட்ட தமிழ் ஆவணங்களையும் இணைக்கிறது; தனிக் காப்புகள் இன்னும் கிடைக்கும்.","Complete encrypted backup combines the vault and Tamil Documents; separate legacy backups remain available.")}</p>
 {bundleMessage&&<p role="status">{bundleMessage}</p>}
 {restoreBlocked&&<p role="alert">{tr("இந்தக் கணக்கில் மறையாக்கப்பட்ட ஆவணங்கள் உள்ளன. புதிய பெட்டகம் உருவாக்கவும் பழையதை மாற்றவும் முடியாது; ஆவணங்களை மீட்க அசல் சாவி தேவை.","Vault creation or restore blocked: encrypted documents already exist for this account. The original vault key is needed to recover them.")}</p>}
 {error&&<p role="alert">{tr("செயல் தோல்வியடைந்தது. மீண்டும் முயலவும்.","Operation failed. Check credentials or reopen settings.")}</p>}
 {resetDone&&<p role="status">{tr("கடவுச்சொல் மாற்றப்பட்டது. புதிய கடவுச்சொல்லுடன் திறக்கவும்.","Password reset. Unlock with your new password.")}</p>}
 {exists===null?unavailable?<div role="alert">
  <p>{tr("பெட்டகத்தை அணுக முடியவில்லை. உலாவியின் சேமிப்பு அனுமதியைச் சரிபார்த்து மற்ற தாவல்களை மூடவும். தளத் தரவை அழிக்க வேண்டாம்.","Vault storage unavailable. Check site storage permissions and close other tabs. Keep site data intact.")}</p>
  <button type="button" onClick={()=>retry(n=>n+1)}>{tr("மீண்டும் முயலவும்","Retry storage check")}</button>
 </div>:<p role="status">{tr("சரிபார்க்கப்படுகிறது","Checking storage")}</p>:unlocked?<div className="space-y-3">
 <div className="flex flex-wrap gap-2">
 <button type="button" onClick={()=>session.lock()}>{tr("பூட்டு","Lock vault")}</button>
 <button type="button" disabled={busy} onClick={()=>void download()}>{tr("பெட்டக காப்புப்பிரதி","Download vault backup")}</button>
 <button type="button" disabled={busy||hasUnsavedDocuments} onClick={()=>void downloadDocuments()}>{tr("மறையாக்க ஆவண காப்பு","Download encrypted documents")}</button>
 <button type="button" disabled={busy||hasUnsavedDocuments} onClick={()=>void downloadComplete()}>{tr("முழு மறையாக்கக் காப்பு","Download complete encrypted backup")}</button>
 </div>
 <section className="rounded-lg border border-line p-3 text-sm" aria-label={tr("உலாவி சேமிப்பு நிலை","Browser storage status")}>
  <p className="font-medium">{tr("உலாவி சேமிப்பு பாதுகாப்பு","Browser storage protection")}</p>
  <p>{tr("நிலையான சேமிப்பு: ","Persistent storage: ")}{storageStatus?.persisted===true?tr("வழங்கப்பட்டது","Granted"):storageStatus?.persisted===false?tr("வழங்கப்படவில்லை","Not granted"):tr("ஆதரவு இல்லை / தெரியவில்லை","Unsupported / unknown")}</p>
  <p>{tr("பயன்பாடு / மதிப்பிடப்பட்ட இடம்: ","Usage / estimated quota: ")}{formatStorageBytes(storageStatus?.usage??null)} / {formatStorageBytes(storageStatus?.quota??null)}</p>
  <p>{tr("மதிப்பிடப்பட்ட மீதம்: ","Estimated available: ")}{formatStorageBytes(storageStatus?.available??null)}</p>
  <button type="button" disabled={storageBusy||storageStatus?.persisted===true} onClick={()=>void protectStorage()}>{storageBusy?tr("சரிபார்க்கிறது…","Checking…"):tr("சேமிப்பைப் பாதுகாக்கக் கோரு","Request persistent storage")}</button>
  {storageMessage&&<p role="status">{storageMessage}</p>}
  <p className="text-xs text-mutedink">{tr("உலாவி இந்தக் கோரிக்கையை நிராகரிக்கலாம் அல்லது பின்னர் தரவை நீக்கலாம். இது காப்புப்பிரதிக்கு மாற்றாகாது.","Browsers may deny this request or still clear data later. This is not a backup.")}</p>
 </section>
 <p className="text-sm">{tr("சேமிக்கப்படாத ஆவண மாற்றங்களை முதலில் சேமிக்கவும். மீட்பு அதே கணக்கு மற்றும் கடவுச்சொல்லுடன் மட்டுமே இயலும்.","Save pending document edits first. Recovery requires the same account and vault password.")}</p>
 {hasUnsavedDocuments&&<p role="status">{tr("சேமிக்காத ஆவணங்கள் உள்ளதால் ஆவணக் காப்பு நிறுத்தப்பட்டுள்ளது.","Document backups disabled until unsaved edits are saved.")}</p>}
 {docMessage&&<p role="status">{docMessage}</p>}
 {docDraft?<div className="space-y-2">
  <p>{tr("தேர்ந்த ஆவணங்கள்","Selected documents")}: {chosen.length}/{docDraft.count}</p>
  <fieldset disabled={busy} className="space-y-2">
   <legend>{tr("மீட்க வேண்டிய ஆவணங்கள்","Documents to restore")}</legend>
   <p>{tr("இருக்கும் ஆவணங்கள் மாற்றப்படாது. புதிய முரண்பாடு ஏற்பட்டால் தேர்வு முழுவதும் ரத்தாகும்.","Existing documents stay unchanged. A new ID conflict cancels the entire selection.")}</p>
   {docDraft.entries.some(e=>e.conflict)&&<label className="block">
    <input type="checkbox" checked={copyConflicts} onChange={e=>{
     setCopyConflicts(e.target.checked);
     if(!e.target.checked)setChosen(docDraft.entries.filter(item=>!item.conflict&&chosen.includes(item.id)).map(item=>item.id));
    }}/> {tr("ஏற்கனவே உள்ளவற்றைத் தனி நகல்களாக மீட்க அனுமதி","Allow separate copies of existing documents")}
   </label>}
   <button type="button" onClick={()=>setChosen(docDraft.entries.filter(e=>!e.conflict).map(e=>e.id))}>{tr("புதியவை மட்டும்","Select missing only")}</button>{" "}
   <button type="button" onClick={()=>setChosen([])}>{tr("தேர்வை நீக்கு","Clear selection")}</button>
   <div className="max-h-56 overflow-auto">
    {docDraft.entries.map(item=><label key={item.id} className="block break-words">
     <input type="checkbox" checked={chosen.includes(item.id)} disabled={item.conflict&&!copyConflicts}
      onChange={e=>setChosen(e.target.checked?[...chosen,item.id]:chosen.filter(id=>id!==item.id))}/>
     <bdi>{item.title}</bdi> · {tr("பதிப்பு","Revision")} {item.revision} · {item.id.slice(0,8)} · {item.conflict?tr("ஏற்கனவே உள்ளது","Existing"):tr("புதியது","Missing")}
    </label>)}
   </div>
  </fieldset>
  <button type="button" disabled={busy||hasUnsavedDocuments||!chosen.length} onClick={()=>void applyDocumentImport()}>{tr("இறக்குமதியை உறுதிப்படுத்து","Confirm encrypted document import")}</button>{" "}
  <button type="button" disabled={busy} onClick={()=>{setDocDraft(null);setChosen([]);setCopyConflicts(false);setDocFile(null);}}>{tr("ரத்து","Cancel")}</button>
 </div>:<form className="space-y-2" onSubmit={e=>{e.preventDefault();void inspectDocuments();}}>
  <label className="block text-sm">{tr("ஆவணக் காப்பு அல்லது முழுக் காப்பைத் தேர்ந்தெடுக்கவும்","Choose encrypted documents or complete backup")}
   <input type="file" accept=".json,application/json" required disabled={busy} className="block w-full" onChange={e=>{setDocFile(e.target.files?.[0]??null);setDocDraft(null);setChosen([]);setCopyConflicts(false);setDocMessage("");}}/>
  </label>
  <button type="submit" disabled={busy||!docFile}>{tr("காப்பைச் சரிபார்","Inspect encrypted document backup")}</button>
 </form>}
 </div>:bundleDraft?<div className="space-y-2"><p>{tr("முழுக் காப்பு சரிபார்க்கப்பட்டது. ஆவணங்கள்: ","Encrypted bundle verified. Documents: ")}{bundleDraft.count}. {bundleDraft.replacesExisting?tr("ஏற்கெனவே உள்ள பெட்டகம் மாற்றப்படும்.","Existing vault will be replaced."):tr("புதிய பெட்டகம் உருவாகும்.","A new vault will be created.")}</p><p>{tr("ஏற்கெனவே உள்ள ஆவணங்கள் ஒருபோதும் மாற்றப்படாது.","Existing documents cannot be overwritten. Recovery is only available when this account has no documents.")}</p><button disabled={busy} onClick={()=>void applyBundleRestore()}>{tr("முழு மீட்பை உறுதிசெய்","Confirm complete recovery")}</button>{" "}<button disabled={busy} onClick={()=>session.lock()}>{tr("ரத்து","Cancel")}</button></div>:bundleImporting?<form onSubmit={e=>{e.preventDefault();void inspectBundle();}} className="space-y-2"><input type="file" accept=".json,application/json" aria-label={tr("முழுக் காப்பு","Complete backup file")} onChange={e=>setBundleFile(e.target.files?.[0]??null)} required disabled={busy}/><label className="block">{tr("காப்பின் கடவுச்சொல்","Backup password")}<input type="password" className="block w-full border p-2" value={password} onChange={e=>setPassword(e.target.value)} required disabled={busy}/></label><button disabled={busy||!bundleFile} type="submit">{tr("முழுக் காப்பைச் சரிபார்","Verify complete backup")}</button>{" "}<button type="button" disabled={busy} onClick={()=>session.lock()}>{tr("ரத்து","Cancel")}</button></form>:restore?<div className="space-y-2"><p>{tr("காப்புப்பிரதியை மீட்டமைக்கவா? தற்போதைய தரவு மாற்றப்படும்.","Restore this backup? Existing vault data will be replaced.")}</p><p>{tr("காப்புப்பிரதியின் கடவுச்சொல் மீண்டும் பயன்படும்.","The backup password will become active.")}</p><button disabled={busy} onClick={()=>void applyRestore()}>{tr("உறுதிசெய்","Confirm restore")}</button>{" "}<button disabled={busy} onClick={()=>session.lock()}>{tr("ரத்து","Cancel")}</button></div>:importing?<form onSubmit={e=>{e.preventDefault();void inspect();}} className="space-y-2"><input type="file" accept=".json,application/json" aria-label={tr("காப்புப்பிரதி","Backup file")} onChange={e=>setFile(e.target.files?.[0]??null)} required disabled={busy}/><label className="block">{tr("காப்புப்பிரதி கடவுச்சொல்","Backup password")}<input type="password" className="block w-full border p-2" value={password} onChange={e=>setPassword(e.target.value)} required disabled={busy}/></label><button disabled={busy||!file} type="submit">{tr("சரிபார்","Inspect backup")}</button>{" "}<button type="button" disabled={busy} onClick={()=>session.lock()}>{tr("ரத்து","Cancel")}</button></form>:draft?<div className="space-y-2">
 <p>{tr("மீட்புச் சாவியை பாதுகாப்பாகச் சேமிக்கவும்.","Save this recovery key securely before continuing.")}</p>
 <code className="block break-all select-all">{draft.recoveryKey}</code>
 <label className="block"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/> {tr("சாவியைச் சேமித்தேன்","I saved the recovery key")}</label>
 <button disabled={!ack||busy} onClick={()=>void commit()}>{tr("உருவாக்கு","Create vault")}</button>{" "}<button disabled={busy} onClick={()=>session.lock()}>{tr("ரத்து","Cancel")}</button>
 </div>:recover?<form className="space-y-2" onSubmit={e=>{e.preventDefault();void reset();}}>
 <label className="block">{tr("மீட்புச் சாவி","Recovery key")}<input className="block w-full border p-2" type="password" autoComplete="off" value={password} onChange={e=>setPassword(e.target.value)} required disabled={busy}/></label>
 <label className="block">{tr("புதிய கடவுச்சொல்","New password")}<input className="block w-full border p-2" type="password" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength={12} required disabled={busy}/></label>
 <label className="block">{tr("உறுதிசெய்","Confirm password")}<input className="block w-full border p-2" type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} required disabled={busy}/></label>
 <button type="submit" disabled={busy}>{tr("மீட்டமை","Reset password")}</button>{" "}<button type="button" disabled={busy} onClick={()=>session.lock()}>{tr("ரத்து","Cancel")}</button>
 </form>:<form className="space-y-2" onSubmit={e=>{e.preventDefault();void submit();}}> 
 <label className="block">{tr("கடவுச்சொல்","Vault password")}<input className="block w-full border p-2" type="password" autoComplete={exists?"current-password":"new-password"} value={password} onChange={e=>setPassword(e.target.value)} required disabled={busy}/></label>
 {!exists&&<label className="block">{tr("கடவுச்சொல்லை உறுதிசெய் (12 எழுத்துகள்)","Confirm password (12 characters minimum)")}<input className="block w-full border p-2" type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} required disabled={busy}/></label>}
 <button disabled={busy} type="submit">{exists?tr("திற","Unlock"):tr("தயார் செய்","Prepare vault")}</button>
 <button type="button" disabled={busy} onClick={()=>{session.lock();setRestoreBlocked(false);setImporting(true);}}>{tr("காப்புப்பிரதியை மீட்டமை","Restore encrypted backup")}</button>{" "}
 <button type="button" disabled={busy} onClick={()=>{session.lock();setRestoreBlocked(false);setBundleImporting(true);}}>{tr("முழுக் காப்பிலிருந்து மீட்க","Restore complete encrypted backup")}</button>{" "}
 {exists&&<button type="button" disabled={busy} onClick={()=>{session.lock();setRecover(true);}}>{tr("கடவுச்சொல் மறந்துவிட்டதா?","Forgot vault password?")}</button>}
 </form>}
 </section>;
}
