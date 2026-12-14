import assert from "node:assert/strict";
import {inspectVaultStorage,requestVaultPersistence,type VaultStorageManagerLike} from "../lib/desktop-vault/storage";
async function main(){
 let persistCalls=0;
 const granted:VaultStorageManagerLike={persisted:async()=>false,persist:async()=>{persistCalls++;return true;},estimate:async()=>({quota:104857600,usage:37224448})};
 assert.deepEqual(await inspectVaultStorage(granted),{persisted:false,quota:104857600,usage:37224448,available:67633152});
 assert.equal(await requestVaultPersistence(granted),true);assert.equal(persistCalls,1);
 const already:VaultStorageManagerLike={persisted:async()=>true,persist:async()=>{persistCalls++;return false;}};
 assert.equal(await requestVaultPersistence(already),true);assert.equal(persistCalls,1,"Already-persisted storage must not prompt again");
 const denied:VaultStorageManagerLike={persisted:async()=>false,persist:async()=>false,estimate:async()=>({quota:100,usage:150})};
 assert.equal(await requestVaultPersistence(denied),false);
 assert.deepEqual(await inspectVaultStorage(denied),{persisted:false,quota:100,usage:150,available:0});
 const broken:VaultStorageManagerLike={persisted:async()=>{throw Error("blocked");},persist:async()=>{throw Error("denied");},estimate:async()=>{throw Error("quota unavailable");}};
 assert.equal(await requestVaultPersistence(broken),false);
 assert.deepEqual(await inspectVaultStorage(broken),{persisted:null,quota:null,usage:null,available:null});
 let fallbackCalls=0;
 const queryFailure:VaultStorageManagerLike={persisted:async()=>{throw Error("query unavailable");},persist:async()=>{fallbackCalls++;return true;}};
 assert.equal(await requestVaultPersistence(queryFailure),true,"A failed status query must not suppress the explicit persistence request");
 assert.equal(fallbackCalls,1);
 assert.deepEqual(await inspectVaultStorage(undefined),{persisted:null,quota:null,usage:null,available:null});
 const partial:VaultStorageManagerLike={estimate:async()=>({quota:Number.NaN,usage:-1})};
 assert.deepEqual(await inspectVaultStorage(partial),{persisted:null,quota:null,usage:null,available:null});
 console.log("Desktop storage persistence and quota diagnostics regressions passed");
}
main().catch(error=>{console.error(error);process.exitCode=1;});
