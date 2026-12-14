import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import {webcrypto} from "node:crypto";
import {accountDocumentStorage} from "../lib/tamil-docs/account-storage";
async function main(){
 if(!globalThis.crypto)Object.defineProperty(globalThis,"crypto",{value:webcrypto});
 const key=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
 const a=accountDocumentStorage("a",key),b=accountDocumentStorage("b",key);
 const doc={id:crypto.randomUUID(),title:"தமிழ்",text:"வணக்கம்",updated:0,revision:0};
 const saved=await a.saveDocument(doc,null);
 assert.deepEqual(await a.listDocuments(),[saved]);
 assert.deepEqual(await b.listDocuments(),[]);
 await assert.rejects(a.saveDocument(doc,null));
 const wrong=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
 await assert.rejects(accountDocumentStorage("a",wrong).listDocuments());
}
main().catch(e=>{console.error(e);process.exitCode=1;});
