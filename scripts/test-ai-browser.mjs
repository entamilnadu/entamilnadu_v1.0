import {build} from "esbuild";
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import postcss from "postcss";
import tailwindcss from "tailwindcss";

const managerPath=join(process.cwd(),"app/my-desktop/ModelManager.tsx");
const managerSource=readFileSync(managerPath,"utf8");
assert.match(managerSource,/className="flex min-w-0 flex-wrap gap-2"/,"Model actions must wrap on narrow screens");
assert.match(managerSource,/className="min-w-0 space-y-4"/,"Model Manager content must shrink within mobile windows");
const mobileCss=await postcss([tailwindcss({content:[managerPath]})]).process("@tailwind utilities;",{from:managerPath});

const owner="123e4567-e89b-42d3-a456-426614174000";
const bytes=Buffer.from("approved test bytes");
const model={id:"test-model",revision:"r1",runtime:"wasm",label:"Fixture",bytes:bytes.length,
 sha256:createHash("sha256").update(bytes).digest("hex"),
 url:"https://huggingface.co/owner/model/resolve/"+"a".repeat(40)+"/weights.onnx"};
const revision="a".repeat(40);
const onnx={...model,id:"onnx-test",format:"onnx-byte-v1",revision,label:"ONNX fixture"};
const gguf={...model,id:"gguf-test",revision,format:"gguf",label:"GGUF fixture",
 url:"https://huggingface.co/owner/model/resolve/"+revision+"/fixture.gguf"};
