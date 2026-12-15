import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {build} from "esbuild";
import {chromium} from "playwright";

const bundle=await build({
 stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
  import {createRoot} from "react-dom/client";
  import MyConnectSignalPanel from "./app/my-desktop/MyConnectSignalPanel";
  import TamilDocs from "./app/TamilDocs";
  import {VaultSession} from "./lib/desktop-vault/session";
  import {ensurePeerIdentity} from "./lib/my-connect/peer-identity";
  import {accountDocumentStorage} from "./lib/tamil-docs/account-storage";
  const root=createRoot(document.body);
  window.start=async owner=>{
   const session=new VaultSession(owner);
   const password="private-test-only-123";
   await (await session.prepareInitialization(password,{version:1})).commit(true);
   await session.unlock(password);
   const epoch=session.accessEpoch,key=session.documentKey,current=()=>session.isCurrentEpoch(epoch);
   const identity=await ensurePeerIdentity(owner,key,current);
   window.docs=()=>accountDocumentStorage(owner,key,current).listDocuments();
   window.lockVault=()=>session.lock();
   window.editor=()=>root.render(<TamilDocs language="en" accountId={owner} dataKey={key} sessionActive={current}/>);
   root.render(<MyConnectSignalPanel language="en" session={session} owner={owner} epoch={epoch} identity={identity}/>);
   return {publicKey:identity.publicKey,fingerprint:identity.fingerprint};
  };
 `},
 define:{"process.env.NODE_ENV":'"production"',"process.env.NEXT_PUBLIC_MY_CONNECT_TEXT_PREVIEW":'"true"'},
 bundle:true,write:false,format:"esm",jsx:"automatic"
});
const browser=await chromium.launch({channel:"chrome"});
const other=process.env.CONNECT_EDGE==="1"?await chromium.launch({channel:"msedge"}):browser;
const registry=new Map(),queues=new Map(),posts=[],errors=[];
const A=randomUUID(),B=randomUUID();
const tamperedId=randomUUID();
const button=(page,name)=>page.getByRole("button",{name,exact:true});
async function peer(id){
 const context=await (id===B?other:browser).newContext();
 const page=await context.newPage();
 page.setDefaultTimeout(20000);
 page.on("pageerror",error=>errors.push(error.message));
 queues.set(id,[]);
 await page.route("**/*",route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.href==="https://connect.test/")return route.fulfill({contentType:"text/html",body:"<!doctype html><body></body>"});
  if(url.href!=="https://connect.test/api/connect/signals"){errors.push(url.pathname);return route.abort();}
  if(req.method()==="GET")return route.fulfill({json:{signals:queues.get(id)}});
  const body=req.postDataJSON();
  if(req.method()==="DELETE"){
   queues.set(id,queues.get(id).filter(row=>!body.ids.includes(row.id)));
   return route.fulfill({json:{ok:true}});
  }
  const {envelope,recipientId}=body;
  if(envelope.payload.from!==id||envelope.payload.to!==recipientId)return route.fulfill({status:403});
  posts.push(body);
  if(envelope.payload.body.type==="offer"){
   const tampered=structuredClone(envelope);
   tampered.payload.body.sdp+="a=invalid:modified\r\n";
   queues.get(recipientId).push({id:tamperedId,fromUserId:id,...registry.get(id),envelope:tampered});
  }
  queues.get(recipientId).push({id:randomUUID(),fromUserId:id,...registry.get(id),envelope});
  return route.fulfill({json:{ok:true}});
 });
 await page.goto("https://connect.test/");
 await page.addScriptTag({type:"module",content:bundle.outputFiles[0].text});
 await page.waitForFunction(()=>!!window.start);
 registry.set(id,await page.evaluate(owner=>start(owner),id));
 return page;
}
try{
 const [a,b]=await Promise.all([peer(A),peer(B)]);
 await a.getByLabel("Peer account UUID").fill(B);
 await button(a,"Call").click();
 await button(b,"Reject").click();
 await button(a,"End call").waitFor({state:"detached"});
 assert.deepEqual(posts.map(p=>p.envelope.payload.body.type),["invite","reject"]);
 posts.length=0;
 await button(a,"Call").click();
 await button(b,"Accept").click();
 await button(a,"Start direct text").waitFor();
 assert.deepEqual(posts.map(p=>p.envelope.payload.body.type),["invite","accept"]);
 await button(a,"Start direct text").click();
 await button(b,"Accept direct text").click();
 assert.ok(queues.get(B).some(row=>row.id===tamperedId),"An altered offer must not be acknowledged");
 const message="வணக்கம் 2026";
 await a.getByLabel("Message",{exact:true}).fill("அ".repeat(2731));
 assert.equal(await button(a,"Send text").isDisabled(),true);
 await a.getByLabel("Message",{exact:true}).fill(message);
 await button(a,"Send text").click();
 await b.getByText(message,{exact:true}).waitFor();
 await b.getByLabel("Message",{exact:true}).fill("நன்றி");
 await button(b,"Send text").click();
 await a.getByText("நன்றி",{exact:true}).waitFor();
 assert.deepEqual(posts.map(p=>p.envelope.payload.body.type),["invite","accept","offer","answer"]);
 assert.doesNotMatch(JSON.stringify(posts),/வணக்கம்|நன்றி/);
 assert.deepEqual(await b.evaluate(()=>docs()),[]);
 await button(b,"Review a copy").click();
 await b.getByLabel("Document title").fill("குறிப்பு");
 await b.getByText("Review text",{exact:true}).click();
 await b.getByLabel("Transformation").selectOption({label:"Tamil digits"});
 await button(b,"Preview changes").click();
 await b.getByText("வணக்கம் ௨௦௨௬",{exact:true}).waitFor();
 await button(b,"Apply changes").click();
 await button(b,"Save encrypted copy").click();
 await b.getByText("Encrypted copy saved in Tamil Docs.").waitFor();
 assert.equal((await b.evaluate(()=>docs()))[0].text,"வணக்கம் ௨௦௨௬");
 assert.deepEqual(await a.evaluate(()=>docs()),[]);
 const sample={name:"செய்தி.txt",mimeType:"text/plain",buffer:Buffer.from("கோப்பு ".repeat(500))};
 const chooseFile=async()=>{
  await a.locator('input[type=file]').setInputFiles(sample);
  await button(a,"Offer file").click();
  await button(b,"Accept file for review").waitFor();
  assert.equal(await b.getByText(/கோப்பு/).count(),0);
 };
 await chooseFile();
 await button(b,"Decline file").click();
 await a.getByText("Transfer closed").waitFor();
 await chooseFile();
 await button(b,"Accept file for review").click();
 await a.getByText("Peer verified file receipt").waitFor();
 await button(b,"Review file in Tamil Docs").click();
 assert.equal((await b.evaluate(()=>docs())).length,1);
 assert.equal(await b.getByLabel("Document title").inputValue(),sample.name);
 await button(b,"Save encrypted copy").click();
 await b.getByText("Encrypted copy saved in Tamil Docs.").waitFor();
 assert.equal((await b.evaluate(()=>docs())).find(d=>d.title===sample.name).text,sample.buffer.toString());
 assert.doesNotMatch(JSON.stringify(posts),/செய்தி|கோப்பு/);
 const selected=a.getByLabel(/Include in transcript/);
 await selected.first().check();
 await button(a,"Review selected transcript").click();
 await button(a,"Discard copy").click();
 assert.deepEqual(await a.evaluate(()=>docs()),[]);
 await selected.first().check();
 await selected.last().check();
 await button(a,"Review selected transcript").click();
 await a.getByLabel("Document title").fill("Private transcript");
 await button(b,"Choose from Tamil Docs").click();
 await b.getByLabel("Local document").selectOption({label:"குறிப்பு"});
 await b.getByLabel("Source text").evaluate(el=>el.setSelectionRange(0,"வணக்கம்".length));
 await button(b,"Review selection").click();
 await button(b,"Use as draft").click();
 assert.equal(await b.getByLabel("Message",{exact:true}).inputValue(),"வணக்கம்");
 assert.equal(await a.locator("ol li").count(),2);
 await button(b,"Send text").click();
 await a.locator("ol").getByText("வணக்கம்",{exact:true}).waitFor();
 await button(a,"Save encrypted copy").click();
 await a.getByText("Encrypted copy saved in Tamil Docs.").waitFor();
 const saved=await a.evaluate(()=>docs());
 assert.equal(saved.length,1);
 assert.match(saved[0].text,/Me\n> வணக்கம் 2026[\s\S]*Peer\n> நன்றி$/);
 assert.doesNotMatch(JSON.stringify(posts),/குறிப்பு|Private transcript|வணக்கம்|நன்றி/);
 await button(a,"Choose from Tamil Docs").click();
 await a.getByLabel("Local document").selectOption({label:"Private transcript"});
 await a.getByLabel("Source text").waitFor();
 await a.evaluate(()=>lockVault());
 await a.getByLabel("Source text").waitFor({state:"detached"});
 await a.getByText(message,{exact:true}).waitFor({state:"detached"});
 await b.getByLabel("Message",{exact:true}).waitFor({state:"detached"});
 await b.evaluate(()=>editor());
 await b.locator("select").first().selectOption({label:"குறிப்பு"});
 const text=b.getByLabel("Text",{exact:true});
 assert.equal(await text.inputValue(),"வணக்கம் ௨௦௨௬");
 await b.getByText("Review text",{exact:true}).click();
 await b.getByLabel("Transformation").selectOption({label:"Western digits"});
 await button(b,"Preview changes").click();
 await button(b,"Discard preview").click();
 assert.equal(await text.inputValue(),"வணக்கம் ௨௦௨௬");
 await button(b,"Preview changes").click();
 await button(b,"Apply changes").click();
 await button(b,"Save").click();
 await b.waitForFunction(async value=>(await docs()).some(doc=>doc.title==="குறிப்பு"&&doc.text===value),message);
 assert.deepEqual(errors,[]);
 console.log(other===browser?"Chrome to Chrome":"Chrome to Edge","passed signed signaling, direct Tamil text, encrypted copy, selected transcript, declined and accepted text files, excerpt draft, lock teardown and Tamil Docs preview/save");
}catch(error){
 console.error("Signal types:",posts.map(p=>p.envelope.payload.body.type),errors);
 throw error;
}finally{if(other!==browser)await other.close();await browser.close();}
