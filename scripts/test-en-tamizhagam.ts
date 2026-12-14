import assert from "node:assert/strict";
import {districts,districtIds} from "../app/en-tamizhagam/districts";
import {isTamizhagamFeedStale} from "../app/en-tamizhagam/presentation";
import {parseTamizhagamFeed,readBoundedFeedJson} from "../app/en-tamizhagam/feed";
async function main(){
const now=Date.parse("2026-12-14T12:00:00+05:30");
assert.equal(districts.length,38);assert.equal(districtIds.size,38);
const base={version:1,updated_at:"2026-12-14T11:00:00+05:30",items:districts.map(([district])=>({
 id:"district-"+district,title_ta:"தமிழ் தலைப்பு",summary_ta:"சரிபார்க்கப்பட்ட தகவல்",category:"news",district,
 source_url:"https://www.tn.gov.in/notices/"+district,published_at:"2026-12-14T09:00:00+05:30",verified_at:"2026-12-14T10:00:00+05:30",expires_at:null
}))};
const full=parseTamizhagamFeed(base,now);
assert.equal(full.items.length,38);assert.equal(full.coverage?.covered,38);assert.equal(full.coverage?.missing.length,0);assert.equal(full.coverage?.sourceCount,1);assert.equal(full.rejectedCount,0);
const statewide={...base,items:[...base.items,{...base.items[0],id:"statewide-1",district:null}]};
const statewideFeed=parseTamizhagamFeed(statewide,now);
assert.equal(statewideFeed.coverage?.statewide,1);assert.equal(statewideFeed.coverage?.covered,38);
const duplicates={...base,items:[...base.items,{...base.items[0],title_ta:"Duplicate"}]};
assert.equal(parseTamizhagamFeed(duplicates,now).items.length,38);assert.equal(parseTamizhagamFeed(duplicates,now).filteredCount,1);
const mixed={...base,items:[
 {...base.items[0],id:"expired",expires_at:"2026-12-13T00:00:00+05:30"},
 {...base.items[1],id:"future-published",published_at:"2026-12-14T13:00:00+05:30"},
 {...base.items[2],id:"future-verified",verified_at:"2026-12-14T13:00:00+05:30"},
 {...base.items[3],id:"verified-before-published",verified_at:"2026-12-14T08:00:00+05:30"}
]};
const filtered=parseTamizhagamFeed(mixed,now);assert.equal(filtered.items.length,0);assert.equal(filtered.filteredCount,4);
const invalidFirstDuplicate=parseTamizhagamFeed({...base,items:[
 {...base.items[0],id:"revised-notice",published_at:"2026-12-14T13:00:00+05:30"},
 {...base.items[0],id:"revised-notice",title_ta:"சரியான திருத்தப்பட்ட அறிவிப்பு"}
]},now);
assert.equal(invalidFirstDuplicate.items.length,1);
assert.equal(invalidFirstDuplicate.items[0].title_ta,"சரியான திருத்தப்பட்ட அறிவிப்பு");
assert.equal(invalidFirstDuplicate.filteredCount,1);
const partial=parseTamizhagamFeed({...base,items:[{...base.items[0],district:"unknown-district"},base.items[1]]},now);
assert.equal(partial.items.length,1);assert.equal(partial.rejectedCount,1);assert.equal(partial.coverage?.covered,1);
const invalidUrl=parseTamizhagamFeed({...base,items:[{...base.items[0],source_url:"http://www.tn.gov.in/notice"}]},now);
assert.equal(invalidUrl.items.length,0);assert.equal(invalidUrl.rejectedCount,1);
assert.throws(()=>parseTamizhagamFeed({...base,updated_at:"2026-12-14T13:00:00+05:30"},now),/future/);
assert.equal(isTamizhagamFeedStale("2026-12-13T00:01:00+05:30",now),false);
assert.equal(isTamizhagamFeedStale("2026-12-12T23:59:00+05:30",now),true);
assert.equal(isTamizhagamFeedStale(null,now),false);
const smallResponse=new Response(JSON.stringify(base),{headers:{"content-type":"application/json"}});
assert.deepEqual(await readBoundedFeedJson(smallResponse),base);
const largeStream=new ReadableStream<Uint8Array>({start(controller){controller.enqueue(new TextEncoder().encode("x".repeat(512001)));controller.close();}});
await assert.rejects(()=>readBoundedFeedJson(new Response(largeStream)),/Feed too large/);
console.log("En Tamizhagam feed bounds, 38-district coverage, source validation, expiry and freshness regressions passed");
}
void main().catch(error=>{console.error(error);process.exitCode=1;});
