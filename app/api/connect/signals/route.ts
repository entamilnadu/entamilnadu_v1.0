import {NextResponse} from "next/server";
import {getFeatureFlags} from "@/lib/server-feature-flags";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {checkRateLimit} from "@/lib/rate-limit";
import {PeerReplayGuard} from "@/lib/my-connect/replay-guard";
import {verifyPeerSignalEnvelope,peerSignalAckSchema,peerSignalSendSchema} from "@/lib/my-connect/signaling";
import {isPeerInboxAtCapacity,isPeerInboxCapacityError} from "@/lib/my-connect/signaling-limits";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","Vary":"Cookie"};
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
async function readJson(req:Request,maxBytes:number):Promise<unknown>{
 if(!req.headers.get("content-type")?.toLowerCase().includes("application/json"))throw Object.assign(Error("JSON required"),{status:415});
 const reader=req.body?.getReader();if(!reader)throw Object.assign(Error("JSON body required"),{status:400});
 const decoder=new TextDecoder("utf-8",{fatal:true});let raw="",size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes){await reader.cancel();throw Object.assign(Error("Request too large"),{status:413});}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();return JSON.parse(raw);}
 catch(error){if(error&&typeof error==="object"&&"status" in error)throw error;throw Object.assign(Error("Invalid JSON body"),{status:400});}
}
async function authorized(scope:"send"|"poll"|"ack"){
 const flags=await getFeatureFlags();
 if(!flags.myConnect||!flags.myDesktop||!flags.login||!flags.desktopVault||process.env.NEXT_PUBLIC_DESKTOP_VAULT_PREVIEW!=="true")return {response:reply({error:"My Connect signaling is disabled."},403)};
 const supabase=await createClient();if(!supabase)return {response:reply({error:"Supabase is unavailable."},503)};
 const {data,error}=await supabase.auth.getUser();if(error||!data.user)return {response:reply({error:"Sign in required."},401)};
 const admin=createAdminClient();if(!admin)return {response:reply({error:"Signaling registry unavailable."},503)};
 const quota=await checkRateLimit("my-connect-signals:"+scope+":"+data.user.id,scope==="poll"?20000:60);
 if(!quota.allowed)return {response:reply({error:"My Connect signaling rate limit reached."},429)};
 return {user:data.user,admin};
}
function sameOrigin(req:Request){const origin=req.headers.get("origin");return !!origin&&origin===new URL(req.url).origin;}
export async function GET(){
 try{
  const auth=await authorized("poll");if("response" in auth)return auth.response;
  const now=new Date().toISOString();
  await auth.admin.from("connect_peer_signals").delete().lt("expires_at",now);
  const {data,error}=await auth.admin.from("connect_peer_signals").select("id,from_user_id,envelope,expires_at").eq("to_user_id",auth.user.id).is("acknowledged_at",null).gt("expires_at",now).order("created_at",{ascending:true}).limit(20);
  if(error)return reply({error:"Could not read signaling inbox."},503);
  const senderIds=[...new Set((data??[]).map(row=>row.from_user_id))];if(!senderIds.length)return reply({signals:[]});
  const identities=await auth.admin.from("connect_peer_identities").select("user_id,public_key,fingerprint").in("user_id",senderIds);
  if(identities.error)return reply({error:"Peer identity registry unavailable."},503);
  const byId=new Map((identities.data??[]).map(row=>[row.user_id,row]));
  const signals=(data??[]).flatMap(row=>{const identity=byId.get(row.from_user_id);return identity?[{id:row.id,fromUserId:row.from_user_id,publicKey:identity.public_key,fingerprint:identity.fingerprint,envelope:row.envelope,expiresAt:row.expires_at}]:[];});
  return reply({signals});
 }catch{return reply({error:"Signaling inbox unavailable."},503);}
}
export async function POST(req:Request){
 if(!sameOrigin(req))return reply({error:"Same-origin request required."},403);
 let raw:unknown;try{raw=await readJson(req,26000);}catch(error){const status=error&&typeof error==="object"&&"status" in error?Number((error as {status:number}).status):400;return reply({error:error instanceof Error?error.message:"Invalid request"},status);}
 const parsed=peerSignalSendSchema.safeParse(raw);if(!parsed.success)return reply({error:"Invalid peer signal."},400);
 const auth=await authorized("send");if("response" in auth)return auth.response;
 const {recipientId,envelope}=parsed.data;if(envelope.payload.to!==recipientId)return reply({error:"Signed signal recipient does not match delivery recipient."},400);if(envelope.payload.from!==auth.user.id)return reply({error:"Signal sender does not match the signed-in account."},403);
 const [sender,target]=await Promise.all([
  auth.admin.from("connect_peer_identities").select("public_key,fingerprint").eq("user_id",auth.user.id).maybeSingle(),
  auth.admin.from("connect_peer_identities").select("public_key,fingerprint").eq("user_id",recipientId).maybeSingle()
 ]);
 if(sender.error||target.error)return reply({error:"Peer identity registry unavailable."},503);
 if(!sender.data)return reply({error:"Register this account's peer identity first."},409);
 if(!target.data)return reply({error:"Recipient has no registered My Connect identity."},404);
 const pending=await auth.admin.from("connect_peer_signals").select("id",{count:"exact",head:true}).eq("to_user_id",recipientId).is("acknowledged_at",null).gt("expires_at",new Date().toISOString());
 if(pending.error)return reply({error:"Could not check recipient signaling capacity."},503);
 if(isPeerInboxAtCapacity(pending.count??0))return reply({error:"Recipient signaling inbox is full. Ask them to open My Connect and clear pending signals."},429);
 if(sender.data.fingerprint!==envelope.payload.fingerprint)return reply({error:"Signed identity does not match the account registry."},403);
 if(!(await verifyPeerSignalEnvelope(sender.data.public_key,sender.data.fingerprint,auth.user.id,recipientId,envelope,new PeerReplayGuard())))return reply({error:"Invalid, expired or replayed peer signal."},400);
 const expiresAt=new Date(Date.now()+120000).toISOString();
 const inserted=await auth.admin.from("connect_peer_signals").insert({from_user_id:auth.user.id,to_user_id:recipientId,sequence:envelope.payload.sequence,nonce:envelope.payload.nonce,envelope,expires_at:expiresAt}).select("id,expires_at").single();
 if(inserted.error){if(inserted.error.code==="23505")return reply({error:"Peer signal was already submitted."},409);if(isPeerInboxCapacityError(inserted.error))return reply({error:"Recipient signaling inbox is full. Ask them to open My Connect and clear pending signals."},429);return reply({error:"Could not queue peer signal."},503);}
 return reply({accepted:true,id:inserted.data.id,expiresAt:inserted.data.expires_at},201);
}
export async function DELETE(req:Request){
 if(!sameOrigin(req))return reply({error:"Same-origin request required."},403);
 let raw:unknown;try{raw=await readJson(req,4096);}catch(error){const status=error&&typeof error==="object"&&"status" in error?Number((error as {status:number}).status):400;return reply({error:error instanceof Error?error.message:"Invalid request"},status);}
 const parsed=peerSignalAckSchema.safeParse(raw);if(!parsed.success)return reply({error:"Invalid acknowledgment."},400);
 const auth=await authorized("ack");if("response" in auth)return auth.response;
 const {error}=await auth.admin.from("connect_peer_signals").update({acknowledged_at:new Date().toISOString()}).in("id",parsed.data.ids).eq("to_user_id",auth.user.id).is("acknowledged_at",null);
 if(error)return reply({error:"Could not acknowledge peer signals."},503);
 return reply({acknowledged:true});
}