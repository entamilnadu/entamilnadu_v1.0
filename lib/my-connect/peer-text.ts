import {peerSignalBodySchema,type PeerSignalBody} from "./signaling";

export const MAX_PEER_TEXT_BYTES=8192;
const label="entamilnadu-text-v1";
const encoder=new TextEncoder();
export function validPeerText(text:unknown):text is string{
 return typeof text==="string"&&text.length<=MAX_PEER_TEXT_BYTES&&!!text.trim()&&
  !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)&&encoder.encode(text).length<=MAX_PEER_TEXT_BYTES;
}
export type Description=Extract<PeerSignalBody,{type:"offer"|"answer"}>;
export function textDescription(value:unknown,callId:string,type:"offer"|"answer"):Description{
 const body=peerSignalBodySchema.parse(value);
 if(body.type!==type||body.callId!==callId)throw Error("Wrong peer session");
 const lines=body.sdp.split(/\r?\n/);
 const media=lines.filter(line=>line.startsWith("m="));
 if(media.length!==1||!/^m=application \d+ UDP\/DTLS\/SCTP webrtc-datachannel$/.test(media[0])||
    !lines.some(line=>/^a=fingerprint:sha-256 ([a-f\d]{2}:){31}[a-f\d]{2}$/i.test(line))||
    !lines.some(line=>/^a=sctp-port:\d+$/.test(line)))throw Error("Expected a DTLS text channel");
 return body;
}

/** One ordered data channel per consented call. Send one complete signed SDP per side. */
export function openPeerText(options:{
 callId:string;direction:"incoming"|"outgoing";active:()=>boolean;
 signal:(body:Description)=>Promise<void>;onText:(text:string)=>void;onOpen:()=>void;onClose:()=>void;
}){
 const {callId,direction}=options;
 if(!options.active())throw Error("Inactive call");
 const pc=new RTCPeerConnection({iceServers:[]});
 let channel:RTCDataChannel|undefined,closed=false,started=false,answered=false;
 const timeout=setTimeout(fail,30000);
 const cancellation=new AbortController();
 function close(){
  if(closed)return;
  closed=true;clearTimeout(timeout);cancellation.abort();channel?.close();pc.close();
 }
 function fail(){if(!closed){close();options.onClose();}}
 function current(){
  if(closed||!options.active()){close();throw Error("Session ended");}
 }
 function attach(next:RTCDataChannel){
  if(closed||channel||next.label!==label||!next.ordered||next.protocol!==label||
     next.maxRetransmits!==null||next.maxPacketLifeTime!==null){next.close();fail();return;}
  channel=next;
  next.onopen=()=>{if(closed||!options.active()){close();return;}clearTimeout(timeout);options.onOpen();};
  next.onclose=next.onerror=fail;
  next.onmessage=event=>{
   if(closed||!options.active()||!validPeerText(event.data)){fail();return;}
   options.onText(event.data);
  };
 }
 pc.onconnectionstatechange=()=>{if(["failed","disconnected","closed"].includes(pc.connectionState))fail();};
 pc.ondatachannel=event=>{if(direction==="incoming")attach(event.channel);else fail();};
 async function publish(type:"offer"|"answer"){
  current();
  const description=type==="offer"?await pc.createOffer():await pc.createAnswer();
  current();await pc.setLocalDescription(description);current();
  if(pc.iceGatheringState!=="complete")await new Promise<void>((resolve,reject)=>{
   pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==="complete")resolve();};
   cancellation.signal.addEventListener("abort",()=>reject(Error("Call cancelled")),{once:true});
  });
  current();
  const body=textDescription({type,callId,sdp:pc.localDescription?.sdp},callId,type);
  await options.signal(body);current();
 }
 return {
  close,
  async start(offer?:Description){
   current();
   if(started)throw Error("Already started");
   started=true;
   if(direction==="outgoing"){
    attach(pc.createDataChannel(label,{ordered:true,protocol:label}));
    await publish("offer");
   }else{
    const body=textDescription(offer,callId,"offer");
    await pc.setRemoteDescription({type:"offer",sdp:body.sdp});await publish("answer");
   }
  },
  async answer(input:Description){
   current();
   if(direction!=="outgoing"||!started||answered||pc.signalingState!=="have-local-offer")throw Error("Unexpected answer");
   answered=true;
   await pc.setRemoteDescription({type:"answer",sdp:textDescription(input,callId,"answer").sdp});current();
  },
  send(text:string){
   current();
   if(!validPeerText(text)||channel?.readyState!=="open"||channel.bufferedAmount>65536)throw Error("Text unavailable");
   channel.send(text);
  }
 };
}
