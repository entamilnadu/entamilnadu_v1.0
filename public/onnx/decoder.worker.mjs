import {env,InferenceSession,Tensor} from "./runtime/ort.wasm.min.mjs";

// Fixed byte vocabulary. No external tokenizer, graph URL, or model-defined JavaScript.
const BOS=256,EOS=257,VOCAB=258;
env.wasm.numThreads=1;
env.wasm.proxy=false;
env.wasm.wasmPaths=new URL("./runtime/",import.meta.url).href;
env.logLevel="error";
let session,busy=false;

function validatePorts(inputs,outputs){
 const names=new Set();
 const batchOne=dim=>dim===1||typeof dim==="string";
 for(const port of inputs){
  if(!["input_ids","attention_mask","position_ids"].includes(port.name)||names.has(port.name)||
     !port.isTensor||!["int32","int64"].includes(port.type)||port.shape.length!==2||
     !batchOne(port.shape[0])||typeof port.shape[1]!=="string")throw Error("Unsupported decoder input");
  names.add(port.name);
 }
 const out=outputs[0];
 if(!names.has("input_ids")||outputs.length!==1||out.name!=="logits"||!out.isTensor||
    out.type!=="float32"||!batchOne(out.shape[0])||out.shape.at(-1)!==VOCAB||
    !(out.shape.length===2||out.shape.length===3&&(out.shape[1]===1||typeof out.shape[1]==="string")))
  throw Error("Incompatible ONNX tensor contract");
}

async function nextToken(ids){
 const feeds={};
 let logits;
 try{
  for(const {name,type} of session.inputMetadata){
   const values=name==="input_ids"?ids:ids.map((_,i)=>name==="attention_mask"?1:i);
   const data=type==="int32"?Int32Array.from(values):BigInt64Array.from(values,BigInt);
   feeds[name]=new Tensor(type,data,[1,ids.length]);
  }
  ({logits}=await session.run(feeds));
  const dims=logits.dims;
  if(logits.type!=="float32"||dims.length!==session.outputMetadata[0].shape.length||
     dims[0]!==1||dims.at(-1)!==VOCAB||dims.length===3&&dims[1]!==1&&dims[1]!==ids.length)
   throw Error("Invalid logits");
  const offset=logits.data.length-VOCAB;
  let best=0;
  for(let i=0;i<VOCAB;i++){
   const score=logits.data[offset+i];
   if(!Number.isFinite(score))throw Error("Invalid score");
   if(score>logits.data[offset+best])best=i;
  }
  return best;
 }finally{for(const tensor of Object.values(feeds))tensor.dispose();logits?.dispose();}
}

async function initialize(bytes){
 if(session||!(bytes instanceof ArrayBuffer)||!bytes.byteLength||bytes.byteLength>64*1024*1024)throw Error("Invalid graph");
 session=await InferenceSession.create(new Uint8Array(bytes),{
  executionProviders:["wasm"],executionMode:"sequential",graphOptimizationLevel:"basic",
  enableCpuMemArena:false,enableMemPattern:false
 });
 validatePorts(session.inputMetadata,session.outputMetadata);
 // Exercise actual dynamic dimensions before exposing the session to private text.
 await nextToken([BOS]);
 await nextToken([BOS,65]);
 return "ready";
}

async function generate(prompt){
 if(!session||typeof prompt!=="string"||!prompt.trim())throw Error("Missing prompt");
 const bytes=new TextEncoder().encode(prompt);
 if(bytes.length>512)throw Error("Prompt too long");
 const ids=[BOS,...bytes],output=[];
 while(output.length<=128){
  const next=await nextToken(ids);
  if(next===EOS){
   const text=new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(output));
   if(!text.trim())throw Error("Empty answer");
   return text;
  }
  if(next===BOS)throw Error("Unexpected start token");
  output.push(next);
  ids.push(next);
 }
 throw Error("Missing end token");
}

self.onmessage=async({data})=>{
 const id=data?.id;
 if(!Number.isSafeInteger(id)||id<1||busy){self.close();return;}
 busy=true;
 try{
  if(data.type!=="init"&&data.type!=="run")throw Error("Unknown operation");
  const result=data.type==="init"?await initialize(data.bytes):await generate(data.prompt);
  self.postMessage({id,ok:true,result});
 }catch{
  self.postMessage({id,ok:false});
  self.close();
 }finally{busy=false;}
};
