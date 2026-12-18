import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {isValidPlatformAdminRequest} from "../lib/admin-token";
import {FEATURE_DEFAULTS,resolveFeatureFlags} from "../lib/feature-flags";
assert.deepEqual(resolveFeatureFlags(null),FEATURE_DEFAULTS);
assert.deepEqual(resolveFeatureFlags({login:"true",unknown:true}),FEATURE_DEFAULTS);
assert.equal(resolveFeatureFlags({guestChat:false}).guestChat,false);
assert.equal(resolveFeatureFlags({aiTools:false}).aiTools,false);
for(const key of ["registration","cloudSync","profiles"] as const){
 assert.equal(resolveFeatureFlags({login:false,[key]:true})[key],false);
 assert.equal(resolveFeatureFlags({login:true,[key]:true})[key],true);
}
assert.equal(resolveFeatureFlags(Object.create({login:true})).login,false);
assert.equal(Object.keys(resolveFeatureFlags({extra:true})).length,Object.keys(FEATURE_DEFAULTS).length);
assert.equal(resolveFeatureFlags({artifactWorkspace:true}).artifactLibrary,false);
assert.equal(resolveFeatureFlags({artifactLibrary:true}).artifactWorkspace,true);
assert.equal(resolveFeatureFlags(null).artifactWorkspace,false);
assert.equal(resolveFeatureFlags(null).ourShop,false);
assert.equal(resolveFeatureFlags(null).one2Storefront,false);
assert.equal(resolveFeatureFlags({one2Storefront:true,ourShop:false,instantApps:true,login:true}).one2Storefront,false);
assert.equal(resolveFeatureFlags({one2Storefront:true,ourShop:true,instantApps:false,login:true}).one2Storefront,false);
assert.equal(resolveFeatureFlags({one2Storefront:true,ourShop:true,instantApps:true,login:false}).one2Storefront,false);
assert.equal(resolveFeatureFlags({one2Storefront:true,ourShop:true,instantApps:true,login:true,myDesktop:false}).one2Storefront,false);
assert.equal(resolveFeatureFlags({one2Storefront:true,ourShop:true,instantApps:true,login:true,myDesktop:true}).one2Storefront,true);
const privateShopWithoutPublicStorefront=resolveFeatureFlags({ourShop:true,one2Storefront:false,instantApps:true,login:true,myDesktop:true});
assert.equal(privateShopWithoutPublicStorefront.ourShop,true,"Disabling public storefront access must not disable private Our Shop");
assert.equal(privateShopWithoutPublicStorefront.one2Storefront,false);
assert.equal(resolveFeatureFlags({ourShop:true}).ourShop,true);
assert.equal(resolveFeatureFlags({instantApps:false,ourShop:true}).ourShop,false);
assert.equal(resolveFeatureFlags({ourShop:"true"}).ourShop,false);
assert.equal(resolveFeatureFlags(null).desktopVault,false);
assert.equal(resolveFeatureFlags({desktopVault:true,login:true}).desktopVault,false);
assert.equal(resolveFeatureFlags({desktopVault:true,myDesktop:true}).desktopVault,false);
assert.equal(resolveFeatureFlags({desktopVault:true,myDesktop:true,login:true}).desktopVault,true);
assert.equal(resolveFeatureFlags(null).browserNativeInference,false);
assert.equal(resolveFeatureFlags({browserNativeInference:true,modelManager:true}).browserNativeInference,false);
assert.equal(resolveFeatureFlags({browserNativeInference:true,modelManager:true,login:true,myDesktop:true}).browserNativeInference,true);
assert.equal(resolveFeatureFlags({browserNativeInference:true,modelManager:false,login:true,myDesktop:true}).browserNativeInference,false);
assert.equal(resolveFeatureFlags(null).externalWasmInference,false);
assert.equal(resolveFeatureFlags({externalWasmInference:true,modelManager:true}).externalWasmInference,false);
assert.equal(resolveFeatureFlags({externalWasmInference:true,modelManager:false,myDesktop:true,login:true}).externalWasmInference,false);
assert.equal(resolveFeatureFlags({externalWasmInference:true,modelManager:true,myDesktop:true,login:true}).externalWasmInference,true);
assert.equal(resolveFeatureFlags(null).publicToolApi,false);
assert.equal(resolveFeatureFlags(null).publicToolMcp,false);
assert.equal(resolveFeatureFlags({instantApps:false,publicToolApi:true,publicToolMcp:true}).publicToolApi,false);
assert.equal(resolveFeatureFlags({instantApps:false,publicToolApi:true,publicToolMcp:true}).publicToolMcp,false);
assert.equal(resolveFeatureFlags({instantApps:true,publicToolApi:true,publicToolMcp:true}).publicToolApi,true);
assert.equal(resolveFeatureFlags({instantApps:true,publicToolApi:true,publicToolMcp:true}).publicToolMcp,true);
assert.equal(resolveFeatureFlags(null).pos,false);
assert.equal(resolveFeatureFlags({pos:true,ourShop:true,instantApps:true,login:false,myDesktop:true}).pos,false);
assert.equal(resolveFeatureFlags({pos:true,ourShop:false,instantApps:true,login:true,myDesktop:true}).pos,false);
assert.equal(resolveFeatureFlags({pos:true,ourShop:true,instantApps:false,login:true,myDesktop:true}).pos,false);
assert.equal(resolveFeatureFlags({pos:true,ourShop:true,instantApps:true,login:true,myDesktop:false}).pos,false);
assert.equal(resolveFeatureFlags({pos:true,ourShop:true,instantApps:true,login:true,myDesktop:true}).pos,true);
assert.equal(resolveFeatureFlags(null).cloudInference,false);
assert.equal(resolveFeatureFlags({cloudInference:true,modelManager:false,myDesktop:true,login:true}).cloudInference,false);
assert.equal(resolveFeatureFlags({cloudInference:true,modelManager:true,myDesktop:false,login:true}).cloudInference,false);
assert.equal(resolveFeatureFlags({cloudInference:true,modelManager:true,myDesktop:true,login:false}).cloudInference,false);
assert.equal(resolveFeatureFlags({cloudInference:true,modelManager:true,myDesktop:true,login:true}).cloudInference,true);
const gatedOffByDefault=["myDesktop","desktopVault","myConnect","privateMcp","modelManager","browserNativeInference","externalWasmInference","cloudInference","publicToolApi","publicToolMcp","ourShop","one2Storefront","pos","tamilDocs","registration","login","chatHistory","cloudSync","profiles","donations"] as const;
for(const key of gatedOffByDefault)assert.equal(FEATURE_DEFAULTS[key],false,`${key} must remain disabled until approved`);
const dependencies:Partial<Record<keyof typeof FEATURE_DEFAULTS,readonly (keyof typeof FEATURE_DEFAULTS)[]>>={
 ourShop:["instantApps"],tamilDocs:["instantApps"],publicToolApi:["instantApps"],publicToolMcp:["instantApps"],
 pos:["ourShop","instantApps","myDesktop","login"],one2Storefront:["ourShop","instantApps","myDesktop","login"],
 tamilDocsDictation:["tamilDocs"],tamilDocsReadAloud:["tamilDocs"],desktopVault:["myDesktop","login"],modelManager:["myDesktop","login"],
 myConnect:["myDesktop","login","desktopVault"],privateMcp:["myConnect","login","desktopVault"],
 browserNativeInference:["modelManager"],externalWasmInference:["modelManager"],cloudInference:["modelManager"],
 registration:["login"],cloudSync:["login"],profiles:["login"]
};
const fullyEnabled=Object.fromEntries(Object.keys(FEATURE_DEFAULTS).map(key=>[key,true])) as Record<keyof typeof FEATURE_DEFAULTS,boolean>;
for(const [feature,parents] of Object.entries(dependencies) as [keyof typeof FEATURE_DEFAULTS,readonly (keyof typeof FEATURE_DEFAULTS)[]][]){
 assert.equal(resolveFeatureFlags(fullyEnabled)[feature],true,`${feature} should enable when all prerequisites are true`);
 for(const parent of parents){const missing={...fullyEnabled,[parent]:false};assert.equal(resolveFeatureFlags(missing)[feature],false,`${feature} must fail closed without ${parent}`);}
}
const adminSecret="admin-token-for-test-only-1234567890";
const adminRequest=(authorization:string)=>new Request("https://example.test/api/admin/features",{headers:{authorization}});
assert.equal(isValidPlatformAdminRequest(adminRequest(`Bearer ${adminSecret}`),adminSecret),true);
assert.equal(isValidPlatformAdminRequest(adminRequest("Bearer wrong"),adminSecret),false);
assert.equal(isValidPlatformAdminRequest(adminRequest(`Bearer ${adminSecret}`),"short"),false);
assert.equal(isValidPlatformAdminRequest(adminRequest(`Bearer ${adminSecret}`),undefined),false);
assert.equal(isValidPlatformAdminRequest(adminRequest(adminSecret),adminSecret),false,"Bare token is not accepted without Bearer scheme");
for(const route of ["app/api/admin/features/route.ts","app/api/admin/models/route.ts"]){
 const source=readFileSync(route,"utf8");assert.match(source,/isValidPlatformAdminRequest\(req,process\.env\.PLATFORM_ADMIN_TOKEN\)/,`${route} uses the shared fail-closed admin-token validator`);
}
console.log("Feature policy regression tests passed");

