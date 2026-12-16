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
 window.mount=owner=>root.render(<OurShop mode="pos" accountId={owner} language="en" onPendingChanges={pending=>window.pendingChanges=pending}/>);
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
  await tab.getByLabel("Cash count method").selectOption("tally");
  assert.equal(await button(tab,"Reconcile cash").isDisabled(),true);
  await tab.getByLabel("Quantity ₹100.00",{exact:true}).fill("1.5");
  await tab.getByText("Enter whole counts from 0 to 999,999.").waitFor();
  assert.equal(await button(tab,"Reconcile cash").isDisabled(),true);
  await tab.getByLabel("Quantity ₹100.00",{exact:true}).fill("1");
  await tab.getByLabel("Quantity ₹20.00",{exact:true}).fill("1");
  await tab.getByLabel("Quantity ₹5.00",{exact:true}).fill("1");
  await tab.getByText("Tallied cash · ₹125.00",{exact:true}).waitFor();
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
 assert.deepEqual(business.cashClosures[0].cashCount,[10000,2000,500].map(denominationPaise=>({denominationPaise,quantity:1})));
 await button(cashierA,"Lock").click();
 await unlock(cashierA);
 await cashierA.getByText("Cash drawer close-out",{exact:true}).click();
 await cashierA.getByRole("button",{name:/View close ·/}).click();
 await cashierA.getByText("₹20.00 × 1 = ₹20.00",{exact:true}).waitFor();
 cashierA.once("dialog",dialog=>dialog.accept());
 const pendingDownload=cashierA.waitForEvent("download");
 await button(cashierA,"Download close-out report").click();
 const stream=await (await pendingDownload).createReadStream();
 const chunks=[];
 for await(const chunk of stream)chunks.push(chunk);
 assert.match(Buffer.concat(chunks).toString("utf8"),/Denomination tally\r?\n₹100\.00 × 1 = ₹100\.00/);
 const closePanel=cashierA.locator("details").filter({has:cashierA.getByText("Cash drawer close-out",{exact:true})});
 const prior=new Date(Date.parse(date)-2*86400000).toISOString().slice(0,10);
 async function recordManual(businessDate,amount){
  await closePanel.getByLabel("Date",{exact:true}).fill(businessDate);
  await cashierA.getByLabel("Opening float ₹").fill("100");
  await cashierA.getByLabel("Counted cash ₹").fill(amount);
  await button(cashierA,"Reconcile cash").click();
  await button(cashierA,"Save encrypted close record").click();
  await button(cashierA,"Close saved").waitFor();
 }
 await recordManual(date,"120");
 await recordManual(prior,"110");
 await cashierA.getByText("Cash variance by business date",{exact:true}).click();
 const variancePanel=cashierA.getByText("Cash variance by business date",{exact:true}).locator("..");
 await variancePanel.getByLabel("From business date",{exact:true}).fill(prior);
 await variancePanel.getByLabel("To business date",{exact:true}).fill(date);
 assert.equal(await variancePanel.getByRole("row").count(),3);
 await variancePanel.getByText("₹5.00 · 1 day",{exact:true}).waitFor();
 await variancePanel.getByText("₹10.00 · 1 day",{exact:true}).waitFor();
 assert.equal(await variancePanel.getByText("Dates without a close",{exact:true}).locator("..").locator("dd").textContent(),"1");
 const csvReady=cashierA.waitForEvent("download");
 cashierA.once("dialog",dialog=>dialog.accept());
 await button(variancePanel,"Download variance CSV").click();
 const csv=await csvReady;
 const csvChunks=[];
 for await(const chunk of await csv.createReadStream())csvChunks.push(chunk);
 assert.deepEqual(Buffer.concat(csvChunks).toString("utf8").trim().split(/\r?\n/),[
  "business_date,expected_paise,counted_paise,variance_paise,saved_closes,follow_up_status",
  date+",12500,12000,-500,2,unreviewed",prior+",10000,11000,1000,1,unreviewed"
 ]);
 await button(variancePanel,date).click();
 await cashierA.getByText(/Saved close ·/).waitFor();
 const beforeFollowUp=await inspect();
 assert.equal(beforeFollowUp.business.cashClosures.length,3);
 const selectedRow=variancePanel.getByRole("row").filter({hasText:date});
 await selectedRow.getByText("Unreviewed",{exact:true}).waitFor();
 const followUp=cashierA.getByRole("region",{name:"Variance follow-up"});
 await followUp.getByLabel("Private variance note").fill("Check offline till receipt");
 await button(followUp,"Save variance follow-up").click();
 await followUp.getByText("Follow-up saved in encrypted history.").waitFor();
 await selectedRow.getByText("Needs investigation",{exact:true}).waitFor();
 await followUp.getByLabel("Follow-up status").selectOption("reviewed");
 await followUp.getByLabel("Private variance note").fill("Receipt reviewed at close");
 await button(followUp,"Save variance follow-up").click();
 await selectedRow.getByText("Reviewed",{exact:true}).waitFor();
 const afterFollowUp=await inspect();
 assert.deepEqual(afterFollowUp.business.cashClosures,beforeFollowUp.business.cashClosures);
 assert.deepEqual(afterFollowUp.business.transactions,beforeFollowUp.business.transactions);
 assert.equal(afterFollowUp.business.cashVarianceFollowUps.length,2);
 assert.equal(afterFollowUp.business.cashVarianceFollowUps[1].status,"reviewed");
 assert.doesNotMatch(JSON.stringify(afterFollowUp.snapshot),/Check offline till receipt|Receipt reviewed at close/);
 const privateCsvReady=cashierA.waitForEvent("download");
 cashierA.once("dialog",dialog=>dialog.accept());
 await button(variancePanel,"Download variance CSV").click();
 const privateCsv=[];
 for await(const chunk of await (await privateCsvReady).createReadStream())privateCsv.push(chunk);
 assert.deepEqual(Buffer.concat(privateCsv).toString("utf8").trim().split(/\r?\n/),[
  "business_date,expected_paise,counted_paise,variance_paise,saved_closes,follow_up_status",
  date+",12500,12000,-500,2,reviewed",prior+",10000,11000,1000,1,unreviewed"
 ]);
 assert.doesNotMatch(Buffer.concat(privateCsv).toString("utf8"),/Check offline till receipt|Receipt reviewed at close/);
 await variancePanel.getByLabel("From business date",{exact:true}).fill(date);
 await variancePanel.getByLabel("To business date",{exact:true}).fill(prior);
 await variancePanel.getByText("Choose valid dates in chronological order.").waitFor();
 assert.equal(await button(variancePanel,"Download variance CSV").count(),0);
 const stocktakePanel=cashierA.getByText("Physical inventory count",{exact:true});
 await stocktakePanel.click();
 const stocktake=stocktakePanel.locator("..");
 assert.match(await stocktake.getByRole("row").filter({hasText:"Rice"}).textContent(),/Rice\s*4/);
 await stocktake.getByLabel("Counted quantity Rice").fill("1.5");
 assert.equal(await button(stocktake,"Save encrypted stocktake").isDisabled(),true);
 await stocktake.getByLabel("Counted quantity Rice").fill("3");
 assert.equal(await cashierA.evaluate(()=>window.pendingChanges),true,"Unsubmitted stocktake must block desktop close/navigation");
 const stocktakeBefore=await inspect();
 await button(stocktake,"Save encrypted stocktake").click();
 await stocktake.getByText("Encrypted stocktake saved.",{exact:true}).waitFor();
 await cashierA.waitForFunction(()=>window.pendingChanges===false);
 const stocktakeAfter=await inspect();
 assert.equal(stocktakeAfter.business.inventoryCounts.length,1);
 assert.deepEqual(stocktakeAfter.business.inventoryCounts[0].lines[0],{productId:"rice",productName:"Rice",expectedQuantity:4,countedQuantity:3,varianceQuantity:-1});
 assert.deepEqual(stocktakeAfter.business.transactions,stocktakeBefore.business.transactions,"Stocktake does not change the Shop ledger");
 assert.doesNotMatch(JSON.stringify(stocktakeAfter.snapshot),/Offline POS fixture|Rice/,"Encrypted at-rest snapshot reveals no inventory detail");
 await button(cashierA,"Lock").click();
 await unlock(cashierA);
 await cashierA.getByText("Physical inventory count",{exact:true}).click();
 await cashierA.getByText("View count details",{exact:true}).click();
 await cashierA.getByText("Rice: 4 → 3 (-1)",{exact:true}).waitFor();
 const stocktakeReview=cashierA.getByRole("region",{name:"Inventory variance review"});
 await stocktakeReview.getByLabel("Private note").fill("Investigate shelf count");
 await cashierA.waitForFunction(()=>window.pendingChanges===true);
 await button(stocktakeReview,"Save review note").click();
 await stocktakeReview.getByText("Follow-up saved in encrypted history.",{exact:true}).waitFor();
 await cashierA.waitForFunction(()=>window.pendingChanges===false);
 await stocktakeReview.getByLabel("Review status").selectOption("reviewed");
 await stocktakeReview.getByLabel("Private note").fill("Shelf recount verified");
 await button(stocktakeReview,"Save review note").click();
 await stocktakeReview.getByText("Follow-up saved in encrypted history.",{exact:true}).waitFor();
 await stocktakeReview.locator("h5").filter({hasText:"Variance review"}).filter({hasText:"Reviewed"}).waitFor();
 const reviewedCount=await inspect();
 assert.equal(reviewedCount.business.inventoryCountFollowUps.length,2);
 assert.equal(reviewedCount.business.inventoryCountFollowUps[1].status,"reviewed");
 assert.deepEqual(reviewedCount.business.transactions,stocktakeBefore.business.transactions);
 assert.doesNotMatch(JSON.stringify(reviewedCount.snapshot),/Investigate shelf count|Shelf recount verified/);
 await button(cashierA,"Lock").click();
 await unlock(cashierA);
 await cashierA.getByText("Physical inventory count",{exact:true}).click();
 await cashierA.getByText("View count details",{exact:true}).click();
 await cashierA.getByText("Shelf recount verified",{exact:true}).waitFor();
 assert.doesNotMatch(JSON.stringify(snapshot),/Offline POS fixture|expectedPaise|initial-stock/);
 assert.deepEqual(unexpected,[]);
 assert.deepEqual(errors,[]);
 console.log("Offline POS: real IndexedDB denomination tally, stocktake, report download, date-range variance, private follow-up, cross-tab sale, stale review, concurrent close deduplication and account isolation passed");
}finally{await browser.close();}
