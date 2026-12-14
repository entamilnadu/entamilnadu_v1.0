import assert from "node:assert/strict";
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
console.log("Feature policy regression tests passed");
