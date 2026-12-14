import {sha256} from "@noble/hashes/sha256";
import type {ApprovedModel} from "./approved-catalogue";

/** Hash a single approved GGUF file incrementally so the whole model is never
 * duplicated in JS memory merely for SHA-256 verification.
 */
export async function verifyGgufBlobs(blobs:Blob[],manifest:ApprovedModel):Promise<boolean>{
 if(manifest.format!=="gguf"||manifest.runtime!=="wasm"||blobs.length!==1||blobs[0].size!==manifest.bytes)return false;
 const magic=new Uint8Array(await blobs[0].slice(0,4).arrayBuffer());
 if(magic.length!==4||magic[0]!==0x47||magic[1]!==0x47||magic[2]!==0x55||magic[3]!==0x46)return false;
 const hash=sha256.create();
 const chunkSize=8*1024*1024;
 for(let offset=0;offset<blobs[0].size;offset+=chunkSize){
  const chunk=new Uint8Array(await blobs[0].slice(offset,Math.min(offset+chunkSize,blobs[0].size)).arrayBuffer());
  hash.update(chunk);
 }
 const digest=Array.from(hash.digest(),byte=>byte.toString(16).padStart(2,"0")).join("");
 return digest===manifest.sha256.toLowerCase();
}
