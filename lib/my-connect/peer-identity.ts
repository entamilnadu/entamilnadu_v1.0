const encoder=new TextEncoder();
const DB="entamilnadu-my-connect-identity-v1";
const STORE="identities";
type StoredIdentity={owner:string;version:1;publicKey:string;iv:string;encryptedPrivateKey:string;createdAt:string};
export type PeerIdentity={owner:string;publicKey:string;fingerprint:string;privateKey:CryptoKey;verificationKey:CryptoKey};
export type PeerEnvelopePayload={version:1;from:string;to:string;fingerprint:string;sequence:number;nonce:string;issuedAt:number;body:unknown};
export type PeerEnvelope={payload:PeerEnvelopePayload;signature:string};
function bytesToBase64(bytes:Uint8Array){let binary="";for(const byte of bytes)binary+=String.fromCharCode(byte);return btoa(binary);}
function base64ToBytes(value:string):Uint8Array<ArrayBuffer>{if(!/^[A-Za-z0-9+/]+={0,2}$/.test(value))throw Error("Invalid peer key encoding");return new Uint8Array(Array.from(atob(value),char=>char.charCodeAt(0)));}
function validOwner(owner:string){if(!/^[0-9a-f-]{36}$/i.test(owner))throw Error("Invalid account identity");return owner;}
function openDb():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const request=indexedDB.open(DB,1);request.onupgradeneeded=()=>request.result.createObjectStore(STORE,{keyPath:"owner"});request.onerror=()=>reject(request.error??Error("Peer identity storage unavailable"));request.onblocked=()=>reject(Error("Close other My Connect tabs"));request.onsuccess=()=>{request.result.onversionchange=()=>request.result.close();resolve(request.result);};});}
function fingerprintOf(publicBytes:Uint8Array<ArrayBuffer>){return crypto.subtle.digest("SHA-256",publicBytes).then(digest=>Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join(""));}
async function createCandidate(owner:string,vaultKey:CryptoKey):Promise<StoredIdentity>{
 const pair=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},true,["sign","verify"]) as CryptoKeyPair;
 const publicBytes=new Uint8Array(await crypto.subtle.exportKey("spki",pair.publicKey));
 const privateBytes=new Uint8Array(await crypto.subtle.exportKey("pkcs8",pair.privateKey));
 const iv=crypto.getRandomValues(new Uint8Array(12));
 try{
  const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:encoder.encode("my-connect:identity:v1:"+owner),tagLength:128},vaultKey,privateBytes);
  return {owner,version:1,publicKey:bytesToBase64(publicBytes),iv:bytesToBase64(iv),encryptedPrivateKey:bytesToBase64(new Uint8Array(encrypted)),createdAt:new Date().toISOString()};
 }finally{privateBytes.fill(0);}
}
async function getOrCreate(owner:string,candidate:StoredIdentity,isCurrent:()=>boolean):Promise<StoredIdentity>{
 const db=await openDb();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,"readwrite"),store=tx.objectStore(STORE),request=store.get(owner);
  let chosen:StoredIdentity|undefined;
  request.onsuccess=()=>{
   if(request.result)chosen=request.result as StoredIdentity;
   else if(isCurrent()){chosen=candidate;store.add(candidate);}
   else tx.abort();
  };
  tx.oncomplete=()=>chosen?resolve(chosen):reject(Error("Vault session expired"));
  tx.onabort=tx.onerror=()=>reject(tx.error??Error("Could not persist peer identity"));
 });}finally{db.close();}
}
function canonical(value:unknown):string{
 if(value===undefined)return "null";
 if(value===null||typeof value!=="object")return JSON.stringify(value);
 if(Array.isArray(value))return "["+value.map(canonical).join(",")+"]";
 const object=value as Record<string,unknown>;
 return "{"+Object.keys(object).sort().map(key=>JSON.stringify(key)+":"+canonical(object[key])).join(",")+"}";
}
export async function ensurePeerIdentity(ownerRaw:string,vaultKey:CryptoKey,isCurrent:()=>boolean):Promise<PeerIdentity>{
 const owner=validOwner(ownerRaw);
 if(!isCurrent())throw Error("Vault is locked");
 const candidate=await createCandidate(owner,vaultKey);
 if(!isCurrent())throw Error("Vault is locked");
 const record=await getOrCreate(owner,candidate,isCurrent);
 if(!isCurrent())throw Error("Vault is locked");
 if(record.version!==1||record.owner!==owner)throw Error("Unsupported peer identity record");
 const publicBytes=base64ToBytes(record.publicKey),iv=base64ToBytes(record.iv),ciphertext=base64ToBytes(record.encryptedPrivateKey);
 if(iv.length!==12||publicBytes.length>1024||ciphertext.length>2048)throw Error("Invalid peer identity record");
 const fingerprint=await fingerprintOf(publicBytes);
 const verificationKey=await crypto.subtle.importKey("spki",publicBytes,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
 const privateBytes=new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:encoder.encode("my-connect:identity:v1:"+owner),tagLength:128},vaultKey,ciphertext));
 try{
  const privateKey=await crypto.subtle.importKey("pkcs8",privateBytes,{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);
  const challenge=crypto.getRandomValues(new Uint8Array(24));
  const signature=await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},privateKey,challenge);
  if(!await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},verificationKey,signature,challenge))throw Error("Peer identity key pair mismatch");
  if(!isCurrent())throw Error("Vault is locked");
  return {owner,publicKey:record.publicKey,fingerprint,privateKey,verificationKey};
 }finally{privateBytes.fill(0);}
}
export async function signPeerEnvelope(identity:PeerIdentity,sequence:number,recipientId:string,body:unknown,issuedAt=Date.now()):Promise<PeerEnvelope>{
 if(!Number.isSafeInteger(sequence)||sequence<1||!Number.isSafeInteger(issuedAt)||issuedAt<0)throw Error("Invalid peer sequence or timestamp");
 if(JSON.stringify(body)===undefined)throw Error("Peer message must be JSON serializable");
 const payload:PeerEnvelopePayload={version:1,from:identity.owner,to:validOwner(recipientId),fingerprint:identity.fingerprint,sequence,nonce:bytesToBase64(crypto.getRandomValues(new Uint8Array(16))),issuedAt,body};
 const encoded=encoder.encode(canonical(payload));
 if(encoded.length>12000)throw Error("Peer message too large");
 const signature=await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},identity.privateKey,encoded);
 return {payload,signature:bytesToBase64(new Uint8Array(signature))};
}
export async function verifyPeerEnvelope(publicKey:string,expectedFingerprint:string,envelope:PeerEnvelope):Promise<boolean>{
 try{
  if(!envelope||!envelope.payload||envelope.payload.version!==1||envelope.payload.fingerprint!==expectedFingerprint||!Number.isSafeInteger(envelope.payload.sequence)||envelope.payload.sequence<1||!Number.isFinite(envelope.payload.issuedAt))return false;
  const publicBytes=base64ToBytes(publicKey);
  if(await fingerprintOf(publicBytes)!==expectedFingerprint)return false;
  const key=await crypto.subtle.importKey("spki",publicBytes,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
  const encoded=encoder.encode(canonical(envelope.payload));
  if(encoded.length>12000)return false;
  return crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},key,base64ToBytes(envelope.signature),encoded);
 }catch{return false;}
}
export async function clearPeerIdentity(ownerRaw:string):Promise<void>{
 const owner=validOwner(ownerRaw),db=await openDb();
 try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).delete(owner);tx.oncomplete=()=>resolve();tx.onabort=tx.onerror=()=>reject(tx.error??Error("Could not clear peer identity"));});}finally{db.close();}
}
