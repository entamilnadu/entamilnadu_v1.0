import {Observer,SearchLocalSolarEclipse,SearchLunarEclipse,Body,Equator,Horizon} from "astronomy-engine";
export function calendarEclipses(date:string,latitude:number,longitude:number){
 const calendarDate=new Date(date+"T00:00:00Z"),start=new Date(date+"T00:00:00+05:30");
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(calendarDate.getTime())||calendarDate.toISOString().slice(0,10)!==date||!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180)throw new Error("Invalid eclipse query");
 const solar=SearchLocalSolarEclipse(start,new Observer(latitude,longitude,0));
 const lunar=SearchLunarEclipse(start);
 const peak=lunar.peak.date.getTime();
 const observer=new Observer(latitude,longitude,0);
 const altitude=(ms:number)=>{const t=new Date(ms);const eq=Equator(Body.Moon,t,observer,true,true);return Horizon(t,observer,eq.ra,eq.dec,"normal").altitude;};
 const begin=peak-lunar.sd_penum*60000,end=peak+lunar.sd_penum*60000;
 const samples=Array.from({length:Math.ceil((end-begin)/300000)+1},(_,i)=>Math.min(end,begin+i*300000));
 const visible=samples.filter(t=>altitude(t)>0);
 const localVisibility={peakAltitude:altitude(peak),potentiallyVisible:visible.length>0,firstVisibleSample:visible.length?new Date(visible[0]).toISOString():null,lastVisibleSample:visible.length?new Date(visible[visible.length-1]).toISOString():null,method:"Five-minute samples of apparent lunar center altitude; terrain and weather excluded."};
 const phase=(minutes:number)=>minutes>0?{start:new Date(peak-minutes*60000).toISOString(),end:new Date(peak+minutes*60000).toISOString()}:null;
 return {solar:{kind:solar.kind,peak:solar.peak.time.date.toISOString(),start:solar.partial_begin.time.date.toISOString(),end:solar.partial_end.time.date.toISOString(),obscuration:solar.obscuration,peakAltitude:solar.peak.altitude},lunar:{kind:lunar.kind,peak:lunar.peak.date.toISOString(),penumbral:phase(lunar.sd_penum),partial:phase(lunar.sd_partial),total:phase(lunar.sd_total),localVisibility},method:"Next local solar eclipse and next global lunar eclipse after selected date. Lunar visibility estimated from sampled altitude."};
}
