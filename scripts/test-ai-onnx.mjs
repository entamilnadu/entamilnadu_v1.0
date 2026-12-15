import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {build} from "esbuild";
import {chromium} from "playwright";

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
const bytes=trainedGraph(),revision="c".repeat(40);
const model={id:"byte-test",revision,runtime:"wasm",format:"onnx-byte-v1",label:"Byte decoder",bytes:bytes.length,
 sha256:createHash("sha256").update(bytes).digest("hex"),
 url:"https://huggingface.co/fixture/tamil/resolve/"+revision+"/decoder.onnx"};
const owner="123e4567-e89b-42d3-a456-426614174000";
// Run the actual catalogue endpoint. Only server settings and Supabase are fixtures.
const server=await build({
 stdin:{resolveDir:process.cwd(),contents:`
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
const {GET,fixture}=await import("data:text/javascript;base64,"+Buffer.from(server.outputFiles[0].contents).toString("base64"));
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
 import {approvedModelSchema} from "./lib/ai-engine/approved-catalogue";
 import {prepareApprovedWasm} from "./lib/ai-engine/wasm-runtime";
 window.checkManifest=m=>approvedModelSchema.safeParse(m).success;
 window.prepare=prepareApprovedWasm;
 window.mount=owner=>createRoot(document.body).render(<ModelManager owner={owner} language="en"
    browserNativeEnabled={false} externalWasmEnabled={true} cloudEnabled={true}/>);
`},bundle:true,write:false,jsx:"automatic",format:"esm",define:{"process.env.NODE_ENV":'"production"'}});
const browser=await chromium.launch({channel:"chrome"});
try{
 const context=await browser.newContext();
 const page=await context.newPage();
 page.setDefaultTimeout(15000);
 let approvals=0,revokeAt=Infinity,downloads=0;
 const unexpected=[],errors=[];
 page.on("pageerror",error=>errors.push(error.message));
 page.on("dialog",dialog=>dialog.accept());
 const assets=new Set(["/onnx/decoder.worker.mjs","/onnx/runtime/ort.wasm.min.mjs",
  "/onnx/runtime/ort-wasm-simd-threaded.mjs","/onnx/runtime/ort-wasm-simd-threaded.wasm"]);
 await context.route("**/*",async route=>{
  const req=route.request(),url=new URL(req.url());
  if(req.url()===model.url){
   downloads++;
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
 assert.deepEqual(await page.evaluate(m=>[m,{...m,runtime:"webgpu"},{...m,revision:"r1"},
  {...m,url:m.url+".txt"},{...m,bytes:67108865},{...m,tokenizer:"remote"}].map(checkManifest),model),
  [true,false,false,false,false,false]);
 await page.evaluate(id=>mount(id),owner);
 const button=name=>page.getByRole("button",{name,exact:true});
 await button("Verify & install").click();
 await button("Use offline ONNX").click();
 await button("Verify and start").click();
 const prompt=page.getByRole("textbox",{name:"Prompt"});
 await prompt.waitFor();
 assert.equal(approvals,2);
 await prompt.fill("அ".repeat(171));
 assert.equal(await button("Run locally").isDisabled(),true);
 for(let i=0;i<10;i++){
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
 console.log("Chrome ONNX Runtime Web: approved install, real Tamil decoding, byte limits, revocation, malformed input, output bounds and cancellation passed");
}finally{await browser.close();}
