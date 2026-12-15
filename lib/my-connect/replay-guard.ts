import {verifyPeerEnvelope,type PeerEnvelope} from "./peer-identity";

/** Bound memory even if a future signaling transport presents many distinct peer IDs.
 * When full, unknown peers fail closed; existing sequence/nonce state is never evicted
 * implicitly because eviction would reopen a replay window.
 */
export class PeerReplayGuard{
 private lastSequence=new Map<string,number>();
 private nonces=new Map<string,Set<string>>();
 constructor(private readonly maxPeers=128,private readonly maxNoncesPerPeer=256){
  if(!Number.isSafeInteger(maxPeers)||maxPeers<1||maxPeers>1024||!Number.isSafeInteger(maxNoncesPerPeer)||maxNoncesPerPeer<1||maxNoncesPerPeer>4096)throw Error("Invalid peer replay guard bounds");
 }
 accept(peerId:string,envelope:PeerEnvelope,now=Date.now()):boolean{
  const p=envelope?.payload;
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(peerId)||!p||p.from!==peerId||p.version!==1||!Number.isSafeInteger(p.sequence)||p.sequence<1||typeof p.nonce!=="string"||! /^[A-Za-z0-9+/]{22}==$/.test(p.nonce)||!Number.isFinite(p.issuedAt)||Math.abs(now-p.issuedAt)>120000)return false;
  if(!this.lastSequence.has(peerId)&&this.lastSequence.size>=this.maxPeers)return false;
  const last=this.lastSequence.get(peerId)??0;
  if(p.sequence<=last)return false;
  const seen=this.nonces.get(peerId)??new Set<string>();
  if(seen.has(p.nonce))return false;
  seen.add(p.nonce);
  if(seen.size>this.maxNoncesPerPeer)seen.delete(seen.values().next().value as string);
  this.nonces.set(peerId,seen);this.lastSequence.set(peerId,p.sequence);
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
