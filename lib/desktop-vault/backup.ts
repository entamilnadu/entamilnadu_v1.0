import {unlockVault} from "./crypto";
import {loadVault,type VaultSnapshot} from "./storage";
export const MAX_BACKUP_BYTES=20*1024*1024;
export function exportVaultBackup(snapshot:VaultSnapshot){
 if(snapshot.pendingDocumentBackup)throw Error("Unlock to finish pending document recovery before exporting");
 const blob=new Blob([JSON.stringify(snapshot)],{type:"application/json"});
 if(blob.size>MAX_BACKUP_BYTES)throw new Error("Backup too large");
 return blob;
}
function sealed(value:unknown):boolean{
 if(!value||typeof value!=="object")return false;
 const s=value as Record<string,unknown>;
 return typeof s.iv==="string"&&/^[0-9a-f]{24}$/i.test(s.iv)&&typeof s.ciphertext==="string"&&s.ciphertext.length>=32&&/^(?:[0-9a-f]{2})+$/i.test(s.ciphertext);
}
export async function inspectVaultBackup(owner:string,file:Blob,password:string){
 if(!owner||owner.length>128||file.size>MAX_BACKUP_BYTES)throw new Error("Invalid backup");
 const snapshot=JSON.parse(await file.text()) as VaultSnapshot;
 if(!snapshot||snapshot.version!==1||snapshot.owner!==owner||!Number.isSafeInteger(snapshot.revision)||snapshot.revision<1)throw new Error("Invalid backup account or version");
 const e=snapshot.envelope;
 if(!e||e.version!==1||e.iterations!==600000||typeof e.salt!=="string"||!/^[0-9a-f]{32}$/i.test(e.salt)||!sealed(e.password)||!sealed(e.recovery)||!sealed(snapshot.data))throw new Error("Invalid backup envelope");
 const key=await unlockVault(e,password);
 const value=await loadVault(owner,snapshot,key);
 return {snapshot,key,value};
}
