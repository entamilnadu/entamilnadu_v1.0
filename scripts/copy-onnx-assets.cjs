const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve("node_modules/onnxruntime-web");
const target=path.resolve("public/onnx/runtime");
fs.mkdirSync(target,{recursive:true});
for(const name of ["ort.wasm.min.mjs","ort-wasm-simd-threaded.mjs","ort-wasm-simd-threaded.wasm"]){
 fs.copyFileSync(path.join(root,"dist",name),path.join(target,name));
}
