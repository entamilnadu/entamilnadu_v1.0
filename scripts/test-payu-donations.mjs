import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {build} from "esbuild";

const fixtureModule=await build({
 stdin:{resolveDir:process.cwd(),contents:`
 export {GET as ready,POST as checkout} from "./app/api/donations/checkout/route";
 export {POST as callback} from "./app/api/donations/callback/route";
 export {flags} from "@/lib/server-feature-flags";
 export {payuConfig} from "./lib/donations/payu";
 `},
 plugins:[{name:"flags-fixture",setup(builder){
  builder.onResolve({filter:/^@\/lib\/server-feature-flags$/},()=>({namespace:"fixture",path:"flags"}));
  builder.onLoad({namespace:"fixture",filter:/.*/},()=>({
   contents:"export const flags={donations:false};export async function getFeatureFlags(){return flags;}"
  }));
 }}],
 platform:"node",bundle:true,write:false,format:"esm"
});
const {ready,checkout,callback,flags,payuConfig}=await import(
 "data:text/javascript;base64,"+Buffer.from(fixtureModule.outputFiles[0].contents).toString("base64")
);
const origin="https://donations.test",salt="fixture-salt-only",key="fixtureKey";
Object.assign(process.env,{PAYU_DONATIONS_MODE:"test",PAYU_DONATIONS_ORIGIN:origin,PAYU_MERCHANT_KEY:key,PAYU_MERCHANT_SALT:salt});
const value={amount:"100.50",name:"தமிழ்",email:"test@example.test",phone:"9999999999"};
const request=(body=value,sentOrigin=origin)=>new Request(origin+"/api/donations/checkout",{method:"POST",
 headers:{origin:sentOrigin,"content-type":"application/json"},body:JSON.stringify(body)});
const digest=value=>createHash("sha512").update(value).digest("hex");

assert.equal((await (await ready()).json()).enabled,false);
assert.equal((await checkout(request())).status,403);
flags.donations=true;
assert.deepEqual(await (await ready()).json(),{enabled:true,test:true});
assert.equal((await checkout(request(value,"https://elsewhere.test"))).status,403);
for(const invalid of ["1","0.99","1e2","100.001","10000.01","-100","USD 100"]){
 assert.equal((await checkout(request({...value,amount:invalid}))).status,400);
}
assert.equal((await checkout(request({...value,name:"bad|field"}))).status,400);
assert.equal((await checkout(request({...value,name:"x".repeat(2400)}))).status,400);
const response=await checkout(request());
assert.equal(response.status,200);
assert.match(response.headers.get("cache-control"),/no-store/);
const body=await response.text();
assert.doesNotMatch(body,/fixture-salt-only/);
const {action,fields}=JSON.parse(body);
const {txnid,amount,productinfo,firstname,email,udf1}=fields;
assert.equal(action,"https://test.payu.in/_payment");
assert.equal(fields.surl,origin+"/api/donations/callback");
assert.equal(amount,"100.50");
assert.equal(fields.hash,digest(key+"|"+txnid+"|"+amount+"|"+productinfo+"|"+firstname+"|"+email+"|"+udf1+"||||||||||"+salt));
assert.equal(payuConfig({...process.env,PAYU_DONATIONS_MODE:"live"}).action,"https://secure.payu.in/_payment");
assert.equal(payuConfig({...process.env,PAYU_DONATIONS_ORIGIN:"http://example.test"}),null);

