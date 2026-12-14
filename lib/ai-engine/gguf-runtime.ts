import {sha256} from "@noble/hashes/sha256";
import type {ApprovedModel} from "./approved-catalogue";

export interface GgufHeader {
 version:2|3;
 tensorCount:bigint;
 metadataCount:bigint;
}

/** Parse the fixed-width GGUF v2/v3 header before passing bytes to the WASM runtime. */
export async function readGgufHeader(blob:Blob):Promise<GgufHeader|null>{
 if(blob.size<24)return null;
 const bytes=new Uint8Array(await blob.slice(0,24).arrayBuffer());
 if(bytes.length!==24||bytes[0]!==0x47||bytes[1]!==0x47||bytes[2]!==0x55||bytes[3]!==0x46)return null;
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const version=view.getUint32(4,true);
 if(version!==2&&version!==3)return null;
 const tensorCount=view.getBigUint64(8,true);
 const metadataCount=view.getBigUint64(16,true);
 if(tensorCount>10_000_000n||metadataCount>1_000_000n)return null;
 return {version,tensorCount,metadataCount};
}

/** Hash a single approved GGUF file incrementally so the whole model is never duplicated in JS memory. */
export async function verifyGgufBlobs(blobs:Blob[],manifest:ApprovedModel):Promise<boolean>{
 if(manifest.format!=="gguf"||manifest.runtime!=="wasm"||blobs.length!==1||blobs[0].size!==manifest.bytes)return false;
 if(!(await readGgufHeader(blobs[0])))return false;
 const hash=sha256.create();
 const chunkSize=8*1024*1024;
 for(let offset=0;offset<blobs[0].size;offset+=chunkSize){
  const chunk=new Uint8Array(await blobs[0].slice(offset,Math.min(offset+chunkSize,blobs[0].size)).arrayBuffer());
  hash.update(chunk);
 }
 const digest=Array.from(hash.digest(),byte=>byte.toString(16).padStart(2,"0")).join("");
 return digest===manifest.sha256.toLowerCase();
}
