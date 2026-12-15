import {z} from "zod";
import {verifyPeerEnvelope,type PeerEnvelope} from "./peer-identity";
import {PeerReplayGuard} from "./replay-guard";
const uuid=z.string().uuid();
const sdp=z.string().min(1).max(8000).superRefine((value,ctx)=>{
 const normalized=value.replace(/\r\n/g,"\n");
 if(/\r(?!\n)|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)){
  ctx.addIssue({code:z.ZodIssueCode.custom,message:"SDP contains invalid control characters"});return;
 }
 const lines=normalized.split("\n");if(lines.at(-1)==="")lines.pop();
 if(lines.length<5||lines.length>128)ctx.addIssue({code:z.ZodIssueCode.custom,message:"SDP line count is outside the allowed range"});
 if(lines[0]!=="v=0")ctx.addIssue({code:z.ZodIssueCode.custom,message:"SDP must begin with version zero"});
 if(lines.some(line=>line.length>1024||!(/^[a-z]=/i.test(line))))ctx.addIssue({code:z.ZodIssueCode.custom,message:"SDP contains an invalid or oversized line"});
 for(const prefix of ["o=","s=","t=","m="]){
  if(!lines.some(line=>line.startsWith(prefix)))ctx.addIssue({code:z.ZodIssueCode.custom,message:"SDP is missing a required session or media line"});
 }
 if(lines.slice(1).some(line=>line.startsWith("v=")))ctx.addIssue({code:z.ZodIssueCode.custom,message:"SDP contains a duplicate version line"});
});
const iceCandidate=z.string().max(4096).superRefine((value,ctx)=>{
 if(value==="")return;
 if(/[\u0000-\u001f\u007f]/.test(value)||value!==value.trim()||value.includes("  ")){
  ctx.addIssue({code:z.ZodIssueCode.custom,message:"ICE candidate contains invalid whitespace or control characters"});return;
 }
 const parts=value.split(/\s+/);
 if(parts.length<8||!/^candidate:[A-Za-z0-9+/._-]{1,32}$/i.test(parts[0])||!["1","2"].includes(parts[1])||!["udp","tcp"].includes(parts[2].toLowerCase())||!/^\d{1,10}$/.test(parts[3])||!/^\d{1,5}$/.test(parts[5])||parts[6]!=="typ"||!["host","srflx","prflx","relay"].includes(parts[7].toLowerCase())||Number(parts[3])>4294967295||Number(parts[5])>65535){
  ctx.addIssue({code:z.ZodIssueCode.custom,message:"ICE candidate does not match the bounded candidate grammar"});
 }
});
export const peerSignalBodySchema=z.union([
 z.object({type:z.literal("ping")}).strict(),
 z.object({type:z.literal("invite"),callId:uuid}).strict(),
 z.object({type:z.literal("accept"),callId:uuid}).strict(),
 z.object({type:z.literal("reject"),callId:uuid}).strict(),
 z.object({type:z.literal("pong"),replyTo:uuid}).strict(),
 z.object({type:z.literal("offer"),callId:uuid,sdp}).strict(),
 z.object({type:z.literal("answer"),callId:uuid,sdp}).strict(),
 z.object({type:z.literal("ice"),callId:uuid,candidate:iceCandidate,sdpMid:z.string().max(128).nullable(),sdpMLineIndex:z.number().int().min(0).max(65535).nullable(),usernameFragment:z.string().max(256).nullable().optional()}).strict().refine(x=>x.sdpMid!==null||x.sdpMLineIndex!==null,"ICE candidate must identify its media section"),
 z.object({type:z.literal("hangup"),callId:uuid}).strict()
]);
export const peerSignalEnvelopeSchema=z.object({payload:z.object({
 version:z.literal(1),from:uuid,to:uuid,fingerprint:z.string().regex(/^[a-f0-9]{64}$/),
 sequence:z.number().int().positive().safe(),nonce:z.string().regex(/^[A-Za-z0-9+/]{22}==$/),
 issuedAt:z.number().int().nonnegative().safe(),body:peerSignalBodySchema
}).strict(),signature:z.string().regex(/^[A-Za-z0-9+/]+={0,2}$/).max(256)}).strict();
export const peerSignalSendSchema=z.object({recipientId:uuid,envelope:peerSignalEnvelopeSchema}).strict().refine(x=>x.recipientId!==x.envelope.payload.from,"Cannot signal yourself").refine(x=>x.recipientId===x.envelope.payload.to,"Signed recipient does not match delivery recipient");
export const peerSignalAckSchema=z.object({ids:z.array(uuid).min(1).max(20)}).strict();
export type PeerSignalBody=z.infer<typeof peerSignalBodySchema>;
export type PeerSignalEnvelope=z.infer<typeof peerSignalEnvelopeSchema>;
export async function verifyPeerSignalEnvelope(publicKey:string,fingerprint:string,peerId:string,recipientId:string,envelope:PeerEnvelope,guard:PeerReplayGuard,now=Date.now()):Promise<boolean>{
 const parsed=peerSignalEnvelopeSchema.safeParse(envelope);if(!parsed.success)return false;
 const p=envelope.payload;if(p.from!==peerId||p.to!==recipientId||p.fingerprint!==fingerprint||Math.abs(now-p.issuedAt)>120000)return false;
 if(!(await verifyPeerEnvelope(publicKey,fingerprint,envelope)))return false;
 return guard.accept(peerId,envelope,now);
}