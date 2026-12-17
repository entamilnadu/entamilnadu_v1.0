import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";

const bundle=await build({
 stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
  import {createRoot} from "react-dom/client";
  import {BarcodeGenerator,CodeScanner,GeneralQR} from "./app/LocalTools";
  const root=createRoot(document.body);
  window.mountQR=()=>root.render(<GeneralQR language="en"/>);
  window.mountBarcode=()=>root.render(<BarcodeGenerator language="en"/>);
  window.mountScanner=(id)=>root.render(<CodeScanner id={id} language="en"/>);
 `},bundle:true,write:false,jsx:"automatic",format:"esm",banner:{js:"globalThis.process ??= {env:{}};"},loader:{".css":"empty"},define:{"process.env.NODE_ENV":'"production"'}
});

const browser=await chromium.launch({channel:process.env.CSV_EDGE==="1"?"msedge":"chrome"});
try{
 const context=await browser.newContext(),page=await context.newPage(),requests=[];
 page.setDefaultTimeout(15000);
 await context.route("**/*",route=>{
  if(route.request().url()==="https://code-tools.test/")return route.fulfill({contentType:"text/html",body:"<!doctype html><meta charset='utf-8'><body></body>"});
  requests.push(route.request().url());return route.abort();
 });
 await page.goto("https://code-tools.test/");
 await page.addScriptTag({type:"module",content:bundle.outputFiles[0].text});

 await page.evaluate(()=>mountQR());
 const qrButton=page.getByRole("button",{name:"Generate QR",exact:true});
 assert.equal(await qrButton.isDisabled(),true,"Empty QR input must stay disabled");
 await page.getByLabel("Text or URL").fill("தமிழ், உரை https://example.invalid/?a=1&b=2");
 await qrButton.click();
 const qr=page.getByRole("img",{name:"QR code"});await qr.waitFor();
 assert.match(await qr.getAttribute("src"),/^data:image\/png;base64,/);
 const qrReady=page.waitForEvent("download");await page.getByRole("link",{name:"Download PNG",exact:true}).click();
 const qrDownload=await qrReady;assert.equal(qrDownload.suggestedFilename(),"qr-code.png");

 await page.evaluate(()=>mountQR());
 await page.getByLabel("Text or URL").fill("தமிழ்".repeat(1000));
 await page.getByRole("button",{name:"Generate QR",exact:true}).click();
 await page.getByText("Could not generate QR code",{exact:true}).waitFor();

 await page.evaluate(()=>mountBarcode());
 await page.getByLabel("Value").fill("TN-STORE-2048");
 await page.getByRole("button",{name:"Generate barcode",exact:true}).click();
 const barcode=page.getByRole("img",{name:"Barcode"});await barcode.waitFor();
 assert.match(await barcode.getAttribute("src"),/^data:image\/png;base64,/);
 const barcodeReady=page.waitForEvent("download");await page.getByRole("link",{name:"Download PNG",exact:true}).click();
 const barcodeDownload=await barcodeReady;assert.equal(barcodeDownload.suggestedFilename(),"barcode.png");

 await page.evaluate(()=>mountBarcode());
 await page.getByLabel("Format").selectOption("EAN13");
 await page.getByLabel("Value").fill("5901234123457");
 await page.getByRole("button",{name:"Generate barcode",exact:true}).click();
 await page.getByRole("img",{name:"Barcode"}).waitFor();
 await page.evaluate(()=>mountBarcode());
 await page.getByLabel("Format").selectOption("EAN13");
 await page.getByLabel("Value").fill("123");
 await page.getByRole("button",{name:"Generate barcode",exact:true}).click();
 await page.getByText("Invalid value for selected barcode format.",{exact:true}).waitFor();

 const image=Buffer.from(await page.evaluate(()=>{const canvas=document.createElement("canvas");canvas.width=8;canvas.height=8;const context=canvas.getContext("2d");context.fillStyle="#111";context.fillRect(0,0,8,8);return canvas.toDataURL("image/png").split(",")[1];}),"base64");
 await page.evaluate(()=>{
  window.scanEvents=[];
  window.BarcodeDetector=class{
   constructor({formats}){window.scanEvents.push({event:"construct",formats});}
   static async getSupportedFormats(){return ["qr_code","code_128","ean_13"];}
   async detect(){return window.scanResult;}
  };
 });
 await page.evaluate(()=>mountScanner("qr-scan"));
 await page.evaluate(()=>{window.scanResult=[{format:"qr_code",rawValue:"தமிழ் https://example.invalid/"}];});
 await page.getByLabel("Choose an image containing a code").setInputFiles({name:"qr.png",mimeType:"image/png",buffer:image});
 const scanOutput=page.locator("textarea[readonly]");await scanOutput.waitFor();
 assert.equal(await scanOutput.inputValue(),"qr_code: தமிழ் https://example.invalid/");
 let scanEvents=await page.evaluate(()=>window.scanEvents);
 assert.deepEqual(scanEvents[0],{event:"construct",formats:["qr_code"]},"QR scanner must request QR codes only");

 await page.evaluate(()=>mountScanner("barcode-scan"));
 await page.evaluate(()=>{window.scanResult=[{format:"code_128",rawValue:"TN-2048"}];});
 await page.getByLabel("Choose an image containing a code").setInputFiles({name:"barcode.png",mimeType:"image/png",buffer:image});
 await scanOutput.waitFor();assert.equal(await scanOutput.inputValue(),"code_128: TN-2048");
 scanEvents=await page.evaluate(()=>window.scanEvents);
 assert.deepEqual(scanEvents[1],{event:"construct",formats:["code_128","ean_13"]},"Barcode scanner must exclude QR formats");

 await page.evaluate(()=>mountScanner("qr-scan"));
 await page.evaluate(()=>{window.scanResult=[];});
 await page.getByLabel("Choose an image containing a code").setInputFiles({name:"empty.png",mimeType:"image/png",buffer:image});
 await scanOutput.waitFor();assert.equal(await scanOutput.inputValue(),"No code found");

 await page.evaluate(()=>{delete window.BarcodeDetector;mountScanner("qr-scan");});
 await page.getByLabel("Choose an image containing a code").setInputFiles({name:"unsupported.png",mimeType:"image/png",buffer:image});
 await page.getByText("This browser does not support native barcode scanning.",{exact:true}).waitFor();
 assert.deepEqual(requests,[]);
 console.log("Ten QR/barcode browser workflows passed generation, format validation, scanning, unsupported/no-result handling and offline privacy checks");
}finally{await browser.close();}
