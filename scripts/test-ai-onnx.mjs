import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {build} from "esbuild";
import {chromium,request} from "playwright";

// Tiny self-contained ONNX Gather graph. Each token selects one row of next-token logits.
// Encode the few protobuf fields directly so CI needs neither Python nor downloaded weights.
function int(n){
 const out=[];
 while(n>=128){out.push((n&127)|128);n>>>=7;}
 return Buffer.from([...out,n]);
}
const number=(field,n)=>Buffer.concat([int(field*8),int(n)]);
function block(field,...values){
 const data=Buffer.concat(values.map(value=>Buffer.from(value)));
 return Buffer.concat([int(field*8+2),int(data.length),data]);
}
function port(name,type,...dims){
 const shape=block(2,...dims.map(d=>block(1,typeof d==="number"?number(1,d):block(2,d))));
 return Buffer.concat([block(1,name),block(2,block(1,number(1,type),shape))]);
}
function graph(input="input_ids"){
 const scores=Buffer.alloc(258*258*4);
 const transitions=new Map([[224,174],[174,164],[164,257],[88,88],[89,255],[255,257]]);
 for(let i=0;i<258;i++)scores.writeFloatLE(1,(i*258+(transitions.get(i)??224))*4);
 const weights=block(5,number(1,258),number(1,258),number(2,1),block(8,"table"),block(9,scores));
 const node=block(1,block(1,"table"),block(1,input),block(2,"logits"),block(4,"Gather"));
 return Buffer.concat([number(1,8),block(8,number(2,13)),block(7,node,block(2,"decoder"),weights,
  block(11,port(input,7,1,"seq")),block(12,port("logits",1,1,"seq",258)))]);
}
// Fit a multiclass perceptron on prefix byte counts. The exported graph computes the
// same scores with an embedding lookup and cumulative sum. No fixed transition table.
function trainTamilDigits(){
 const weights=new Int32Array(258*258);
 const examples=[];
 for(let digit=0;digit<10;digit++){
  const prefix=[256,48+digit];
  for(const next of [...Buffer.from(String.fromCodePoint(0xbe6+digit)),257]){
   examples.push([[...prefix],next]);
   prefix.push(next);
  }
 }
 for(let epoch=0;epoch<500;epoch++){
  let mistakes=0;
  for(const [prefix,target] of examples){
   const scores=new Int32Array(258);
   for(const id of prefix)for(let j=0;j<258;j++)scores[j]+=weights[id*258+j];
   const guess=scores.indexOf(Math.max(...scores));
   if(guess===target)continue;
   mistakes++;
   for(const id of prefix){weights[id*258+target]++;weights[id*258+guess]--;}
  }
  if(!mistakes)return Float32Array.from(weights);
 }
 throw Error("Training did not converge");
}
function trainedGraph(){
 const node=(op,inputs,out,axis=false)=>block(1,...inputs.map(i=>block(1,i)),block(2,out),block(4,op),
  ...(axis?[block(5,block(1,"axis"),number(3,1),number(20,2))]:[]));
 const scalar=(name,value)=>{
  const data=Buffer.alloc(4);data.writeInt32LE(value);
  return block(5,number(2,6),block(8,name),block(9,data));
 };
 const weights=block(5,number(1,258),number(1,258),number(2,1),block(8,"weights"),block(9,Buffer.from(trainTamilDigits().buffer)));
 return Buffer.concat([number(1,8),block(8,number(2,13)),block(7,
  node("Mul",["input_ids","attention_mask"],"masked"),
  node("GatherElements",["masked","position_ids"],"tokens",true),
  node("Gather",["weights","tokens"],"features"),
  node("CumSum",["features","axis"],"scores"),
  node("Gather",["scores","last"],"logits",true),
  block(2,"trained-digits"),weights,scalar("axis",1),scalar("last",-1),
  block(11,port("input_ids",6,"batch","seq")),block(11,port("attention_mask",6,"batch","seq")),
  block(11,port("position_ids",7,"batch","seq")),block(12,port("logits",1,"batch",258)))]);
}
const productionOrigin=process.env.ENTAMILNADU_ACCEPTANCE_ORIGIN;
const production=!!productionOrigin;
const modelId=process.env.ENTAMILNADU_ACCEPTANCE_MODEL;
const modelRevision=process.env.ENTAMILNADU_ACCEPTANCE_REVISION;
const storageState=process.env.ENTAMILNADU_ACCEPTANCE_SESSION;
const owner=process.env.ENTAMILNADU_ACCEPTANCE_ACCOUNT??"123e4567-e89b-42d3-a456-426614174000";
const acceptancePrompt=(production?process.env.ENTAMILNADU_ACCEPTANCE_PROMPT:undefined)??"digit 0";
const expected=production?process.env.ENTAMILNADU_ACCEPTANCE_EXPECTED:"௦";
if(production){
 const url=new URL(productionOrigin);
 assert.ok(url.protocol==="https:"&&url.origin===productionOrigin,"Use an explicit HTTPS origin.");
 assert.ok(storageState&&modelId&&modelRevision&&expected?.trim()&&/^[0-9a-f-]{36}$/i.test(owner)&&process.env.ENTAMILNADU_ACCEPTANCE_ACCOUNT,
  "Production acceptance requires a session state file, account ID, approved model ID and revision, and expected output fragment.");
 assert.ok(acceptancePrompt.trim()&&new TextEncoder().encode(acceptancePrompt).length<=512,
  "Use a short synthetic prompt for production acceptance.");
}
const bytes=trainedGraph(),revision="c".repeat(40);
let model={id:"byte-test",revision,runtime:"wasm",format:"onnx-byte-v1",label:"Byte decoder",bytes:bytes.length,
 sha256:createHash("sha256").update(bytes).digest("hex"),
 url:"https://huggingface.co/fixture/tamil/resolve/"+revision+"/decoder.onnx"};

