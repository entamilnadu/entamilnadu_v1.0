import {documentSchema,type TamilDocument} from "./storage";
import {z} from "zod";
import {encryptVaultRecord,decryptVaultRecord,type Sealed} from "../desktop-vault/crypto";
type RecordRow={id:string;revision:number;data:Sealed};
export const documentRevisionScopeSchema=z.array(z.object({id:z.string().uuid(),revision:z.number().int().nonnegative().safe()}).strict()).min(1).max(20);
export type DocumentRevisionScope=z.infer<typeof documentRevisionScopeSchema>;
export function accountDocumentStorage(owner:string,key:CryptoKey,isActive:()=>boolean){
 if(typeof isActive!=="function")throw new Error("Account document session required");
 const requireActive=()=>{if(!isActive())throw new Error("Document vault locked");};
 if(!owner||owner.length>128)throw Error("Invalid account");
 if(!key||key.type!=="secret"||key.algorithm.name!=="AES-GCM"||!key.usages.includes("decrypt")||!key.usages.includes("encrypt"))throw Error("Invalid document encryption key");
 const context=(id:string,revision:number)=>JSON.stringify(["tamil-docs",owner,id,revision]);
 function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{
 const r=indexedDB.open("entamilnadu-tamil-docs-account-v1:"+encodeURIComponent(owner),1);
 r.onupgradeneeded=()=>r.result.createObjectStore("documents",{keyPath:"id"});
 r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();resolve(r.result);};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error("Storage blocked"));
 });}
 async function decode(row:RecordRow){requireActive();const doc=documentSchema.parse(await decryptVaultRecord(key,context(row.id,row.revision),row.data));requireActive();if(doc.id!==row.id||doc.revision!==row.revision)throw Error("Invalid document");return doc;}
 async function listDocuments():Promise<TamilDocument[]>{
 requireActive();const db=await open();try{requireActive();const rows=await new Promise<RecordRow[]>((resolve,reject)=>{const tx=db.transaction("documents"),r=tx.objectStore("documents").getAll();tx.oncomplete=()=>resolve(r.result);tx.onabort=tx.onerror=()=>reject(tx.error);});requireActive();const docs=await Promise.all(rows.map(decode));requireActive();return docs.sort((a,b)=>b.updated-a.updated);}finally{db.close();}
 }
 // Fetch the requested rows using a single read-only transaction, without decrypting them.
 async function readRows(ids:string[]):Promise<(RecordRow|null)[]>{
  requireActive();
  const requested=z.array(z.string().uuid()).max(100).parse(ids);
  if(new Set(requested).size!==requested.length)throw Error("Duplicate document scope");
  if(!requested.length)return [];
  const db=await open();
  try{
   requireActive();
   const rows=await new Promise<(RecordRow|null)[]>((resolve,reject)=>{
    const tx=db.transaction("documents","readonly"),store=tx.objectStore("documents");
    const found:(RecordRow|null)[]=new Array(requested.length).fill(null);
    requested.forEach((id,index)=>{const request=store.get(id);request.onsuccess=()=>{found[index]=(request.result as RecordRow|undefined)??null;};});
    tx.oncomplete=()=>resolve(found);
    tx.onabort=tx.onerror=()=>reject(tx.error??Error("Document read failed"));
   });
   requireActive();
   return rows;
  }finally{db.close();}
 }
 async function readDocuments(ids:string[]):Promise<TamilDocument[]>{
  const rows=await readRows(ids);
  const docs=await Promise.all(rows.filter((row):row is RecordRow=>row!==null).map(decode));
  requireActive();return docs;
 }
 // A scoped reader must never decrypt a replacement revision (or return a partial selection).
 async function readRevisionScope(scope:DocumentRevisionScope):Promise<TamilDocument[]|null>{
  const reviewed=documentRevisionScopeSchema.parse(scope);
  const rows=await readRows(reviewed.map(item=>item.id));
  requireActive();
  if(rows.some((row,index)=>row===null||row.id!==reviewed[index].id||row.revision!==reviewed[index].revision))return null;
  const docs=await Promise.all((rows as RecordRow[]).map(decode));
  requireActive();return docs;
 }
 async function saveDocument(doc:TamilDocument,expected:number|null):Promise<TamilDocument>{
 requireActive();if(expected!==null&&(!Number.isSafeInteger(expected)||expected<0||expected===Number.MAX_SAFE_INTEGER))throw Error("Invalid expected revision");
 const next=documentSchema.parse({...doc,revision:(expected??-1)+1,updated:Date.now()});
 const row:RecordRow={id:next.id,revision:next.revision,data:await encryptVaultRecord(key,context(next.id,next.revision),next)};
 requireActive();const db=await open();try{requireActive();return await new Promise((resolve,reject)=>{const tx=db.transaction("documents","readwrite"),store=tx.objectStore("documents"),r=store.get(next.id);r.onsuccess=()=>{if(!isActive()){tx.abort();return;}if((r.result?.revision??null)!==expected){tx.abort();return;}const put=store.put(row);put.onsuccess=()=>{if(!isActive())tx.abort();};};tx.oncomplete=()=>{try{requireActive();resolve(next);}catch(error){reject(error);}};tx.onabort=()=>reject(Error("Document changed, vault locked or storage unavailable"));tx.onerror=()=>reject(tx.error);});}finally{db.close();}
 }
 /** Import only new documents. All entries must succeed in a single IndexedDB transaction,
  * so conflicts cannot silently overwrite existing account data or partially import.
  */
 async function importDocuments(documents:TamilDocument[]):Promise<number>{
  requireActive();
  const verified=z.array(documentSchema).max(1000).parse(documents);
  const ids=new Set<string>();
  for(const doc of verified){if(ids.has(doc.id))throw Error("Duplicate document in backup");ids.add(doc.id);}
  if(!verified.length)return 0;
  const rows=await Promise.all(verified.map(async doc=>({
   id:doc.id,revision:doc.revision,data:await encryptVaultRecord(key,context(doc.id,doc.revision),doc)
  })));
  requireActive();
  const db=await open();
  try{
   requireActive();
   return await new Promise<number>((resolve,reject)=>{
    const tx=db.transaction("documents","readwrite"),store=tx.objectStore("documents");
    tx.oncomplete=()=>{try{requireActive();resolve(rows.length);}catch(error){reject(error);}};
    tx.onabort=()=>reject(Error("Document import conflict or storage unavailable"));
    tx.onerror=()=>reject(Error("Document import conflict or storage unavailable"));
    try{
     for(const row of rows){
      const request=store.add(row);
      request.onsuccess=()=>{if(!isActive())tx.abort();};
     }
    }catch{tx.abort();}
   });
  }finally{db.close();}
 }
 // Inspect only the requested keys. Never decrypt unrelated local documents.
 async function existingIds(ids:string[]){
  requireActive();
  const requested=z.array(z.string().uuid()).max(1000).parse(ids);
  const db=await open();
  try{
   requireActive();
   const found=new Set<string>();
   await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction("documents","readonly"),store=tx.objectStore("documents");
    tx.oncomplete=()=>resolve();
    tx.onabort=tx.onerror=()=>reject(tx.error);
    for(const id of requested){
     const query=store.getKey(id);
     query.onsuccess=()=>{if(query.result!==undefined)found.add(id);};
    }
   });
   requireActive();
   return found;
  }finally{db.close();}
 }
 return {listDocuments,readDocuments,readRevisionScope,saveDocument,importDocuments,existingIds};
}
