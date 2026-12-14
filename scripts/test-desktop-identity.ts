import assert from "node:assert/strict";
import {makeDesktopAccountRefresh,readVerifiedDesktopAccount,type VerifiedDesktopState} from "../app/my-desktop/identity-lifecycle";

const userA="123e4567-e89b-42d3-a456-426614174000";
const userB="123e4567-e89b-42d3-a456-426614174001";
function reply(data:unknown,status=200){
 return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json"}});
}
async function main(){
 const requests:{signal:AbortSignal;resolve:(response:Response)=>void;input:RequestInfo|URL;init?:RequestInit}[]=[];
 const controlledFetch:typeof fetch=(input,init)=>new Promise<Response>(resolve=>{
  requests.push({signal:init?.signal as AbortSignal,resolve,input,init});
 });
 const updates:VerifiedDesktopState[]=[];
 let live=true;
 const lifecycle=makeDesktopAccountRefresh(state=>updates.push(state),()=>live,controlledFetch);
 const first=lifecycle.refresh();
 assert.equal(requests.length,1);
 assert.equal(updates.at(-1)?.ready,false);
 assert.equal(updates.at(-1)?.account,null);
 assert.equal(requests[0].input,"/api/desktop/session");
 assert.equal(requests[0].init?.cache,"no-store");
 assert.equal(requests[0].init?.credentials,"same-origin");
 const second=lifecycle.refresh();
 assert.equal(requests[0].signal.aborted,true,"Superseded session verification must abort");
 assert.equal(requests.length,2);
 requests[1].resolve(reply({account:{id:userB,email:"b@example.test"}}));
 await second;
 assert.deepEqual(updates.at(-1),{ready:true,account:{id:userB,email:"b@example.test"}});
 requests[0].resolve(reply({account:{id:userA,email:"a@example.test"}}));
 await first;
 assert.equal(updates.at(-1)?.account?.id,userB,"Late user A cannot replace verified B");

 const third=lifecycle.refresh();
 assert.equal(updates.at(-1)?.ready,false,"Foreground refresh hides private windows immediately");
 lifecycle.invalidate(); // e.g. SIGNED_OUT
 requests[2].resolve(reply({account:{id:userA,email:"a@example.test"}}));
 await third;
 assert.equal(updates.at(-1)?.ready,false,"Invalidated result must never grant account access");
 updates.push({ready:true,account:null}); // hook applies signed-out state
 const fourth=lifecycle.refresh();
 requests[3].resolve(reply({account:{id:"malformed",email:"x@example.test"}}));
 await fourth;
 assert.equal(updates.at(-1)?.account,null,"Malformed server account never becomes trusted");
 const fifth=lifecycle.refresh();
 requests[4].resolve(reply({account:{id:userA,email:"x".repeat(400)}}));
 await fifth;
 assert.equal(updates.at(-1)?.account,null,"Oversized email must be rejected");
 const sixth=lifecycle.refresh();
 requests[5].resolve(reply({account:{id:userA,email:"valid@example.test"}},401));
 await sixth;
 assert.equal(updates.at(-1)?.account,null,"401/403 must fail closed");
 const seventh=lifecycle.refresh();
 requests[6].resolve(reply({account:{id:userA,email:"valid@example.test"}},503));
 await seventh;
 assert.equal(updates.at(-1)?.account,null,"Storage/server errors fail closed");

 const brokenJson:typeof fetch=async()=>new Response("{not json",{status:200});
 assert.equal(await readVerifiedDesktopAccount(new AbortController().signal,brokenJson).catch(()=>null),null);
 const permission:typeof fetch=async()=>reply({account:{id:userA,email:"valid@example.test"}});
 assert.deepEqual(await readVerifiedDesktopAccount(new AbortController().signal,permission),{id:userA,email:"valid@example.test"});
 const pendingUnmount=lifecycle.refresh();
 live=false;lifecycle.invalidate();
 requests[7].resolve(reply({account:{id:userA,email:"valid@example.test"}}));
 const previous=updates.length;
 await pendingUnmount;
 assert.equal(updates.length,previous,"Unmounted session must not publish late credentials");
 console.log("Desktop server-verified identity, signout, visibility and stale-response regressions passed");
}
main().catch(e=>{console.error(e);process.exitCode=1;});
