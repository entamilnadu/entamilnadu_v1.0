import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import {webcrypto} from "node:crypto";
import {createShopKeys} from "../lib/our-shop/crypto";
import {saveAccountVarianceFollowUp} from "../lib/our-shop/account-variance-follow-up";
import {recordVarianceFollowUp,validateVarianceFollowUps} from "../lib/our-shop/cash-variance-follow-up";
import {saveAccountCashClosure} from "../lib/our-shop/account-cash-close";
import {accountShopStorage} from "../lib/our-shop/account-storage";
import {appendEntry,summarize,type Business} from "../lib/our-shop/business";
import {setStorefrontInventoryMapping,storefrontInventoryStatus,validateStorefrontInventoryMappings} from "../lib/our-shop/storefront-inventory";
import {reconcileFulfilledStorefrontOrder} from "../lib/our-shop/storefront-reconciliation";
import {inventoryCountChanges,recordInventoryCount,validateInventoryCounts} from "../lib/our-shop/inventory-reconciliation";
import {latestInventoryCountFollowUp,recordInventoryCountFollowUp,validateInventoryCountFollowUps} from "../lib/our-shop/inventory-count-follow-up";
import {createPosCheckout,posReceiptText,createPosReturn,returnableQuantity,posRefundReceiptText,type PosCheckout} from "../lib/our-shop/pos";
import {cashVarianceCsv,cashVarianceReportRows,firstVarianceDate,formatCashVariance,reviewCashVariance} from "../lib/our-shop/cash-variance-review";
import {countCashDenominations} from "../lib/our-shop/cash-denominations";
import {calculateCashReconciliation,findMatchingCashClosure,compareCashClosure,parseRupeesToPaise,cashReconciliationText,recordCashClosure,validateCashClosures} from "../lib/our-shop/cash-reconciliation";
import {recordBill} from "../lib/our-shop/billing";
import {createGstCreditNoteDraft,discardGstCreditNoteDraft,creditNoteDraftText,validateCreditNoteDrafts} from "../lib/our-shop/credit-notes";
async function main(){
 if(!globalThis.crypto)Object.defineProperty(globalThis,"crypto",{value:webcrypto});
 const accountA=accountShopStorage("pos-account-A"),accountB=accountShopStorage("pos-account-B");
 const business:Business={
  name:"தமிழ் பல்பொருள் கடை",
  products:[{id:"rice",name:"அரிசி",price:15000,cost:9000},{id:"oil",name:"எண்ணெய்",price:5000,cost:3000}],
  customers:[{id:"buyer",name:"வாடிக்கையாளர்",kind:"customer"},{id:"supplier",name:"வழங்குநர்",kind:"supplier"}],
  transactions:[]
 };
 const date="2026-12-14";
 const withRice=appendEntry(business,{id:"purchase-1",date,kind:"purchase",amount:36000,paid:36000,method:"cash",productId:"rice",quantity:4});
 const inventory=appendEntry(withRice,{id:"purchase-2",date,kind:"purchase",amount:30000,paid:30000,method:"cash",productId:"oil",quantity:10});
 const keys=await createShopKeys("secure-pos-test-password");
 const initial=await accountA.createShop(keys.envelope,keys.key,inventory);
 assert.equal(await accountB.readShop(),null);
 const ref="123e4567-e89b-42d3-a456-426614174000";
 const checkout:PosCheckout={reference:ref,date,method:"upi",paidPaise:20000,customerId:"buyer",cart:[{productId:"rice",quantity:2},{productId:"oil",quantity:1}]};
 const prepared=createPosCheckout(inventory,checkout);
 assert.equal(prepared.receipt.totalPaise,35000);
 assert.equal(prepared.receipt.paidPaise,20000);
 assert.equal(prepared.receipt.duePaise,15000);
 assert.equal(prepared.receipt.paymentVerification,"manual-unverified");
 assert.equal(prepared.receipt.lines.length,2);
 assert.equal(prepared.business.transactions.length,4);
 assert.equal(inventory.transactions.length,2,"Checkout generation does not mutate encrypted source");
 const amounts=prepared.business.transactions.slice(-2);
 assert.deepEqual(amounts.map(x=>x.paid),[20000,0]);
 assert.deepEqual(amounts.map(x=>x.id),[ref+":1",ref+":2"]);
 assert.equal(amounts[0].productId,"rice");
 assert.match(amounts[0].note??"",/not gateway-verified/);
 const totals=summarize(prepared.business);
 assert.equal(totals.stock.rice,2);
 assert.equal(totals.stock.oil,9);
 assert.equal(totals.dues.buyer,15000);
 assert.equal(totals.sales,35000);
 assert.equal(totals.cashbook.upi,20000);
 assert.equal(posReceiptText(prepared.receipt,"ta").includes("அரிசி"),true);
 assert.equal(posReceiptText(prepared.receipt,"en").includes("not a bank/UPI payment verification"),true);
 const committed=await accountA.saveShop(initial,keys.key,prepared.business);
 assert.deepEqual(await accountA.loadShop(committed,keys.key),prepared.business);
 assert.equal((await accountA.readShop())?.revision,2,"All cart lines saved under one atomic revision");
 await assert.rejects(accountA.saveShop(initial,keys.key,inventory),/another tab|changed/);
 await assert.rejects(accountB.loadShop(committed,keys.key));
 const archive=accountA.exportBackup(committed);
 const encryptedText=await archive.text();
 assert.equal(encryptedText.includes(business.name),false);
 assert.equal(encryptedText.includes("அரிசி"),false);
 await assert.rejects(accountB.inspectBackup(archive,"secure-pos-test-password"),/account/);
 const inspected=await accountA.inspectBackup(archive,"secure-pos-test-password");
 assert.deepEqual(inspected.value,prepared.business);
 const unchanged=JSON.stringify(prepared.business);
 const bad=(change:Partial<typeof checkout>)=>()=>createPosCheckout(prepared.business,{...checkout,reference:"123e4567-e89b-42d3-a456-426614174099",...change});
 assert.throws(bad({reference:ref}),/already recorded/);
 assert.throws(bad({paidPaise:35001}),/exceeds total/);
 assert.throws(bad({paidPaise:0,customerId:undefined}),/requires a customer/);
 assert.throws(bad({customerId:"supplier"}),/Invalid customer/);
 assert.throws(bad({customerId:"unknown"}),/Invalid customer/);
 assert.throws(bad({cart:[]}),/1–30 items/);
 assert.throws(bad({cart:[{productId:"rice",quantity:3}]}),/Insufficient stock/);
 assert.throws(bad({cart:[{productId:"rice",quantity:2},{productId:"rice",quantity:1}]}),/Duplicate/);
 assert.throws(bad({cart:[{productId:"fake",quantity:1}]}),/Unknown product/);
 assert.throws(bad({cart:[{productId:"oil",quantity:0}]}),/Invalid quantity/);
 assert.throws(bad({cart:[{productId:"oil",quantity:1.5}]}),/Invalid quantity/);
 assert.throws(bad({cart:[{productId:"oil",quantity:1001}]}),/Invalid quantity/);
 assert.throws(bad({reference:"not-a-reference"}),/reference/);
 assert.throws(bad({date:"2026-02-30"}),/date/);
 assert.throws(bad({method:"card" as "cash"}),/tender/);
 assert.equal(JSON.stringify(prepared.business),unchanged,"Failed cart validation cannot partially alter the ledger");
 const full=createPosCheckout(prepared.business,{reference:"123e4567-e89b-42d3-a456-426614174088",date,method:"cash",paidPaise:5000,cart:[{productId:"oil",quantity:1}]});
 assert.equal(full.receipt.duePaise,0);
 assert.equal(summarize(full.business).stock.oil,8);
 assert.equal(full.business.transactions.at(-1)?.partyId,undefined);

 // Fully paid, non-GST sale lines can be returned, partially or in full. Never mark
 // the operator-entered refund as proof that the UPI/bank provider settled.
 const originalSale=full.business.transactions.at(-1)!;
 assert.equal(returnableQuantity(full.business,originalSale.id),1);
 assert.equal(returnableQuantity(full.business,ref+":1"),0,"Partially paid credit is not returnable without a credit-note workflow");
 const refundReference="123e4567-e89b-42d3-a456-426614174091";
 const refund={reference:refundReference,date,sourceTransactionId:originalSale.id,quantity:1,method:"cash" as const,acknowledged:true};
 const returned=createPosReturn(full.business,refund);
 assert.equal(returned.receipt.amountPaise,5000);
 assert.equal(returned.receipt.verification,"manual-unverified");
 assert.equal(returned.business.transactions.length,6);
 assert.equal(returned.business.transactions.at(-1)?.kind,"return");
 assert.equal(returned.business.transactions.at(-1)?.returnOf,originalSale.id);
 assert.equal(summarize(returned.business).stock.oil,9);
 assert.equal(summarize(returned.business).sales,35000);
 assert.equal(summarize(returned.business).returns,5000);
 assert.equal(summarize(returned.business).cashbook.cash,-66000,"Refund cashbook includes stock purchase cash movements");
 assert.equal(summarize(returned.business).cashbook.upi,20000);
 assert.equal(summarize(returned.business).dues.buyer,15000);
 assert.equal(returnableQuantity(returned.business,originalSale.id),0);
 assert.match(posRefundReceiptText(returned.receipt,"ta"),/திருப்பிய தொகை/);
 assert.match(posRefundReceiptText(returned.receipt,"en"),/not proof of a bank or UPI refund/);
 assert.throws(()=>createPosReturn(returned.business,{...refund,reference:"123e4567-e89b-42d3-a456-426614174092"}),/Return exceeds remaining/);
 assert.throws(()=>createPosReturn(full.business,{...refund,quantity:2}),/Return exceeds remaining/);
 assert.throws(()=>createPosReturn(full.business,{...refund,quantity:0}),/Return exceeds remaining/);
 assert.throws(()=>createPosReturn(full.business,{...refund,acknowledged:false}),/acknowledgment/);
 assert.throws(()=>createPosReturn(full.business,{...refund,sourceTransactionId:"unknown"}),/Original sale/);
 assert.throws(()=>createPosReturn(full.business,{...refund,sourceTransactionId:ref+":1"}),/Return exceeds remaining/);
 assert.throws(()=>createPosReturn(full.business,{...refund,reference:"not-valid"}),/refund reference/);
 assert.throws(()=>createPosReturn(full.business,{...refund,method:"card" as "cash"}),/tender/);
 assert.throws(()=>createPosReturn(full.business,{...refund,date:"2026-12-13"}),/Return does not match original sale/);
 // Validate the complete journal through the same existing account-Shop recovery path.
 const savedFull=await accountA.saveShop(committed,keys.key,full.business);
 const savedReturn=await accountA.saveShop(savedFull,keys.key,returned.business);
 assert.equal(savedReturn.revision,savedFull.revision+1);
 assert.deepEqual(await accountA.loadShop(savedReturn,keys.key),JSON.parse(JSON.stringify(returned.business)),"Encrypted JSON restores omit undefined optional values");
 await assert.rejects(accountA.saveShop(savedFull,keys.key,full.business),/changed|another tab/);
 assert.equal(await accountB.readShop(),null);
 const returnsArchive=accountA.exportBackup(savedReturn);
 const returnsText=await returnsArchive.text();
 assert.equal(returnsText.includes("POS refund"),false);
 assert.equal(returnsText.includes(business.name),false);
 const restoredReturn=await accountA.inspectBackup(returnsArchive,"secure-pos-test-password");
 assert.deepEqual(restoredReturn.value,JSON.parse(JSON.stringify(returned.business)));
 // Detailed GST invoice lines support encrypted internal credit-note drafts only.
 const gstInvoice=recordBill(inventory,{
  id:"gst-bill-001",date,lines:[
   {productId:"rice",quantity:2,unitPrice:15000,rateBasisPoints:1800},
   {productId:"oil",quantity:1,unitPrice:5000,rateBasisPoints:1800}
  ],paid:41300,method:"upi",partyId:"buyer",interState:false,
  particulars:{number:"INV-001",sellerName:"தமிழ் கடை",sellerAddress:"Chennai, Tamil Nadu",sellerGstin:"33AAAAA0000A1Z5",buyerName:"Buyer",buyerAddress:"Chennai, Tamil Nadu",placeOfSupply:"33",reverseCharge:false,lines:[
   {description:"Rice",hsn:"100630",unit:"BAG"},{description:"Oil",hsn:"151190",unit:"BTL"}
  ]}
 });
 const gstLine=gstInvoice.transactions.find(x=>x.id==="gst-bill-001:0")!;
 const gstSecondLine=gstInvoice.transactions.find(x=>x.id==="gst-bill-001:1")!;
 assert.equal(gstLine.invoiceLineIndex,0);assert.equal(gstSecondLine.invoiceLineIndex,1);
 assert.equal(gstLine.invoice?.number,"INV-001");assert.equal(gstSecondLine.invoice?.number,"INV-001","Every line retains the original invoice reference");
 const beforeGstDraft=summarize(gstInvoice);
 const draft1=createGstCreditNoteDraft(gstInvoice,{id:"123e4567-e89b-42d3-a456-426614174101",number:"CN-001",date,sourceTransactionId:gstLine.id,quantity:1,reason:"Goods returned"});
 assert.equal(draft1.draft.status,"draft");assert.equal(draft1.draft.originalInvoiceNumber,"INV-001");
 assert.equal(draft1.draft.taxable,15000);assert.equal(draft1.draft.cgst,1350);assert.equal(draft1.draft.sgst,1350);assert.equal(draft1.draft.igst,0);assert.equal(draft1.draft.total,17700);
 assert.equal(draft1.business.transactions.length,gstInvoice.transactions.length,"Draft must not post an accounting entry");
 assert.deepEqual(summarize(draft1.business),beforeGstDraft,"Draft must not change sales, stock, dues or cashbook");
 const draft2=createGstCreditNoteDraft(draft1.business,{id:"123e4567-e89b-42d3-a456-426614174102",number:"CN-002",date,sourceTransactionId:gstLine.id,quantity:1,reason:"Second returned unit"});
 assert.equal(draft2.draft.taxable,15000);assert.equal(draft2.draft.cgst,1350);assert.equal(draft2.draft.sgst,1350);assert.equal(draft2.draft.total,17700);
 assert.equal(draft2.business.creditNoteDrafts?.length,2);
 assert.throws(()=>createGstCreditNoteDraft(draft2.business,{id:"123e4567-e89b-42d3-a456-426614174103",number:"CN-003",date,sourceTransactionId:gstLine.id,quantity:1,reason:"Excess return"}),/exceeds unreturned quantity/);
 assert.throws(()=>createGstCreditNoteDraft(draft2.business,{id:"123e4567-e89b-42d3-a456-426614174104",number:"CN-001",date,sourceTransactionId:gstSecondLine.id,quantity:1,reason:"Duplicate number"}),/Duplicate credit note number/);
 assert.throws(()=>createGstCreditNoteDraft(gstInvoice,{id:"123e4567-e89b-42d3-a456-426614174105",number:"CN-004",date,sourceTransactionId:originalSale.id,quantity:1,reason:"Non GST sale"}),/GST-invoiced sale line/);
 assert.throws(()=>createGstCreditNoteDraft(gstInvoice,{id:"123e4567-e89b-42d3-a456-426614174106",number:"CN-005",date:"2026-12-13",sourceTransactionId:gstLine.id,quantity:1,reason:"Before invoice"}),/precedes original invoice/);
 assert.match(creditNoteDraftText(draft1.draft,"en"),/DRAFT GST CREDIT NOTE — NOT ISSUED/);
 assert.match(creditNoteDraftText(draft1.draft,"en"),/not filed with GSTN/);
 assert.match(creditNoteDraftText(draft1.draft,"ta"),/வெளியிடப்படவில்லை/);
 assert.throws(()=>validateCreditNoteDrafts({...draft2.business,creditNoteDrafts:draft2.business.creditNoteDrafts?.map((d,i)=>i===0?{...d,taxable:d.taxable+1,total:d.total+1}:d)}),/draft tax calculation mismatch/);
 const discarded=discardGstCreditNoteDraft(draft2.business,draft1.draft.id);
 assert.equal(discarded.creditNoteDrafts?.length,1);
 const afterDiscard=createGstCreditNoteDraft(discarded,{id:"123e4567-e89b-42d3-a456-426614174107",number:"CN-003",date,sourceTransactionId:gstLine.id,quantity:1,reason:"Replacement draft"});
 assert.equal(afterDiscard.business.creditNoteDrafts?.length,2);
 assert.deepEqual(summarize(afterDiscard.business),beforeGstDraft,"Draft creation/discard never changes accounting or stock");
 const roundingBill=recordBill(inventory,{id:"gst-rounding-bill",date,lines:[{productId:"rice",quantity:3,unitPrice:1,rateBasisPoints:5000}],paid:5,method:"cash",partyId:"buyer",interState:false,particulars:{number:"INV-ROUND",sellerName:"Tamil Store",sellerAddress:"Chennai",sellerGstin:"33AAAAA0000A1Z5",buyerName:"Buyer",buyerAddress:"Chennai",placeOfSupply:"33",reverseCharge:false,lines:[{description:"Rice",hsn:"100630",unit:"BAG"}]}});
 const roundingSource=roundingBill.transactions.find(x=>x.id==="gst-rounding-bill:0")!;
 const roundingDraft1=createGstCreditNoteDraft(roundingBill,{id:"123e4567-e89b-42d3-a456-426614174108",number:"RN-001",date,sourceTransactionId:roundingSource.id,quantity:1,reason:"First returned"});
 const roundingDraft2=createGstCreditNoteDraft(roundingDraft1.business,{id:"123e4567-e89b-42d3-a456-426614174109",number:"RN-002",date,sourceTransactionId:roundingSource.id,quantity:1,reason:"Second returned"});
 const roundingDraft3=createGstCreditNoteDraft(roundingDraft2.business,{id:"123e4567-e89b-42d3-a456-426614174110",number:"RN-003",date,sourceTransactionId:roundingSource.id,quantity:1,reason:"Third returned"});
 assert.equal(roundingDraft2.draft.cgst,1);assert.equal(roundingDraft3.draft.cgst,0);
 const roundingAfterDiscard=discardGstCreditNoteDraft(roundingDraft3.business,roundingDraft1.draft.id);
 assert.doesNotThrow(()=>validateCreditNoteDrafts(roundingAfterDiscard),"Removing an earlier draft recalculates later draft tax rounding");
 assert.equal(roundingAfterDiscard.creditNoteDrafts?.[0].cgst,0);assert.equal(roundingAfterDiscard.creditNoteDrafts?.[1].cgst,1);

 const accountC=accountShopStorage("pos-credit-note-drafts");
 const keysC=await createShopKeys("secure-pos-test-password");
 const creditStored=await accountC.createShop(keysC.envelope,keysC.key,afterDiscard.business);
 assert.deepEqual(await accountC.loadShop(creditStored,keysC.key),afterDiscard.business,"Credit-note drafts persist inside the encrypted account Shop");
 const creditBackup=accountC.exportBackup(creditStored);
 assert.equal((await creditBackup.text()).includes("CN-003"),false,"Credit-note draft numbers remain encrypted at rest");
 const creditInspected=await accountC.inspectBackup(creditBackup,"secure-pos-test-password");
 assert.deepEqual(creditInspected.value,afterDiscard.business);

 const closeout=calculateCashReconciliation(returned.business,{date,openingPaise:100000,countedPaise:34000});
 assert.equal(closeout.cashMovementPaise,-66000);
 assert.equal(closeout.expectedPaise,34000);
 assert.equal(closeout.countedPaise,34000);
 assert.equal(closeout.variancePaise,0);
 assert.equal(closeout.cashTransactionCount,4);
 assert.equal(closeout.ledgerTransactionCount,6);
 assert.equal(closeout.tenders?.cash.inPaise! - closeout.tenders?.cash.outPaise!, -66000);
 assert.equal(closeout.tenders?.upi.inPaise! - closeout.tenders?.upi.outPaise!, summarize(returned.business,date,date).cashbook.upi);
 assert.equal(closeout.tenders?.bank.inPaise! - closeout.tenders?.bank.outPaise!, summarize(returned.business,date,date).cashbook.bank);
 const shortage=calculateCashReconciliation(returned.business,{date,openingPaise:100000,countedPaise:30000});
 assert.equal(shortage.variancePaise,-4000);
 const nextDay=calculateCashReconciliation(returned.business,{date:"2026-12-15",openingPaise:100000,countedPaise:100000});
 assert.equal(nextDay.cashMovementPaise,0);
 assert.equal(nextDay.expectedPaise,100000);
 assert.equal(nextDay.cashTransactionCount,0);
 assert.equal(parseRupeesToPaise("123.45"),12345);
 assert.equal(parseRupeesToPaise("7"),700);
 assert.throws(()=>parseRupeesToPaise("-1"),/Invalid/);
 assert.throws(()=>parseRupeesToPaise("1.001"),/Invalid/);
 assert.throws(()=>parseRupeesToPaise("1e3"),/Invalid/);
 assert.equal(parseRupeesToPaise("999999999999.99"),99999999999999);
 assert.throws(()=>calculateCashReconciliation(returned.business,{date:"2026-02-30",openingPaise:0,countedPaise:0}),/date/);
 assert.throws(()=>calculateCashReconciliation(returned.business,{date,openingPaise:-1,countedPaise:0}),/amount/);
 assert.equal(calculateCashReconciliation(returned.business,{date,openingPaise:Number.MAX_SAFE_INTEGER,countedPaise:0}).expectedPaise,Number.MAX_SAFE_INTEGER-66000);
 assert.throws(()=>calculateCashReconciliation(returned.business,{date,openingPaise:0,countedPaise:Number.MAX_SAFE_INTEGER}),/safe range/,"Variance must remain a safe integer even when expected cash is negative");
 assert.match(cashReconciliationText(closeout,"en"),/not bank-verified/);
 assert.match(cashReconciliationText(closeout,"ta"),new RegExp("வங்கி/UPI உறுதிப்படுத்தல் அல்ல"));
 const closeId="123e4567-e89b-42d3-a456-426614174120";
 const closedBusiness=recordCashClosure(returned.business,closeout,closeId,"2026-12-14T18:30:00.000Z");
 assert.equal(closedBusiness.cashClosures?.length,1);
 assert.equal(closedBusiness.transactions.length,returned.business.transactions.length,"Close history never posts a ledger entry");
 assert.deepEqual(validateCashClosures(closedBusiness),closedBusiness);
 assert.throws(()=>recordCashClosure(closedBusiness,closeout,closeId,"2026-12-14T18:31:00.000Z"),/Duplicate/);
 assert.throws(()=>validateCashClosures({...closedBusiness,cashClosures:closedBusiness.cashClosures?.map(row=>({...row,variancePaise:1}))}),/totals/);
 const row=closedBusiness.cashClosures![0];
 const edited={...closedBusiness,transactions:closedBusiness.transactions.map(e=>
  e.date===date&&e.method==="upi"&&e.paid>0?{...e,paid:e.paid-1}:e)};
 const drift=compareCashClosure(edited,row);
 assert.equal(drift.current.cashMovementPaise,row.cashMovementPaise);
 assert.equal(drift.changed,true,"Noncash movement can invalidate reviewed totals without changing cash");
 assert.throws(()=>recordCashClosure(edited,row,crypto.randomUUID(),"2026-12-14T18:31:00.000Z"),/totals changed/);
 const next=recordCashClosure(edited,drift.current,crypto.randomUUID(),"2026-12-14T18:31:00.000Z");
 assert.deepEqual(next.cashClosures?.[0],row,"A later review never rewrites the first close");
 const {tenders:_,...legacy}=row;
 assert.doesNotThrow(()=>validateCashClosures({...closedBusiness,cashClosures:[legacy]}));
 assert.equal(compareCashClosure(edited,legacy).legacy,true);
 assert.throws(()=>validateCashClosures({...closedBusiness,cashClosures:[{...row,tenders:{...row.tenders!,cash:{inPaise:1,outPaise:0}}}]}),/cash movement/);
 const shared=accountShopStorage("pos-shared-drawer");
 const base=await shared.createShop(keys.envelope,keys.key,returned.business);
 const closeOptions={storage:shared,key:keys.key,review:closeout,active:()=>true,
  validate:(value:unknown)=>validateCashClosures(value as Business),createdAt:"2026-12-14T18:31:00.000Z"};
 const otherDate=appendEntry(returned.business,{id:"next-day-remote-expense",date:"2026-12-15",kind:"expense",method:"cash",paid:50,amount:50});
 await shared.saveShop(base,keys.key,otherDate);
 const contenders=await Promise.all([crypto.randomUUID(),crypto.randomUUID()].map(id=>saveAccountCashClosure({...closeOptions,id})));
 assert.ok(contenders.every(result=>result.status==="saved"));
 const savedClosures=contenders.filter(result=>result.status==="saved");
 assert.equal(new Set(savedClosures.map(result=>result.id)).size,1);
 assert.equal(savedClosures.filter(result=>result.reused).length,1);
 const latest=(await shared.readShop())!;
 const merged=await shared.loadShop(latest,keys.key) as Business;
 assert.equal(latest.revision,3);
 assert.equal(merged.transactions.at(-1)?.id,"next-day-remote-expense");
 assert.equal(merged.cashClosures?.length,1);
 const adjustment=appendEntry(merged,{id:"same-day-expense",date,kind:"expense",method:"cash",paid:50,amount:50});
 const adjusted=await shared.saveShop(latest,keys.key,adjustment);
 const changedClose=await saveAccountCashClosure({...closeOptions,id:crypto.randomUUID()});
 assert.equal(changedClose.status,"changed");
 assert.equal((await shared.readShop())?.revision,adjusted.revision);
 await assert.rejects(saveAccountCashClosure({...closeOptions,id:crypto.randomUUID(),active:()=>false}),/locked/);
 const tally=countCashDenominations([{denominationPaise:50,quantity:2},{denominationPaise:10000,quantity:1}]);
 assert.deepEqual(tally,{countedPaise:10100,cashCount:[{denominationPaise:10000,quantity:1},{denominationPaise:50,quantity:2}]});
 assert.deepEqual(countCashDenominations([]),{cashCount:[],countedPaise:0});
 for(const invalid of [
  [{denominationPaise:50,quantity:1},{denominationPaise:50,quantity:1}],
  [{denominationPaise:300,quantity:1}],
  [{denominationPaise:50,quantity:0}],
  [{denominationPaise:50,quantity:0.5}],
  [{denominationPaise:50,quantity:1000000}]
 ])assert.throws(()=>countCashDenominations(invalid),/Invalid/);
 assert.throws(()=>calculateCashReconciliation(returned.business,{...closeout,...tally,countedPaise:1}),/does not match/);
 const talliedClose=calculateCashReconciliation(returned.business,{...closeout,...tally});
 const talliedBusiness=recordCashClosure(closedBusiness,talliedClose,crypto.randomUUID(),"2026-12-14T18:32:00.000Z");
 assert.deepEqual(talliedBusiness.cashClosures?.at(-1)?.cashCount,tally.cashCount);
 assert.equal(findMatchingCashClosure(talliedBusiness,{...talliedClose,cashCount:[...tally.cashCount].reverse()})?.id,talliedBusiness.cashClosures?.at(-1)?.id);
 assert.equal(findMatchingCashClosure(talliedBusiness,{...talliedClose,cashCount:[{denominationPaise:100,quantity:101}]}),undefined);
 assert.match(cashReconciliationText(talliedClose,"en"),/₹0\.50 × 2 = ₹1\.00/);
 assert.throws(()=>validateCashClosures({...talliedBusiness,cashClosures:[{...talliedBusiness.cashClosures!.at(-1)!,cashCount:[]}]}),/does not match/);
 const tallyStore=accountShopStorage("pos-tally-drawer");
 const storedTally=await tallyStore.createShop(keys.envelope,keys.key,talliedBusiness);
 assert.equal((await tallyStore.exportBackup(storedTally).text()).includes("denominationPaise"),false);
 assert.deepEqual(await tallyStore.loadShop(storedTally,keys.key),JSON.parse(JSON.stringify(talliedBusiness)));
 const countBusiness=recordInventoryCount(talliedBusiness,{id:crypto.randomUUID(),date,createdAt:"2026-12-14T18:33:00.000Z",lines:[{productId:"rice",countedQuantity:summarize(talliedBusiness).stock.rice??0}]});
 const countStore=accountShopStorage("pos-inventory-count"),storedCount=await countStore.createShop(keys.envelope,keys.key,countBusiness);
 assert.deepEqual(await countStore.loadShop(storedCount,keys.key),JSON.parse(JSON.stringify(countBusiness)),"Private stocktake persists inside encrypted Shop storage");
 assert.doesNotMatch(await countStore.exportBackup(storedCount).text(),/inventoryCounts|productName|Rice/,"Stocktake details remain encrypted in the backup");
 const varianceSeed=closedBusiness.cashClosures![0];
 const varianceRows=[
  {...varianceSeed,id:"123e4567-e89b-42d3-a456-426614174101",date:"2026-12-12",countedPaise:34030,variancePaise:30},
  {...varianceSeed,id:"123e4567-e89b-42d3-a456-426614174102",date:"2026-12-13",countedPaise:34020,variancePaise:20},
  {...varianceSeed,id:"123e4567-e89b-42d3-a456-426614174103",date:"2026-12-14",countedPaise:34000,variancePaise:0},
  {...varianceSeed,id:"123e4567-e89b-42d3-a456-426614174104",date:"2026-12-12",createdAt:"2026-12-12T00:00:00.000Z",countedPaise:33950,variancePaise:-50},
  {...varianceSeed,id:"123e4567-e89b-42d3-a456-426614174105",date:"2026-12-16",countedPaise:34090,variancePaise:90}
 ];
 const varianceReview=reviewCashVariance(varianceRows,"2026-12-12","2026-12-15");
 assert.deepEqual(varianceReview.rows.map(row=>[row.close.date,row.close.variancePaise,row.closeCount]),[
  ["2026-12-14",0,1],["2026-12-13",20,1],["2026-12-12",-50,2]
 ]);
 assert.deepEqual([varianceReview.shortagePaise,varianceReview.overagePaise,varianceReview.netPaise],[50n,20n,-30n]);
 assert.deepEqual([varianceReview.shortageDays,varianceReview.overageDays,varianceReview.balancedDays,varianceReview.missingDays],[1,1,1,1]);
 assert.equal(formatCashVariance(varianceReview.netPaise),"-₹0.30");
 assert.equal(formatCashVariance(90071992547409923n),"₹90,07,19,92,54,74,099.23");
 assert.equal(firstVarianceDate("2026-01-02"),"2025-12-27");
 assert.equal(reviewCashVariance([],"2024-02-28","2024-03-01").missingDays,3);
 assert.throws(()=>reviewCashVariance(varianceRows,"2026-02-30","2026-12-16"),/Invalid business date/);
 assert.throws(()=>reviewCashVariance(varianceRows,"2026-12-16","2026-12-15"),/after end/);
 const varianceFollowUps=[
  {id:crypto.randomUUID(),closeId:varianceReview.rows[2].close.id,status:"investigate" as const,note:"Private first note",createdAt:"2026-12-15T00:00:00.000Z"},
  {id:crypto.randomUUID(),closeId:varianceReview.rows[2].close.id,status:"reviewed" as const,note:"Private latest note",createdAt:"2026-12-16T00:00:00.000Z"}
 ];
 const reportRows=cashVarianceReportRows(varianceReview.rows,varianceFollowUps);
 assert.deepEqual(reportRows.map(row=>row.followUpStatus),["balanced","unreviewed","reviewed"]);
 const varianceCsv=cashVarianceCsv(varianceReview.rows,varianceFollowUps);
 assert.match(varianceCsv,/business_date,expected_paise,counted_paise,variance_paise,saved_closes,follow_up_status/);
 assert.match(varianceCsv,/2026-12-12,34000,33950,-50,2,reviewed/);
 assert.doesNotMatch(varianceCsv,/Private first note|Private latest note|2026-12-16|cashCount|buyer/);
 const auditClose=talliedBusiness.cashClosures!.at(-1)!;
 const followUp={id:crypto.randomUUID(),closeId:auditClose.id,status:"investigate" as const,note:"Check late receipt",createdAt:"2026-12-14T18:37:00.000Z"};
 const direct=recordVarianceFollowUp(talliedBusiness,followUp);
 assert.strictEqual(direct.transactions,talliedBusiness.transactions);
 assert.strictEqual(direct.cashClosures,talliedBusiness.cashClosures);
 assert.strictEqual(recordVarianceFollowUp(direct,followUp),direct);
 assert.throws(()=>recordVarianceFollowUp(direct,{...followUp,note:"Edited"}),/already in use/);
 assert.throws(()=>recordVarianceFollowUp(direct,{...followUp,id:crypto.randomUUID(),closeId:closeId}),/reference/);
 assert.throws(()=>recordVarianceFollowUp(direct,{...followUp,id:crypto.randomUUID(),note:" "}),/small|length/);
 const update=(input:typeof followUp|{id:string;closeId:string;status:"reviewed";note:string;createdAt:string})=>saveAccountVarianceFollowUp({
  storage:tallyStore,key:keys.key,input,active:()=>true,validate:value=>validateVarianceFollowUps(value as Business)
 });
 const reviewed={...followUp,id:crypto.randomUUID(),status:"reviewed" as const,note:"Receipt checked"};
 await Promise.all([update(followUp),update(reviewed)]);
 const followUpSnapshot=(await tallyStore.readShop())!;
 await update(followUp);
 assert.equal((await tallyStore.readShop())?.revision,followUpSnapshot.revision);
 const audited=await tallyStore.loadShop(followUpSnapshot,keys.key) as Business;
 assert.deepEqual(new Set(audited.cashVarianceFollowUps?.map(item=>item.id)),new Set([followUp.id,reviewed.id]));
 assert.deepEqual(audited.cashClosures,talliedBusiness.cashClosures);
 assert.doesNotMatch(await tallyStore.exportBackup(followUpSnapshot).text(),/Check late receipt|Receipt checked/);
 const closeStored=await accountA.saveShop(savedReturn,keys.key,closedBusiness);
 assert.deepEqual(await accountA.loadShop(closeStored,keys.key),JSON.parse(JSON.stringify(closedBusiness)),"Close history persists inside encrypted account storage");
 const closeBackup=accountA.exportBackup(closeStored);
 assert.equal((await closeBackup.text()).includes(closeId),false,"Close IDs and history remain encrypted at rest");
 const closeInspected=await accountA.inspectBackup(closeBackup,"secure-pos-test-password");
 assert.deepEqual(closeInspected.value,JSON.parse(JSON.stringify(closedBusiness)),"Encrypted backup restores cash close history");
 console.log("Account-scoped encrypted POS, atomic checkout and refund/stock/credit lifecycle regressions passed");
}
main().catch(e=>{console.error(e);process.exitCode=1;});

