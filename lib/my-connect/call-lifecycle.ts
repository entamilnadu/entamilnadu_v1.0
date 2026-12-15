export const CALL_RING_TIMEOUT_MS=30_000;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export type PeerCallState=
 |{status:"idle"}
 |{status:"outgoing-ringing"|"incoming-ringing";callId:string;peerId:string;expiresAt:number}
 |{status:"connecting";callId:string;peerId:string;direction:"incoming"|"outgoing"}
 |{status:"connected";callId:string;peerId:string;direction:"incoming"|"outgoing";connectedAt:number};
export type PeerCallAction=
 |{type:"start-outgoing";callId:string;peerId:string;now:number}
 |{type:"receive-invite";callId:string;peerId:string;expiresAt:number;now:number}
 |{type:"accept-incoming";callId:string;now:number}
 |{type:"reject-incoming";callId:string}
 |{type:"remote-accepted";callId:string;now:number}
 |{type:"remote-rejected";callId:string}
 |{type:"transport-connected";callId:string;now:number}
 |{type:"end";callId:string}
 |{type:"timeout";now:number}
 |{type:"vault-locked"};
const IDLE:PeerCallState={status:"idle"};
function validPair(callId:string,peerId:string){return UUID.test(callId)&&UUID.test(peerId)&&callId!==peerId;}
export function transitionPeerCall(state:PeerCallState,action:PeerCallAction):PeerCallState{
 if(action.type==="vault-locked")return IDLE;
 if(action.type==="end")return state.status!=="idle"&&state.callId===action.callId?IDLE:state;
 if(action.type==="timeout")return Number.isSafeInteger(action.now)&&action.now>=0&&(state.status==="incoming-ringing"||state.status==="outgoing-ringing")&&action.now>=state.expiresAt?IDLE:state;
 if(action.type==="start-outgoing"){
  if(state.status!=="idle"||!validPair(action.callId,action.peerId)||!Number.isSafeInteger(action.now)||action.now<0||action.now>Number.MAX_SAFE_INTEGER-CALL_RING_TIMEOUT_MS)return state;
  return {status:"outgoing-ringing",callId:action.callId,peerId:action.peerId,expiresAt:action.now+CALL_RING_TIMEOUT_MS};
 }
 if(action.type==="receive-invite"){
  if(state.status!=="idle"||!validPair(action.callId,action.peerId)||!Number.isSafeInteger(action.now)||!Number.isSafeInteger(action.expiresAt)||action.expiresAt<=action.now||action.expiresAt-action.now>120_000)return state;
  return {status:"incoming-ringing",callId:action.callId,peerId:action.peerId,expiresAt:Math.min(action.expiresAt,action.now+CALL_RING_TIMEOUT_MS)};
 }
 if(action.type==="accept-incoming"){
  if(state.status!=="incoming-ringing"||state.callId!==action.callId||!Number.isSafeInteger(action.now)||action.now<0||action.now>=state.expiresAt)return state;
  return {status:"connecting",callId:state.callId,peerId:state.peerId,direction:"incoming"};
 }
 if(action.type==="reject-incoming"){
  return state.status==="incoming-ringing"&&state.callId===action.callId?IDLE:state;
 }
 if(action.type==="remote-accepted"){
  return state.status==="outgoing-ringing"&&state.callId===action.callId&&Number.isSafeInteger(action.now)&&action.now>=0&&action.now<state.expiresAt
   ?{status:"connecting",callId:state.callId,peerId:state.peerId,direction:"outgoing"}:state;
 }
 if(action.type==="remote-rejected")return state.status==="outgoing-ringing"&&state.callId===action.callId?IDLE:state;
 if(action.type==="transport-connected"){
  return state.status==="connecting"&&state.callId===action.callId&&Number.isSafeInteger(action.now)&&action.now>=0
   ?{status:"connected",callId:state.callId,peerId:state.peerId,direction:state.direction,connectedAt:action.now}:state;
 }
 return state;
}
