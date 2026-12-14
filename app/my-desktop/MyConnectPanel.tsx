"use client";
import {useEffect,useRef,useState} from "react";
import type {VaultSession} from "@/lib/desktop-vault/session";
import {ensurePeerIdentity,type PeerIdentity} from "@/lib/my-connect/peer-identity";
import MyConnectSignalPanel from "./MyConnectSignalPanel";
import PrivateMcpConsentPanel from "./PrivateMcpConsentPanel";
type PublicIdentity={publicKey:string;fingerprint:string};
export default function MyConnectPanel({owner,vaultKey,session,epoch,language,privateMcpEnabled}:{owner:string;vaultKey:CryptoKey;session:VaultSession;epoch:number;language:"ta"|"en";privateMcpEnabled:boolean}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [identity,setIdentity]=useState<PublicIdentity|null>(null);
 const localIdentity=useRef<PeerIdentity|null>(null);
 const [status,setStatus]=useState<"loading"|"unregistered"|"registered"|"rotation"|"error">("loading");
 const [consent,setConsent]=useState(false);
 const [message,setMessage]=useState("");
 const request=useRef<AbortController|null>(null);
 const live=useRef(true);
 useEffect(()=>{
  live.current=true;
  let active=true;
  const controller=new AbortController();
  request.current=controller;
  localIdentity.current=null;setIdentity(null);setStatus("loading");setConsent(false);setMessage("");
  async function initialize(){
   try{
    const peer=await ensurePeerIdentity(owner,vaultKey,()=>session.isCurrentEpoch(epoch));
    if(!active||!session.isCurrentEpoch(epoch))return;
    localIdentity.current=peer;
    const local={publicKey:peer.publicKey,fingerprint:peer.fingerprint};
    setIdentity(local);
    // Read the registry first. Publishing even a public key is an account-linked identity action.
    const response=await fetch("/api/connect/identity",{method:"GET",credentials:"same-origin",cache:"no-store",signal:controller.signal});
    if(!response.ok)throw Error(response.status===503?"Identity registry migration or server configuration is unavailable.":response.status===403?"My Connect is disabled by account policy.":"Could not read this account's peer identity.");
    const result=await response.json() as {identity:PublicIdentity|null};
    if(!active||!session.isCurrentEpoch(epoch))return;
    if(!result.identity){setStatus("unregistered");setMessage(tr("உள்ளக அடையாளம் தயாராக உள்ளது; சேவையகத்தில் இன்னும் பதிவு செய்யப்படவில்லை.","Local identity is ready; it has not been published to the account registry."));return;}
    if(result.identity.publicKey===local.publicKey&&result.identity.fingerprint===local.fingerprint){
     setStatus("registered");setMessage(tr("இந்தக் கணக்கின் பொது அடையாளம் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது.","This account's public identity is already registered."));
    }else{
     setStatus("rotation");setMessage(tr("சேவையகத்தில் வேறு பொது அடையாளம் உள்ளது. இந்த உலாவியின் விசையைப் பதிவு செய்வது ஏற்கனவே உள்ள peer இணைப்புகளை மாற்றும்.","A different public identity is registered. Replacing it with this browser's key changes the identity existing peers must verify."));
    }
   }catch(error){
    if(active&&!controller.signal.aborted){setStatus("error");setMessage(error instanceof Error?error.message:"Peer identity unavailable");}
   }
  }
  void initialize();
  return()=>{active=false;live.current=false;controller.abort();request.current?.abort();request.current=null;};
 },[owner,vaultKey,session,epoch]);
 async function registerIdentity(replace=false){
  if(!identity||!consent||!session.isCurrentEpoch(epoch))return;
  if(replace&&!window.confirm(tr("சேவையகத்தில் உள்ள பொது விசையை இந்த உலாவியின் உள்ளக மறையாக்கப்பட்ட விசையால் மாற்றவா? மற்ற சாதனங்கள் fingerprint-ஐ மீண்டும் சரிபார்க்க வேண்டும்.","Replace the server's registered public key with this browser's locally encrypted key? Existing peers must verify the fingerprint again.")))return;
  if(!session.isCurrentEpoch(epoch))return;
  const controller=new AbortController();request.current?.abort();request.current=controller;
  setStatus("loading");setMessage("");
  try{
   const response=await fetch("/api/connect/identity",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",signal:controller.signal,body:JSON.stringify({publicKey:identity.publicKey,fingerprint:identity.fingerprint,...(replace?{rotate:true}:{})})});
   if(response.status===409){if(live.current){setStatus("rotation");setConsent(false);setMessage(tr("வேறு பொது அடையாளம் பதிவு செய்யப்பட்டுள்ளது. மாற்ற விரும்பினால் தனியாக உறுதிப்படுத்தவும்.","A different public identity is registered. Confirm replacement separately if you want to continue."));}return;}
   if(!response.ok)throw Error(response.status===503?"Identity registry migration or server configuration is unavailable.":"Could not register this account's peer identity.");
   const result=await response.json() as {identity:PublicIdentity};
   if(!live.current||!session.isCurrentEpoch(epoch))return;
   if(result.identity?.publicKey!==identity.publicKey||result.identity?.fingerprint!==identity.fingerprint)throw Error("Registry returned a different peer identity");
   setStatus("registered");setConsent(false);setMessage(tr("பொது அடையாளம் உங்கள் ஒப்புதலுடன் பதிவு செய்யப்பட்டது. தனிப்பட்ட விசை உலாவியிலேயே மறையாக்கமாக உள்ளது.","Public identity registered with your consent. The private key remains encrypted in this browser."));
  }catch(error){
   if(live.current&&!controller.signal.aborted){setStatus("error");setMessage(error instanceof Error?error.message:"Peer identity registration failed");}
  }finally{if(request.current===controller)request.current=null;}
 }
 async function copy(){
  if(!identity)return;
  try{await navigator.clipboard.writeText(JSON.stringify({version:1,publicKey:identity.publicKey,fingerprint:identity.fingerprint},null,2));if(live.current)setMessage(tr("பொது அடையாளம் நகலெடுக்கப்பட்டது.","Public identity copied."));}
  catch{if(live.current)setMessage(tr("நகலெடுக்க முடியவில்லை; உலாவி clipboard அனுமதியைச் சரிபார்க்கவும்.","Clipboard access unavailable; check browser permission."));}
 }
 return <section className="space-y-3 rounded border border-line p-4">
  <h2 className="text-lg font-semibold">{tr("என் தொடர்பு","My Connect")}</h2>
  <p className="text-sm">{tr("உங்கள் P-256 peer identity தனிப்பட்ட பெட்டகச் சாவியால் மறையாக்கப்பட்டு இந்தக் கணக்கிற்காக உலாவியில் சேமிக்கப்படுகிறது. சேவையகத்தில் பொது விசை மற்றும் fingerprint மட்டுமே பதிவு செய்யப்படும்; அதற்கும் உங்கள் தனிப்பட்ட ஒப்புதல் தேவை.","Your P-256 peer identity is encrypted with this account's vault key and stored locally. Only the public key and fingerprint are sent to the server, and only after your explicit consent.")}</p>
  {status==="loading"?<p role="status">{tr("உள்ளக அடையாளம் மற்றும் பதிவு நிலை சரிபார்க்கப்படுகிறது…","Checking local identity and registry status…")}</p>:null}
  {identity&&status!=="error"&&<div className="space-y-2"><p className="break-all text-xs"><strong>Fingerprint:</strong> {identity.fingerprint}</p><p className="break-all text-xs"><strong>Public key:</strong> {identity.publicKey}</p><button className="rounded border px-3 py-2" onClick={()=>void copy()}>{tr("பொது அடையாளத்தைப் பகிர நகலெடு","Copy public identity to share")}</button></div>}
  {(status==="unregistered"||status==="rotation")&&identity&&<div className="space-y-2">
   <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>{status==="rotation"?tr("இந்த உலாவியின் பொது விசையால் சேவையகப் பதிவை மாற்ற நான் ஒப்புக்கொள்கிறேன்; ஏற்கனவே உள்ள peer-கள் fingerprint-ஐ மீண்டும் சரிபார்க்க வேண்டும்.","I consent to replacing the server registry with this browser's public key; existing peers will need to verify its fingerprint again."):tr("இந்தக் கணக்குடன் இணைக்க என் பொது விசை மற்றும் fingerprint-ஐ சேவையகத்தில் பதிவு செய்ய நான் ஒப்புக்கொள்கிறேன். தனிப்பட்ட விசை அனுப்பப்படாது.","I consent to registering my public key and fingerprint with this account. The private key will not be sent.")}</span></label>
   <button className="rounded border px-3 py-2" disabled={!consent} onClick={()=>void registerIdentity(status==="rotation")}>{status==="rotation"?tr("இந்த உலாவி அடையாளத்தைப் பதிவு செய்","Replace with this browser's identity"):tr("பொது அடையாளத்தைப் பதிவு செய்","Register public identity")}</button>
  </div>}
  {status==="registered"&&message&&<p role="status" className="text-sm">{message}</p>}
  {status==="error"&&<p role="alert" className="text-sm">{message}</p>}
  {status==="rotation"&&message&&<p role="status" className="text-sm">{message}</p>}
  {status==="registered"&&localIdentity.current&&<MyConnectSignalPanel owner={owner} identity={localIdentity.current} session={session} epoch={epoch} language={language}/>}
  {privateMcpEnabled?<PrivateMcpConsentPanel owner={owner} vaultKey={vaultKey} session={session} epoch={epoch} language={language}/>:<p className="text-xs">{tr("தனிப்பட்ட MCP ஒப்புதல் அம்சம் சூப்பர் நிர்வாகியால் முடக்கப்பட்டுள்ளது.","Private MCP consent is disabled by the Super Admin.")}</p>}
  <p className="text-xs">{tr("இணைப்பு சோதனை கையொப்பமிட்ட குறுகியகால ping/pong மட்டுமே. WebRTC ஊடகம், chat, கோப்பு/திரைப் பகிர்வு இன்னும் செயல்படுத்தப்படவில்லை. தனிப்பட்ட விசை எப்போதும் சேவையகத்துக்கு அனுப்பப்படாது.","Connection testing currently uses signed short-lived ping/pong only. WebRTC media, chat, file transfer and screen sharing are not implemented. The private key is never sent to the server.")}</p>
 </section>;
}