const bundle=await build({
 stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
  import {createRoot} from "react-dom/client";
  import ModelManager from "./app/my-desktop/ModelManager";
  import {VaultSession} from "./lib/desktop-vault/session";
  import {accountDocumentStorage} from "./lib/tamil-docs/account-storage";
  import {createPrivateMcpConsentSession} from "./lib/my-connect/private-mcp-consent";
  import {CacheManager} from "@wllama/wllama";
  window.fixtureCache=new CacheManager();
  const root=createRoot(document.body);
  window.prepareDocuments=async owner=>{
   const session=new VaultSession(owner);
   const password="browser-test-password";
   await (await session.prepareInitialization(password,{version:1})).commit(true);
   await session.unlock(password);
   const key=session.documentKey,epoch=session.accessEpoch,active=()=>session.isCurrentEpoch(epoch);
   const store=accountDocumentStorage(owner,key,active);
   await store.saveDocument({id:crypto.randomUUID(),title:"Source note",text:"தமிழ் source only",revision:0,updated:0},null);
   window.access={session,key,epoch};
   window.docs=()=>store.listDocuments();
   window.lockDocuments=()=>session.lock();
   window.reviewSavedWithMcp=async()=>{
    const docs=await store.listDocuments();
    const selection=docs.find(d=>d.title==="Reviewed output");
    const broker=createPrivateMcpConsentSession({owner,vaultKey:key,session,epoch,
     documents:[{id:selection.id,revision:selection.revision}],access:"tamil",confirmed:true});
    try{return (await broker.callTool("documents.tamil_counts",{})).content[0].text;}
    finally{broker.revoke();}
   };
  };
  window.mount=(owner,enabled)=>root.render(<ModelManager key={owner} owner={owner} language="en"
    documentAccess={window.access} browserNativeEnabled={enabled} externalWasmEnabled={enabled} cloudEnabled={enabled}/>);
 `},
 bundle:true,write:false,jsx:"automatic",define:{"process.env.NODE_ENV":'"production"'},format:"esm"
});
const browser=await chromium.launch({channel:"chrome"});
try{
 const context=await browser.newContext({viewport:{width:375,height:812}});
 const page=await context.newPage();
 page.setDefaultTimeout(10000);
 const sends=[],errors=[];
 let downloads=0,approved=true,revokeOnDownload=false,onnxPhase=false,failApproval=0,executeChecks=0;
 page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",route=>{
  const req=route.request();
  if(req.url()===model.url){
   downloads++;
   if(revokeOnDownload)approved=false;
   return route.fulfill({body:bytes,headers:{"access-control-allow-origin":"*"}});
  }
  switch(new URL(req.url()).pathname){
   case "/":return route.fulfill({contentType:"text/html",body:"<!doctype html><body></body>"});
   case "/api/ai/models":{
    if(onnxPhase){
     if(new URL(req.url()).searchParams.get("purpose")==="execute"&&++executeChecks===failApproval)
      return route.fulfill({json:{models:[]}});
     return route.fulfill({json:{models:[onnx]}});
    }
    return route.fulfill({json:{models:approved?[model,gguf]:[gguf]}});
   }
   case "/api/ai/infer":
    sends.push(req.postDataJSON());
    return route.fulfill({contentType:"text/event-stream",
     body:'data: {"choices":[{"delta":{"content":"வணக்கம்"}}]}\n\ndata: [DONE]\n\n'});
   default:return route.abort();
  }
 });
 await page.goto("https://engine.test/");
 await page.addStyleTag({content:mobileCss.css});
 await page.evaluate(()=>{
  Object.defineProperty(navigator,"deviceMemory",{configurable:true,value:8});
  Object.defineProperty(window,"LanguageModel",{configurable:true,value:{
   availability:async()=>"available",create:async()=>({
    prompt:async text=>text==="slow"?new Promise(resolve=>{window.finish=resolve}):"Local "+text,
    destroy(){}
   })
  }});
 });
 await page.addScriptTag({type:"module",content:bundle.outputFiles[0].text});
 await page.waitForFunction(()=>!!window.mount);
 await page.evaluate(async({url,bytes})=>{
  for(const source of [url,url+".other"]){
   const name=await fixtureCache.getNameFromURL(source);
   await fixtureCache.write(name,new Blob([new Uint8Array(bytes)]).stream(),
    {etag:"fixture",originalSize:bytes,originalURL:source});
  }
 },gguf);
 await page.evaluate(id=>mount(id,true),owner);
 const button=name=>page.getByRole("button",{name,exact:true});
 const mode=page.getByLabel("Routing mode");
 const prompt=page.getByRole("textbox",{name:"Prompt"});
 let approve=true;
 page.on("dialog",d=>approve?d.accept():d.dismiss());
 await button("Verify & load cached model").waitFor();
 await button("Verify & load cached model").click();
 await page.getByText(/GGUF SHA-256 or file header/).waitFor();
 assert.equal(await prompt.count(),0);
 const removeGguf=page.getByRole("button",{name:/Remove cached GGUF/});
 approve=false;
 await removeGguf.click();
 approve=true;
 await removeGguf.click();
 await removeGguf.waitFor({state:"detached"});
 assert.deepEqual(await page.evaluate(async url=>Promise.all([url,url+".other"].map(async source=>
  !!await fixtureCache.open(await fixtureCache.getNameFromURL(source)))),gguf.url),[false,true]);
 await button("Verify & install").click();
 assert.equal(await page.locator("div.flex.flex-wrap.gap-2").first().evaluate(element=>getComputedStyle(element).flexWrap),"wrap");
 await button("Remove").waitFor();
 assert.equal(downloads,1);
 assert.equal(await prompt.count(),0,"Cached weights do not create a runner");
 const cacheName="entamilnadu-approved-models-v1:"+owner;
 const count=()=>page.evaluate(async name=>(await (await caches.open(name)).keys()).length,cacheName);
 const peer=await page.context().newPage();
 await peer.route("**/*",route=>route.fulfill({contentType:"text/html",body:"<!doctype html>"}));
 await peer.goto("https://engine.test/");
 await peer.evaluate(name=>new Promise(resolve=>{
  void navigator.locks.request(name,()=>new Promise(release=>{window.release=release;resolve();}));
 }),cacheName);
 await button("Remove").click();
 await peer.waitForFunction(async name=>(await navigator.locks.query()).pending.some(lock=>lock.name===name),cacheName,{timeout:10000});
 assert.equal(await count(),1,"A second tab must wait for the writer");
 await peer.evaluate(()=>window.release());
 await peer.close();
 await button("Verify & install").waitFor();
 assert.equal(await count(),0);
 revokeOnDownload=true;
 await button("Verify & install").click();
 await page.getByText(/Model installation or removal failed/).waitFor();
 assert.equal(await count(),0);
 approved=true;revokeOnDownload=false;
 const refresh=()=>button("Refresh catalogue").click();
 await refresh();
 await button("Verify & install").click();
 await button("Remove").waitFor();
 await page.evaluate(async name=>{
  const [key]=await (await caches.open(name)).keys();
  await (await caches.open(name+"-other")).put(key,new Response("other"));
 },cacheName);
 approved=false;
 await refresh();
 await button("Remove retired files").waitFor();
 approved=true;
 await button("Remove retired files").click();
 await page.getByText("Files removed: 0").waitFor();
 assert.equal(await count(),1);
 approved=false;
 await refresh();
 await button("Remove retired files").click();
 await page.getByText("Files removed: 1").waitFor();
 assert.equal(await count(),0);
 assert.equal(await page.evaluate(async name=>(await (await caches.open(name+"-other")).keys()).length,cacheName),1);
 await button("Prepare on-device AI").click();
 await prompt.fill("தமிழ்");
 await button("Run locally").click();
 await page.getByText("Local தமிழ்",{exact:true}).waitFor();
 await mode.selectOption("Offline");
 await button("Prepare on-device AI").click();
 await prompt.fill("slow");
 await button("Run locally").click();
 await page.waitForFunction(()=>!!window.finish);
 await mode.selectOption("Shared");
 await page.evaluate(()=>finish("stale output"));
 await page.getByText("Shared compute is awaiting approval.").waitFor();
 assert.equal(await prompt.count(),0);
 assert.equal(sends.length,0);
 await mode.selectOption("Cloud");
 assert.equal(await prompt.inputValue(),"");
 await prompt.fill("தமிழ் 123");
 const consent=page.getByRole("checkbox");
 await consent.check();
 await page.getByText("Review text",{exact:true}).click();
 await button("Analyze Tamil letters").click();
 await page.getByText(/Pure consonants · 1/).waitFor();
 await page.getByLabel("Transformation").selectOption({label:"Tamil digits"});
 await button("Preview changes").click();
 await button("Apply changes").click();
 assert.equal(await prompt.inputValue(),"தமிழ் ௧௨௩");
 assert.equal(await consent.isChecked(),false);
 assert.equal(sends.length,0);
 await consent.check();
 await page.getByLabel("Tamil response register").selectOption("senthamizh");
 assert.equal(await consent.isChecked(),false);
 await consent.check();
 await prompt.fill("hello");
 assert.equal(await consent.isChecked(),false);
 await consent.check();
 approve=false;
 await button("Send with consent").click();
 assert.equal(sends.length,0);
 approve=true;
 await consent.check();
 await button("Send with consent").click();
 await page.getByText("வணக்கம்",{exact:true}).waitFor();
 assert.deepEqual(sends,[{mode:"Cloud",expectedAccountId:owner,sensitivity:"private",prompt:"hello",register:"senthamizh",consent:true}]);
 assert.equal(await consent.isChecked(),false);
 await page.evaluate(id=>mount(id,false),owner.slice(0,-1)+"1");
 await mode.selectOption("Cloud");
 await page.getByText("Cloud is disabled by the Super Admin.").waitFor();
 assert.equal(await prompt.count(),0);
 assert.equal(await page.getByText("stale output").count(),0);
 onnxPhase=true;approved=true;
 await page.evaluate(async id=>{
  window.workers=[];
  window.Worker=class extends EventTarget{
   constructor(url){super();if(url!=="/onnx/decoder.worker.mjs")throw Error("Unexpected worker");workers.push(this);}
   postMessage(message){
    if(message.type==="run")this.prompt=message.prompt;
    queueMicrotask(()=>this.dispatchEvent(new MessageEvent("message",{data:{
     id:message.id,ok:true,result:message.type==="init"?"ready":"ஆய்வு "+message.prompt
    }})));
   }
   terminate(){this.closed=true;}
  };
  await prepareDocuments(id);
  mount(id,true);
 },owner);
 await button("Verify & install").click();
 await button("Use offline ONNX").click();
 executeChecks=0;failApproval=2;
 await button("Verify and start").click();
 await page.getByText(/Could not start the model/).waitFor();
 assert.deepEqual(await page.evaluate(()=>workers.map(w=>w.closed)),[true]);
 failApproval=0;
 await button("Verify and start").click();
 await button("Choose from Tamil Docs").click();
 await page.getByLabel("Local document").selectOption({label:"Source note"});
 await page.getByLabel("Source text").evaluate(el=>el.setSelectionRange(0,"தமிழ்".length));
 await button("Review selection").click();
 await button("Use as draft").click();
 assert.equal(await prompt.inputValue(),"தமிழ்");
 assert.equal(await page.evaluate(()=>workers.at(-1).prompt),undefined);
 await button("Run locally").click();
 await page.getByText("ஆய்வு தமிழ்",{exact:true}).waitFor();
 assert.equal((await page.evaluate(()=>docs())).length,1);
 await button("Review a Tamil Docs copy").click();
 await page.getByLabel("Document title").fill("Reviewed output");
 await button("Save encrypted copy").click();
 await page.getByText("Encrypted copy saved in Tamil Docs.").waitFor();
 assert.deepEqual((await page.evaluate(()=>docs())).map(({title,text})=>[title,text]),[
  ["Reviewed output","ஆய்வு தமிழ்"],["Source note","தமிழ் source only"]
 ]);
 assert.equal(sends.length,1);
 const counts=await page.evaluate(()=>reviewSavedWithMcp());
 assert.deepEqual(JSON.parse(counts),{uyir:1,mei:2,uyirmei:3,aytham:0,other:0});
 await page.evaluate(()=>lockDocuments());
 assert.equal(await button("Choose from Tamil Docs").count(),0);
 assert.equal(await prompt.inputValue(),"");
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true})));
 await page.waitForFunction(()=>workers.at(-1).closed===true);
 assert.deepEqual(errors,[]);
 console.log("Chrome Model Manager cache, AUTO, Offline cancellation, Shared gate, Cloud consent, account switch, ONNX approval cleanup and encrypted Tamil Docs round trip passed");
}finally{await browser.close();}
