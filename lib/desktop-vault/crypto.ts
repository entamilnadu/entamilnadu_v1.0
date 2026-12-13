const encoder=new TextEncoder();
const decoder=new TextDecoder("utf-8",{fatal:true});
const iterations=600000;
const random=(n:number)=>crypto.getRandomValues(new Uint8Array(n));
const encode=(b:Uint8Array)=>Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");
function decode(s:string){if(!/^(?:[0-9a-f]{2})+$/i.test(s))throw new Error("Invalid encoding");return Uint8Array.from(s.match(/../g)!,x=>parseInt(x,16));}
export type Sealed={iv:string;ciphertext:string};
export type VaultEnvelope={version:1;salt:string;iterations:number;password:Sealed;recovery:Sealed};
async function derive(password:string,salt:Uint8Array<ArrayBuffer>){const base=await crypto.subtle.importKey("raw",encoder.encode(password),"PBKDF2",false,["deriveKey"]);return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);}
const importKey=(raw:Uint8Array<ArrayBuffer>)=>crypto.subtle.importKey("raw",raw,"AES-GCM",false,["encrypt","decrypt"]);
async function seal(key:CryptoKey,bytes:Uint8Array<ArrayBuffer>,context:string):Promise<Sealed>{const iv=random(12);const ciphertext=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:encoder.encode(context),tagLength:128},key,bytes);return {iv:encode(iv),ciphertext:encode(new Uint8Array(ciphertext))};}
async function open(key:CryptoKey,value:Sealed,context:string){const iv=decode(value.iv);if(iv.length!==12)throw new Error("Invalid IV");return new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:encoder.encode(context),tagLength:128},key,decode(value.ciphertext)));}
function validate(e:VaultEnvelope){if(e.version!==1||e.iterations!==iterations||decode(e.salt).length!==16)throw new Error("Unsupported key envelope");}
export async function createVaultKeys(password:string){if(password.length<12)throw new Error("Password must contain at least 12 characters");const raw=random(32),salt=random(16),recovery=random(32);try{const envelope:VaultEnvelope={version:1,salt:encode(salt),iterations,password:await seal(await derive(password,salt),raw,"desktop-vault:v1:password"),recovery:await seal(await importKey(recovery),raw,"desktop-vault:v1:recovery")};return {envelope,key:await importKey(raw),recoveryKey:encode(recovery)};}finally{raw.fill(0);recovery.fill(0);}}
export async function unlockVault(e:VaultEnvelope,password:string){validate(e);const raw=await open(await derive(password,decode(e.salt)),e.password,"desktop-vault:v1:password");try{return await importKey(raw);}finally{raw.fill(0);}}
export async function changeVaultPassword(e:VaultEnvelope,secret:string,newPassword:string,recover=false){validate(e);if(newPassword.length<12)throw new Error("Password must contain at least 12 characters");const raw=recover?await open(await importKey(decode(secret)),e.recovery,"desktop-vault:v1:recovery"):await open(await derive(secret,decode(e.salt)),e.password,"desktop-vault:v1:password");try{const salt=random(16);return {...e,salt:encode(salt),password:await seal(await derive(newPassword,salt),raw,"desktop-vault:v1:password")};}finally{raw.fill(0);}}
export async function encryptVaultRecord(key:CryptoKey,id:string,value:unknown){return seal(key,encoder.encode(JSON.stringify(value)),"desktop-vault:v1:record:"+id);}
export async function decryptVaultRecord(key:CryptoKey,id:string,value:Sealed):Promise<unknown>{return JSON.parse(decoder.decode(await open(key,value,"desktop-vault:v1:record:"+id)));}