import {createDesktopFeatureRefresh} from "../app/my-desktop/feature-refresh";
async function testDesktopFeatureLifecycle(){
 const pending:{signal:AbortSignal;resolve:(response:Response)=>void}[]=[];
 const updates:ReturnType<typeof resolveFeatureFlags>[]=[];
 const fetcher:typeof fetch=(_input,init)=>new Promise(resolve=>pending.push({signal:init!.signal as AbortSignal,resolve}));
 const policy=createDesktopFeatureRefresh(flags=>updates.push(flags),fetcher);
 const enabled={login:true,myDesktop:true,desktopVault:true,myConnect:true,privateMcp:true};
 const response=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status});
 const a=policy.refresh(),b=policy.refresh();
 assert.equal(pending[0].signal.aborted,true);
 pending[1].resolve(response({login:false}));await b;
 pending[0].resolve(response(enabled));await a;
 assert.equal(updates.at(-1)?.privateMcp,false,"Stale policy must not re-enable private MCP");
 const c=policy.refresh();pending[2].resolve(response(enabled));await c;
 assert.equal(updates.at(-1)?.privateMcp,true);
 const d=policy.refresh();policy.suspend();
 assert.equal(updates.at(-1)?.myDesktop,false);
 assert.equal(pending[3].signal.aborted,true);
 pending[3].resolve(response(enabled));await d;
 assert.equal(updates.at(-1)?.privateMcp,false);
 const e=policy.refresh(true);assert.equal(updates.at(-1)?.desktopVault,false);
 pending[4].resolve(response(enabled));await e;
 assert.equal(updates.at(-1)?.privateMcp,true);
 const error=policy.refresh();pending[5].resolve(response({},503));await error;
 assert.equal(updates.at(-1)?.privateMcp,false);
 const late=policy.refresh();policy.dispose();const count=updates.length;
 pending[6].resolve(response(enabled));await late;
 assert.equal(updates.length,count);
 await policy.refresh();assert.equal(pending.length,7);
 console.log("Desktop feature refresh ordering, suspension, failure and disposal passed");
}
testDesktopFeatureLifecycle().catch(error=>{console.error(error);process.exitCode=1;});
