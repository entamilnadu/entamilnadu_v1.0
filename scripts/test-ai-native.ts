import assert from "node:assert/strict";
import {checkNativeAvailability,prepareNativeOffline,type NativePromptFactory} from "../lib/ai-engine/browser-native-inference";
import {decideRoute,executeInference} from "../lib/ai-engine/route-policy";
async function main(){
 assert.equal(await checkNativeAvailability(null),"unavailable");
 assert.equal(await checkNativeAvailability({availability:async()=> "after-download",create:async()=>{throw Error("not called")}}),"downloadable");
 assert.equal(await checkNativeAvailability({availability:async()=> "readily",create:async()=>{throw Error("not called")}}),"ready");
 assert.equal(await checkNativeAvailability({availability:async()=> "no",create:async()=>{throw Error("not called")}}),"unavailable");
 let creates=0,destroys=0,prompts=0,progress=0;
 const factory:NativePromptFactory={availability:async()=> "downloadable",create:async options=>{
  creates++;
  options.monitor?.({addEventListener:(_event,fn)=>fn({loaded:0.8})});
  return {prompt:async text=>{prompts++;return "உள்ளக:"+text;},destroy:()=>{destroys++;}};
 }};
 const signal=new AbortController();
 await assert.rejects(prepareNativeOffline(signal.signal,false,undefined,factory),/approval/);
 assert.equal(creates,0);
 const session=await prepareNativeOffline(signal.signal,true,p=>{progress=p;},factory);
 assert.equal(progress,0.8);
 assert.equal(await session.run("தமிழ்",new AbortController().signal),"உள்ளக:தமிழ்");
 assert.equal(prompts,1);
 await assert.rejects(session.run("  ",new AbortController().signal),/1–4000/);
 await assert.rejects(session.run("x".repeat(4001),new AbortController().signal),/1–4000/);
 const cancel=new AbortController();cancel.abort();
 await assert.rejects(session.run("text",cancel.signal),/closed/);
 session.close();session.close();assert.equal(destroys,1);
 await assert.rejects(session.run("text",new AbortController().signal),/closed/);
 const started=new AbortController();started.abort();
 await assert.rejects(prepareNativeOffline(started.signal,true,undefined,factory),/cancelled/);
 assert.equal(creates,1);
 const pending=new AbortController();
 const delayed:NativePromptFactory={availability:async()=> "available",create:async()=>({prompt:async()=>{pending.abort();return "secret";},destroy:()=>{}})};
 const local=await prepareNativeOffline(new AbortController().signal,false,undefined,delayed);
 await assert.rejects(local.run("private",pending.signal),/closed/);
 local.close();
 // A hidden-tab/unload cancellation must abort the browser prompt even if the
 // implementation ignores its signal and resolves after destruction.
 let captured:AbortSignal|null=null,abortedSessions=0;
 const deferred={fulfill:(_text:string)=>{}};
 const ongoing:NativePromptFactory={availability:async()=> "readily",create:async()=>({
  prompt:async(_text,opts)=>{captured=opts?.signal??null;return new Promise<string>(resolve=>{deferred.fulfill=resolve;});},
  destroy:()=>{abortedSessions++;}
 })};
 const root=new AbortController();
 const pendingSession=await prepareNativeOffline(root.signal,false,undefined,ongoing);
 const inFlight=pendingSession.run("private",new AbortController().signal);
 await Promise.resolve();
 assert.equal((captured as AbortSignal|null)?.aborted,false);
 pendingSession.close();
 assert.equal((captured as AbortSignal|null)?.aborted,true);
 assert.equal(abortedSessions,1);
 await assert.rejects(inFlight,/closed/,"Close must promptly reject even if the browser ignores AbortSignal");
 deferred.fulfill("private response");
 const root2=new AbortController();
 const abortSession=await prepareNativeOffline(root2.signal,false,undefined,ongoing);
 const second=abortSession.run("secret",new AbortController().signal);
 await Promise.resolve();
 root2.abort();assert.equal(abortedSessions,2);
 await assert.rejects(second,/closed/,"Parent abort must promptly reject ignored browser requests");
 deferred.fulfill("late answer");
 const concurrent=await prepareNativeOffline(new AbortController().signal,false,undefined,ongoing);
 const first=concurrent.run("first",new AbortController().signal);
 await assert.rejects(concurrent.run("second",new AbortController().signal),/already in progress/);
 concurrent.close();
 await assert.rejects(first,/closed/);
 deferred.fulfill("ignored");
 let invalidDestroys=0;
 const invalidFactory:NativePromptFactory={availability:async()=> "readily",create:async()=>({
  prompt:async()=> "x".repeat(12001),destroy:()=>{invalidDestroys++;}
 })};
 const invalid=await prepareNativeOffline(new AbortController().signal,false,undefined,invalidFactory);
 await assert.rejects(invalid.run("private",new AbortController().signal),/Invalid on-device response/);
 assert.equal(invalidDestroys,1);
 let networkCalls=0;
 const offline=await prepareNativeOffline(new AbortController().signal,true,undefined,factory);
 const ctx={mode:"AUTO" as const,sensitivity:"private" as const,offlineReady:true,sharedApproved:false,cloudApproved:false,consentNetwork:false};
 assert.equal(decideRoute(ctx).mode,"Offline");
 const answer=await executeInference(ctx,"Tamil",new AbortController().signal,{Offline:offline,Cloud:{run:async()=>{networkCalls++;return "leak";}}});
 assert.equal(answer,"உள்ளக:Tamil");assert.equal(networkCalls,0);
 const signalAfterStart=new AbortController();
 await assert.rejects(executeInference(ctx,"private",signalAfterStart.signal,{Offline:{run:async()=>{
  signalAfterStart.abort();return "stale private response";
 }}}),/Request cancelled/);
 offline.close();
 console.log("Browser-native on-device inference adapter and consent tests passed");
}
main().catch(e=>{console.error(e);process.exitCode=1;});
