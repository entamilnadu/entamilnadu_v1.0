import {createHash,createPublicKey} from "node:crypto";
import {NextResponse} from "next/server";
import {z} from "zod";
import {getFeatureFlags} from "@/lib/server-feature-flags";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {checkRateLimit} from "@/lib/rate-limit";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const schema=z.object({publicKey:z.string().min(80).max(512).regex(/^[A-Za-z0-9+/]+={0,2}$/),fingerprint:z.string().regex(/^[a-f0-9]{64}$/),rotate:z.boolean().optional()}).strict();
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store","Vary":"Cookie"}});
async function authorized(){
 const flags=await getFeatureFlags();
 if(!flags.myConnect||!flags.myDesktop||!flags.login||!flags.desktopVault||process.env.NEXT_PUBLIC_DESKTOP_VAULT_PREVIEW!=="true")return {response:reply({error:"My Connect is disabled."},403)};
 const supabase=await createClient();
 if(!supabase)return {response:reply({error:"Supabase is not configured."},503)};
 const {data,error}=await supabase.auth.getUser();
 if(error||!data.user)return {response:reply({error:"Sign in required."},401)};
 const admin=createAdminClient();
 if(!admin)return {response:reply({error:"Identity registry is not configured."},503)};
 const quota=await checkRateLimit("my-connect-identity:"+data.user.id,20);
 if(!quota.allowed)return {response:reply({error:"Too many identity requests."},429)};
 return {user:data.user,admin};
}
function fingerprint(publicKey:string){
 const bytes=Buffer.from(publicKey,"base64");
 if(bytes.toString("base64")!==publicKey)throw Error("Invalid base64");
 const key=createPublicKey({key:bytes,format:"der",type:"spki"});
 if(key.asymmetricKeyType!=="ec"||key.asymmetricKeyDetails?.namedCurve!=="prime256v1")throw Error("Only P-256 ECDSA identities are supported");
 return createHash("sha256").update(bytes).digest("hex");
}
export async function GET(){
 const auth=await authorized();
 if("response" in auth)return auth.response;
 const {data,error}=await auth.admin.from("connect_peer_identities").select("public_key,fingerprint,key_version,created_at").eq("user_id",auth.user.id).maybeSingle();
 if(error)return reply({error:"Identity registry unavailable; the manual My Connect migration may be required."},503);
 return reply({identity:data?{publicKey:data.public_key,fingerprint:data.fingerprint,keyVersion:data.key_version,createdAt:data.created_at}:null});
}
export async function POST(request:Request){
 const origin=request.headers.get("origin");
 if(!origin||origin!==new URL(request.url).origin)return reply({error:"Same-origin request required."},403);
 if(!request.headers.get("content-type")?.toLowerCase().includes("application/json"))return reply({error:"JSON required."},415);
 const reader=request.body?.getReader();if(!reader)return reply({error:"JSON body required."},400);
 const decoder=new TextDecoder();let raw="",size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();return reply({error:"Request too large."},413);}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}catch{return reply({error:"Invalid request body."},400);}
 let input:unknown;try{input=JSON.parse(raw);}catch{return reply({error:"Invalid JSON."},400);}
 const body=schema.safeParse(input);
 if(!body.success)return reply({error:"Invalid public identity."},400);
 let computed:string;try{computed=fingerprint(body.data.publicKey);}catch{return reply({error:"Invalid P-256 public key."},400);}
 if(computed!==body.data.fingerprint)return reply({error:"Public key fingerprint mismatch."},400);
 const auth=await authorized();
 if("response" in auth)return auth.response;
 const {data:existing,error:readError}=await auth.admin.from("connect_peer_identities").select("public_key,fingerprint,key_version,created_at").eq("user_id",auth.user.id).maybeSingle();
 if(readError)return reply({error:"Identity registry unavailable; the manual My Connect migration may be required."},503);
 if(existing){
  if(existing.fingerprint!==computed||existing.public_key!==body.data.publicKey){
   if(!body.data.rotate)return reply({error:"A different peer identity is already registered. Explicit key rotation is required."},409);
   if(existing.key_version>=32767)return reply({error:"Peer identity key version limit reached; contact support before rotating again."},409);
   const {data:rotated,error:rotateError}=await auth.admin.from("connect_peer_identities").update({public_key:body.data.publicKey,fingerprint:computed,key_version:existing.key_version+1,updated_at:new Date().toISOString()}).eq("user_id",auth.user.id).eq("key_version",existing.key_version).select("public_key,fingerprint,key_version,created_at").maybeSingle();
   if(rotateError){if(rotateError.code==="23505")return reply({error:"This peer key is already registered to another account."},409);return reply({error:"Could not rotate peer identity."},503);}
   if(!rotated)return reply({error:"Peer identity changed concurrently. Reload the registered identity before retrying rotation."},409);
   return reply({identity:{publicKey:rotated.public_key,fingerprint:rotated.fingerprint,keyVersion:rotated.key_version,createdAt:rotated.created_at},registered:true,rotated:true});
  }
  return reply({identity:{publicKey:existing.public_key,fingerprint:existing.fingerprint,keyVersion:existing.key_version,createdAt:existing.created_at},registered:true});
 }
 const {data,error}=await auth.admin.from("connect_peer_identities").insert({user_id:auth.user.id,public_key:body.data.publicKey,fingerprint:computed,key_version:1}).select("public_key,fingerprint,key_version,created_at").single();
 if(error){
  if(error.code==="23505"){
   const {data:race}=await auth.admin.from("connect_peer_identities").select("public_key,fingerprint,key_version,created_at").eq("user_id",auth.user.id).maybeSingle();
   if(race&&race.fingerprint===computed&&race.public_key===body.data.publicKey)return reply({identity:{publicKey:race.public_key,fingerprint:race.fingerprint,keyVersion:race.key_version,createdAt:race.created_at},registered:true});
   return reply({error:"A different peer identity was registered concurrently."},409);
  }
  return reply({error:"Could not register peer identity."},503);
 }
 return reply({identity:{publicKey:data.public_key,fingerprint:data.fingerprint,keyVersion:data.key_version,createdAt:data.created_at},registered:true},201);
}
