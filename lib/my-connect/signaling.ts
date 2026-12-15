import {z} from "zod";
import {verifyPeerEnvelope,type PeerEnvelope} from "./peer-identity";
import {PeerReplayGuard} from "./replay-guard";
const uuid=z.string().uuid(),sdp=z.string().min(1).max(8000);
export const peerSignalBodySchema=z.discriminatedUnion("type",[
 z.object({type:z.literal("ping")}).strict(),
 z.object({type:z.literal("pong"),replyTo:uuid}).strict(),
 z.object({type:z.literal("offer"),callId:uuid,sdp}).strict(),
 z.object({type:z.literal("answer"),callId:uuid,sdp}).strict(),
 z.object({type:z.literal("ice"),callId:uuid,candidate:z.string().min(1).max(4096),sdpMid:z.string().max(128).nullable(),sdpMLineIndex:z.number().int().min(0).max(65535).nullable(),usernameFragment:z.string().max(256).nullable().optional()}).strict(),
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