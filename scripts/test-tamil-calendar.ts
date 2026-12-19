import assert from "node:assert/strict";
import {tamilCalendar} from "../lib/tamil-calendar";
import {calendarEclipses} from "../lib/calendar-eclipses";
import {tamilPublicHolidays2026,tamilPublicHolidaysForDate,tamilPublicHolidaySource} from "../lib/tamil-public-holidays";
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
for(const [date,latitude,longitude] of [["2026-01-01",13.0827,80.2707],["2026-08-12",13.0827,80.2707]] as const){
 const eclipse=calendarEclipses(date,latitude,longitude);
 const start=Date.parse(date+"T00:00:00+05:30");
 assert.ok(Date.parse(eclipse.solar.peak)>=start,"solar result must follow query date");
 assert.ok(Date.parse(eclipse.solar.start)<=Date.parse(eclipse.solar.peak));
 assert.ok(Date.parse(eclipse.solar.end)>=Date.parse(eclipse.solar.peak));
 assert.ok(eclipse.solar.obscuration>=0&&eclipse.solar.obscuration<=1);
 assert.ok(eclipse.solar.peakAltitude>=-90&&eclipse.solar.peakAltitude<=90);
 assert.ok(Date.parse(eclipse.lunar.peak)>=start,"lunar result must follow query date");
 assert.ok(eclipse.lunar.localVisibility.peakAltitude>=-90&&eclipse.lunar.localVisibility.peakAltitude<=90);
 assert.equal(eclipse.lunar.localVisibility.method,"Five-minute samples of apparent lunar center altitude; terrain and weather excluded.");
 const visibility=eclipse.lunar.localVisibility;
 assert.equal(visibility.potentiallyVisible,visibility.firstVisibleSample!==null&&visibility.lastVisibleSample!==null);
 if(visibility.firstVisibleSample&&visibility.lastVisibleSample){assert.ok(Date.parse(visibility.firstVisibleSample)<=Date.parse(visibility.lastVisibleSample));assert.ok(Date.parse(visibility.firstVisibleSample)>=Date.parse(eclipse.lunar.penumbral?.start??eclipse.lunar.peak));assert.ok(Date.parse(visibility.lastVisibleSample)<=Date.parse(eclipse.lunar.penumbral?.end??eclipse.lunar.peak));}
 assert.match(eclipse.method,/Next local solar eclipse and next global lunar eclipse/);
 for(const phase of [eclipse.lunar.penumbral,eclipse.lunar.partial,eclipse.lunar.total]) if(phase){assert.ok(Date.parse(phase.start)<Date.parse(eclipse.lunar.peak));assert.ok(Date.parse(phase.end)>Date.parse(eclipse.lunar.peak));}
}
// NASA's 2026 catalog lists UT eclipse peaks and phase boundaries to the nearest
// minute. Compare the engine output within that published rounding precision.
const nasaLunar2026=[
 {query:"2026-03-01",kind:"total",peak:"2026-03-03T11:34:00Z",penumbral:["2026-03-03T08:44:00Z","2026-03-03T14:23:00Z"],partial:["2026-03-03T09:50:00Z","2026-03-03T13:17:00Z"],total:["2026-03-03T11:04:00Z","2026-03-03T12:03:00Z"]},
 {query:"2026-08-27",kind:"partial",peak:"2026-08-28T04:13:00Z",penumbral:["2026-08-28T01:24:00Z","2026-08-28T07:02:00Z"],partial:["2026-08-28T02:34:00Z","2026-08-28T05:52:00Z"],total:null}
] as const;
const withinPublishedMinute=(actual:string,expected:string,label:string)=>assert.ok(Math.abs(Date.parse(actual)-Date.parse(expected))<=60_000,`${label}: ${actual} differs from NASA's rounded ${expected}`);
for(const reference of nasaLunar2026){
 const eclipse=calendarEclipses(reference.query,13.0827,80.2707).lunar;
 assert.equal(eclipse.kind,reference.kind,`${reference.query} NASA lunar eclipse type`);
 withinPublishedMinute(eclipse.peak,reference.peak,`${reference.query} greatest eclipse`);
 for(const [phaseName,expected] of [["penumbral",reference.penumbral],["partial",reference.partial],["total",reference.total]] as const){
  const actual=eclipse[phaseName];
  if(expected===null){assert.equal(actual,null,`${reference.query} has no ${phaseName} phase`);continue;}
  assert.ok(actual,`${reference.query} ${phaseName} phase exists`);
  withinPublishedMinute(actual.start,expected[0],`${reference.query} ${phaseName} begins`);
  withinPublishedMinute(actual.end,expected[1],`${reference.query} ${phaseName} ends`);
 }
}
assert.throws(()=>calendarEclipses("not-a-date",13,80));
assert.throws(()=>calendarEclipses("2026-02-30",13,80));
assert.throws(()=>calendarEclipses("2026-1-01",13,80));
assert.throws(()=>calendarEclipses("2026-01-01",91,80));
assert.throws(()=>calendarEclipses("2026-01-01",13,181));
assert.equal(tamilPublicHolidays2026.length,24,"use the complete 2026 Gazette list");
assert.equal(new Set(tamilPublicHolidays2026.map(x=>x.date)).size,24,"Gazette holiday dates must be unique");
assert.equal(tamilPublicHolidays2026.filter(x=>x.banksOnly).length,1,"annual account closing is restricted to banks");
assert.equal(tamilPublicHolidays2026.find(x=>x.banksOnly)?.date,"2026-04-01");
assert.equal(tamilPublicHolidaysForDate("2026-04-14")[0]?.nameEn,"Tamil New Year's Day / Dr. B.R. Ambedkar's Birthday");
assert.equal(tamilPublicHolidaysForDate("2026-11-08")[0]?.nameTa,"தீபாவளி");
assert.equal(tamilPublicHolidaysForDate("2025-11-08").length,0,"do not imply the 2026 notice covers other years");
assert.equal(tamilPublicHolidaySource,"https://stationeryprinting.tn.gov.in/extraordinary/2025/721_Ex_II_1_2025.pdf");
console.log("Tamil Calendar structural checks passed");
