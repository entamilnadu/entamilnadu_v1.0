"use client";
import {useEffect,useRef,useState} from "react";
import LocalDocumentReview from "../LocalDocumentReview";
import {MAX_FILE_BYTES,type TransferView} from "@/lib/my-connect/text-transfer";
import {openPeerText,validPeerText,type Description} from "@/lib/my-connect/peer-text";
import {accountDocumentStorage} from "@/lib/tamil-docs/account-storage";
import type {VaultSession} from "@/lib/desktop-vault/session";
import DocumentExcerpt from "./DocumentExcerpt";
import TamilTextReview from "../TamilTextReview";

export default function PeerTextPanel({language,session,epoch,callId,direction,fingerprint,remote,signal,connected,end}:{
 language:"ta"|"en";session:VaultSession;epoch:number;callId:string;direction:"incoming"|"outgoing";
 fingerprint:string;remote:Description|null;signal:(body:Description)=>Promise<void>;connected:()=>void;end:()=>void;
}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [phase,setPhase]=useState<"waiting"|"starting"|"open">("waiting");
 const [draft,setDraft]=useState(""),[history,setHistory]=useState<{mine:boolean;text:string;at:string;selected:boolean}[]>([]);
 const [copy,setCopy]=useState(""),[title,setTitle]=useState(""),[notice,setNotice]=useState("");
 const [transfer,setTransfer]=useState<TransferView|null>(null);
 const [picker,setPicker]=useState(false);
 const [snapshot,setSnapshot]=useState(false);
 const validCopy=!!copy.trim()&&copy.length<=1000000;
 const [saving,setSaving]=useState(false);
 const transport=useRef<ReturnType<typeof openPeerText>|null>(null),live=useRef(true);
 const active=()=>live.current&&session.isCurrentEpoch(epoch)&&document.visibilityState==="visible";
 function stop(){
  live.current=false;transport.current?.close();transport.current=null;
  setTransfer(null);setPicker(false);setSnapshot(false);setDraft("");setHistory([]);setCopy("");setTitle("");setNotice("");
 }
 function finish(){if(live.current){stop();end();}}
 useEffect(()=>{
  live.current=true;
  const detach=session.subscribeLock(finish);
  const hidden=()=>{if(document.visibilityState!=="visible")finish();};
  document.addEventListener("visibilitychange",hidden);
  window.addEventListener("pagehide",finish);
  const timeout=setTimeout(()=>{if(!transport.current)finish();},90000);
  return()=>{clearTimeout(timeout);detach();document.removeEventListener("visibilitychange",hidden);window.removeEventListener("pagehide",finish);stop();};
 },[session,epoch,callId]);
 useEffect(()=>{
  if(remote?.type==="answer"&&transport.current&&direction==="outgoing"){
   void transport.current.answer(remote).catch(finish);
  }
 },[remote]);
 function append(mine:boolean,text:string){const at=new Date().toISOString();
  setHistory(old=>[...old.slice(-19),{mine,text,at,selected:false}]);}
 async function start(){
  if(!active()||transport.current||direction==="incoming"&&remote?.type!=="offer")return;
  setPhase("starting");
  try{
   const link=openPeerText({callId,
    onTransfer(view,result){
     setTransfer(view);
     setNotice(result==="invalid"?tr("செல்லாத உரைக் கோப்பு","Invalid text file"):result==="received"?tr("கோப்பு பெறப்பட்டது","Peer verified file receipt"):result==="cancelled"?tr("பரிமாற்றம் முடிந்தது","Transfer closed"):"");
    },direction,active,signal,onText:text=>append(false,text),
    onOpen:()=>{setPhase("open");connected();},onClose:finish});
   transport.current=link;
   await link.start(remote??undefined);
  }catch{finish();}
 }
 async function save(){
  const key=session.documentKey;
  if(!key||!active()||saving||!title.trim()||!validCopy)return;
  setSaving(true);setNotice("");
  try{
   await accountDocumentStorage(session.ownerId,key,active).saveDocument({
    id:crypto.randomUUID(),text:copy,title:title.trim(),revision:0,updated:0
   },null);
   if(active()){setSnapshot(false);setCopy("");setTitle("");setNotice(tr("தமிழ் ஆவணத்தில் மறையாக்கிச் சேமிக்கப்பட்டது.","Encrypted copy saved in Tamil Docs."));}
  }catch{if(active())setNotice(tr("சேமிக்க முடியவில்லை.","Save failed. Your review is still open."));}
  finally{if(live.current)setSaving(false);}
 }
 return <section className="space-y-2 rounded border p-3 text-sm">
  <p className="break-all">Fingerprint · {fingerprint}</p>
  {phase==="waiting"?<>
   <p>{tr("வேறு நம்பகமான வழியில் கைரேகையைச் சரிபார்க்கவும். நேரடி உரை இணைப்பு உங்கள் பிணைய முகவரியை மற்றவருக்கும் சிக்னல் சேவைக்கும் காட்டலாம். ஒலி, காணொளி இல்லை.","Compare this fingerprint over a trusted channel. Direct text may expose network addresses to the peer and signaling service. No microphone or camera.")}</p>
   <button className="rounded border p-2" disabled={direction==="incoming"&&remote?.type!=="offer"} onClick={()=>void start()}>
    {direction==="outgoing"?tr("நேரடி உரையைத் தொடங்கு","Start direct text"):tr("நேரடி உரையை ஏற்கவும்","Accept direct text")}
   </button>
  </>:phase==="starting"?<p role="status">{tr("இணைக்கிறது…","Connecting text channel…")}</p>:<>
   <p>{tr("கடைசி 20 செய்திகள் மட்டும். இணைப்பு முடிந்தால் சேமிக்காத உரைகள் அழியும்.","Only the last 20 messages are shown. Unsaved text clears when this session ends.")}</p>
   <fieldset className="rounded border p-2 space-y-2">
    <legend>{tr("உரைக் கோப்பு","Text file")} · UTF-8 .txt · 12 KiB</legend>
    {!transfer&&<LocalDocumentReview language={language} disabled={picker||!!copy} active={active} byteLimit={MAX_FILE_BYTES}
     apply={({text})=>{
      if(!transport.current||!active())return false;
      void transport.current.files.prepare(new File([text],"shared.txt",{type:"text/plain"}));
      return true;
     }}/>}
    {!transfer?<label>{tr("கோப்பைத் தேர்ந்தெடு","Choose text file")}
     <input type="file" accept=".txt" onChange={e=>{
      const file=e.target.files?.[0];e.target.value="";
      if(file)void transport.current?.files.prepare(file);
     }}/>
    </label>:<>
     <p className="break-all"><bdi>{transfer.file.name}</bdi> · {transfer.file.size} {tr("பைட்டுகள்","bytes")}</p>
     {"text" in transfer&&<pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words">{transfer.text}</pre>}
     {transfer.phase==="preview"&&<>
      <p>{tr("பெயர், அளவு, SHA-256 முதலில் பகிரப்படும். ஏற்ற பிறகு உரை அனுப்பப்படும்.","The offer shares the name, size and SHA-256. Text follows only after acceptance.")}</p>
      <button onClick={()=>transport.current?.files.offer()}>{tr("கோப்பை வழங்கு","Offer file")}</button>
     </>}
     {transfer.phase==="incoming"&&<button onClick={()=>transport.current?.files.accept()}>{tr("கோப்பை ஏற்று படி","Accept file for review")}</button>}
     {transfer.phase==="review"&&<button disabled={!!copy||picker||saving} onClick={()=>{
      if(!active())return;
      transport.current?.files.cancel();setNotice("");setSnapshot(false);
      setTitle(transfer.file.name);setCopy(transfer.text);
     }}>{tr("ஆவண நகலைச் சரிபார்","Review file in Tamil Docs")}</button>}
     {["sending","receiving","offered"].includes(transfer.phase)&&<p role="status">{tr("காத்திருக்கிறது…","Transfer pending…")}</p>}
     <button onClick={()=>transport.current?.files.cancel()}>{transfer.phase==="incoming"?tr("மறுக்கவும்","Decline file"):tr("மூடு","Close transfer")}</button>
    </>}
   </fieldset>
   <ol aria-live="polite" className="max-h-48 overflow-auto">{history.map((item,i)=><li key={i} className="border-b py-2">
    <label><input type="checkbox" checked={item.selected} disabled={!!copy||picker}
     onChange={()=>setHistory(old=>old.map(entry=>entry===item?{...entry,selected:!entry.selected}:entry))}/>
     {tr("வரலாற்றில் சேர்","Include in transcript")} · <time>{item.at}</time></label>{" "}
    <b>{item.mine?tr("நான்","Me"):tr("நண்பர்","Peer")}</b>
    <p className="whitespace-pre-wrap break-words">{item.text}</p>
    {!item.mine&&<button disabled={!!copy||picker} className="rounded border p-1" onClick={()=>{setCopy(item.text);setTitle("");setNotice("");}}>{tr("நகலைச் சரிபார்","Review a copy")}</button>}
   </li>)}</ol>
   <button disabled={!!copy||picker||!history.some(item=>item.selected)} onClick={()=>{
    if(!active())return;
    const entries=history.filter(item=>item.selected).map(item=>{
     const speaker=item.mine?tr("நான்","Me"):tr("நண்பர்","Peer");
     const quoted=item.text.split(/\r\n?|[\n\u0085\u2028\u2029]/).map(line=>"> "+line).join("\n");
     return item.at+" · "+speaker+"\n"+quoted;
    });
    setCopy(["My Connect · "+fingerprint,...entries].join("\n\n"));
    setSnapshot(true);setTitle("");setNotice("");
    setHistory(old=>old.map(item=>({...item,selected:false})));
   }}>{tr("தேர்ந்த உரையாடலைச் சரிபார்","Review selected transcript")}</button>
   <button disabled={!!copy||picker||!!draft} onClick={()=>{setNotice("");setPicker(true);}}>{tr("தமிழ் ஆவணத்திலிருந்து தேர்ந்தெடு","Choose from Tamil Docs")}</button>
   {picker&&<DocumentExcerpt session={session} active={active} language={language} close={()=>setPicker(false)}
    stage={value=>{setDraft(value);setPicker(false);}}/>}
   <textarea disabled={picker} className="w-full rounded border p-2" aria-label={tr("செய்தி","Message")} maxLength={8192} value={draft} onChange={e=>setDraft(e.target.value)}/>
   <p className="text-xs">{new TextEncoder().encode(draft).length}/8192 UTF-8 {tr("பைட்டுகள்","bytes")}</p>
   <button className="rounded border p-2" disabled={!validPeerText(draft)} onClick={()=>{
    if(!transport.current)return;
    try{transport.current.send(draft);append(true,draft);setDraft("");}
    catch{setNotice(tr("அனுப்ப முடியவில்லை.","Unable to send. Try again."));}
   }}>{tr("உரையை அனுப்பு","Send text")}</button>
   {copy&&<div className="space-y-2">
    <input className="w-full rounded border p-2" aria-label={tr("ஆவணத் தலைப்பு","Document title")} maxLength={200} disabled={saving} value={title} onChange={e=>setTitle(e.target.value)}/>
    <pre className="max-h-36 overflow-auto whitespace-pre-wrap break-words">{copy}</pre>
    {snapshot?<p>{tr("இந்த நகல் இணைப்பு முடிந்த பின்னும் தமிழ் ஆவணங்களில் இருக்கும்.","This local copy stays in Tamil Docs after disconnect.")}</p>:
     <TamilTextReview text={copy} language={language} disabled={saving} apply={setCopy}/>}
    <button className="rounded border p-2" disabled={saving||!title.trim()||!validCopy} onClick={()=>void save()}>{tr("மறையாக்கிய நகலைச் சேமி","Save encrypted copy")}</button>
    <button disabled={saving} onClick={()=>{setSnapshot(false);setCopy("");setTitle("");}}>{tr("ரத்து செய்","Discard copy")}</button>
   </div>}
   {notice&&<p role="status">{notice}</p>}
  </>}
 </section>;
}
