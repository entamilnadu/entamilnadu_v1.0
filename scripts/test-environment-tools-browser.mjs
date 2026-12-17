import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";

const bundle=await build({stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
 import {createRoot} from "react-dom/client";
 import {NumericApp} from "./app/LocalTools";
 const root=createRoot(document.body);
 window.mountNumeric=(id,language)=>root.render(<NumericApp id={id} language={language}/>);
 `},bundle:true,write:false,jsx:"automatic",format:"esm",banner:{js:"globalThis.process ??= {env:{}};"},loader:{".css":"empty"},define:{"process.env.NODE_ENV":'"production"'}});
const browser=await chromium.launch({channel:process.env.CSV_EDGE==="1"?"msedge":"chrome"});
try{
 const context=await browser.newContext(),page=await context.newPage(),requests=[];
 await context.route("**/*",route=>{if(route.request().url()==="https://numeric-tools.test/")return route.fulfill({contentType:"text/html",body:"<!doctype html><meta charset='utf-8'><body></body>"});requests.push(route.request().url());return route.abort();});
 await page.goto("https://numeric-tools.test/");
 await page.addScriptTag({type:"module",content:bundle.outputFiles[0].text});
 await page.evaluate(()=>mountNumeric("roof-harvest-volume","ta"));
 await page.getByLabel("மழை (மிமீ)").fill("100");
 await page.getByLabel("கூரைப் பரப்பு (மீ²)").fill("80");
 await page.getByLabel("சேகரிப்பு திறன் (%)").fill("75");
 assert.match(await page.locator("output").innerText(),/6,000 L/);
 await page.evaluate(()=>mountNumeric("storm-runoff-volume","en"));
 await page.getByLabel("Rainfall (mm)").fill("50");
 await page.getByLabel("Catchment area (ha)").fill("2");
 await page.getByLabel("Runoff coefficient (%)").fill("40");
 assert.match(await page.locator("output").innerText(),/400 m³/);
 await page.evaluate(()=>mountNumeric("roof-harvest-volume","en"));
 await page.getByLabel("Collection efficiency (%)").fill("101");
 await page.getByLabel("Rainfall (mm)").fill("1");
 await page.getByLabel("Roof area (m²)").fill("1");
 assert.match(await page.locator("output").innerText(),/Enter valid values/);
 assert.deepEqual(requests,[]);
 console.log("Environmental Instant Tools UI passed Tamil/English workflows, calculator validation and offline privacy checks");
}finally{await browser.close();}
