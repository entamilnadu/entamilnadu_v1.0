import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {build} from "esbuild";
import {PDFDocument} from "pdf-lib";
import {chromium} from "playwright";

const bundle=await build({stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
 import {createRoot} from "react-dom/client";
 import {DesktopTool} from "./app/LocalTools";
 const root=createRoot(document.body);
 window.mountTool=id=>root.render(<DesktopTool id={id} language="en" instantEnabled={true} tamilDocsEnabled={true} ourShopEnabled={false} tamilDocsDictation={false} tamilDocsReadAloud={false}/>);
 `},bundle:true,write:false,jsx:"automatic",format:"esm",banner:{js:"globalThis.process ??= {env:{}};"},loader:{".css":"empty"},define:{"process.env.NODE_ENV":'"production"'} });
const browser=await chromium.launch({channel:process.env.CSV_EDGE==="1"?"msedge":"chrome"});
try{
 const context=await browser.newContext(),page=await context.newPage(),serviceRequests=[];
 page.setDefaultTimeout(15000);
 await context.route("**/*",async route=>{
  const url=new URL(route.request().url());
  if(url.href==="https://local-tools.test/")return route.fulfill({contentType:"text/html",body:"<!doctype html><meta charset='utf-8'><body></body>"});
  if(url.hostname==="geocoding-api.open-meteo.com"){
   serviceRequests.push(url.href);
   return route.fulfill({contentType:"application/json",body:JSON.stringify({results:[{id:1,name:"Chennai",admin1:"Tamil Nadu",country:"India",latitude:13.08,longitude:80.27}]})});
  }
  if(url.hostname==="api.open-meteo.com"){
   serviceRequests.push(url.href);
   return route.fulfill({contentType:"application/json",body:JSON.stringify({current:{temperature_2m:31,relative_humidity_2m:70,wind_speed_10m:8,time:"2026-12-18T12:00"},daily:{time:["2026-12-18","2026-12-19"],temperature_2m_min:[24,25],temperature_2m_max:[31,32],precipitation_probability_max:[10,20]}})});
  }
  if(url.hostname==="air-quality-api.open-meteo.com"){
   serviceRequests.push(url.href);
   return route.fulfill({contentType:"application/json",body:JSON.stringify({current:{us_aqi:42,pm2_5:12.3,pm10:20.1,time:"2026-12-18T12:00"}})});
  }
  if(url.hostname==="api.frankfurter.dev"){
   serviceRequests.push(url.href);
   return route.fulfill({contentType:"application/json",body:JSON.stringify({date:"2026-12-17",base:"USD",rates:{INR:83}})});
  }
  serviceRequests.push("unexpected:"+url.href);
  return route.abort();
 });
 await page.goto("https://local-tools.test/");
 await page.addScriptTag({type:"module",content:bundle.outputFiles[0].text});

 const pdf=await PDFDocument.create();pdf.setTitle("Tamil test document");pdf.setAuthor("Test author");pdf.addPage([300,300]);
 const pdfBytes=Buffer.from(await pdf.save());
 await page.evaluate(()=>mountTool("pdf-metadata"));
 await page.locator('input[type="file"]').setInputFiles({name:"sample.pdf",mimeType:"application/pdf",buffer:pdfBytes});
 await page.getByRole("button",{name:"Process PDF"}).click();
 assert.match(await page.locator("textarea").inputValue(),/Tamil test document/);
 assert.match(await page.locator("textarea").inputValue(),/Pages: 1/);
 assert.equal(serviceRequests.length,0,"PDF metadata is processed without network requests");

 await page.evaluate(()=>mountTool("pdf-metadata-edit"));
 await page.locator('input[type="file"]').setInputFiles({name:"sample.pdf",mimeType:"application/pdf",buffer:pdfBytes});
 await page.getByLabel("Title",{exact:true}).fill("Edited Tamil document");
 await page.getByRole("button",{name:"Process PDF"}).click();
 const editedPdf=page.waitForEvent("download");
 await page.getByRole("link",{name:"Download",exact:true}).click();
 const pdfDownload=await editedPdf;
 assert.equal(pdfDownload.suggestedFilename(),"metadata-edited.pdf");

 const pngBytes=Buffer.from(await page.evaluate(async()=>{
  const canvas=document.createElement("canvas");canvas.width=2;canvas.height=2;
  const ctx=canvas.getContext("2d");ctx.fillStyle="#ff0000";ctx.fillRect(0,0,2,2);
  return Array.from(new Uint8Array(await new Promise(resolve=>canvas.toBlob(resolve,"image/png")).then(blob=>blob.arrayBuffer())));
 }));
 await page.evaluate(()=>mountTool("image-metadata"));
 await page.locator('input[type="file"]').setInputFiles({name:"fixture.png",mimeType:"image/png",buffer:pngBytes});
 await page.getByRole("button",{name:"Process image"}).click();
 await page.getByText(/Dimensions: 2 × 2/).waitFor();
 assert.equal(serviceRequests.length,0,"Image metadata stays on-device");

 await page.evaluate(()=>mountTool("image-gray"));
 await page.locator('input[type="file"]').setInputFiles({name:"fixture.png",mimeType:"image/png",buffer:pngBytes});
 await page.getByRole("button",{name:"Process image"}).click();
 await page.getByRole("img",{name:"Processed image"}).waitFor();
 const imageDownload=page.waitForEvent("download");
 await page.getByRole("link",{name:"Download PNG"}).click();
 assert.equal((await imageDownload).suggestedFilename(),"image-gray.png");

 await page.evaluate(()=>mountTool("game-tic-tac-toe"));
 const cells=page.locator("main .grid button");
 await cells.first().waitFor();
 assert.equal(await cells.count(),9);
 await cells.nth(0).click();
 assert.equal(await cells.nth(0).innerText(),"X");
 await cells.nth(4).click();
 assert.equal(await cells.nth(4).innerText(),"O");
 await page.evaluate(()=>mountTool("game-falling-blocks"));
 await page.getByRole("button",{name:"Start",exact:true}).click();
 await page.getByRole("button",{name:"Drop"}).click();
 await page.getByRole("button",{name:"Pause"}).click();
 await page.getByRole("status").getByText("Paused").waitFor();
 assert.equal(serviceRequests.length,0,"Local games make no network requests");

 await page.evaluate(()=>mountTool("weather"));
 await page.getByLabel("Town or city").fill("Chennai");
 await page.getByRole("button",{name:"Search"}).click();
 await page.getByRole("button",{name:/Chennai, Tamil Nadu, India/}).click();
 await page.getByText("31°C",{exact:true}).waitFor();
 assert.equal(await page.getByText("7-day forecast",{exact:true}).count(),1);

 await page.evaluate(()=>mountTool("air-quality"));
 await page.getByLabel("Town or city").fill("Chennai");
 await page.getByRole("button",{name:"Search"}).click();
 await page.getByRole("button",{name:/Chennai, Tamil Nadu, India/}).click();
 await page.getByText("US AQI 42",{exact:true}).waitFor();
 await page.getByText(/PM2\.5: 12\.3/).waitFor();

 await page.evaluate(()=>mountTool("currency"));
 await page.getByLabel("Amount",{exact:true}).fill("10");
 await page.getByRole("button",{name:"Convert",exact:true}).click();
 await page.getByText(/₹830/).waitFor();
 assert.ok(serviceRequests.some(url=>url.startsWith("https://geocoding-api.open-meteo.com/")));
 assert.ok(serviceRequests.some(url=>url.startsWith("https://api.open-meteo.com/")));
 assert.ok(serviceRequests.some(url=>url.startsWith("https://air-quality-api.open-meteo.com/")));
 assert.ok(serviceRequests.some(url=>url.startsWith("https://api.frankfurter.dev/")));
 assert.equal(serviceRequests.filter(url=>url.startsWith("unexpected:")).length,0,"Only declared weather and exchange providers receive requests");
 console.log("Local tools browser acceptance passed: PDF, image, games, weather, air quality and currency; file/image/game tools made no network requests; external APIs were stubbed");
}finally{await browser.close();}
