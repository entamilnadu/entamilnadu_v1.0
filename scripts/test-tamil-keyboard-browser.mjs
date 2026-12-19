import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";

const bundle=await build({stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
 import {createRoot} from "react-dom/client";
 import TamilDocs from "./app/TamilDocs";
 const root=createRoot(document.body);
 window.mount=()=>root.render(<TamilDocs language="en"/>);
 `},bundle:true,write:false,jsx:"automatic",format:"esm",define:{"process.env.NODE_ENV":'"production"'},loader:{".css":"empty"}});
const browser=await chromium.launch({channel:process.env.TAMIL_KEYBOARD_EDGE==="1"?"msedge":"chrome"});
try{
 const context=await browser.newContext(),page=await context.newPage();
 page.setDefaultTimeout(15000);
 const errors=[];page.on("pageerror",error=>errors.push(error.message));
 await context.route("**/*",route=>new URL(route.request().url()).origin==="https://tamil-keyboard.test"?
  route.fulfill({contentType:"text/html",body:"<!doctype html><html><body></body></html>"}):route.abort());
 await page.goto("https://tamil-keyboard.test/");
 await page.addScriptTag({type:"module",content:bundle.outputFiles[0].text});
 await page.evaluate(()=>mount());
 await page.getByRole("button",{name:"New document",exact:true}).click();
 const text=page.getByLabel("Text",{exact:true});
 await text.waitFor();
 await page.getByRole("button",{name:"Tamil keyboard",exact:true}).click();
 await text.click();
 await text.pressSequentially("vanakkam ");
 assert.equal(await text.inputValue(),"வணக்கம் ","phonetic typing converts a common Tanglish word");
 await page.getByRole("button",{name:"Tamil 99",exact:true}).click();
 await text.press("q");await text.press("h");
 await page.getByRole("button",{name:"கா",exact:true}).click();
 assert.equal(await text.inputValue(),"வணக்கம் ஆகா","Tamil 99 key and vowel modifier work at the caret");
 await page.getByRole("button",{name:"InScript",exact:true}).click();
 await text.press("q");
 await page.getByRole("button",{name:"ஸ்ரீ",exact:true}).click();
 assert.equal(await text.inputValue(),"வணக்கம் ஆகாௌஸ்ரீ","InScript and Grantha keys insert Tamil text");
 assert.deepEqual(errors,[]);
 console.log("Tamil keyboard browser acceptance passed: Tanglish typing, Tamil 99, InScript, vowel modifiers and Grantha keys in Tamil Docs.");
}finally{await browser.close();}
