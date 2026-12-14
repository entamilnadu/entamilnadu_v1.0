import {documentSchema,type TamilDocument} from "./storage";
import {encryptVaultRecord,decryptVaultRecord,type Sealed} from "../desktop-vault/crypto";
type RecordRow={id:string;revision:number;data:Sealed};
export function accountDocumentStorage(owner:string,key:CryptoKey){
 if(!owner||owner.length>128)throw Error("Invalid account");
 if(!key||key.type!=="secret"||key.algorithm.name!=="AES-GCM"||!key.usages.includes("decrypt")||!key.usages.includes("encrypt"))throw Error("Invalid document encryption key");
 const context=(id:string,revision:number)=>JSON.stringify(["tamil-docs",owner,id,revision]);
 function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{
 const r=indexedDB.open("entamilnadu-tamil-docs-account-v1:"+encodeURIComponent(owner),1);
 r.onupgradeneeded=()=>r.result.createObjectStore("documents",{keyPath:"id"});
 r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();resolve(r.result);};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error("Storage blocked"));
 });}
 async function decode(row:RecordRow){const doc=documentSchema.parse(await decryptVaultRecord(key,context(row.id,row.revision),row.data));if(doc.id!==row.id||doc.revision!==row.revision)throw Error("Invalid document");return doc;}
 async function listDocuments():Promise<TamilDocument[]>{
 const db=await open();try{const rows=await new Promise<RecordRow[]>((resolve,reject)=>{const tx=db.transaction("documents"),r=tx.objectStore("documents").getAll();tx.oncomplete=()=>resolve(r.result);tx.onabort=tx.onerror=()=>reject(tx.error);});return (await Promise.all(rows.map(decode))).sort((a,b)=>b.updated-a.updated);}finally{db.close();}
 }
 async function saveDocument(doc:TamilDocument,expected:number|null):Promise<TamilDocument>{
 if(expected!==null&&(!Number.isSafeInteger(expected)||expected<0||expected===Number.MAX_SAFE_INTEGER))throw Error("Invalid expected revision");
 const next=documentSchema.parse({...doc,revision:(expected??-1)+1,updated:Date.now()});
 const row:RecordRow={id:next.id,revision:next.revision,data:await encryptVaultRecord(key,context(next.id,next.revision),next)};
 const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction("documents","readwrite"),store=tx.objectStore("documents"),r=store.get(next.id);r.onsuccess=()=>{if((r.result?.revision??null)!==expected){tx.abort();return;}store.put(row);};tx.oncomplete=()=>resolve(next);tx.onabort=()=>reject(Error("Document changed or storage unavailable"));tx.onerror=()=>reject(tx.error);});}finally{db.close();}
 }
 return {listDocuments,saveDocument};
}
