import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {build} from "esbuild";
import {PDFDocument} from "pdf-lib";
import {chromium} from "playwright";

const bundle=await build({stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
 import {createRoot} from "react-dom/client";
 import {DesktopTool} from "./app/LocalTools";
 const root=createRoot(document.body);
 window.mountTool=(id,language="en")=>root.render(<DesktopTool id={id} language={language} instantEnabled={true} tamilDocsEnabled={true} ourShopEnabled={false} tamilDocsDictation={false} tamilDocsReadAloud={false}/>);
 `},bundle:true,write:false,jsx:"automatic",format:"esm",banner:{js:"globalThis.process ??= {env:{}};"},loader:{".css":"empty"},define:{"process.env.NODE_ENV":'"production"'} });
const browser=await chromium.launch({channel:process.env.CSV_EDGE==="1"?"msedge":"chrome"});
try{
 const context=await browser.newContext(),page=await context.newPage(),serviceRequests=[],openApiRequests=[];
 page.setDefaultTimeout(15000);
 await context.route("**/*",async route=>{
  const url=new URL(route.request().url());
  if(url.origin==="https://local-tools.test"&&url.pathname==="/")return route.fulfill({contentType:"text/html",body:"<!doctype html><meta charset='utf-8'><body></body>"});
  if(url.origin==="https://local-tools.test"&&url.pathname==="/api/open-data"){
   openApiRequests.push(url.searchParams);
   const resource=url.searchParams.get("resource");
   const body=resource==="geocode"?{results:[{id:1,name:"Chennai",admin1:"Tamil Nadu",country:"India",latitude:13.08,longitude:80.27}]}
    :resource==="forecast"?{current:{temperature_2m:31,relative_humidity_2m:70,wind_speed_10m:8,time:"2026-12-18T12:00"},daily:{time:["2026-12-18","2026-12-19"],temperature_2m_min:[24,25],temperature_2m_max:[31,32],precipitation_probability_max:[10,20]}}
    :resource==="air-quality"?{current:{us_aqi:42,pm2_5:12.3,pm10:20.1,time:"2026-12-18T12:00"}}
    :{date:"2026-12-17",base:"USD",rates:{INR:83}};
   return route.fulfill({contentType:"application/json",body:JSON.stringify(body)});
  }
  serviceRequests.push("unexpected:"+url.href);
  return route.abort();
 });
 await page.goto("https://local-tools.test/");
 await page.addScriptTag({type:"module",content:bundle.outputFiles[0].text});

 await page.evaluate(()=>mountTool("tamil-calendar"));
 const calendarDate=page.locator('input[type="date"]');
 await calendarDate.fill("2026-04-14");
 await page.getByRole("button",{name:"Previous day"}).click();
 assert.equal(await calendarDate.inputValue(),"2026-04-13","previous-day navigation updates the selected date");
 await page.getByRole("button",{name:"Next day"}).click();
 assert.equal(await calendarDate.inputValue(),"2026-04-14","next-day navigation restores the selected date");
 await page.getByText("Full calendar details",{exact:true}).waitFor();
 await page.getByText("Tamil Nadu Government public holiday (2026)",{exact:true}).waitFor();
 await page.getByText("Tamil New Year's Day / Dr. B.R. Ambedkar's Birthday",{exact:true}).waitFor();
 assert.match(await page.getByText(/Gazette notice for state government offices and banks/).innerText(),/not a complete list for every employer/);
 const gazetteLink=page.getByRole("link",{name:"View Gazette"});
 assert.equal(await gazetteLink.getAttribute("href"),"https://stationeryprinting.tn.gov.in/extraordinary/2025/721_Ex_II_1_2025.pdf");
 await calendarDate.fill("2026-04-01");
 await page.getByText(/Annual closing of accounts/).waitFor();
 await page.getByText("Commercial and co-operative banks only",{exact:false}).waitFor();
 await calendarDate.fill("2025-04-14");
 assert.equal(await page.getByText("Tamil Nadu Government public holiday (2026)",{exact:true}).count(),0,"2026 Gazette entries must not appear in other years");
 await page.evaluate(()=>mountTool("tamil-calendar","ta"));
 await page.locator('input[type="date"]').fill("2026-04-14");
 await page.getByText("தமிழ்நாடு அரசு பொது விடுமுறை (2026)",{exact:true}).waitFor();
 await page.getByText("தமிழ்ப் புத்தாண்டு / டாக்டர் பி.ஆர். அம்பேத்கர் பிறந்த நாள்",{exact:true}).waitFor();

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
 assert.deepEqual(openApiRequests.map(params=>params.get("resource")).sort(),["air-quality","forecast","geocode","geocode","rates"]);
 assert.ok(openApiRequests.every(params=>params.get("provider")===(params.get("resource")==="rates"?"frankfurter":"open-meteo")));
 assert.equal(serviceRequests.length,0,"Browser calls only the EnTamilNadu open-data gateway; local tools make no provider requests directly");
 console.log("Local tools browser acceptance passed: Tamil calendar holidays, PDF, image, games, weather, air quality and currency; provider requests use only the declared local gateway");
}finally{await browser.close();}
