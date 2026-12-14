"use client";
import {useEffect,useRef,useState} from "react";
import {VaultSession,bindVaultLock} from "@/lib/desktop-vault/session";
import {readVault,hasAccountDocumentRecords} from "@/lib/desktop-vault/storage";
type Draft=Awaited<ReturnType<VaultSession["prepareInitialization"]>>;
export default function VaultSettings({owner,language,onDocumentKey}:{owner:string;language:"ta"|"en";onDocumentKey?:(key:CryptoKey|null,session?:VaultSession)=>void}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [session]=useState(()=>new VaultSession(owner));
 const [exists,setExists]=useState<boolean|null>(null),[password,setPassword]=useState(""),[confirm,setConfirm]=useState("");
 const [draft,setDraft]=useState<Draft|null>(null),[ack,setAck]=useState(false),[unlocked,setUnlocked]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(false);
 const [recover,setRecover]=useState(false),[newPassword,setNewPassword]=useState("");
 const [importing,setImporting]=useState(false),[file,setFile]=useState<File|null>(null);
 const [restore,setRestore]=useState<Awaited<ReturnType<VaultSession["prepareRestore"]>>|null>(null);
 const [restoreBlocked,setRestoreBlocked]=useState(false);
 const live=useRef(false),generation=useRef(0);
 useEffect(()=>{
  live.current=true;
  const detach=bindVaultLock(session,()=>{onDocumentKey?.(null);generation.current++;setDraft(null);setAck(false);setUnlocked(false);setPassword("");setConfirm("");setNewPassword("");setRecover(false);setImporting(false);setFile(null);setRestore(null);setRestoreBlocked(false);});
  readVault(owner).then(v=>{if(live.current)setExists(!!v);}).catch(()=>{if(live.current)setError(true);});
  return ()=>{live.current=false;generation.current++;detach();onDocumentKey?.(null);};
 },[owner,session]);
 async function submit(){
  if(busy||exists===null)return;
  const secret=password;
  if(!exists&&(secret.length<12||secret!==confirm)){setError(true);return;}
  setBusy(true);setError(false);setPassword("");setConfirm("");
  try{
   // Session methods synchronously lock before starting; capture generation afterwards.
   if(exists){const pending=session.unlock(secret),g=generation.current;await pending;if(live.current&&g===generation.current&&session.unlocked){setUnlocked(true);onDocumentKey?.(session.documentKey,session);}}
   else{const pending=session.prepareInitialization(secret,{version:1}),g=generation.current;const next=await pending;if(live.current&&g===generation.current)setDraft(next);}
  }catch{if(live.current)setError(true);}
  finally{if(live.current)setBusy(false);}
 }
 async function download(){
  try{const blob=await session.exportBackup();if(!live.current||!session.unlocked)return;
   const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="desktop-vault-encrypted.json";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch{if(live.current)setError(true);}
 }
 async function inspect(){
  if(!file||busy)return;
  setBusy(true);setError(false);
  try{const existing=await readVault(owner);if(existing&&await hasAccountDocumentRecords(owner)){if(live.current)setRestoreBlocked(true);return;}
   const pending=session.prepareRestore(file,password,value=>{
   if(!value||typeof value!=="object"||Array.isArray(value)||(value as {version?:unknown}).version!==1)throw Error("Unsupported vault data");
  }),g=generation.current;const next=await pending;if(live.current&&g===generation.current)setRestore(next);}
  catch{if(live.current)setError(true);}
  finally{if(live.current)setBusy(false);}
 }
 async function applyRestore(){
  if(!restore||busy)return;
  setBusy(true);setError(false);
  try{await restore.commit(true);}
  catch{if(live.current)setError(true);}
  finally{if(live.current){session.lock();try{const current=await readVault(owner);if(live.current)setExists(!!current);}catch{if(live.current)setError(true);}if(live.current)setBusy(false);}}
 }
 async function reset(){
  if(busy||newPassword.length<12||newPassword!==confirm){setError(true);return;}
  const secret=password,next=newPassword;
  setBusy(true);setError(false);
  try{await session.resetPassword(secret,next,true);}
  catch{if(live.current)setError(true);}
  finally{if(live.current)setBusy(false);}
 }
 async function commit(){
  if(!draft||!ack||busy)return;
  const g=generation.current;setBusy(true);setError(false);
  try{await draft.commit(true);}
  catch{if(live.current)setError(true);}
  finally{if(live.current){if(g===generation.current){setDraft(null);setAck(false);}try{const current=await readVault(owner);if(live.current)setExists(!!current);}catch{if(live.current)setError(true);}if(live.current)setBusy(false);}}
 }
 return <section className="space-y-3 border-t border-line pt-3">
 <h3 className="font-semibold">{tr("மறையாக்கப் பெட்டகம்","Encrypted vault")}</h3>
 <p>{tr("சோதனை அம்சம். முக்கியத் தகவல்களைச் சேமிக்க வேண்டாம்.","Experimental. Do not store sensitive data.")}</p>
 <p className="text-sm">{tr("பெட்டக காப்புப்பிரதி தமிழ் ஆவணங்களை உள்ளடக்காது; அவை தனியே மறையாக்கப்பட்டுள்ளன.","Vault backup does not include separately encrypted Tamil Documents. Export documents individually before any recovery.")}</p>
 {restoreBlocked&&<p role="alert">{tr("ஏற்கெனவே மறையாக்கப்பட்ட ஆவணங்கள் இருப்பதால் இந்த பெட்டகத்தை மாற்ற முடியாது. பழைய சாவியின்றி ஆவணங்கள் திறக்க முடியாமல் போகும்.","Restore blocked: encrypted documents exist for this account. Replacing the vault may make them permanently unreadable.")}</p>}
 {error&&<p role="alert">{tr("செயல் தோல்வியடைந்தது. மீண்டும் முயலவும்.","Operation failed. Check credentials or reopen settings.")}</p>}
 {exists===null?<p>{tr("சரிபார்க்கப்படுகிறது","Checking storage")}</p>:unlocked?<div><button onClick={()=>session.lock()}>{tr("பூட்டு","Lock vault")}</button>{" "}<button onClick={()=>void download()}>{tr("காப்புப்பிரதி பதிவிறக்கு","Download encrypted backup")}</button></div>:restore?<div className="space-y-2"><p>{tr("காப்புப்பிரதியை மீட்டமைக்கவா? தற்போதைய தரவு மாற்றப்படும்.","Restore this backup? Existing vault data will be replaced.")}</p><p>{tr("காப்புப்பிரதியின் கடவுச்சொல் மீண்டும் பயன்படும்.","The backup password will become active.")}</p><button disabled={busy} onClick={()=>void applyRestore()}>{tr("உறுதிசெய்","Confirm restore")}</button>{" "}<button disabled={busy} onClick={()=>session.lock()}>{tr("ரத்து","Cancel")}</button></div>:importing?<form onSubmit={e=>{e.preventDefault();void inspect();}} className="space-y-2"><input type="file" accept=".json,application/json" aria-label={tr("காப்புப்பிரதி","Backup file")} onChange={e=>setFile(e.target.files?.[0]??null)} required disabled={busy}/><label className="block">{tr("காப்புப்பிரதி கடவுச்சொல்","Backup password")}<input type="password" className="block w-full border p-2" value={password} onChange={e=>setPassword(e.target.value)} required disabled={busy}/></label><button disabled={busy||!file} type="submit">{tr("சரிபார்","Inspect backup")}</button>{" "}<button type="button" disabled={busy} onClick={()=>session.lock()}>{tr("ரத்து","Cancel")}</button></form>:draft?<div className="space-y-2">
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
 {exists&&<button type="button" disabled={busy} onClick={()=>{session.lock();setRecover(true);}}>{tr("கடவுச்சொல் மறந்துவிட்டதா?","Forgot vault password?")}</button>}
 </form>}
 </section>;
}
