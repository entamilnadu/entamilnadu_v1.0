import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import {webcrypto} from "node:crypto";
import {accountShopStorage} from "../lib/our-shop/account-storage";
import {createShopKeys} from "../lib/our-shop/crypto";
async function main(){
 if(!globalThis.crypto)Object.defineProperty(globalThis,"crypto",{value:webcrypto});
 const a=accountShopStorage("account-a"),b=accountShopStorage("account-b");
 const {key,envelope}=await createShopKeys("test-password-123");
 const snapshot=await a.createShop(envelope,key,{products:[]});
 assert.equal(await b.readShop(),null);
 await assert.rejects(b.loadShop(snapshot,key));
 await assert.rejects(b.restoreShop(snapshot,key,null,()=>{}));
 assert.deepEqual(await a.loadShop(snapshot,key),{products:[]});
 await a.saveShop(snapshot,key,{products:[1]});
 await assert.rejects(a.saveShop(snapshot,key,{products:[2]}));
 const backup=a.exportBackup(snapshot);
 await assert.rejects(b.inspectBackup(backup,"test-password-123"));
 const inspected=await a.inspectBackup(backup,"test-password-123");
 const restored=await a.restoreShop(inspected.snapshot,inspected.key,2,()=>{});
 assert.deepEqual(await a.loadShop(restored,key),{products:[]});
 assert.throws(()=>accountShopStorage(""));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