const mappingBusiness:Business={name:"Mapping",products:[{id:"rice",name:"Rice",price:100,cost:80}],customers:[],transactions:[]};
const mappingItem="123e4567-e89b-42d3-a456-426614174000";
const mappingStock=appendEntry(mappingBusiness,{id:"mapping-purchase",date:"2026-12-15",kind:"purchase",amount:500,paid:500,method:"cash",productId:"rice",quantity:5});
const mappingSold=appendEntry(mappingStock,{id:"mapping-sale",date:"2026-12-15",kind:"sale",amount:200,paid:200,method:"cash",productId:"rice",quantity:2});
const linked=setStorefrontInventoryMapping(mappingSold,mappingItem,"rice");assert.equal(storefrontInventoryStatus(linked,mappingItem).available,3);assert.equal(mappingSold.transactions.length,2);assert.equal(storefrontInventoryStatus(setStorefrontInventoryMapping(linked,mappingItem,null),mappingItem).status,"unmapped");assert.throws(()=>setStorefrontInventoryMapping(mappingSold,mappingItem,"missing"),/not found/);assert.throws(()=>validateStorefrontInventoryMappings([{storefrontItemId:mappingItem,productId:"rice"},{storefrontItemId:mappingItem,productId:"rice"}]),/Duplicate/);assert.equal(storefrontInventoryStatus({...linked,products:[]},mappingItem).status,"missing-product");

