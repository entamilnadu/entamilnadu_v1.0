import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";
import {join} from "node:path";
import {desktopToolEligible} from "../app/my-desktop/tool-privacy";
import {desktopRegistry,desktopAppEnabled,isDesktopToolAppShortcut} from "../app/my-desktop/app-registry";
import {resolveFeatureFlags} from "../lib/feature-flags";
import {numericApps} from "../lib/numeric-tools";
import {UNIT_GROUPS} from "../lib/unit-converter";

for(const id of ["tamil-letter-breakdown","tamil-letter-frequency","tamil-letter-components"])assert.equal(desktopToolEligible(id),true,id);
assert.ok(numericApps.length>=50,"numeric tools must remain available");
for(const app of numericApps)assert.equal(desktopToolEligible(app.id),true,app.id);
for(const group of UNIT_GROUPS)assert.equal(desktopToolEligible("unit-"+group.id),true,group.id);
for(const id of ["calculator","scientific","age","date-difference","discount","bill-split","stopwatch","countdown","world-clock","gst","emi","budget"])
 assert.equal(desktopToolEligible(id),true,id);
for(const id of ["tamil-docs","our-shop","chat","shop","weather","air-quality","currency","qr-scan","barcode-scan","game-snake","game-falling-blocks","pdf-merge","tamil-calendar","unit-unknown","unknown"])
 assert.equal(desktopToolEligible(id),false,id);
for(const id of ["tamil-docs","our-shop"])assert.equal(isDesktopToolAppShortcut(id),true,id);
for(const id of ["calculator","unit-length","weather"])assert.equal(isDesktopToolAppShortcut(id),false,id);
assert.equal(desktopRegistry.filter(app=>app.id==="shop").length,1);
assert.equal(desktopRegistry.filter(app=>app.id==="docs").length,1);
assert.equal(desktopRegistry.filter(app=>app.id==="profile").length,1);
assert.equal(desktopRegistry.filter(app=>app.id==="artifacts").length,1);
assert.equal(new Set(desktopRegistry.map(app=>app.id)).size,desktopRegistry.length,"Desktop registry IDs must be unique");
for(const app of desktopRegistry){
 assert.ok(app.ta.trim()&&app.en.trim(),`${app.id} must have Tamil and English labels`);
 assert.ok(app.category&&app.auth&&app.execution&&app.mcpScope,`${app.id} must declare category, auth, execution and MCP scope`);
 assert.equal(app.entrypoint,"/my-desktop",`${app.id} must map to the Desktop route`);
 assert.ok(existsSync(join(process.cwd(),app.source)),`${app.id} source mapping must resolve`);
 assert.ok(app.icon,`${app.id} must have a dedicated icon`);
}
assert.deepEqual(desktopRegistry.map(app=>app.id),["chat","tools","shop","docs","settings","model-manager","pos","connect","profile","artifacts"],"Desktop application IDs are a stable contract");
assert.equal(desktopRegistry.find(app=>app.id==="docs")?.mcpScope,"explicit-private-consent");
assert.equal(desktopRegistry.find(app=>app.id==="connect")?.mcpScope,"explicit-private-consent");
assert.equal(desktopRegistry.find(app=>app.id==="tools")?.mcpScope,"public-tools-only");
assert.equal(desktopRegistry.find(app=>app.id==="chat")?.mcpScope,"none");
const modelManagerApp=desktopRegistry.find(app=>app.id==="model-manager");
const posApp=desktopRegistry.find(app=>app.id==="pos");
assert.ok(modelManagerApp&&posApp,"AI Model Manager and POS must have dedicated registry entries");
assert.equal(desktopAppEnabled(modelManagerApp,resolveFeatureFlags({modelManager:true,myDesktop:true,login:true})),true);
assert.equal(desktopAppEnabled(posApp,resolveFeatureFlags({pos:true,myDesktop:true,login:true,instantApps:true,ourShop:true})),true);
for(const omitted of [{modelManager:true,login:true},{modelManager:true,myDesktop:true}])
 assert.equal(desktopAppEnabled(modelManagerApp,resolveFeatureFlags(omitted)),false,"Model Manager requires login and Desktop gates");