// Run the actual catalogue endpoint. Only server settings and Supabase are fixtures.
const server=await build({
 stdin:{resolveDir:process.cwd(),contents:`
  export {readApprovedModels} from "./lib/ai-engine/approved-catalogue";
  export {GET} from "./app/api/ai/models/route";
  export {fixture} from "@/lib/server-feature-flags";
 `},
 plugins:[{name:"server-fixtures",setup(builder){
  builder.onResolve({filter:/^@\/lib\/(server-feature-flags|supabase\/(admin|server))$/},
   ()=>({path:"server",namespace:"fixture"}));
  builder.onLoad({filter:/.*/,namespace:"fixture"},()=>({contents:`
   export const fixture={enabled:false,user:null,rows:[],queries:0};
   export const getFeatureFlags=async()=>({login:true,myDesktop:true,modelManager:true,externalWasmInference:fixture.enabled});
   export const createClient=async()=>({auth:{getUser:async()=>({data:{user:fixture.user}})}});
   export const createAdminClient=()=>({from:()=>({select:()=>({eq:(key,value)=>({
    limit:async()=>{fixture.queries++;return {data:key==="approved"&&value===true?fixture.rows:[]};}
   })})})});
  `}));
 }}],
 bundle:true,write:false,platform:"node",format:"esm"
});
const {GET,fixture,readApprovedModels}=await import("data:text/javascript;base64,"+Buffer.from(server.outputFiles[0].contents).toString("base64"));
async function productionCatalogue(api,execute){
 const suffix=execute?"?purpose=execute":"";
 const response=await api.get("/api/ai/models"+suffix,{
  headers:{"X-Desktop-Account":owner},maxRedirects:0,timeout:15000
 });
 try{
  if(!response.ok())throw Error("Production catalogue returned HTTP "+response.status());
  return readApprovedModels((await response.json()).models);
 }finally{await response.dispose();}
}
const access=id=>GET(new Request("https://engine.test/api/ai/models?purpose=execute",
 {headers:id?{"X-Desktop-Account":id}:{}}));
