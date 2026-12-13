import assert from "node:assert/strict";
import {tamilCalendar} from "../lib/tamil-calendar";
for(const date of ["2026-01-14","2026-04-14","2026-12-13","2024-02-29"]){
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
 for(const t of [r.transitions.tithi,r.transitions.karana,r.transitions.nakshatra,r.transitions.yoga])assert.ok(t&&Date.parse(t)>Date.parse(r.panchangam.at));
}
assert.throws(()=>tamilCalendar("2026-02-30",13,80));
assert.throws(()=>tamilCalendar("2026-01-01",NaN,80));
assert.throws(()=>tamilCalendar("2026-01-01",-13,80));
console.log("Tamil Calendar structural checks passed");