for(const omitted of [
 {pos:true,myDesktop:true,instantApps:true,ourShop:true},
 {pos:true,login:true,instantApps:true,ourShop:true},
 {pos:true,login:true,myDesktop:true,instantApps:false,ourShop:true},
 {pos:true,login:true,myDesktop:true,instantApps:true}
])assert.equal(desktopAppEnabled(posApp,resolveFeatureFlags(omitted)),false,"POS requires every identity, Desktop, Instant Tools and Shop gate");
const chatApp=desktopRegistry.find(app=>app.id==="chat")!;
assert.equal(desktopAppEnabled(chatApp,resolveFeatureFlags({guestChat:true})),true);
assert.equal(desktopAppEnabled(chatApp,resolveFeatureFlags({aiTools:true})),true);
assert.equal(desktopAppEnabled(chatApp,resolveFeatureFlags({guestChat:false,aiTools:false})),false);
const desktop=readFileSync(join(process.cwd(),"app/my-desktop/Desktop.tsx"),"utf8");
const registry=readFileSync(join(process.cwd(),"app/my-desktop/app-registry.ts"),"utf8");
const local=readFileSync(join(process.cwd(),"app/LocalTools.tsx"),"utf8");
const chat=readFileSync(join(process.cwd(),"app/ChatWorkspace.tsx"),"utf8");
const page=readFileSync(join(process.cwd(),"app/page.tsx"),"utf8");
const profile=readFileSync(join(process.cwd(),"app/my-desktop/ProfilePanel.tsx"),"utf8");
const connectPanel=readFileSync(join(process.cwd(),"app/my-desktop/MyConnectPanel.tsx"),"utf8");
const artifacts=readFileSync(join(process.cwd(),"app/my-desktop/ArtifactLibrary.tsx"),"utf8");
assert.match(desktop,/desktopToolCatalogue\.filter\(t=>desktopToolEligible\(t\.id\)&&!isDesktopToolAppShortcut\(t\.id\)\)/);
assert.match(desktop,/const allowed=allApps\.filter\(a=>a\.id!==\"tools\"\)/);
assert.match(desktop,/w\.id===\"shop\".*<OurShop accountId=\{identity\.account\.id\}/);
assert.match(desktop,/w\.id===\"chat\"\?<ChatWorkspace embedded language=\{lang\}/);
assert.match(desktop,/w\.id===\"profile\"\?<div className=\"p-4\">.*<ProfilePanel accountId=\{identity\.account\.id\}/);
assert.match(desktop,/w\.id===\"artifacts\"\?<div className=\"p-4\">.*<ArtifactLibrary accountId=\{identity\.account\.id\}/);
assert.doesNotMatch(desktop,/isolatedApps/);
assert.doesNotMatch(desktop,/<iframe\b/i,"Desktop must not embed the chat page in a nested iframe");
assert.match(chat,/className=\{embedded\?"desktop-embedded-chat relative flex h-full/);
assert.match(chat,/localChatThreadStorageKey\(authReady\?authUserId:null\)/);
assert.match(chat,/generation\.current\?\.abort\(\)/);
assert.match(chat,/onPendingChanges\?\.\(loading\|\|!!input\.trim\(\)/);
assert.match(chat,/activeConversationPending/);
assert.match(chat,/\{mobileNav&&<div className=\"fixed inset-0/);
assert.match(page,/return <ChatWorkspace\/>/);
assert.match(profile,/fetch\("\/api\/profile"/);
assert.match(profile,/href="\/api\/account\/export"/);
assert.match(artifacts,/fetch\("\/api\/artifacts"/);
assert.match(artifacts,/expectedUpdatedAt:previous\?\.updated_at\?\?null/);
assert.match(artifacts,/status===409/);
const connectInit=connectPanel.slice(connectPanel.indexOf("async function initialize()"),connectPanel.indexOf("async function registerIdentity"));
assert.match(connectInit,/method:"GET"/);
assert.doesNotMatch(connectInit,/method:"POST"/,"Opening My Connect must not publish an account-linked public key without consent");
assert.match(connectPanel,/if\(!identity\|\|!consent\|\|!session\.isCurrentEpoch\(epoch\)\)return/);
assert.match(registry,/id:.*allOf:/);
assert.match(registry,/function desktopAppEnabled/);
assert.match(desktop,/desktopRegistry/);
assert.match(desktop,/<DesktopTool desktopSafeOnly/);
assert.ok(desktop.includes('w.min&&(w.id==="shop"||w.id==="settings"'),"Minimized account Shop must unmount decrypted UI");
assert.match(local,/if\(desktopSafeOnly&&!desktopToolEligible\(id\)\)/);
console.log("Desktop transient-tool privacy policy checks passed");
