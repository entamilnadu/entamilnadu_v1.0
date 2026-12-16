import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";

const bundle=await build({
 stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
  import {createRoot} from "react-dom/client";
  import Desktop from "./app/my-desktop/Desktop";
  import {resolveFeatureFlags} from "./lib/feature-flags";
  createRoot(document.body).render(<Desktop initialFlags={resolveFeatureFlags({myDesktop:true,tamilDocs:true})}/>);
 `},bundle:true,write:false,jsx:"automatic",format:"esm",banner:{js:"globalThis.process ??= {env:{}};"},loader:{".css":"empty"},define:{"process.env.NODE_ENV":'"production"'}
});
const browser=await chromium.launch({channel:process.env.DESKTOP_EDGE==="1"?"msedge":"chrome"});
try{
 const page=await browser.newPage({viewport:{width:1100,height:820}});
 page.setDefaultTimeout(15000);
 const errors=[];
 page.on("pageerror",error=>{errors.push(error.message);console.error(error.message);});
 await page.route("**/*",route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==="/api/features")return route.fulfill({json:{myDesktop:true,tamilDocs:true}});
  if(path==="/")return route.fulfill({contentType:"text/html",body:"<!doctype html><meta charset='utf-8'><body></body>"});
  return route.fulfill({status:404,body:""});
 });
 await page.goto("https://desktop.test/");
 await page.addScriptTag({type:"module",content:bundle.outputFiles[0].text});
 const header=page.locator("main > header");
 await header.getByRole("button",{name:"Switch language"}).click();
 const launcher=header.getByRole("button",{name:"Applications",exact:true});
 const applicationDialog=page.getByRole("dialog",{name:"Applications",exact:true});
 const search=applicationDialog.getByRole("textbox",{name:"Search applications"});
 const focus=locator=>locator.evaluate(element=>document.activeElement===element);
 await launcher.focus();
 await page.keyboard.press("Enter");
 await search.waitFor();
 assert.equal(await focus(search),true);
 await page.evaluate(()=>document.querySelector('a[aria-label="Home"]').focus());
 assert.equal(await focus(search),true,"The modal prevents focus from escaping to the desktop");
 await page.keyboard.press("Shift+Tab");
 assert.equal(await focus(applicationDialog.getByRole("button",{name:"Close applications"})),true);
 await page.keyboard.press("Escape");
 await applicationDialog.waitFor({state:"detached"});
 assert.equal(await focus(launcher),true);

 async function open(name){
  await launcher.click();
  await search.fill(name);
  await applicationDialog.getByRole("button",{name,exact:true}).press("Enter");
  const panel=page.getByRole("dialog",{name,exact:true});
  await panel.waitFor();
  await page.waitForFunction(name=>document.activeElement?.getAttribute("aria-labelledby")?.includes(name),
   name==="Settings"?"settings":"docs");
  return panel;
 }
 const settings=await open("Settings");
 await page.keyboard.press("Tab");
 assert.equal(await focus(settings.getByRole("button",{name:"Minimize",exact:true})),true);
 await open("Settings");
 assert.equal(await page.getByRole("dialog",{name:"Settings",exact:true}).count(),1);

 const docs=await open("Tamil Documents");
 assert.equal(await settings.evaluate(panel=>panel.inert),false);
 await page.setViewportSize({width:375,height:760});
 await page.waitForFunction(()=>document.querySelector('[aria-labelledby="desktop-window-title-settings"]')?.inert===true);
 assert.equal(await docs.evaluate(panel=>panel.inert),false);
 await page.keyboard.press("Alt+Shift+ArrowRight");
 await page.waitForFunction(()=>document.activeElement?.getAttribute("aria-labelledby")==="desktop-window-title-settings");
 assert.equal(await docs.evaluate(panel=>panel.inert),true);
 await settings.getByRole("button",{name:"Close",exact:true}).press("Enter");
 await page.waitForFunction(()=>document.activeElement?.getAttribute("aria-labelledby")==="desktop-window-title-docs");
 await docs.getByRole("button",{name:"Minimize",exact:true}).press("Enter");
 await docs.waitFor({state:"hidden"});
 assert.equal(await focus(launcher),true);
 const dock=page.locator("main > footer");
 await dock.getByRole("button",{name:"Tamil Documents",exact:true}).press("Enter");
 await page.waitForFunction(()=>document.activeElement?.getAttribute("aria-labelledby")==="desktop-window-title-docs");
 const dockLauncher=dock.getByRole("button",{name:"Applications",exact:true});
 await dockLauncher.press("Enter");
 await search.waitFor();
 await applicationDialog.getByRole("button",{name:"Close applications"}).press("Enter");
 await applicationDialog.waitFor({state:"detached"});
 assert.equal(await focus(dockLauncher),true);
 assert.deepEqual(errors,[]);
 console.log("Desktop keyboard: modal launcher, focus restoration, single window, mobile stacking and taskbar passed");
}finally{await browser.close();}
