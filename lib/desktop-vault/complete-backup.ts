import {MAX_BACKUP_BYTES,inspectVaultBackup} from "./backup";
import {MAX_ENCRYPTED_DOCUMENT_BACKUP_BYTES,inspectEncryptedAccountDocuments} from "../tamil-docs/account-backup";

/** Both payloads remain ciphertext; there are no plaintext titles, notes, or encryption keys. */
export const MAX_COMPLETE_BACKUP_BYTES=MAX_BACKUP_BYTES+MAX_ENCRYPTED_DOCUMENT_BACKUP_BYTES+4096;
export const COMPLETE_BACKUP_FORMAT="entamilnadu-encrypted-desktop-complete-v1";
type CompleteBundle={format:typeof COMPLETE_BACKUP_FORMAT;owner:string;vault:unknown;documents:unknown};
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==="object"&&!Array.isArray(value);
function validateBundle(owner:string,input:unknown):CompleteBundle{
 if(!object(input)||Object.keys(input).sort().join(",")!=="documents,format,owner,vault"||
 input.format!==COMPLETE_BACKUP_FORMAT||input.owner!==owner||!object(input.vault)||!object(input.documents))
 throw Error("Invalid encrypted backup format or account");
 if(input.vault.owner!==owner||input.documents.owner!==owner)throw Error("Encrypted backup account mismatch");
 return input as CompleteBundle;
}
export async function buildCompleteBackup(owner:string,vaultFile:Blob,documentsFile:Blob):Promise<Blob>{
 if(!owner||owner.length>128||vaultFile.size>MAX_BACKUP_BYTES||documentsFile.size>MAX_ENCRYPTED_DOCUMENT_BACKUP_BYTES)
 throw Error("Invalid encrypted backup size");
 const bundle=validateBundle(owner,{format:COMPLETE_BACKUP_FORMAT,owner,
 vault:JSON.parse(await vaultFile.text()) as unknown,documents:JSON.parse(await documentsFile.text()) as unknown});
 const result=new Blob([JSON.stringify(bundle)],{type:"application/json"});
 if(result.size>MAX_COMPLETE_BACKUP_BYTES)throw Error("Encrypted recovery bundle too large");
 return result;
}
/** Verify both independently authenticated archives with the SAME unlocked data key before offering restore. */
/** Extract a sealed document archive from a complete package for interrupted-recovery retry.
 * The caller MUST use the current unlocked account key to authenticate it before import.
 */
export async function extractDocumentBackup(owner:string,file:Blob):Promise<Blob>{
 if(!owner||owner.length>128||!file||file.size<32||file.size>MAX_COMPLETE_BACKUP_BYTES)
  throw Error("Invalid encrypted document archive size");
 const parsed:unknown=JSON.parse(await file.text());
 if(object(parsed)&&parsed.format===COMPLETE_BACKUP_FORMAT){
  const bundle=validateBundle(owner,parsed);
  const docFile=new Blob([JSON.stringify(bundle.documents)],{type:"application/json"});
  if(docFile.size>MAX_ENCRYPTED_DOCUMENT_BACKUP_BYTES)throw Error("Document archive too large");
  return docFile;
 }
 if(file.size>MAX_ENCRYPTED_DOCUMENT_BACKUP_BYTES)throw Error("Document archive too large");
 return file;
}
export async function inspectCompleteBackup(owner:string,file:Blob,password:string){
 if(!owner||owner.length>128||!file||file.size<64||file.size>MAX_COMPLETE_BACKUP_BYTES)
 throw Error("Invalid encrypted recovery bundle size");
 const bundle=validateBundle(owner,JSON.parse(await file.text()) as unknown);
 const vaultFile=new Blob([JSON.stringify(bundle.vault)],{type:"application/json"});
 const docsFile=new Blob([JSON.stringify(bundle.documents)],{type:"application/json"});
 if(vaultFile.size>MAX_BACKUP_BYTES||docsFile.size>MAX_ENCRYPTED_DOCUMENT_BACKUP_BYTES)
 throw Error("Encrypted backup component too large");
 const inspected=await inspectVaultBackup(owner,vaultFile,password);
 const documents=await inspectEncryptedAccountDocuments(owner,inspected.key,()=>true,docsFile);
 return {...inspected,documents,documentArchive:docsFile};
}