assert.equal((await access(owner)).status,401);
fixture.user={id:owner};
assert.equal((await access(owner)).status,403);
fixture.enabled=true;
assert.equal((await access()).status,403);
assert.equal((await access("other-account")).status,403);
assert.equal(fixture.queries,0);
fixture.rows=[model];
assert.deepEqual((await (await access(owner)).json()).models,[model]);
const bundle=await build({stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
 import {createRoot} from "react-dom/client";
 import ModelManager from "./app/my-desktop/ModelManager";
 import {VaultSession} from "./lib/desktop-vault/session";
 import {accountDocumentStorage} from "./lib/tamil-docs/account-storage";
 import {approvedModelSchema} from "./lib/ai-engine/approved-catalogue";
 import {prepareApprovedWasm} from "./lib/ai-engine/wasm-runtime";
 window.checkManifest=m=>approvedModelSchema.safeParse(m).success;
 window.prepare=prepareApprovedWasm;
 window.mount=async(owner,prompt)=>{
  const session=new VaultSession(owner);
  const password="local-acceptance-test-only";
  await (await session.prepareInitialization(password,{version:1})).commit(true);
  await session.unlock(password);
  const key=session.documentKey,epoch=session.accessEpoch;
  const store=accountDocumentStorage(owner,key,()=>session.isCurrentEpoch(epoch));
  await store.saveDocument({id:crypto.randomUUID(),title:"Tamil source",text:prompt+" — தனிப்பட்ட குறிப்பு",revision:0,updated:0},null);
  window.docs=()=>store.listDocuments();
  window.lock=()=>session.lock();
  window.reopenDocs=async()=>{
   await session.unlock(password);
   const current=session.accessEpoch;
   return accountDocumentStorage(owner,session.documentKey,()=>session.isCurrentEpoch(current)).listDocuments();
  };
  window.rawRecords=()=>new Promise((resolve,reject)=>{
   const open=indexedDB.open("entamilnadu-tamil-docs-account-v1:"+encodeURIComponent(owner));
   open.onerror=()=>reject(open.error);
   open.onsuccess=()=>{
    const db=open.result,tx=db.transaction("documents"),rows=tx.objectStore("documents").getAll();
    tx.oncomplete=()=>{db.close();resolve(rows.result);};
    tx.onabort=tx.onerror=()=>{db.close();reject(tx.error);};
   };
  });
  createRoot(document.body).render(<ModelManager owner={owner} language="en"
    documentAccess={{session,key,epoch}} browserNativeEnabled={false} externalWasmEnabled={true} cloudEnabled={false}/>);
 };
`},bundle:true,write:false,jsx:"automatic",format:"esm",define:{"process.env.NODE_ENV":'"production"'}});
let api,browser;
try{
 if(production){
  api=await request.newContext({baseURL:productionOrigin,storageState});
  const approved=await productionCatalogue(api,true);
  model=approved.find(m=>m.id===modelId&&m.revision===modelRevision&&["onnx-byte-v1","gguf","wasm-abi-v1"].includes(m.format));
  assert.ok(model,"The execution catalogue must approve the requested model in a supported format.");
 }
 browser=await chromium.launch({channel:"chrome"});
 const context=await browser.newContext();
 const page=await context.newPage();
 page.setDefaultTimeout(production?240000:15000);
 let approvals=0,revokeAt=Infinity,downloads=0;
 const unexpected=[],errors=[];
 page.on("pageerror",error=>errors.push(error.message));
 page.on("dialog",dialog=>dialog.accept());
 const assets=new Set(["/wllama/wllama.wasm","/onnx/decoder.worker.mjs","/onnx/runtime/ort.wasm.min.mjs",
  "/onnx/runtime/ort-wasm-simd-threaded.mjs","/onnx/runtime/ort-wasm-simd-threaded.wasm"]);
 await context.route("**/*",async route=>{
  const req=route.request(),url=new URL(req.url());
  if(req.url()===model.url&&["GET","HEAD"].includes(req.method())){
   downloads++;
   if(production)return route.continue();
   return route.fulfill({body:bytes,headers:{"access-control-allow-origin":"*"}});
  }
  if(url.origin==="https://engine.test"&&req.method()==="GET"){
   if(url.pathname==="/")return route.fulfill({contentType:"text/html",body:"<!doctype html><body></body>"});
   if(assets.has(url.pathname))return route.fulfill({path:"public"+url.pathname,
    contentType:url.pathname.endsWith(".wasm")?"application/wasm":"text/javascript"});
   if(url.pathname==="/api/ai/models"){
    if(url.searchParams.get("purpose")==="execute"){
     approvals++;
    }
    if(production){
     const models=await productionCatalogue(api,url.searchParams.get("purpose")==="execute");
     return route.fulfill({json:{models:models.filter(m=>m.id===model.id&&m.revision===model.revision)}});
    }
    fixture.rows=approvals>=revokeAt?[]:[model];
    const response=await GET(new Request(req.url(),{headers:req.headers()}));
    return route.fulfill({status:response.status,json:await response.json()});
   }
  }
  unexpected.push(req.url());
  return route.abort();
 });
 await page.goto("https://engine.test/");
 await page.addScriptTag({type:"module",content:bundle.outputFiles[0].text});
 await page.waitForFunction(()=>!!window.mount);
 if(!production)assert.deepEqual(await page.evaluate(m=>[m,{...m,runtime:"webgpu"},{...m,revision:"r1"},
  {...m,url:m.url+".txt"},{...m,bytes:67108865},{...m,tokenizer:"remote"}].map(checkManifest),model),
  [true,false,false,false,false,false]);
 await page.evaluate(({owner,prompt})=>mount(owner,prompt),{owner,prompt:acceptancePrompt});
 const button=name=>page.getByRole("button",{name,exact:true});
 if(model.format==="gguf"){
  await button("Download & load locally").click();
 }else{
  await button("Verify & install").click();
  await button(model.format==="onnx-byte-v1"?"Use offline ONNX":"Use offline WASM").click();
  await button("Verify and start").click();
 }
 const prompt=page.getByRole("textbox",{name:"Prompt"});
 await prompt.waitFor();
 if(!production)assert.equal(approvals,2);
 await button("Choose from Tamil Docs").click();
 await page.getByLabel("Local document").selectOption({label:"Tamil source"});
 await page.getByLabel("Source text").evaluate((el,length)=>el.setSelectionRange(0,length),acceptancePrompt.length);
 await button("Review selection").click();
 await button("Use as draft").click();
 assert.equal(await prompt.inputValue(),acceptancePrompt);
 await button("Run locally").click();
 await button("Review a Tamil Docs copy").click();
 await page.getByLabel("Document title").fill("Tamil model result");
 assert.equal((await page.evaluate(()=>docs())).length,1);
 await button("Save encrypted copy").click();
 await page.getByText("Encrypted copy saved in Tamil Docs.").waitFor();
 const documents=await page.evaluate(()=>docs());
 const saved=documents.find(doc=>doc.title==="Tamil model result");
 assert.ok(saved?.text.includes(expected),"Reviewed output must contain the expected fragment.");
 assert.equal(documents.length,2);
 const records=await page.evaluate(()=>rawRecords());
 assert.equal(records.length,2);
 assert.ok(records.every(record=>record.data?.ciphertext&&record.data?.iv&&!record.text&&!record.title));
 assert.doesNotMatch(JSON.stringify(records),/Tamil source|Tamil model result|digit 0/);
 if(!production){
  await prompt.fill("அ".repeat(171));
  assert.equal(await button("Run locally").isDisabled(),true);
  for(let i=1;i<10;i++){
   await prompt.fill("digit "+i);
   await button("Run locally").click();
   await page.getByText(String.fromCodePoint(0xbe6+i),{exact:true}).waitFor();
  }
  assert.equal(approvals,22);
  revokeAt=approvals+2;
  await prompt.fill("private 7");
  await button("Run locally").click();
  await prompt.waitFor({state:"detached"});
  assert.equal(approvals,revokeAt);
  assert.equal(await page.getByText("௭",{exact:true}).count(),0);
  assert.equal(downloads,1);
  assert.deepEqual(errors,[]);
  assert.deepEqual(unexpected,[]);
  // Use the real worker and ORT for malformed contracts, nonterminating output and invalid UTF-8.
  const results=await page.evaluate(async({owner,model,bad,original})=>{
   async function check(input,wrongShape=false){
    const root=new AbortController();
    let session;
    try{
     const options={bytesReader:{readVerified:async()=>Uint8Array.from(atob(wrongShape?bad:original),c=>c.charCodeAt(0)).buffer}};
     session=await prepare(owner,model,[model],root.signal,options);
     if(wrongShape)return "unexpected ready";
     const job=new AbortController();
     const answer=session.run(input,job.signal);
     if(input==="cancel")job.abort();
     return await answer;
    }catch{return session?session.isOpen()?"open":"closed":"rejected";}
    finally{root.abort();}
   }
   return [await check("",true),await check("X"),await check("Y"),await check("cancel"),await check("தமிழ்?")];
  },{model,owner,bad:graph("wrong_input").toString("base64"),original:graph().toString("base64")});
  assert.deepEqual(results,["rejected","closed","closed","closed","த"]);
  assert.deepEqual(unexpected,[]);
 }
 await page.evaluate(()=>lock());
 assert.equal(await button("Choose from Tamil Docs").count(),0);
 if(await prompt.count())assert.equal(await prompt.inputValue(),"");
 assert.deepEqual(await page.evaluate(()=>reopenDocs()),documents);
 assert.equal(await page.getByText("Encrypted copy saved in Tamil Docs.").count(),0);
 assert.deepEqual(unexpected,[]);
 assert.deepEqual(errors,[]);
 if(production)console.log("Live catalogue acceptance passed for "+model.id+" @ "+model.revision+" ("+model.format+")");
 else console.log("Chrome ONNX Runtime Web: approved install, real Tamil decoding, byte limits, revocation, malformed input, output bounds cancellation, and encrypted Tamil Docs round trip passed");
}finally{await browser?.close();await api?.dispose();}
