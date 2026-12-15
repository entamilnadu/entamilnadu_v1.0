import {z} from "zod";

export const MAX_FILE_BYTES=12288;
const encoder=new TextEncoder();
const decoder=new TextDecoder("utf-8",{fatal:true});
const id=z.string().uuid();
const metadata=z.object({
 id,name:z.string().max(128).regex(/^[\p{L}\p{M}\p{N}_ -]+\.txt$/iu),
 size:z.number().int().min(1).max(MAX_FILE_BYTES),
 hash:z.string().regex(/^[0-9a-f]{64}$/)
}).strict();
const control=z.union([
 z.object({type:z.literal("offer"),file:metadata}).strict(),
 z.object({type:z.enum(["accept","cancel","received"]),id}).strict()
]);
type FileInfo=z.infer<typeof metadata>;
type Control=z.infer<typeof control>;
export type TransferView={phase:"preview"|"review";file:FileInfo;text:string}|
 {phase:"offered"|"incoming"|"sending"|"receiving";file:FileInfo};
const invalid=()=>{throw Error("Invalid text transfer");};
function decode(bytes:Uint8Array){
 const text=decoder.decode(bytes);
 if(!text.trim()||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/.test(text))invalid();
 return text;
}
async function digest(bytes:Uint8Array){
 const hash=await crypto.subtle.digest("SHA-256",new Uint8Array(bytes));
 return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");
}

// Binary frames keep chat strings distinct from controls. One bounded body per consent.
export function textTransfer(send:(frame:ArrayBuffer)=>void,active:()=>boolean,
 update:(view:TransferView|null,result?:"received"|"cancelled"|"invalid")=>void){
 let state:TransferView|null=null,body:Uint8Array|undefined;
 let timer:ReturnType<typeof setTimeout>|undefined;
 let closed=false,loading=false,verifying=false;
 function emit(value:Control){
  if(closed||!active())return;
  send(encoder.encode(JSON.stringify(value)).buffer as ArrayBuffer);
 }
 function clear(result?:"received"|"cancelled"|"invalid"){
  clearTimeout(timer);state=null;body=undefined;verifying=false;
  if(!closed&&active())update(null,result);
 }
 function cancel(){
  const old=state;
  clear("cancelled");
  if(old&&old.phase!=="preview"&&old.phase!=="review")emit({type:"cancel",id:old.file.id});
 }
 function show(next:TransferView){
  clearTimeout(timer);state=next;
  if(next.phase!=="review"&&next.phase!=="preview")timer=setTimeout(cancel,60000);
  update(next);
 }
 async function receive(frame:ArrayBuffer){
  if(closed||!active())return;
  if(!frame.byteLength||frame.byteLength>MAX_FILE_BYTES+37)return invalid();
  const bytes=new Uint8Array(frame);
  if(bytes[0]===1){
   const current=state;
   if(!current||current.phase!=="receiving"||verifying||frame.byteLength!==37+current.file.size||
      decoder.decode(bytes.subarray(1,37))!==current.file.id)return invalid();
   verifying=true;
   const payload=bytes.subarray(37);
   const hash=await digest(payload);
   if(closed||!active()||state!==current)return;
   if(hash!==current.file.hash)return invalid();
   const text=decode(payload);
   verifying=false;
   show({phase:"review",file:current.file,text});
   emit({type:"received",id:current.file.id});
   return;
  }
  if(frame.byteLength>1024)return invalid();
  const msg=control.parse(JSON.parse(decoder.decode(bytes)));
  if(msg.type==="offer"){
   if(state||loading)emit({type:"cancel",id:msg.file.id});
   else show({phase:"incoming",file:msg.file});
   return;
  }
  if(!state||state.file.id!==msg.id)return;
  const {file,phase}=state;
  if(msg.type==="cancel"){
   if(phase!=="preview"&&phase!=="review")clear("cancelled");
  }else if(msg.type==="accept"&&phase==="offered"&&body){
   const packet=new Uint8Array(37+body.length);
   packet[0]=1;packet.set(encoder.encode(file.id),1);packet.set(body,37);
   body=undefined;
   show({phase:"sending",file});
   send(packet.buffer);
  }else if(msg.type==="received"&&phase==="sending")clear("received");
 }
 return {
  receive,cancel,
  close(){closed=true;clear();},
  async prepare(input:File){
   if(closed||!active()||loading||state)return;
   loading=true;
   try{
    if(!input.size||input.size>MAX_FILE_BYTES)invalid();
    const bytes=new Uint8Array(await input.arrayBuffer());
    const text=decode(bytes);
    const file=metadata.parse({id:crypto.randomUUID(),name:input.name,size:bytes.length,hash:await digest(bytes)});
    if(closed||!active())return;
    body=bytes;show({phase:"preview",file,text});
   }catch{clear("invalid");}finally{loading=false;}
  },
  offer(){
   if(closed||!active()||state?.phase!=="preview")return;
   const file=state.file;
   show({phase:"offered",file});emit({type:"offer",file});
  },
  accept(){
   if(closed||!active()||state?.phase!=="incoming")return;
   const file=state.file;
   show({phase:"receiving",file});emit({type:"accept",id:file.id});
  }
 };
}
