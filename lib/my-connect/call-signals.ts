import type {PeerSignalBody} from "./signaling";
import {transitionPeerCall,type PeerCallState} from "./call-lifecycle";

const MAX_SIGNAL_LIFETIME_MS=120_000;

/**
 * Apply a call-control body only after its containing envelope has passed
 * signature, sender, recipient, fingerprint, freshness and replay checks.
 */
export function applyVerifiedPeerCallControl(
 state:PeerCallState,
 body:PeerSignalBody,
 peerId:string,
 issuedAt:number,
 now:number
):PeerCallState{
 if(!Number.isSafeInteger(now)||now<0)return state;
 if(body.type==="invite"){
  if(!Number.isSafeInteger(issuedAt)||issuedAt<0||issuedAt>Number.MAX_SAFE_INTEGER-MAX_SIGNAL_LIFETIME_MS)return state;
  return transitionPeerCall(state,{type:"receive-invite",callId:body.callId,peerId,expiresAt:issuedAt+MAX_SIGNAL_LIFETIME_MS,now});
 }
 if(body.type!=="accept"&&body.type!=="reject"&&body.type!=="hangup")return state;
 if(state.status==="idle"||state.callId!==body.callId||state.peerId!==peerId)return state;
 if(body.type==="accept")return transitionPeerCall(state,{type:"remote-accepted",callId:body.callId,now});
 if(body.type==="reject")return transitionPeerCall(state,{type:"remote-rejected",callId:body.callId});
 if(body.type==="hangup")return transitionPeerCall(state,{type:"end",callId:body.callId});
 return state;
}

/** SDP and ICE may be consumed only after the matching call has consented. */
export function canApplyPeerCallNegotiation(
 state:PeerCallState,
 body:PeerSignalBody,
 peerId:string
):boolean{
 if(body.type!=="offer"&&body.type!=="answer"&&body.type!=="ice")return false;
 return (state.status==="connecting"||state.status==="connected")&&state.callId===body.callId&&state.peerId===peerId;
}
