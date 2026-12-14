import {z} from "zod";
import {encryptVaultRecord,decryptVaultRecord,type Sealed} from "../desktop-vault/crypto";
import {accountDocumentStorage} from "./account-storage";
import {documentSchema,type TamilDocument} from "./storage";

export const MAX_ENCRYPTED_DOCUMENT_BACKUP_BYTES=20*1024*1024;
const MAX_DOCUMENTS=1000;
const context=(owner:string)=>JSON.stringify(["tamil-docs","encrypted-backup",owner,1]);
const ensureActive=(active:()=>boolean)=>{if(!active())throw Error("Document vault locked");};
const validateOwner=(owner:string)=>{
 if(!owner||owner.length>128)throw Error("Invalid account");
};
const documentsSchema=z.array(documentSchema).max(MAX_DOCUMENTS);
function validateDocuments(value:unknown):TamilDocument[]{
 const docs=documentsSchema.parse(value);
 const ids=new Set<string>();
 for(const doc of docs){if(ids.has(doc.id))throw Error("Duplicate document in backup");ids.add(doc.id);}
 return docs;
}
/** Entire archive (including titles, IDs and revisions) is sealed under the account vault key.
 * Non-extractable AES-GCM key remains in the current unlocked session; no plaintext file is written.
 */
export async function exportEncryptedAccountDocuments(owner:string,key:CryptoKey,active:()=>boolean):Promise<Blob>{
 validateOwner(owner);ensureActive(active);
 const docs=validateDocuments(await accountDocumentStorage(owner,key,active).listDocuments());
 ensureActive(active);
 const bytes=new TextEncoder().encode(JSON.stringify(docs));
 if(bytes.byteLength>MAX_ENCRYPTED_DOCUMENT_BACKUP_BYTES-1024)throw Error("Document archive too large");
 const data=await encryptVaultRecord(key,context(owner),docs);
 ensureActive(active);
 const archive=new Blob([JSON.stringify({version:1,owner,data})],{type:"application/json"});
 if(archive.size>MAX_ENCRYPTED_DOCUMENT_BACKUP_BYTES)throw Error("Document archive too large");
 return archive;
}
/** Authenticate every document and the account identity before making an import available. */
export async function inspectEncryptedAccountDocuments(owner:string,key:CryptoKey,active:()=>boolean,file:Blob):Promise<TamilDocument[]>{
 validateOwner(owner);ensureActive(active);
 if(!file||file.size<32||file.size>MAX_ENCRYPTED_DOCUMENT_BACKUP_BYTES)throw Error("Invalid document archive size");
 const raw:unknown=JSON.parse(await file.text());
 ensureActive(active);
 if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("Invalid document archive");
 const archive=raw as Record<string,unknown>;
 if(Object.keys(archive).sort().join(",")!=="data,owner,version"||archive.version!==1||archive.owner!==owner)throw Error("Document archive belongs to a different account or version");
 if(!archive.data||typeof archive.data!=="object"||Array.isArray(archive.data))throw Error("Invalid sealed document archive");
 const sealed=archive.data as Record<string,unknown>;
 if(Object.keys(sealed).sort().join(",")!=="ciphertext,iv"||typeof sealed.iv!=="string"||!/^[a-f0-9]{24}$/i.test(sealed.iv)||typeof sealed.ciphertext!=="string"||sealed.ciphertext.length<32||sealed.ciphertext.length>MAX_ENCRYPTED_DOCUMENT_BACKUP_BYTES*2||!/^(?:[a-f0-9]{2})+$/i.test(sealed.ciphertext))throw Error("Invalid encrypted document payload");
 const docs=validateDocuments(await decryptVaultRecord(key,context(owner),sealed as Sealed));
 ensureActive(active);
 return docs;
}
/** All-or-nothing, create-only restoration. Never replace an existing document revision. */
export async function importEncryptedAccountDocuments(owner:string,key:CryptoKey,active:()=>boolean,docs:TamilDocument[]):Promise<number>{
 validateOwner(owner);ensureActive(active);
 return accountDocumentStorage(owner,key,active).importDocuments(validateDocuments(docs));
}
