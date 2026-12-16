import assert from "node:assert/strict";
import {build} from "esbuild";
import ExcelJS from "exceljs";
import {chromium} from "playwright";

const bundle=await build({
 stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
  import {createRoot} from "react-dom/client";
  import {CsvTool,ExcelTool} from "./app/LocalTools";
  const root=createRoot(document.body);
  window.mountCsv=()=>root.render(<CsvTool id="csv-sort" language="en"/>);
  window.mountCsvExcel=()=>root.render(<ExcelTool id="csv-excel" language="en"/>);
  window.mountExcelCsv=()=>root.render(<ExcelTool id="excel-csv" language="en"/>);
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
 await page.evaluate(()=>mountCsv());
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
 console.log("Local CSV/XLSX browser workflow passed formula neutralization, text-cell conversion and offline privacy checks");
}finally{await browser.close();}
