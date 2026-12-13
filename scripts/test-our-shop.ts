import assert from "node:assert/strict";
import {appendEntry,summarize,type Business,type Entry} from "../lib/our-shop/business";
import {recordBill,paymentUri} from "../lib/our-shop/billing";
import {createShopKeys,unlockShop,encryptShopRecord,decryptShopRecord,changeShopPassword} from "../lib/our-shop/crypto";
import {calculateGst} from "../lib/our-shop/gst";
async function main(){
const intra=calculateGst([{quantity:2,unitPrice:5000,rateBasisPoints:1800}],false);assert.equal(intra.cgst,900);assert.equal(intra.sgst,900);assert.equal(intra.total,11800);const inter=calculateGst([{quantity:2,unitPrice:5000,rateBasisPoints:1800}],true);assert.equal(inter.igst,1800);assert.equal(inter.cgst,0);assert.equal(inter.total,11800);assert.throws(()=>calculateGst([{quantity:1,unitPrice:100,rateBasisPoints:-1}],false));
const b:Business={name:"Test",products:[{id:"p",name:"Rice",price:6500,cost:4000}],customers:[{id:"c",name:"Customer",kind:"customer"}],transactions:[]};
const purchase:Entry={id:"purchase",date:"2026-12-01",kind:"purchase",amount:40000,paid:40000,method:"cash",productId:"p",quantity:10};
const stocked=appendEntry(b,purchase);
const bill={id:"bill",date:"2026-12-02",lines:[{productId:"p",quantity:2,unitPrice:6500},{productId:"p",quantity:3,unitPrice:6500}],paid:20000,method:"upi" as const,partyId:"c"};
const sold=recordBill(stocked,bill),s=summarize(sold);
assert.equal(s.stock.p,5);assert.equal(s.sales,32500);assert.equal(s.receivable,12500);assert.equal(s.cashbook.upi,20000);assert.equal(s.cashbook.cash,-40000);
assert.throws(()=>recordBill(stocked,{...bill,lines:[...bill.lines,{productId:"p",quantity:6,unitPrice:6500}]}));assert.equal(stocked.transactions.length,1);
assert.throws(()=>recordBill(sold,bill));assert.throws(()=>appendEntry(sold,{id:"bad",date:"2026-12-02",kind:"receipt",amount:12501,paid:12501,method:"cash",partyId:"c"}));
const repaid=appendEntry(sold,{id:"receipt",date:"2026-12-03",kind:"receipt",amount:12500,paid:12500,method:"cash",partyId:"c"});assert.equal(summarize(repaid).receivable,0);
assert.equal(new URL(paymentUri("shop@bank","Shop",12500,"bill")).searchParams.get("am"),"125.00");
const password="test-password-123",keys=await createShopKeys(password),sealed=await encryptShopRecord(keys.key,"snapshot:1",sold);
const unlocked=await unlockShop(keys.envelope,password);assert.deepEqual(await decryptShopRecord(unlocked,"snapshot:1",sealed),sold);
await assert.rejects(()=>unlockShop(keys.envelope,"wrong-password"));await assert.rejects(()=>decryptShopRecord(unlocked,"snapshot:2",sealed));
const changed=await changeShopPassword(keys.envelope,keys.recoveryKey,"replacement-password",true);const recovered=await unlockShop(changed,"replacement-password");assert.deepEqual(await decryptShopRecord(recovered,"snapshot:1",sealed),sold);await assert.rejects(()=>unlockShop(changed,password));
console.log("Our Shop regression tests passed");
}
main().catch(e=>{console.error(e);process.exitCode=1;});
