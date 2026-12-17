import assert from "node:assert/strict";
import {tamilCalendar} from "../lib/tamil-calendar";
const dates=["2026-01-14","2026-04-14","2026-12-13","2024-02-29"];
for(const date of dates){
 const r=tamilCalendar(date,13.0827,80.2707);
 assert.equal(r.date,date);assert.ok(r.sunrise&&r.sunset);
 const a=Date.parse(r.sunrise),b=Date.parse(r.sunset);
 assert.ok(b>a);assert.ok(r.daylightMinutes!==null&&r.daylightMinutes>600&&r.daylightMinutes<850);
 for(const x of [r.rahu,r.yamagandam,r.gulikai]){assert.ok(x);assert.ok(Date.parse(x.start)>=a&&Date.parse(x.end)<=b);assert.ok(Math.abs(Date.parse(x.end)-Date.parse(x.start)-(b-a)/8)<2);}
 assert.ok(r.panchangam.tithi>=1&&r.panchangam.tithi<=30);
 assert.ok(r.panchangam.nakshatra>=1&&r.panchangam.nakshatra<=27);
 assert.ok(r.panchangam.yoga>=1&&r.panchangam.yoga<=27);
 assert.ok(r.nakshatraWindow.start&&r.nakshatraWindow.end);
 assert.ok(Date.parse(r.nakshatraWindow.start)<=Date.parse(r.panchangam.at));
 assert.ok(Date.parse(r.nakshatraWindow.end)>Date.parse(r.panchangam.at));
 assert.ok(r.nakshatraWindow.durationMinutes!==null&&r.nakshatraWindow.durationMinutes>900&&r.nakshatraWindow.durationMinutes<2100);
 assert.ok(r.lunarMonth.previousNewMoon&&r.lunarMonth.nextNewMoon);
 const prev=Date.parse(r.lunarMonth.previousNewMoon),next=Date.parse(r.lunarMonth.nextNewMoon);
 assert.ok(prev<=Date.parse(r.panchangam.at)&&next>Date.parse(r.panchangam.at));
 assert.ok((next-prev)/86400000>28&&(next-prev)/86400000<31);
 assert.ok(r.lunarMonth.number!==null&&r.lunarMonth.number>=1&&r.lunarMonth.number<=12);
 assert.ok(r.solarCalendar.yearIndex>=0&&r.solarCalendar.yearIndex<60);
 for(const key of ["tithi","karana","nakshatra","yoga"] as const){const t=r.transitions[key];assert.ok(t&&Date.parse(t)>Date.parse(r.panchangam.at),`${date} ${key} transition occurs after its sunrise snapshot`);}
 assert.ok(r.transitions.solarSign===null||Date.parse(r.transitions.solarSign)>Date.parse(r.panchangam.at));
 assert.ok(r.observanceCandidates&&typeof r.observanceCandidates.method==="string");
 assert.equal(r.observanceCandidates.solar.some((name:string)=>name==="Tamil New Year"),r.solarCalendar.month===1&&r.solarCalendar.day===1);
 assert.equal(r.traditionalTimings.gowriLabelsVerified,false,"unverified Gowri labels must stay marked provisional");
 for(const slot of r.traditionalTimings.gowriSlots){assert.ok(Date.parse(slot.end)>Date.parse(slot.start));assert.ok(["day","night"].includes(slot.period));}
 assert.equal(r.timezone,"Asia/Kolkata");
}
const chennai=tamilCalendar("2026-01-14",13.0827,80.2707),coimbatore=tamilCalendar("2026-01-14",11.0168,76.9558);
assert.notEqual(chennai.sunrise,coimbatore.sunrise,"astronomical event times must depend on the requested coordinates");
const utcStart=Date.parse("2026-01-14T00:00:00+05:30");
assert.ok(Date.parse(chennai.sunrise!)>=utcStart&&Date.parse(chennai.sunrise!)<utcStart+86400000);
assert.ok(Date.parse(chennai.sunset!)<utcStart+86400000);
assert.throws(()=>tamilCalendar("2026-01-01",13,98.01));
assert.throws(()=>tamilCalendar("1899-12-31",13,80));
assert.throws(()=>tamilCalendar("2101-01-01",13,80));
assert.throws(()=>tamilCalendar("2026-02-30",13,80));
assert.throws(()=>tamilCalendar("2026-01-01",NaN,80));
assert.throws(()=>tamilCalendar("2026-01-01",-13,80));
console.log("Tamil Calendar structural checks passed");
