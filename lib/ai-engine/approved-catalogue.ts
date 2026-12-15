import {z} from "zod";
import type {ModelManifest} from "./model-manager";

/** Every URL must be pinned to an immutable HF Git revision; no user-supplied URL execution.
 * Future model mirrors need an explicit separately-reviewed host policy.
 */
export const MAX_BROWSER_MODEL_BYTES=64*1024*1024;
export const MAX_GGUF_MODEL_BYTES=1024*1024*1024;
export const MAX_WASM_EXECUTABLE_BYTES=8*1024*1024;
export function allowedModelUrl(raw:string):boolean{
 try{
  const url=new URL(raw);
  return url.protocol==="https:"&&url.hostname==="huggingface.co"&&!url.username&&!url.password&&!url.port&&!url.search&&!url.hash&&
   /^\/[a-z0-9_.-]+\/[a-z0-9_.-]+\/resolve\/[a-f0-9]{40}\/[a-z0-9_./-]+$/i.test(url.pathname) &&
   !url.pathname.split("/").some(s=>s===".."||s===".");
 }catch{return false;}
}
export const approvedModelSchema=z.object({
 id:z.string().regex(/^[A-Za-z0-9._-]{1,128}$/),
 revision:z.string().regex(/^[A-Za-z0-9._-]{1,128}$/),
 runtime:z.enum(["wasm","webgpu"]),
 bytes:z.number().int().positive().safe().max(MAX_GGUF_MODEL_BYTES),
 sha256:z.string().regex(/^[a-f0-9]{64}$/i),
 label:z.string().min(1).max(120),
 format:z.enum(["artifact","wasm-abi-v1","gguf","onnx-byte-v1"]).default("artifact"),
 url:z.string().max(2048).refine(allowedModelUrl,"Use an immutable approved HTTPS Hugging Face URL")
}).strict()
 .refine(m=>m.format!=="onnx-byte-v1"||(
  m.runtime==="wasm"&&m.bytes<=MAX_BROWSER_MODEL_BYTES&&
  new URL(m.url).pathname.endsWith(".onnx")&&new URL(m.url).pathname.split("/")[4]===m.revision
 ),"ONNX requires a single .onnx model pinned to its source revision")
 .refine(m=>m.format==="gguf"
  ?m.runtime==="wasm"&&m.bytes<=MAX_GGUF_MODEL_BYTES&&new URL(m.url).pathname.toLowerCase().endsWith(".gguf")&&new URL(m.url).pathname.split("/")[4]===m.revision&&!/-[0-9]{5}-of-[0-9]{5}\.gguf$/i.test(new URL(m.url).pathname)
  :m.bytes<=MAX_BROWSER_MODEL_BYTES,"GGUF requires one immutable pinned .gguf file; other artifacts remain capped at 64 MiB")
 .refine(m=>m.format!=="wasm-abi-v1"||(m.runtime==="wasm"&&m.bytes<=MAX_WASM_EXECUTABLE_BYTES&&new URL(m.url).pathname.endsWith(".wasm")),"WASM ABI requires an approved bounded .wasm executable");
export type ApprovedModel=z.infer<typeof approvedModelSchema> & ModelManifest;
export function readApprovedModels(value:unknown):ApprovedModel[]{
 const models=z.array(approvedModelSchema).max(30).parse(value);
 if(new Set(models.map(m=>m.id+"@"+m.revision)).size!==models.length)throw Error("Duplicate approved model");
 return models;
}
export function sameManifest(a:ModelManifest,b:ModelManifest){
 return a.id===b.id&&a.revision===b.revision&&a.runtime===b.runtime&&a.bytes===b.bytes&&a.sha256.toLowerCase()===b.sha256.toLowerCase();
}
/** Include execution format and source identity; a matching hash alone does not approve executable code. */
export function sameApprovedArtifact(a:ApprovedModel,b:ApprovedModel){
 return sameManifest(a,b)&&a.format===b.format&&a.url===b.url&&a.label===b.label;
}
