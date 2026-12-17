import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";

const bundle=await build({stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
 import {createRoot} from "react-dom/client";
 import {NumericApp} from "./app/LocalTools";
 const root=createRoot(document.body);
 window.mountNumeric=(id,language)=>root.render(<NumericApp key={id} id={id} language={language}/>);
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
 await page.evaluate(()=>mountNumeric("greatest-common-divisor","ta"));
 await page.getByLabel("முதல் நேர்ம முழு எண்").fill("84");
 await page.getByLabel("இரண்டாம் நேர்ம முழு எண்").fill("30");
 assert.match(await page.locator("output").innerText(),/6 integer/);
 await page.evaluate(()=>mountNumeric("least-common-multiple","en"));
 await page.getByLabel("First positive integer").fill("84");
 await page.getByLabel("Second positive integer").fill("30");
 assert.match(await page.locator("output").innerText(),/420 integer/);
 await page.evaluate(()=>mountNumeric("science-density","ta"));
 await page.getByLabel("நிறை (கிலோ)").fill("2");
 await page.getByLabel("கனஅளவு (மீ³)").fill("0.001");
 assert.match(await page.locator("output").innerText(),/2,000 kg\/m³/);
 await page.evaluate(()=>mountNumeric("science-molarity","en"));
 await page.getByLabel("Solute amount (mol)").fill("0.5");
 await page.getByLabel("Solution volume (L)").fill("2");
 assert.match(await page.locator("output").innerText(),/0\.25 mol\/L/);
 await page.evaluate(()=>mountNumeric("science-resistance","ta"));
 await page.getByLabel("மின்னழுத்தம் (V)").fill("12");
 await page.getByLabel("மின்னோட்டம் (A)").fill("2");
 assert.match(await page.locator("output").innerText(),/6 Ω/);
 await page.evaluate(()=>mountNumeric("loan-to-value","en"));
 await page.getByLabel("Loan amount (₹)").fill("800000");
 await page.getByLabel("Property value (₹)").fill("1000000");
 assert.match(await page.locator("output").innerText(),/80 %/);
 await page.evaluate(()=>mountNumeric("tip-per-person","ta"));
 await page.getByLabel("உதவித்தொகைக்கு முன் பில் (₹)").fill("1200");
 await page.getByLabel("உதவித்தொகை (%)").fill("10");
 await page.getByLabel("நபர்கள்").fill("4");
 assert.match(await page.locator("output").innerText(),/330 ₹\/person/);
 await page.evaluate(()=>mountNumeric("stair-stringer-length","en"));
 await page.getByLabel("Vertical rise (m)").fill("3");
 await page.getByLabel("Horizontal run (m)").fill("4");
 assert.match(await page.locator("output").innerText(),/5 m/);
 await page.evaluate(()=>mountNumeric("health-bmi","ta"));
 await page.getByLabel("எடை (கிலோ)").fill("80");
 await page.getByLabel("உயரம் (மீட்டர்)").fill("1.75");
 assert.match(await page.locator("output").innerText(),/26\.1224 kg\/m²/);
 assert.match(await page.getByText("சாதனத்திலேயே கணக்கிடப்படுகிறது. தகவல் மதிப்பீடு மட்டுமே; மருத்துவ நோயறிதல் அல்லது சிகிச்சை வழிகாட்டல் அல்ல.").innerText(),/மருத்துவ நோயறிதல்/);
 await page.evaluate(()=>mountNumeric("health-heart-rate-target","en"));
 await page.getByLabel("Age (years)").fill("40");
 await page.getByLabel("Chosen intensity (%)").fill("70");
 assert.match(await page.locator("output").innerText(),/126 bpm/);
 assert.match(await page.getByText("Calculated on this device. Informational estimate only; not a medical diagnosis or treatment guidance.").innerText(),/medical diagnosis/);
 const healthWorkflows=[
  ["health-waist-height-ratio","en",[["Waist (cm)","80"],["Height (cm)","170"]],/0\.4706 ratio/],
  ["health-max-heart-rate-estimate","en",[["Age (years)","40"]],/180 bpm/],
  ["health-running-pace","en",[["Training pace (min/km)","9"],["Race distance (km)","10"]],/90 minutes/],
  ["health-exercise-goal-progress","en",[["Activity minutes logged","90"],["Your weekly target (minutes)","150"]],/60 %/],
  ["health-hydration-goal-progress","en",[["Fluid consumed (mL)","500"],["Your target (mL)","2000"]],/25 %/],
  ["health-pulse-average","en",[["Reading 1 (bpm)","60"],["Reading 2 (bpm)","72"],["Reading 3 (bpm)","78"]],/70 bpm/],
  ["health-weight-change-rate","en",[["Starting weight (kg)","70"],["Current weight (kg)","68"],["Elapsed weeks","4"]],/-0\.5 kg\/week/],
  ["health-sleep-average","en",[["Total sleep hours","56"],["Number of nights","7"]],/8 hours\/night/]
 ];
 for(const [id,language,inputs,expected] of healthWorkflows){
  await page.evaluate(([toolId,locale])=>mountNumeric(toolId,locale),[id,language]);
  for(const [label,value] of inputs)await page.getByLabel(label).fill(value);
  assert.match(await page.locator("output").innerText(),expected,`${id} renders its expected local result`);
  assert.match(await page.getByText("Calculated on this device. Informational estimate only; not a medical diagnosis or treatment guidance.").innerText(),/medical diagnosis/);
 }
 assert.deepEqual(requests,[]);
 console.log("Numeric Instant Tools UI passed Tamil/English environmental, math, science, finance, household, construction and all 10 local-only health workflows");
}finally{await browser.close();}
