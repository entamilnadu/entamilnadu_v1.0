const fs=require("node:fs");
const path=require("node:path");
const source=path.join(process.cwd(),"node_modules","@wllama","wllama","esm","wasm","wllama.wasm");
const destinationDir=path.join(process.cwd(),"public","wllama");
const destination=path.join(destinationDir,"wllama.wasm");
if(!fs.existsSync(source)){
 console.error("Wllama WASM asset is missing from the installed @wllama/wllama package.");
 process.exitCode=1;
}else{
 fs.mkdirSync(destinationDir,{recursive:true});
 fs.copyFileSync(source,destination);
 console.log("Copied the pinned Wllama WASM runtime to public/wllama/wllama.wasm");
}
