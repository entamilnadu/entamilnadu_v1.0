"use client";
import {useEffect,useRef,useState} from "react";
import type {VaultSession} from "@/lib/desktop-vault/session";
import type {PeerIdentity,PeerEnvelope} from "@/lib/my-connect/peer-identity";
import {signPeerEnvelope} from "@/lib/my-connect/peer-identity";
import {PeerReplayGuard} from "@/lib/my-connect/replay-guard";
import {peerSignalBodySchema,verifyPeerSignalEnvelope,type PeerSignalBody} from "@/lib/my-connect/signaling";
import {transitionPeerCall,type PeerCallState} from "@/lib/my-connect/call-lifecycle";
import PeerTextPanel from "./PeerTextPanel";
import {textDescription,type Description} from "@/lib/my-connect/peer-text";
import {applyVerifiedPeerCallControl,canApplyPeerCallNegotiation} from "@/lib/my-connect/call-signals";
type Signal={id:string;fromUserId:string;publicKey:string;fingerprint:string;envelope:PeerEnvelope};
const preview=process.env.NEXT_PUBLIC_MY_CONNECT_TEXT_PREVIEW==="true";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export default function MyConnectSignalPanel({owner,identity,session,epoch,language}:{owner:string;identity:PeerIdentity;session:VaultSession;epoch:number;language:"ta"|"en"}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [peerId,setPeerId]=useState(""),[incoming,setIncoming]=useState<Signal[]>([]),[status,setStatus]=useState(""),[busy,setBusy]=useState(false),[call,setCall]=useState<PeerCallState>({status:"idle"});
 const callRef=useRef<PeerCallState>({status:"idle"}),guard=useRef(new PeerReplayGuard()),sequence=useRef(0),polling=useRef(false),alive=useRef(true);
 const pinned=useRef(""),[remote,setRemote]=useState<Description|null>(null);
 const requests=useRef<AbortController|null>(null);
 function commitCall(next:PeerCallState){
  if(next.status==="idle"){pinned.current="";setRemote(null);}
  callRef.current=next;setCall(next);
 }
 function isCurrentOutgoingCall(callId:string):boolean{const current:PeerCallState=callRef.current;return current.status==="outgoing-ringing"&&current.callId===callId;}
 async function send(recipientId:string,body:PeerSignalBody){
  const signal=requests.current?.signal;
  if(!signal||signal.aborted||session.ownerId!==owner||identity.owner!==owner||!session.isCurrentEpoch(epoch)||!alive.current)throw Error("Vault locked");
  sequence.current=Math.max(Date.now(),sequence.current+1);
  const envelope=await signPeerEnvelope(identity,sequence.current,recipientId,body);
  if(signal.aborted||!session.isCurrentEpoch(epoch)||!alive.current)throw Error("Vault locked");
  if((body.type==="offer"||body.type==="answer")&&!canApplyPeerCallNegotiation(callRef.current,body,recipientId))throw Error("Session ended");
  const response=await fetch("/api/connect/signals",{method:"POST",signal,redirect:"error",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify({recipientId,envelope})});
  if(!alive.current||!session.isCurrentEpoch(epoch))throw Error("Vault locked");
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
   const batch=result.signals.slice(0,20),nextGuard=guard.current.copy(),accepted:Array<{signal:Signal;body:PeerSignalBody}>=[];
   // Never acknowledge an envelope that failed signature/replay/shape verification:
   // a transient verification failure must not destroy a later valid retry.
   for(const item of batch){
    if(signal.aborted||!session.isCurrentEpoch(epoch))return;
    if(!item||typeof item.id!=="string"||typeof item.fromUserId!=="string"||typeof item.publicKey!=="string"||typeof item.fingerprint!=="string"||!item.envelope)continue;
    if(!await verifyPeerSignalEnvelope(item.publicKey,item.fingerprint,item.fromUserId,owner,item.envelope,nextGuard))continue;
    const parsed=peerSignalBodySchema.safeParse(item.envelope.payload.body);
    if(!parsed.success)continue;
    accepted.push({signal:item,body:parsed.data});
   }
   if(signal.aborted||!session.isCurrentEpoch(epoch))return;
   if(accepted.length){
    // Acknowledge only envelopes that are fully verified and understood.
    const ack=await fetch("/api/connect/signals",{method:"DELETE",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",signal,body:JSON.stringify({ids:accepted.map(x=>x.signal.id)})});
    if(!ack.ok)throw Error("Could not acknowledge verified peer signals");
    if(signal.aborted||!session.isCurrentEpoch(epoch))return;
    // Commit tentative replay state only after server acknowledgment succeeds.
    guard.current=nextGuard;let next=callRef.current;const pings:Signal[]=[];
    for(const {signal:item,body} of accepted){
     if(body.type==="ping"){pings.push(item);continue;}
     if(body.type==="pong"){setStatus(tr("Peer இணைப்பு சோதனைக்கு பதில் வந்தது.","Peer connection test response received."));continue;}
     if(body.type==="invite"||body.type==="accept"||body.type==="reject"||body.type==="hangup"){
      if(next.status!=="idle"&&pinned.current&&item.fingerprint!==pinned.current)continue;
      const updated=applyVerifiedPeerCallControl(next,body,item.fromUserId,item.envelope.payload.issuedAt,Date.now());
      if(updated!==next){
       pinned.current=updated.status==="idle"?"":item.fingerprint;
       setRemote(null);next=updated;
      }
     }else if(preview&&next.status==="connecting"&&pinned.current===item.fingerprint&&
      canApplyPeerCallNegotiation(next,body,item.fromUserId)&&
      body.type===(next.direction==="incoming"?"offer":"answer")){
      try{
       const description=textDescription(body,next.callId,body.type);
       setRemote(old=>old??description);
      }catch{continue;}
     }
    }
    commitCall(next);if(pings.length)setIncoming(old=>[...pings,...old].slice(0,10));
   }
  }catch(error){if(!signal.aborted&&alive.current)setStatus(error instanceof Error?error.message:"Signaling unavailable");}
  finally{polling.current=false;}
 }
 useEffect(()=>{
  alive.current=true;const controller=new AbortController();requests.current=controller;
  const tick=()=>{if(document.visibilityState==="visible")void poll(controller.signal);else{setIncoming([]);commitCall({status:"idle"});}};
  const unsubscribe=session.subscribeLock(()=>{controller.abort();commitCall({status:"idle"});setIncoming([]);setPeerId("");setStatus("");});
  void poll(controller.signal);const timer=window.setInterval(tick,4000);document.addEventListener("visibilitychange",tick);
  return()=>{alive.current=false;unsubscribe();controller.abort();window.clearInterval(timer);document.removeEventListener("visibilitychange",tick);setIncoming([]);guard.current.reset();commitCall({status:"idle"});};
 },[owner,identity,session,epoch]);
 useEffect(()=>{
  if(call.status!=="incoming-ringing"&&call.status!=="outgoing-ringing")return;
  const timer=window.setInterval(()=>{const next=transitionPeerCall(callRef.current,{type:"timeout",now:Date.now()});if(next!==callRef.current){commitCall(next);setStatus(tr("அழைப்பு நேரம் முடிந்தது.","Call invitation timed out."));}},500);
  return()=>window.clearInterval(timer);
 },[call.status,call.status==="idle"?"":call.callId]);
 function validPeer(value:string){const id=value.trim();return UUID.test(id)&&id!==owner?id:null;}
 async function sendPing(){const id=validPeer(peerId);if(!id){setStatus(tr("சரியான வேறு கணக்கு UUID தேவை.","Enter another account's valid UUID."));return;}setBusy(true);try{await send(id,{type:"ping"});setStatus(tr("இரண்டு நிமிட இணைப்பு சோதனை அனுப்பப்பட்டது.","Two-minute connection test sent."));}catch(error){setStatus(error instanceof Error?error.message:"Send failed");}finally{setBusy(false);}}
 async function startCall(){
  const id=validPeer(peerId);if(!id){setStatus(tr("சரியான வேறு கணக்கு UUID தேவை.","Enter another account's valid UUID."));return;}if(callRef.current.status!=="idle")return;
  const callId=crypto.randomUUID(),started=transitionPeerCall({status:"idle"},{type:"start-outgoing",callId,peerId:id,now:Date.now()});if(started.status!=="outgoing-ringing")return;
  // Reserve the single-call slot before awaiting the network so a concurrent inbox poll cannot install an incoming call over this outgoing one.
  commitCall(started);setBusy(true);try{await send(id,{type:"invite",callId});if(isCurrentOutgoingCall(callId))setStatus(tr("அழைப்பு அழைப்பிதழ் அனுப்பப்பட்டது. பதிலுக்காக காத்திருக்கிறது.","Call invitation sent. Waiting for consent."));}catch(error){if(isCurrentOutgoingCall(callId))commitCall({status:"idle"});setStatus(error instanceof Error?error.message:"Call invitation failed");}finally{setBusy(false);}
 }
 async function answerCall(accept:boolean){
  const current=callRef.current;if(current.status!=="incoming-ringing")return;setBusy(true);
  try{await send(current.peerId,accept?{type:"accept",callId:current.callId}:{type:"reject",callId:current.callId});if(callRef.current!==current)return;commitCall(accept?transitionPeerCall(current,{type:"accept-incoming",callId:current.callId,now:Date.now()}):transitionPeerCall(current,{type:"reject-incoming",callId:current.callId}));setStatus(accept?tr("அழைப்பை ஏற்றுள்ளீர்கள். ஊடக இணைப்பு இன்னும் செயல்படுத்தப்படவில்லை.","Call accepted. Media transport is not implemented yet."):tr("அழைப்பு நிராகரிக்கப்பட்டது.","Call rejected."));}
  catch(error){setStatus(error instanceof Error?error.message:"Could not answer call");}finally{setBusy(false);}
 }
 async function endCall(){
  const current=callRef.current;if(current.status==="idle")return;
  commitCall({status:"idle"});setBusy(true);
  try{
   await send(current.peerId,{type:"hangup",callId:current.callId});
   setStatus(tr("இணைப்பு முடிந்தது.","Session ended."));
  }catch{setStatus(tr("இணைப்பு இங்கு முடிந்தது.","Session closed locally."));}
  finally{setBusy(false);}
 }
 async function acceptPing(item:Signal){setBusy(true);try{await send(item.fromUserId,{type:"pong",replyTo:item.id});setIncoming(old=>old.filter(x=>x.id!==item.id));setStatus(tr("Peer இணைப்பு சோதனைக்கு பதில் அனுப்பப்பட்டது.","Peer connection test response sent."));}catch(error){setStatus(error instanceof Error?error.message:"Reply failed");}finally{setBusy(false);}}
 const callLabel=call.status==="idle"?"":call.status==="incoming-ringing"?tr("உள்வரும் அழைப்பு","Incoming call"):call.status==="outgoing-ringing"?tr("அழைப்பு பதிலுக்காக காத்திருக்கிறது","Outgoing call — ringing"):call.status==="connecting"&&preview?tr("உரை இணைப்புக்கு தனி ஒப்புதல் தேவை","Separate text consent required"):call.status==="connecting"?tr("ஒப்புதல் கிடைத்தது; ஊடக போக்குவரத்து கிடைக்கவில்லை","Consent received; media transport unavailable"):tr("இணைக்கப்பட்டது","Connected");
 return <section className="space-y-3 rounded border p-3">
  <h3 className="font-semibold">{tr("பாதுகாப்பான peer சிக்னலிங்","Secure peer signaling")}</h3>
  <p className="text-xs">{tr("கையொப்பமிட்ட அழைப்புகள். ஒலி, காணொளி இல்லை. சிக்னல்கள் இரண்டு நிமிடங்கள் வரை சேமிக்கப்படும்.","Signed invitations only. No audio or video. Signals expire within two minutes.")}</p>
  <label className="block text-sm">{tr("Peer கணக்கு UUID","Peer account UUID")}<input className="mt-1 w-full rounded border p-2 text-sm" value={peerId} onChange={e=>setPeerId(e.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" autoComplete="off"/></label>
  <div className="flex flex-wrap gap-2"><button type="button" className="rounded border px-3 py-2 text-sm" disabled={busy||!session.isCurrentEpoch(epoch)} onClick={()=>void sendPing()}>{tr("இணைப்பைச் சோதி","Test connection")}</button><button type="button" className="rounded border px-3 py-2 text-sm" disabled={busy||!session.isCurrentEpoch(epoch)||call.status!=="idle"} onClick={()=>void startCall()}>{tr("அழை","Call")}</button></div>
  {call.status!=="idle"&&<div className="space-y-2 rounded border p-2 text-sm" aria-live="polite"><p className="font-medium">{callLabel}</p><p className="break-all text-xs">{call.peerId}</p>{call.status==="incoming-ringing"&&<div className="flex gap-2"><button type="button" disabled={busy} className="rounded border px-3 py-1" onClick={()=>void answerCall(true)}>{tr("ஏற்க","Accept")}</button><button type="button" disabled={busy} className="rounded border px-3 py-1" onClick={()=>void answerCall(false)}>{tr("நிராகரி","Reject")}</button></div>}<button type="button" disabled={busy} className="rounded border px-3 py-1" onClick={()=>void endCall()}>{tr("அழைப்பை முடி","End call")}</button></div>}
  {preview&&(call.status==="connecting"||call.status==="connected")&&pinned.current&&<PeerTextPanel
   key={call.callId} callId={call.callId} direction={call.direction} session={session} epoch={epoch}
   language={language} fingerprint={pinned.current} remote={remote}
   signal={async body=>{
    if(!canApplyPeerCallNegotiation(callRef.current,body,call.peerId))throw Error("Session ended");
    await send(call.peerId,body);
   }}
   connected={()=>commitCall(transitionPeerCall(callRef.current,{type:"transport-connected",callId:call.callId,now:Date.now()}))}
   end={()=>{if(callRef.current.status!=="idle"&&callRef.current.callId===call.callId)void endCall();}}
  />}
  {incoming.map(item=><div key={item.id} className="space-y-2 rounded border p-2 text-xs"><p className="break-all">{tr("உள்வரும் peer சோதனை","Incoming peer test")}: {item.fromUserId}</p><p className="break-all">Fingerprint: {item.fingerprint}</p><p>{tr("ஏற்கும் முன் fingerprint-ஐ வேறு நம்பகமான வழியில் ஒப்பிடவும்.","Compare the fingerprint through another trusted channel before accepting.")}</p><button type="button" disabled={busy} className="rounded border px-2 py-1" onClick={()=>void acceptPing(item)}>{tr("பதில் அனுப்பு","Reply")}</button></div>)}
  {status&&<p role="status" className="break-words text-xs">{status}</p>}
 </section>;
}
