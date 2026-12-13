import {unlockShop} from "./crypto";
import {loadShop, type StoredShop} from "./storage";
export const MAX_BACKUP_BYTES=20*1024*1024;
export function exportShopBackup(snapshot:StoredShop){const blob=new Blob([JSON.stringify(snapshot)],{type:"application/json"});if(blob.size>MAX_BACKUP_BYTES)throw new Error("Backup too large");return blob;}
export async function inspectShopBackup(file:Blob,password:string){if(file.size>MAX_BACKUP_BYTES)throw new Error("Backup too large");const snapshot=JSON.parse(await file.text()) as StoredShop;const key=await unlockShop(snapshot.envelope,password);const value=await loadShop(snapshot,key);return {snapshot,key,value};}
