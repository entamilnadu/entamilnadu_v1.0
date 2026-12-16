import {zipSync,strToU8} from "fflate";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {build} from "esbuild";
import {chromium} from "playwright";

const bundle=await build({
 stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
  import {useState} from "react";
  import {recordCashClosure} from "./lib/our-shop/cash-reconciliation";
  import OurShopCashReconciliation from "./app/OurShopCashReconciliation";
  import {createRoot} from "react-dom/client";
  import MyConnectSignalPanel from "./app/my-desktop/MyConnectSignalPanel";
  import TamilDocs from "./app/TamilDocs";
  import {VaultSession} from "./lib/desktop-vault/session";
  import {ensurePeerIdentity} from "./lib/my-connect/peer-identity";
  import {accountDocumentStorage} from "./lib/tamil-docs/account-storage";
  const root=createRoot(document.body);
  function PosCloseFixture(){
   const [business,update]=useState({name:"Private Shop",products:[],customers:[],transactions:[]});
   async function save(review,id,createdAt){const next=recordCashClosure(business,review,id,createdAt);update(next);window.savedPos=next.cashClosures;return {status:"saved",id,reused:false};}
   return <><OurShopCashReconciliation business={business} saveCashClose={save} language="en"/>
    <button onClick={()=>update(old=>({...old,transactions:[...old.transactions,{
     id:crypto.randomUUID(),kind:"sale",date:"2026-12-14",method:"cash",amount:2500,paid:2500
    }]}))}>Post later sale</button></>;
  }
  window.posClose=()=>root.render(<PosCloseFixture/>);
  window.start=async owner=>{
   const session=new VaultSession(owner);
   const password="private-test-only-123";
   await (await session.prepareInitialization(password,{version:1})).commit(true);
   await session.unlock(password);
   const epoch=session.accessEpoch,key=session.documentKey,current=()=>session.isCurrentEpoch(epoch);
   const identity=await ensurePeerIdentity(owner,key,current);
   window.docs=()=>accountDocumentStorage(owner,key,current).listDocuments();
   window.lockVault=()=>session.lock();
   window.editor=()=>root.render(<TamilDocs language="en" accountId={owner} dataKey={key} sessionActive={current} subscribeVaultLock={cb=>session.subscribeLock(cb)} dictation readAloud/>);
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
 async function waitForDocuments(matches){
  const deadline=Date.now()+15000;
  do{
   if(matches(await b.evaluate(()=>docs())))return;
   await new Promise(resolve=>setTimeout(resolve,100));
  }while(Date.now()<deadline);
  assert.fail("Timed out waiting for persisted account documents");
 }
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
  await a.getByLabel('Choose text file').setInputFiles(sample);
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
 const wordFile={name:"confidential.docx",mimeType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  buffer:Buffer.from(zipSync({"word/document.xml":strToU8(
   '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+
   "<w:p><w:r><w:t>பகிர்வு</w:t><w:tab/><w:t>private</w:t><w:br/><w:t>line</w:t></w:r></w:p><w:p/>"+
   "<w:p><w:del><w:r><w:t>deleted</w:t></w:r></w:del><w:r><w:rPr><w:vanish/></w:rPr><w:t>hidden</w:t></w:r>"+
   "<w:r><w:t>end</w:t></w:r></w:p></w:body></w:document>")}))};
 const extracted="பகிர்வு\tprivate\nline\n\nend";
 await a.getByLabel("Extract document text").setInputFiles(wordFile);
 const preview=a.getByLabel("Import preview");
 assert.equal(await preview.inputValue(),extracted);
 await preview.evaluate(el=>el.setSelectionRange(0,"பகிர்வு".length));
 await button(a,"Keep only selection").click();
 await button(a,"Prepare text file").click();
 await button(a,"Offer file").waitFor();
 assert.equal(await button(b,"Accept file for review").count(),0);
 await button(a,"Offer file").click();
 await button(b,"Accept file for review").click();
 await button(b,"Review file in Tamil Docs").click();
 assert.equal(await b.getByLabel("Document title").inputValue(),"shared.txt");
 await b.getByText("பகிர்வு",{exact:true}).waitFor();
 assert.doesNotMatch(await b.locator("body").innerText(),/confidential|private|hidden|deleted/);
 await button(b,"Discard copy").click();
 assert.equal((await b.evaluate(()=>docs())).length,2);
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
 await button(b,"Analyze Tamil letters").click();
 await b.getByLabel("Letter category").selectOption("uyirmei");
 await b.getByText("வ் + அ",{exact:true}).waitFor();
 await b.getByLabel("Letter category").selectOption("aytham");
 await b.getByText("No matching letters").waitFor();
 await b.getByLabel("Transformation").selectOption({label:"Western digits"});
 await button(b,"Preview changes").click();
 await button(b,"Discard preview").click();
 assert.equal(await text.inputValue(),"வணக்கம் ௨௦௨௬");
 await button(b,"Preview changes").click();
 await button(b,"Apply changes").click();
 assert.equal(await b.getByLabel("Letter category").count(),0);
 await button(b,"Save").click();
 await waitForDocuments(rows=>rows.some(doc=>doc.title==="குறிப்பு"&&doc.text===message));
 const local=b.getByLabel("Import file",{exact:true});
 await local.setInputFiles({name:"bad.txt",mimeType:"text/plain",buffer:Buffer.from([255])});
 await b.getByText("Unable to import file").waitFor();
 await local.setInputFiles(wordFile);
 assert.equal(await b.getByLabel("Import preview").inputValue(),extracted);
 await button(b,"Discard import").click();
 assert.equal(await text.inputValue(),message);
 assert.equal((await b.evaluate(()=>docs())).length,2);
 await local.setInputFiles(wordFile);
 await button(b,"Open as new copy").click();
 await waitForDocuments(rows=>rows.some(d=>d.title==="confidential.docx"&&d.text===extracted));
 const original=(await b.evaluate(()=>docs())).find(d=>d.title==="குறிப்பு");
 await local.setInputFiles({name:"backup.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,document:original}))});
 await button(b,"Open as new copy").click();
 await waitForDocuments(rows=>rows.length===4);
 const restored=(await b.evaluate(()=>docs())).filter(d=>d.title==="குறிப்பு");
 assert.equal(new Set(restored.map(d=>d.id)).size,2);
 assert.ok(restored.every(d=>d.text===message));
 const download=async format=>{
  await b.getByLabel("Export format").selectOption(format);
  const ready=b.waitForEvent("download");
  await button(b,"Download reviewed copy").click();
  const file=await ready,stream=await file.createReadStream(),chunks=[];
  for await(const chunk of stream)chunks.push(chunk);
  return {name:file.suggestedFilename(),buffer:Buffer.concat(chunks)};
 };
 await b.getByLabel("Autosave").uncheck();
 const special="தமிழ்\tபதிவு\n\n<script>alert(1)</script>\n";
 await text.fill(special);
 await button(b,"Review document export").click();
 await text.fill(special+"end");
 assert.equal(await b.getByLabel("Export format").count(),0);
 await text.fill(special);
 await text.evaluate(el=>el.setSelectionRange(0,"தமிழ்\tபதிவு".length));
 await button(b,"Review selected text export").click();
 const selectedBackup=await download("json");
 const selectedDocument=JSON.parse(selectedBackup.buffer.toString()).document;
 assert.equal(selectedDocument.title,"Selected text");
 assert.equal(selectedDocument.text,"தமிழ்\tபதிவு");
 assert.ok(!restored.some(d=>d.id===selectedDocument.id));
 await button(b,"Review document export").click();
 await b.getByLabel("Export title").fill("CON");
 const html=await download("html");
 assert.equal(html.name,"_CON.html");
 assert.match(html.buffer.toString(),/&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
 assert.doesNotMatch(html.buffer.toString(),/<script>/);
 await button(b,"Review document export").click();
 const word=await download("docx");
 await local.setInputFiles({...word,mimeType:wordFile.mimeType});
 assert.equal(await b.getByLabel("Import preview").inputValue(),special);
 await button(b,"Discard import").click();
 await button(b,"Review document export").click();
 await button(b,"Discard export").click();
 await b.evaluate(()=>{
  const original=window.open;
  window.open=()=>{
   window.open=original;
   const doc=document.implementation.createHTMLDocument();
   const popup=new EventTarget();
   return Object.assign(popup,{document:doc,focus(){},close(){window.closedPrint=true;},print(){
    window.printed={text:doc.body.textContent,script:!!doc.querySelector("script")};
    popup.dispatchEvent(new Event("afterprint"));
   }});
  };
 });
 await button(b,"Review document export").click();
 await b.getByLabel("Export format").selectOption("print");
 await button(b,"Print reviewed copy").click();
 assert.deepEqual(await b.evaluate(()=>({printed,closedPrint})),{printed:{text:special,script:false},closedPrint:true});
 assert.equal(await b.getByLabel("Export format").count(),0);
 assert.equal((await b.evaluate(()=>docs())).length,4);
 await button(b,"Review document export").click();
 await b.getByLabel("Export format").selectOption("txt");
 await b.evaluate(()=>{
  const voice={lang:"ta-IN",localService:false,name:"Remote Tamil"};
  window.speechTest={voice,spoken:[],starts:[],checks:[],aborts:0,cancels:0,available:"downloadable"};
  Object.defineProperty(window,"SpeechSynthesisUtterance",{configurable:true,value:class{constructor(value){this.text=value;}}});
  Object.defineProperty(window,"speechSynthesis",{configurable:true,value:{
   getVoices:()=>[voice],speak:value=>speechTest.spoken.push({text:value.text,local:value.voice.localService}),
   cancel:()=>{speechTest.cancels++;}
  }});
  Object.defineProperty(window,"SpeechRecognition",{configurable:true,value:class{
   processLocally=false;
   static available(options){
    speechTest.checks.push(options);
    if(speechTest.available==="pending")return new Promise(resolve=>{speechTest.release=resolve;});
    return Promise.resolve(speechTest.available);
   }
   start(){
    speechTest.starts.push({lang:this.lang,local:this.processLocally});
    speechTest.emit=this.onresult;
   }
   abort(){speechTest.aborts++;}
  }});
 });
 const voiceControls=b.getByRole("group",{name:"Tamil voice controls"});
 await button(voiceControls,"Read aloud").click();
 await b.getByText("On-device Tamil voice is unavailable.").waitFor();
 await button(voiceControls,"Voice typing").click();
 await b.getByText("On-device Tamil dictation is unavailable.").waitFor();
 assert.deepEqual(await b.evaluate(()=>[speechTest.starts.length,speechTest.spoken.length]),[0,0]);
 await b.evaluate(()=>{speechTest.voice.localService=true;speechTest.available="available";});
 await button(voiceControls,"Read aloud").click();
 assert.deepEqual(await b.evaluate(()=>speechTest.spoken),[{text:special,local:true}]);
 await b.evaluate(()=>document.dispatchEvent(new Event("freeze")));
 assert.equal(await b.evaluate(()=>speechTest.cancels),1);
 await button(voiceControls,"Voice typing").click();
 await b.waitForFunction(()=>speechTest.starts.length===1);
 assert.deepEqual(await b.evaluate(()=>speechTest.starts[0]),{lang:"ta-IN",local:true});
 assert.deepEqual(await b.evaluate(()=>speechTest.checks.at(-1)),{langs:["ta-IN"],processLocally:true});
 await b.evaluate(()=>speechTest.emit({resultIndex:0,results:[{isFinal:false,0:{transcript:"interim"}},{isFinal:true,0:{transcript:"சரி"}}]}));
 await b.waitForFunction(expected=>document.querySelector('textarea[aria-label="Text"]')?.value===expected,special+" சரி");
 await b.evaluate(()=>document.dispatchEvent(new Event("freeze")));
 await b.evaluate(()=>speechTest.emit({resultIndex:0,results:[{isFinal:true,0:{transcript:"late"}}]}));
 assert.equal(await text.inputValue(),special+" சரி");
 assert.equal(await b.evaluate(()=>speechTest.aborts),1);
 await button(b,"Review document export").click();
 await b.evaluate(()=>{speechTest.available="pending";});
 await button(voiceControls,"Voice typing").click();
 await b.waitForFunction(()=>!!speechTest.release);
 await b.evaluate(()=>{
  window.downloadAttempts=0;
  HTMLAnchorElement.prototype.click=function(){window.downloadAttempts++;};
  lockVault();speechTest.release("available");
 });
 assert.equal(await b.evaluate(()=>speechTest.starts.length),1);
 // The test mounts the editor directly, so verify the handler also checks the vault.
 await button(b,"Download reviewed copy").click();
 assert.equal(await b.evaluate(()=>downloadAttempts),0);
 await b.evaluate(()=>posClose());
 await b.getByText("Cash drawer close-out",{exact:true}).click();
 await b.getByLabel("Date",{exact:true}).fill("2026-12-14");
 await b.getByLabel("Opening float ₹").fill("100");
 await b.getByLabel("Counted cash ₹").fill("100");
 await button(b,"Reconcile cash").click();
 await button(b,"Post later sale").click();
 await b.getByText(/Ledger totals changed/).waitFor();
 assert.equal(await button(b,"Save encrypted close record").isDisabled(),true);
 await button(b,"Reconcile cash").click();
 await button(b,"Save encrypted close record").click();
 await button(b,"Close saved").waitFor();
 assert.equal(await b.evaluate(()=>savedPos[0].tenders.cash.inPaise),2500);
 await button(b,"Post later sale").click();
 await b.getByRole("button",{name:/View close · 2026-12-14/}).click();
 await b.getByText(/Current expected/).waitFor();
 await button(b,"Review current close").click();
 await button(b,"Save encrypted close record").click();
 await button(b,"Close saved").waitFor();
 assert.deepEqual(await b.evaluate(()=>savedPos.map(row=>row.expectedPaise)),[12500,15000]);
 assert.deepEqual(errors,[]);
 console.log(other===browser?"Chrome to Chrome":"Chrome to Edge","passed signed signaling, direct Tamil text, encrypted copy, selected transcript, declined and accepted text files, excerpt draft, lock teardown and Tamil Docs DOCX selection, discard, encrypted autosave, JSON copy reviewed export round trips and local voice privacy");
}catch(error){
 console.error("Signal types:",posts.map(p=>p.envelope.payload.body.type),errors);
 throw error;
}finally{if(other!==browser)await other.close();await browser.close();}