const reconcileCatalogItem="123e4567-e89b-42d3-a456-426614174001";
const reconcileOrderId="123e4567-e89b-42d3-a456-426614174002";
const reconcileProductLine="123e4567-e89b-42d3-a456-426614174003";
const reconcileServiceLine="123e4567-e89b-42d3-a456-426614174004";
const reconcileBusiness=setStorefrontInventoryMapping(mappingSold,mappingItem,"rice");
const reconcileMapped=setStorefrontInventoryMapping(reconcileBusiness,reconcileCatalogItem,"rice");
const fulfilledOrder={id:reconcileOrderId,buyer_name:"Online Buyer",subtotal_paise:250,order_status:"fulfilled",payment_status:"unpaid",storefront_order_items:[
 {id:reconcileProductLine,catalog_item_id:mappingItem,item_name:"Rice",item_type:"product" as const,quantity:2,line_total_paise:200},
 {id:reconcileServiceLine,catalog_item_id:reconcileCatalogItem,item_name:"Delivery",item_type:"service" as const,quantity:1,line_total_paise:50}
]};
const reconciled=reconcileFulfilledStorefrontOrder(reconcileMapped,fulfilledOrder,"2026-12-15");
assert.equal(reconciled.alreadyRecorded,false);
assert.equal(reconciled.business.transactions.length,reconcileMapped.transactions.length+2);
assert.equal(summarize(reconciled.business).stock.rice,1,"Fulfilled order posts the mapped product quantity exactly once");
assert.equal(summarize(reconciled.business).dues["storefront-order-buyer:"+reconcileOrderId],250,"Unpaid order remains a buyer receivable");
assert.deepEqual(summarize(reconciled.business).cashbook,summarize(reconcileMapped).cashbook,"Unpaid online order adds no cash/UPI/bank receipt");
assert.match(reconciled.business.transactions.at(-1)?.note??"",/unpaid; payment not verified/);
const repeatedReconcile=reconcileFulfilledStorefrontOrder(reconciled.business,fulfilledOrder,"2026-12-15");
assert.equal(repeatedReconcile.alreadyRecorded,true,"Repeated reconciliation is idempotent");
assert.equal(repeatedReconcile.business.transactions.length,reconciled.business.transactions.length);
assert.throws(()=>reconcileFulfilledStorefrontOrder(reconciled.business,fulfilledOrder,"2026-12-16"),/conflicts with this storefront order/,"Retry with a different posting date must not silently reuse prior entries");
assert.throws(()=>reconcileFulfilledStorefrontOrder(reconcileMapped,{...fulfilledOrder,payment_status:"paid"},"2026-12-15"),/unpaid/);
assert.throws(()=>reconcileFulfilledStorefrontOrder(reconcileMapped,{...fulfilledOrder,order_status:"accepted"},"2026-12-15"),/fulfilled/);
assert.throws(()=>reconcileFulfilledStorefrontOrder(mappingStock,fulfilledOrder,"2026-12-15"),/not mapped/);
assert.throws(()=>reconcileFulfilledStorefrontOrder(reconciled.business,{...fulfilledOrder,subtotal_paise:251},"2026-12-15"),/subtotal/);
const partialReconcile={...reconciled.business,transactions:reconciled.business.transactions.slice(0,-1)};
assert.throws(()=>reconcileFulfilledStorefrontOrder(partialReconcile,fulfilledOrder,"2026-12-15"),/partially/);
console.log("Fulfilled storefront order reconciliation regressions passed");

