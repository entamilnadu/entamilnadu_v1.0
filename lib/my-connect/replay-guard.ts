import {verifyPeerEnvelope,type PeerEnvelope} from "./peer-identity";
export class PeerReplayGuard{
 private lastSequence=new Map<string,number>();
 private nonces=new Map<string,Set<string>>();
 accept(peerId:string,envelope:PeerEnvelope,now=Date.now()):boolean{
  const p=envelope?.payload;
  if(!p||!peerId||p.from!==peerId||p.version!==1||!Number.isSafeInteger(p.sequence)||p.sequence<1||typeof p.nonce!=="string"||! /^[A-Za-z0-9+/]{22}==$/.test(p.nonce)||!Number.isFinite(p.issuedAt)||Math.abs(now-p.issuedAt)>120000)return false;
  const last=this.lastSequence.get(peerId)??0;
  if(p.sequence<=last)return false;
  const seen=this.nonces.get(peerId)??new Set<string>();
  if(seen.has(p.nonce))return false;
  seen.add(p.nonce);if(seen.size>1024)seen.delete(seen.values().next().value as string);this.nonces.set(peerId,seen);this.lastSequence.set(peerId,p.sequence);
  return true;
 }
 copy():PeerReplayGuard{
  const clone=new PeerReplayGuard();
  for(const [peer,sequence] of this.lastSequence)clone.lastSequence.set(peer,sequence);
  for(const [peer,nonces] of this.nonces)clone.nonces.set(peer,new Set(nonces));
  return clone;
 }
 reset(peerId?:string){if(peerId){this.lastSequence.delete(peerId);this.nonces.delete(peerId);}else{this.lastSequence.clear();this.nonces.clear();}}
}
export async function verifyAndAcceptPeerEnvelope(publicKey:string,fingerprint:string,peerId:string,envelope:PeerEnvelope,guard:PeerReplayGuard,now=Date.now()){
 if(!(await verifyPeerEnvelope(publicKey,fingerprint,envelope)))return false;
 return guard.accept(peerId,envelope,now);
}
