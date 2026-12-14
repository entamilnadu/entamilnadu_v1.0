/** Experimental wasm-abi-v1, not an ONNX/GGUF/LLM runner.
 * Exports: memory, alloc(length), infer(pointer,length), result_length(). No imports.
 */
export const MAX_WASM_INPUT=2048;
export const MAX_WASM_OUTPUT=8192;
const MAX_WASM_MEMORY=32*1024*1024;
type Abi={memory:WebAssembly.Memory;alloc:(n:number)=>number;infer:(p:number,n:number)=>number;result_length:()=>number};
export interface WasmTextRunner{infer(text:string):string}
function validRange(ptr:number,size:number,length:number){
 if(!Number.isSafeInteger(ptr)||ptr<=0||!Number.isSafeInteger(size)||size<0||ptr+size>length)throw Error("Invalid WASM memory range");
}
export async function loadWasmTextRunner(bytes:ArrayBuffer):Promise<WasmTextRunner>{
 if(bytes.byteLength<8||bytes.byteLength>8*1024*1024)throw Error("Invalid WASM size");
 const module=await WebAssembly.compile(bytes);
 if(WebAssembly.Module.imports(module).length!==0)throw Error("WASM imports forbidden");
 const instance=await WebAssembly.instantiate(module,{});
 const x=instance.exports as unknown as Partial<Abi>;
 if(!(x.memory instanceof WebAssembly.Memory)||typeof x.alloc!=="function"||typeof x.infer!=="function"||typeof x.result_length!=="function")throw Error("Unsupported WASM ABI");
 const f=x as Abi;
 if(f.memory.buffer.byteLength>MAX_WASM_MEMORY)throw Error("WASM memory exceeded");
 return {infer(text:string){
  if(!text.trim())throw Error("Empty prompt");
  const encoded=new TextEncoder().encode(text);
  if(encoded.length>MAX_WASM_INPUT)throw Error("WASM input too large");
  const ptr=f.alloc(encoded.length);
  if(f.memory.buffer.byteLength>MAX_WASM_MEMORY)throw Error("WASM memory exceeded");
  validRange(ptr,encoded.length,f.memory.buffer.byteLength);
  new Uint8Array(f.memory.buffer).set(encoded,ptr);
  const resultPtr=f.infer(ptr,encoded.length);
  const size=f.result_length();
  if(!Number.isSafeInteger(size)||size<0||size>MAX_WASM_OUTPUT||f.memory.buffer.byteLength>MAX_WASM_MEMORY)throw Error("WASM output invalid");
  validRange(resultPtr,size,f.memory.buffer.byteLength);
  return new TextDecoder("utf-8",{fatal:true}).decode(new Uint8Array(f.memory.buffer,resultPtr,size));
 }};
}
