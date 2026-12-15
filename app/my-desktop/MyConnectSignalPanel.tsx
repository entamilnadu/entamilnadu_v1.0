"use client";
import {useEffect,useRef,useState} from "react";
import type {VaultSession} from "@/lib/desktop-vault/session";
import type {PeerIdentity,PeerEnvelope} from "@/lib/my-connect/peer-identity";
import {signPeerEnvelope} from "@/lib/my-connect/peer-identity";
import {PeerReplayGuard} from "@/lib/my-connect/replay-guard";
import {peerSignalBodySchema,verifyPeerSignalEnvelope,type PeerSignalBody} from "@/lib/my-connect/signaling";
type Signal={id:string;fromUserId:string;publicKey:string;fingerprint:string;envelope:PeerEnvelope};
export default function MyConnectSignalPanel({owner,identity,session,epoch,language}:{owner:string;identity:PeerIdentity;session:VaultSession;epoch:number;language:"ta"|"en"}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [peerId,setPeerId]=useState(""),[incoming,setIncoming]=useState<Signal[]>([]),[status,setStatus]=useState(""),[busy,setBusy]=useState(false);
 const guard=useRef(new PeerReplayGuard()),sequence=useRef(0),polling=useRef(false),alive=useRef(true);
 async function send(recipientId:string,body:PeerSignalBody){
  if(!session.isCurrentEpoch(epoch)||!alive.current)throw Error("Vault locked");
  const next=Math.max(Date.now(),sequence.current+1);sequence.current=next;
  const envelope=await signPeerEnvelope(identity,next,recipientId,body);
  if(!session.isCurrentEpoch(epoch)||!alive.current)throw Error("Vault locked");
  const response=await fetch("/api/connect/signals",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify({recipientId,envelope})});
  if(!response.ok){const result=await response.json().catch(()=>null);throw Error(typeof result?.error==="string"?result.error:"Could not send peer signal");}
 }
 async function poll(signal:AbortSignal){
  if(polling.current||signal.aborted||document.visibilityState!=="visible"||!session.isCurrentEpoch(epoch))return;
  polling.current=true;
  try{
   const response=await fetch("/api/connect/signals",{credentials:"same-origin",cache:"no-store",signal});
   if(!response.ok)throw Error(response.status===503?tr("சிக்னலிங் சேவை இன்னும் தயாராகவில்லை. SQL migration தேவைப்படலாம்.","Signaling service unavailable; its manual SQL migration may be required."):"Could not read My Connect inbox");
   const result=await response.json() as {signals?:Signal[]};
   if(!Array.isArray(result.signals)||!session.isCurrentEpoch(epoch)||signal.aborted)return;
   // Verify against a tentative replay state. Commit it only after the inbox
   // acknowledgment succeeds, so a transient DELETE failure cannot consume a
   // valid signal and make the next poll classify it as a replay.
   const nextGuard=guard.current.copy();
   const accepted:Signal[]=[];
   for(const item of result.signals.slice(0,20)){
    if(!item||typeof item.id!=="string"||typeof item.fromUserId!=="string"||!item.envelope)continue;
    if(await verifyPeerSignalEnvelope(item.publicKey,item.fingerprint,item.fromUserId,owner,item.envelope,nextGuard))accepted.push(item);
   }
   if(signal.aborted||!session.isCurrentEpoch(epoch))return;
   if(result.signals.length){
    const ack=await fetch("/api/connect/signals",{method:"DELETE",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",signal,body:JSON.stringify({ids:result.signals.slice(0,20).map(x=>x.id)})});
    if(!ack.ok)throw Error("Could not acknowledge peer signals");
    if(!signal.aborted&&session.isCurrentEpoch(epoch))guard.current=nextGuard;
    const pings=accepted.filter(x=>peerSignalBodySchema.parse(x.envelope.payload.body).type==="ping");
    const pongs=accepted.filter(x=>peerSignalBodySchema.parse(x.envelope.payload.body).type==="pong");
    if(pongs.length)setStatus(tr("Peer இணைப்பு சோதனைக்கு பதில் வந்தது.","Peer connection test response received."));
    if(pings.length)setIncoming(old=>[...pings,...old].slice(0,10));
   }
  }catch(error){if(!signal.aborted&&alive.current)setStatus(error instanceof Error?error.message:"Signaling unavailable");}
  finally{polling.current=false;}
 }
 useEffect(()=>{
  alive.current=true;const controller=new AbortController();
  const tick=()=>{if(document.visibilityState==="visible")void poll(controller.signal);else{setIncoming([]);guard.current.reset();}};
  void poll(controller.signal);const timer=window.setInterval(tick,5000);document.addEventListener("visibilitychange",tick);
  return()=>{alive.current=false;controller.abort();window.clearInterval(timer);document.removeEventListener("visibilitychange",tick);setIncoming([]);guard.current.reset();};
 },[owner,identity,session,epoch]);
 async function sendPing(){
  const id=peerId.trim();
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)||id===owner){setStatus(tr("சரியான வேறு கணக்கு UUID தேவை.","Enter another account's valid UUID."));return;}
  setBusy(true);setStatus("");try{await send(id,{type:"ping"});setStatus(tr("இரண்டு நிமிட இணைப்பு சோதனை அனுப்பப்பட்டது.","Two-minute connection test sent."));}catch(error){setStatus(error instanceof Error?error.message:"Send failed");}finally{setBusy(false);}
 }
 async function accept(signal:Signal){
  setBusy(true);try{await send(signal.fromUserId,{type:"pong",replyTo:signal.id});setIncoming(old=>old.filter(x=>x.id!==signal.id));setStatus(tr("Peer இணைப்பு சோதனைக்கு பதில் அனுப்பப்பட்டது.","Peer connection test response sent."));}catch(error){setStatus(error instanceof Error?error.message:"Reply failed");}finally{setBusy(false);}
 }
 return <section className="space-y-3 rounded border p-3">
  <h3 className="font-semibold">{tr("பாதுகாப்பான peer சிக்னலிங்","Secure peer signaling")}</h3>
  <p className="text-xs">{tr("கணக்கு UUID மூலம் குறுகியகால கையொப்பமிட்ட ping/pong சோதனை. செய்தி உள்ளடக்கம் அல்லது தனிப்பட்ட விசைகள் சேமிக்கப்படாது. சிக்னலிங் metadata சேவையகத்தில் அதிகபட்சம் இரண்டு நிமிடங்கள் இருக்கும்.","Short-lived signed ping/pong by account UUID. No chat content or private keys are stored. Signaling metadata is queued on the server for at most two minutes.")}</p>
  <label className="block text-sm">{tr("Peer கணக்கு UUID","Peer account UUID")}<input className="mt-1 w-full rounded border p-2 text-sm" value={peerId} onChange={e=>setPeerId(e.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" autoComplete="off"/></label>
  <button type="button" className="rounded border px-3 py-2 text-sm" disabled={busy||!session.isCurrentEpoch(epoch)} onClick={()=>void sendPing()}>{tr("இணைப்பைச் சோதி","Test connection")}</button>
  {incoming.map(item=><div key={item.id} className="space-y-2 rounded border p-2 text-xs">
   <p className="break-all">{tr("உள்வரும் peer கோரிக்கை","Incoming peer request")}: {item.fromUserId}</p><p className="break-all">Fingerprint: {item.fingerprint}</p>
   <p>{tr("ஏற்கும் முன் fingerprint-ஐ வேறு நம்பகமான வழியில் ஒப்பிடவும்.","Compare the fingerprint through another trusted channel before accepting.")}</p>
   <button type="button" disabled={busy} className="rounded border px-2 py-1" onClick={()=>void accept(item)}>{tr("கையொப்பமிட்ட பதிலை ஏற்று அனுப்பு","Accept and send signed response")}</button>
  </div>)}
  {status&&<p role="status" className="break-words text-xs">{status}</p>}
 </section>;
}