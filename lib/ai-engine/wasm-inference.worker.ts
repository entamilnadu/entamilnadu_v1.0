import {loadWasmTextRunner,type WasmTextRunner} from "./wasm-abi";
type Inbound={type:"init";id:number;bytes:ArrayBuffer}|{type:"run";id:number;prompt:string};
type Outbound={id:number;ok:boolean;result?:string};
const scope=self as unknown as {postMessage(message:Outbound):void;onmessage:((event:MessageEvent<Inbound>)=>void)|null};
let runner:WasmTextRunner|null=null;
scope.onmessage=e=>{
 const m=e.data;
 if(!m||!Number.isSafeInteger(m.id))return;
 void (async()=>{
  try{
   if(m.type==="init"){if(runner)throw Error("Already initialized");runner=await loadWasmTextRunner(m.bytes);scope.postMessage({id:m.id,ok:true,result:"ready"});}
   else if(m.type==="run"){if(!runner)throw Error("Not ready");scope.postMessage({id:m.id,ok:true,result:runner.infer(m.prompt)});}
  }catch{scope.postMessage({id:m.id,ok:false});}
 })();
};
