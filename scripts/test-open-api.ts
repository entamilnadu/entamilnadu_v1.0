import assert from "node:assert/strict";
import {buildOpenDataTarget,createOpenDataGateway} from "../lib/open-api";
import {checkRateLimit} from "../lib/rate-limit";
import {isOpenMeteoNonCommercialUseConfirmed} from "../lib/open-api-policy";

async function main(){
assert.equal(isOpenMeteoNonCommercialUseConfirmed({}),false,"Open-Meteo must fail closed without a usage eligibility confirmation");
assert.equal(isOpenMeteoNonCommercialUseConfirmed({OPEN_METEO_NON_COMMERCIAL_USE_CONFIRMED:"false"}),false);
assert.equal(isOpenMeteoNonCommercialUseConfirmed({OPEN_METEO_NON_COMMERCIAL_USE_CONFIRMED:"true"}),true);
const make=(query:string)=>buildOpenDataTarget(new URLSearchParams(query));
const geocode=make("provider=open-meteo&resource=geocode&name=Chennai&language=ta");
assert.ok(geocode);
assert.equal(geocode.url.origin,"https://geocoding-api.open-meteo.com");
assert.equal(geocode.url.searchParams.get("name"),"Chennai");
assert.equal(geocode.url.searchParams.get("countryCode"),"IN");
assert.equal(geocode.url.searchParams.get("language"),"ta");
assert.equal(make("provider=open-meteo&resource=geocode&name=x"),null);
assert.equal(make("provider=open-meteo&resource=geocode&name=Chennai&url=https://attacker.example"),null);
assert.equal(make("provider=open-meteo&resource=forecast&latitude=91&longitude=0"),null);
assert.equal(make("provider=open-meteo&resource=forecast&latitude=13.0819&longitude=80.2718")?.url.searchParams.get("latitude"),"13.082");
assert.equal(make("provider=open-meteo&resource=forecast&latitude=13&longitude=80&url=https://attacker.example"),null);
assert.equal(make("provider=other&resource=forecast&latitude=13&longitude=80"),null);
const rate=make("provider=frankfurter&resource=rates&base=USD&quote=INR");
assert.ok(rate);
assert.equal(rate.url.origin,"https://api.frankfurter.dev");
assert.equal(rate.url.pathname,"/v1/latest");
assert.equal(make("provider=frankfurter&resource=rates&base=USD&quote=EUR&url=https://attacker.example"),null);
assert.equal(make("provider=frankfurter&resource=rates&base=usd&quote=EUR"),null);
assert.equal(make("provider=frankfurter&resource=rates&base=USD&quote=XYZ"),null);

let now=1_800_000_000_000,calls=0;
const gateway=createOpenDataGateway(async(input,init)=>{
  calls++;
  assert.equal(new URL(String(input)).origin,"https://geocoding-api.open-meteo.com");
  assert.equal(init?.redirect,"error");
  assert.ok(init?.signal);
  return new Response(JSON.stringify({results:[{id:1,name:"Chennai",country:"India",latitude:13.08,longitude:80.27}]}),{status:200,headers:{"Content-Type":"application/json","Content-Length":"100"}});
},()=>now);
const first=await gateway(geocode);
assert.equal(first.cached,false);
assert.deepEqual(first.body,{results:[{id:1,name:"Chennai",country:"India",latitude:13.08,longitude:80.27}]});
assert.equal((await gateway(geocode)).cached,true);
assert.equal(calls,1,"cache should coalesce repeated calls during its TTL");
now+=geocode.ttlMs+1;
assert.equal((await gateway(geocode)).cached,false);
assert.equal(calls,2,"expired responses must be refreshed");

const rejecting=createOpenDataGateway(async()=>new Response("{}",{status:503,headers:{"Content-Type":"application/json"}}));
await assert.rejects(()=>rejecting(geocode),/provider_unavailable/);
const oversized=createOpenDataGateway(async()=>new Response("{}",{status:200,headers:{"Content-Type":"application/json","Content-Length":"262145"}}));
await assert.rejects(()=>oversized(geocode),/provider_unavailable/);
const nonJson=createOpenDataGateway(async()=>new Response("<html/>",{status:200,headers:{"Content-Type":"text/html"}}));
await assert.rejects(()=>nonJson(geocode),/provider_unavailable/);
const invalid=createOpenDataGateway(async()=>new Response("[]",{status:200,headers:{"Content-Type":"application/json"}}));
await assert.rejects(()=>invalid(geocode),/provider_invalid_response/);
const timedOut=createOpenDataGateway(async(_input,init)=>await new Promise<Response>((_resolve,reject)=>{
  const signal=init?.signal;
  if(!signal)throw Error("expected bounded timeout");
  signal.addEventListener("abort",()=>reject(signal.reason),{once:true});
}));
await assert.rejects(()=>timedOut(geocode),error=>error instanceof Error&&error.name==="TimeoutError");

const oldUrl=process.env.UPSTASH_REDIS_REST_URL,oldToken=process.env.UPSTASH_REDIS_REST_TOKEN,oldFetch=globalThis.fetch;
process.env.UPSTASH_REDIS_REST_URL="https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN="test-secret";
let quotaCommands:unknown;
globalThis.fetch=(async(_input,init)=>{
  quotaCommands=JSON.parse(String(init?.body));
  return new Response(JSON.stringify([{result:1},{result:1}]),{headers:{"Content-Type":"application/json"}});
}) as typeof fetch;
const fixedQuota=await checkRateLimit("gateway-test",60,{durable:true,fixedWindow:true});
assert.equal(fixedQuota.allowed,true);
assert.deepEqual(quotaCommands,[["INCR","entamilnadu:rl:gateway-test"],["EXPIRE","entamilnadu:rl:gateway-test",86400,"NX"]]);
globalThis.fetch=(async()=>new Response("{}",{status:503})) as typeof fetch;
assert.equal((await checkRateLimit("gateway-test",60,{durable:true,fixedWindow:true})).unavailable,true,"Redis failure must fail closed as unavailable");
globalThis.fetch=oldFetch;
if(oldUrl===undefined)delete process.env.UPSTASH_REDIS_REST_URL;else process.env.UPSTASH_REDIS_REST_URL=oldUrl;
if(oldToken===undefined)delete process.env.UPSTASH_REDIS_REST_TOKEN;else process.env.UPSTASH_REDIS_REST_TOKEN=oldToken;

console.log("Open-data gateway tests passed: fixed provider allowlist, input bounds, Tamil search, cache expiry, enforced timeout, fixed-window durable quota and Redis fail-closed handling");
}
void main();
