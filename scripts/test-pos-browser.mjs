import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {build} from "esbuild";
import {chromium} from "playwright";

const bundle=await build({stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
 import {createRoot} from "react-dom/client";
 import OurShop from "./app/OurShop";
 import {accountShopStorage} from "./lib/our-shop/account-storage";
 import {createShopKeys,unlockShop} from "./lib/our-shop/crypto";
 import {appendEntry} from "./lib/our-shop/business";
 const root=createRoot(document.body);
 window.mount=owner=>root.render(<OurShop mode="pos" accountId={owner} language="en"/>);
 window.seed=async(owner,password)=>{
  const store=accountShopStorage(owner);
  const {key,envelope}=await createShopKeys(password);
  const shop={name:"Offline POS fixture",products:[{id:"rice",name:"Rice",price:2500,cost:1000}],customers:[],transactions:[]};
  await store.createShop(envelope,key,appendEntry(shop,{
   id:"initial-stock",kind:"purchase",date:"2020-01-01",method:"cash",productId:"rice",quantity:5,paid:5000,amount:5000
  }));
 };
 window.inspect=async(owner,password)=>{
  const store=accountShopStorage(owner),snapshot=await store.readShop();
  const key=await unlockShop(snapshot.envelope,password);
  return {snapshot,business:await store.loadShop(snapshot,key)};
 };
`},bundle:true,write:false,jsx:"automatic",define:{"process.env.NODE_ENV":'"production"'}});

const browser=await chromium.launch({channel:process.env.POS_EDGE==="1"?"msedge":"chrome"});
try{
 const owner=randomUUID(),other=randomUUID(),password="pos-browser-fixture-only";
 const context=await browser.newContext();
 const unexpected=[],errors=[];
 await context.route("**/*",route=>{
  if(route.request().url()==="https://pos.test/")return route.fulfill({contentType:"text/html",body:"<!doctype html><body></body>"});
  unexpected.push(route.request().url());
  return route.abort();
 });
 async function page(){
  const tab=await context.newPage();
  tab.setDefaultTimeout(20000);
  tab.on("pageerror",error=>errors.push(error.message));
  await tab.goto("https://pos.test/");
  await tab.addScriptTag({content:bundle.outputFiles[0].text});
  return tab;
 }
 const cashierA=await page();
 await cashierA.evaluate(({owner,password})=>seed(owner,password),{owner,password});
 const cashierB=await page(),outsider=await page();
 await context.setOffline(true);

 const button=(tab,name)=>tab.getByRole("button",{name,exact:true});
 async function unlock(tab){
  await tab.evaluate(owner=>mount(owner),owner);
  await tab.getByLabel("Password",{exact:true}).fill(password);
  await button(tab,"Unlock").click();
  await tab.getByRole("heading",{name:"Point of Sale / POS"}).waitFor();
 }
 await outsider.evaluate(other=>mount(other),other);
 await outsider.getByLabel("Shop name",{exact:true}).waitFor();
 assert.equal(await outsider.getByText("Offline POS fixture",{exact:true}).count(),0);

 await unlock(cashierA);
 await unlock(cashierB);
 async function review(tab){
  await tab.getByText("Cash drawer close-out",{exact:true}).click();
  await tab.getByLabel("Opening float ₹").fill("100");
  await tab.getByLabel("Counted cash ₹").fill("125");
  await button(tab,"Reconcile cash").click();
 }
 await review(cashierA);
 await cashierB.getByRole("combobox").filter({has:cashierB.getByRole("option",{name:/^Rice ·/})}).selectOption("rice");
 await button(cashierB,"Add").click();
 await cashierB.getByLabel(/I manually confirm the amount observed/).check();
 await button(cashierB,"Record sale").click();
 await cashierB.getByRole("heading",{name:"Sale receipt"}).waitFor();

 await button(cashierA,"Save encrypted close record").click();
 await cashierA.getByText(/ledger changed in another tab/i).waitFor();
 const inspect=()=>cashierA.evaluate(({owner,password})=>window.inspect(owner,password),{owner,password});
 const stale=await inspect();
 assert.equal(stale.business.cashClosures?.length??0,0);
 const date=await cashierA.locator("details").filter({has:cashierA.getByText("Cash drawer close-out",{exact:true})}).getByLabel("Date",{exact:true}).inputValue();
 assert.equal(stale.business.transactions.at(-1).date,date);
 await review(cashierB);
 await Promise.all([cashierA,cashierB].map(tab=>button(tab,"Save encrypted close record").click()));
 await Promise.all([cashierA,cashierB].map(tab=>button(tab,"Close saved").waitFor()));
 const {business,snapshot}=await inspect();
 assert.equal(snapshot.revision,3);
 assert.equal(business.transactions.length,2);
 assert.equal(business.cashClosures.length,1);
 assert.equal(business.cashClosures[0].expectedPaise,12500);
 assert.equal(business.cashClosures[0].variancePaise,0);
 assert.equal(business.cashClosures[0].tenders.cash.inPaise,2500);
 assert.doesNotMatch(JSON.stringify(snapshot),/Offline POS fixture|expectedPaise|initial-stock/);
 assert.deepEqual(unexpected,[]);
 assert.deepEqual(errors,[]);
 console.log("Offline POS: real IndexedDB cross-tab sale, stale review, concurrent close deduplication and account isolation passed");
}finally{await browser.close();}