const hash=(status,reverseAmount=amount,extra="")=>digest(
 extra+salt+"|"+status+"||||||||||"+udf1+"|"+email+"|"+firstname+"|"+productinfo+"|"+reverseAmount+"|"+txnid+"|"+key
);
const form=new URLSearchParams({...fields,status:"success",hash:hash("success")});
const notify=params=>callback(new Request(fields.surl,{method:"POST",body:params}));
let verifyCalls=0,amountFromPayu=amount,capture="captured",unavailable=false;
const originalFetch=globalThis.fetch;
globalThis.fetch=async(url,init)=>{
 verifyCalls++;
 assert.equal(url,"https://test.payu.in/merchant/postservice.php?form=2");
 assert.equal(init.body.get("hash"),digest(key+"|verify_payment|"+txnid+"|"+salt));
 if(unavailable)throw Error("Temporary provider failure");
 return Response.json({status:1,transaction_details:{
  [txnid]:{txnid,amt:amountFromPayu,transaction_amount:amountFromPayu,status:"success",
   unmappedstatus:capture,mihpayid:"fixture-provider-id",productinfo}
 }});
};
try{
 assert.equal((await notify(new URLSearchParams({...Object.fromEntries(form),amount:"100.00"}))).status,400);
 const duplicate=new URLSearchParams(form);
 duplicate.append("txnid",txnid);
 assert.equal((await notify(duplicate)).status,400);
 assert.equal(verifyCalls,0);
 const success=await notify(form);
 assert.match(await success.text(),/Test donation verified/);
 assert.equal(verifyCalls,1);
 const extra=new URLSearchParams(form);
 extra.set("additionalCharges","1.00");
 extra.set("hash",hash("success",amount,"1.00|"));
 assert.match(await (await notify(extra)).text(),/Test donation verified/);
 amountFromPayu="100.00";
 assert.match(await (await notify(form)).text(),/Payment is unconfirmed/);
 amountFromPayu=amount;capture="auth";
 assert.match(await (await notify(form)).text(),/Payment is unconfirmed/);
 unavailable=true;
 assert.match(await (await notify(form)).text(),/Payment is unconfirmed/);
 const failure=new URLSearchParams(form);
 failure.set("status","failure");failure.set("hash",hash("failure"));
 assert.match(await (await notify(failure)).text(),/Payment did not complete/);
 assert.equal(verifyCalls,5);
}finally{globalThis.fetch=originalFetch;}
console.log("PayU donations: gated checkout, signed callbacks, amount matching, provider verification and pending/failure handling passed");

const {chromium}=await import("playwright");
const browserBundle=await build({
 stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
  import {createRoot} from "react-dom/client";
  import PayuDonation from "./app/PayuDonation";
  createRoot(document.body).render(<PayuDonation language="en"/>);
 `},bundle:true,write:false,jsx:"automatic",define:{"process.env.NODE_ENV":'"production"'}
});
const browser=await chromium.launch({channel:"chrome"});
try{
 const page=await browser.newPage();
 let payment;
 await page.route("**/*",async route=>{
  const incoming=route.request();
  if(incoming.url()===origin+"/")return route.fulfill({contentType:"text/html",body:"<!doctype html><body></body>"});
  if(incoming.url()===origin+"/api/donations/checkout"){
   const result=incoming.method()==="GET"?await ready():
    await checkout(new Request(incoming.url(),{method:"POST",headers:incoming.headers(),body:incoming.postData()}));
   return route.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:await result.text()});
  }
  if(incoming.url()==="https://test.payu.in/_payment"){
   assert.equal(incoming.method(),"POST");
   payment=new URLSearchParams(incoming.postData());
   return route.fulfill({contentType:"text/html",body:"<!doctype html><body>Mock PayU checkout</body>"});
  }
  return route.abort();
 });
 await page.goto(origin+"/");
 await page.addScriptTag({content:browserBundle.outputFiles[0].text});
 await page.getByText("PayU test mode",{exact:true}).waitFor();
 await page.getByLabel("Amount (₹)",{exact:true}).fill("100.50");
 await page.getByLabel("Name",{exact:true}).fill(value.name);
 await page.getByLabel("Email",{exact:true}).fill(value.email);
 await page.getByLabel("Phone",{exact:true}).fill(value.phone);
 await page.getByRole("button",{name:"Continue to PayU",exact:true}).click();
 await page.getByText("Mock PayU checkout").waitFor();
 assert.equal(payment.get("amount"),"100.50");
 assert.equal(payment.get("firstname"),value.name);
 assert.equal(payment.get("key"),key);
 assert.match(payment.get("hash"),/^[0-9a-f]{128}$/);
 assert.equal(payment.has("salt"),false);
 console.log("Chrome donation form posted the signed INR fields to mocked PayU Hosted Checkout");
}finally{await browser.close();}
