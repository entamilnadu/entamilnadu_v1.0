import assert from "node:assert/strict";
import {build} from "esbuild";
import ExcelJS from "exceljs";
import {chromium} from "playwright";

const bundle=await build({
 stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
  import {createRoot} from "react-dom/client";
  import {CsvTool,ExcelTool,JsonCsv} from "./app/LocalTools";
  const root=createRoot(document.body);
  window.mountCsv=(id)=>root.render(<CsvTool id={id} language="en"/>);
  window.mountCsvExcel=()=>root.render(<ExcelTool id="csv-excel" language="en"/>);
  window.mountExcelCsv=()=>root.render(<ExcelTool id="excel-csv" language="en"/>);
  window.mountJsonCsv=()=>root.render(<JsonCsv language="en"/>);
 `},bundle:true,write:false,jsx:"automatic",format:"esm",banner:{js:"globalThis.process ??= {env:{}};"},loader:{".css":"empty"},define:{"process.env.NODE_ENV":'"production"'}
});

const browser=await chromium.launch({channel:process.env.CSV_EDGE==="1"?"msedge":"chrome"});
try{
 const context=await browser.newContext(),page=await context.newPage(),requests=[];
 page.setDefaultTimeout(15000);
 await context.route("**/*",route=>{
  if(route.request().url()==="https://csv.test/")return route.fulfill({contentType:"text/html",body:"<!doctype html><meta charset='utf-8'><body></body>"});
  requests.push(route.request().url());return route.abort();
 });
 await page.goto("https://csv.test/");
 await page.addScriptTag({type:"module",content:bundle.outputFiles[0].text});

 const source='name,value\r\nnormal,1\r\n"=1+1",2\r\n"\t@SUM(1,2)",3\r\n"+CMD!A0",4\r\n"தமிழ், உரை",5\r\n';
 async function exportCsvTool(id,files,configure=async()=>{}){
  await page.evaluate(id=>mountCsv(id),id);
  const fileInput=page.getByLabel("Choose CSV file");
  await page.waitForFunction(expectMultiple=>document.querySelector('input[type="file"]')?.multiple===expectMultiple,id==="csv-merge");
  await fileInput.setInputFiles(files);
  await page.getByText(/^\d+ data rows · \d+ columns$/).waitFor();
  await configure();
  await page.getByRole("button",{name:"Create CSV",exact:true}).click();
  const link=page.getByRole("link",{name:"Download CSV",exact:true});await link.waitFor();
  const ready=page.waitForEvent("download");await link.click();const download=await ready;
  const parts=[];for await(const chunk of await download.createReadStream())parts.push(chunk);
  return Buffer.concat(parts).toString("utf8").replace(/^\uFEFF/,"");
 }
 await page.evaluate(()=>mountCsv("csv-sort"));
 await page.getByLabel("Choose CSV file").setInputFiles({name:"formula-check.csv",mimeType:"text/csv",buffer:Buffer.from(source,"utf8")});
 await page.getByText("5 data rows",{exact:false}).waitFor();
 await page.getByRole("button",{name:"Create CSV",exact:true}).click();
 await page.getByRole("link",{name:"Download CSV",exact:true}).waitFor();
 const csvReady=page.waitForEvent("download");
 await page.getByRole("link",{name:"Download CSV",exact:true}).click();
 const csvDownload=await csvReady;
 const csvParts=[];for await(const chunk of await csvDownload.createReadStream())csvParts.push(chunk);
 const csv=Buffer.concat(csvParts).toString("utf8");
 assert.match(csv,/"'=1\+1"/);
 assert.match(csv,/"'\t@SUM\(1,2\)"/);
 assert.match(csv,/"'\+CMD!A0"/);
 assert.match(csv,/"தமிழ், உரை"/);
 assert.deepEqual(requests,[]);

 const filtered=await exportCsvTool("csv-filter",{name:"formula-check.csv",mimeType:"text/csv",buffer:Buffer.from(source,"utf8")},async()=>page.getByLabel("Filter text").fill("normal"));
 assert.match(filtered,/"name","value"\r\n"normal","1"/);
 assert.doesNotMatch(filtered,/"'=1\+1"/);
 const duplicates='name,value\r\nnormal,1\r\nnormal,1\r\nதமிழ்,5\r\n';
 const deduplicated=await exportCsvTool("csv-dedupe",{name:"duplicates.csv",mimeType:"text/csv",buffer:Buffer.from(duplicates,"utf8")});
 assert.equal((deduplicated.match(/"normal","1"/g)||[]).length,1);
 const selected=await exportCsvTool("csv-columns",{name:"formula-check.csv",mimeType:"text/csv",buffer:Buffer.from(source,"utf8")},async()=>page.getByLabel("name").uncheck());
 assert.match(selected,/"value"\r\n"1"/);
 assert.doesNotMatch(selected,/"name"/);
 const transposed=await exportCsvTool("csv-transpose",{name:"formula-check.csv",mimeType:"text/csv",buffer:Buffer.from(source,"utf8")});
 assert.match(transposed,/"name","normal","'=1\+1"/);
 const merged=await exportCsvTool("csv-merge",[
  {name:"part-a.csv",mimeType:"text/csv",buffer:Buffer.from("name,value\r\nnormal,1\r\n","utf8")},
  {name:"part-b.csv",mimeType:"text/csv",buffer:Buffer.from("name,value\r\nதமிழ்,2\r\n","utf8")}
 ]);
 assert.match(merged,/"name","value"\r\n"normal","1"\r\n"தமிழ்","2"/);

 await page.evaluate(()=>mountJsonCsv());
 const json='[{"label":"தமிழ், உரை","value":"\\u0000=1+1"},{"label":"இரண்டாம்","value":"\\uFEFF@SUM(1,2)"}]';
 await page.getByLabel("JSON file").setInputFiles({name:"formula-check.json",mimeType:"application/json",buffer:Buffer.from(json,"utf8")});
 const jsonLink=page.getByRole("link",{name:"Download CSV",exact:true});await jsonLink.waitFor();
 const jsonReady=page.waitForEvent("download");await jsonLink.click();const jsonDownload=await jsonReady;
 const jsonParts=[];for await(const chunk of await jsonDownload.createReadStream())jsonParts.push(chunk);
 const jsonCsv=Buffer.concat(jsonParts).toString("utf8");
 assert.match(jsonCsv,/"தமிழ், உரை"/);
 assert.match(jsonCsv,/"'\u0000=1\+1"/);
 assert.ok(jsonCsv.includes("'\uFEFF@SUM(1,2)"));

 await page.evaluate(()=>mountCsvExcel());
 await page.getByLabel("Choose CSV").setInputFiles({name:"formula-check.csv",mimeType:"text/csv",buffer:Buffer.from(source,"utf8")});
 const xlsxReady=page.waitForEvent("download");
 await page.getByRole("link",{name:"Download",exact:true}).waitFor();
 await page.getByRole("link",{name:"Download",exact:true}).click();
 const xlsxDownload=await xlsxReady;
 const xlsxParts=[];for await(const chunk of await xlsxDownload.createReadStream())xlsxParts.push(chunk);
 const workbook=new ExcelJS.Workbook();
 await workbook.xlsx.load(Buffer.concat(xlsxParts));
 const csvCells=workbook.worksheets[0];
 assert.equal(csvCells.getCell(2,1).value,"normal");
 assert.equal(csvCells.getCell(3,1).value,"=1+1");
 assert.equal(csvCells.getCell(3,1).formula,undefined,"CSV formula-like text must remain an XLSX string cell");
 assert.equal(csvCells.getCell(4,1).value,"\t@SUM(1,2)");

 const sourceBook=new ExcelJS.Workbook(),sheet=sourceBook.addWorksheet("Imported");
 sheet.addRows([["name","value"],["=1+1","2"],["\t@SUM(1,2)","3"],["தமிழ், உரை","4"]]);
 const sourceXlsx=Buffer.from(await sourceBook.xlsx.writeBuffer());
 await page.evaluate(()=>mountExcelCsv());
 await page.getByLabel("Choose Excel workbook").setInputFiles({name:"formula-check.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:sourceXlsx});
 await page.getByText("4 rows",{exact:false}).waitFor();
 await page.getByRole("button",{name:"Create CSV",exact:true}).click();
 await page.getByRole("link",{name:"Download",exact:true}).waitFor();
 const convertedReady=page.waitForEvent("download");
 await page.getByRole("link",{name:"Download",exact:true}).click();
 const converted=await convertedReady;
 const convertedParts=[];for await(const chunk of await converted.createReadStream())convertedParts.push(chunk);
 const convertedCsv=Buffer.concat(convertedParts).toString("utf8");
 assert.match(convertedCsv,/"'=1\+1"/);
 assert.match(convertedCsv,/"'\t@SUM\(1,2\)"/);
 assert.match(convertedCsv,/"தமிழ், உரை"/);
 assert.deepEqual(requests,[]);
 console.log("Six CSV workflows, JSON-to-CSV, and XLSX conversions passed formula neutralization, Tamil round trips and offline privacy checks");
}finally{await browser.close();}