const collidingReconcile={...reconciled.business,transactions:reconciled.business.transactions.map(entry=>entry.id==="storefront-order-item:"+reconcileProductLine?{...entry,amount:entry.amount+1}:entry)};
assert.throws(()=>reconcileFulfilledStorefrontOrder(collidingReconcile,fulfilledOrder,"2026-12-16"),/conflicts with this storefront order/);
assert.throws(()=>reconcileFulfilledStorefrontOrder(reconcileMapped,{...fulfilledOrder,storefront_order_items:[fulfilledOrder.storefront_order_items[0],{...fulfilledOrder.storefront_order_items[1],id:reconcileProductLine}]},"2026-12-15"),/Duplicate storefront order line ID/);
assert.throws(()=>reconcileFulfilledStorefrontOrder(reconcileMapped,fulfilledOrder,"2026-02-30"),/posting date/);
console.log("Storefront reconciliation ID collision and posting-date regressions passed");
const inventoryCountId="123e4567-e89b-42d3-a456-426614174006";
const stocktake=recordInventoryCount(reconcileMapped,{id:inventoryCountId,date:"2026-12-16",createdAt:"2026-12-16T12:00:00.000Z",lines:[{productId:"rice",countedQuantity:1}]});
assert.equal(stocktake.inventoryCounts?.[0].lines[0].expectedQuantity,3);
assert.equal(stocktake.inventoryCounts?.[0].lines[0].varianceQuantity,-2);
assert.strictEqual(stocktake.transactions,reconcileMapped.transactions,"Physical stock count does not post ledger entries");
assert.equal(inventoryCountChanges(stocktake,stocktake.inventoryCounts![0])[0].changed,false);
const laterStock=appendEntry(stocktake,{id:"stocktake-later-purchase",date:"2026-12-16",kind:"purchase",amount:100,paid:100,method:"cash",productId:"rice",quantity:1});
assert.equal(inventoryCountChanges(laterStock,stocktake.inventoryCounts![0])[0].changed,true,"Later ledger activity marks the saved expectation stale without rewriting it");
assert.throws(()=>recordInventoryCount(stocktake,{id:inventoryCountId,date:"2026-12-16",createdAt:"2026-12-16T12:00:00.000Z",lines:[{productId:"rice",countedQuantity:1}]}),/Duplicate or invalid/);
assert.throws(()=>validateInventoryCounts({...stocktake,inventoryCounts:stocktake.inventoryCounts?.map(row=>({...row,lines:row.lines.map(line=>({...line,varianceQuantity:0}))}))}),/Invalid inventory count line/);
const stocktakeFollowUp={id:"123e4567-e89b-42d3-a456-426614174007",countId:inventoryCountId,status:"investigate" as const,note:"Check shelf variance",createdAt:"2026-12-16T13:00:00.000Z"};
const stocktakeReviewed={...stocktakeFollowUp,id:"123e4567-e89b-42d3-a456-426614174008",status:"reviewed" as const,note:"Count checked",createdAt:"2026-12-16T14:00:00.000Z"};
const stocktakeReview=recordInventoryCountFollowUp(stocktake,stocktakeFollowUp);
assert.strictEqual(stocktakeReview.transactions,stocktake.transactions,"Inventory follow-up does not post ledger entries");
assert.strictEqual(recordInventoryCountFollowUp(stocktakeReview,stocktakeFollowUp),stocktakeReview,"Retrying an identical follow-up is idempotent");
assert.throws(()=>recordInventoryCountFollowUp(stocktakeReview,{...stocktakeFollowUp,note:"Edited"}),/already in use/);
const reviewedStocktake=recordInventoryCountFollowUp(stocktakeReview,stocktakeReviewed);
assert.equal(latestInventoryCountFollowUp(reviewedStocktake.inventoryCountFollowUps!,inventoryCountId)?.status,"reviewed");
assert.equal(latestInventoryCountFollowUp([stocktakeReviewed,stocktakeFollowUp],inventoryCountId)?.status,"reviewed","Latest status follows event time even if serialized rows are reordered");
assert.throws(()=>recordInventoryCountFollowUp(stocktake,{...stocktakeFollowUp,id:crypto.randomUUID(),countId:crypto.randomUUID()}),/reference/);
assert.throws(()=>recordInventoryCountFollowUp(stocktake,{...stocktakeFollowUp,id:crypto.randomUUID(),countId:"123e4567-e89b-42d3-a456-426614174103"}),/reference/);
const balancedStocktake=recordInventoryCount(reconcileMapped,{id:"123e4567-e89b-42d3-a456-426614174110",date:"2026-12-16",createdAt:"2026-12-16T15:00:00.000Z",lines:[{productId:"rice",countedQuantity:3}]});
assert.throws(()=>recordInventoryCountFollowUp(balancedStocktake,{...stocktakeFollowUp,id:crypto.randomUUID(),countId:balancedStocktake.inventoryCounts![0].id}),/reference/);
assert.deepEqual(validateInventoryCountFollowUps(reviewedStocktake),reviewedStocktake);
console.log("Private inventory stocktake snapshot, stale review and append-only ledger regressions passed");
