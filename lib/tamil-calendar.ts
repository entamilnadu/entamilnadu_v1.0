import {Observer,SearchRiseSet,Illumination,Body,AstroTime,SunPosition,Ecliptic,GeoVector} from "astronomy-engine";
export function tamilCalendar(date:string,latitude:number,longitude:number){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(latitude)||!Number.isFinite(longitude)||latitude<6||latitude>38||longitude<68||longitude>98)throw Error("Invalid date or Indian location");
 const start=new Date(date+"T00:00:00+05:30");
 if(!Number.isFinite(start.getTime())||new Date(start.getTime()+19800000).toISOString().slice(0,10)!==date||date<"1900-01-01"||date>"2100-12-31")throw Error("Invalid date");
 const observer=new Observer(latitude,longitude,0);
 const event=(body:Body,direction:1|-1)=>{const t=SearchRiseSet(body,observer,direction,new AstroTime(start),1);return t&&t.date.getTime()<start.getTime()+86400000?t.date.toISOString():null;};
 const sunrise=event(Body.Sun,1),sunset=event(Body.Sun,-1);
 const day=new Date(date+"T00:00:00Z").getUTCDay();
 const segment=(n:number)=>{if(!sunrise||!sunset)return null;const a=Date.parse(sunrise),b=Date.parse(sunset);if(b<=a)return null;const step=(b-a)/8;return {start:new Date(a+(n-1)*step).toISOString(),end:new Date(a+n*step).toISOString()};};
 const at=new AstroTime(sunrise?new Date(sunrise):start);
 const norm=(x:number)=>((x%360)+360)%360;
 const sun=SunPosition(at).elon,moon=Ecliptic(GeoVector(Body.Moon,at,true)).elon;
 const elongation=norm(moon-sun);
 const tithi=Math.floor(elongation/12)+1;
 const half=Math.floor(elongation/6);
 const karana=half===0?"Kimstughna":half===57?"Shakuni":half===58?"Chatushpada":half===59?"Naga":["Bava","Balava","Kaulava","Taitila","Gara","Vanija","Vishti"][(half-1)%7];
 // Approximate mean Lahiri ayanamsha, anchored at J2000; not an official ephemeris.
 const ayanamsha=(t:AstroTime)=>23.8530556+t.tt/365.25*50.29/3600;
 const siderealSun=(t:AstroTime)=>norm(SunPosition(t).elon-ayanamsha(t));
 const siderealMoon=norm(moon-ayanamsha(at));
 const nakshatra=Math.floor(siderealMoon/(360/27))+1;
 const yoga=Math.floor(norm(siderealSun(at)+siderealMoon)/(360/27))+1;
 const pada=Math.floor(siderealMoon/(360/108))%4+1;
 const solarMonth=Math.floor(siderealSun(at)/30)+1;
 // Count consecutive sunrise dates in the same sidereal solar sign.
 let solarDay=1;
 for(let offset=1;offset<=32;offset++){
 const previous=new Date(start.getTime()-offset*86400000);
 const rise=SearchRiseSet(Body.Sun,observer,1,new AstroTime(previous),1);
 if(!rise||Math.floor(siderealSun(rise)/30)+1!==solarMonth)break;
 solarDay++;
 }
 const transition=(angle:(t:AstroTime)=>number,width:number)=>{
 const initial=Math.floor(norm(angle(at))/width);
 let lo=at.date.getTime(),hi=lo;
 for(let i=1;i<=72;i++){hi=at.date.getTime()+i*3600000;if(Math.floor(norm(angle(new AstroTime(new Date(hi))))/width)!==initial){lo=hi-3600000;while(hi-lo>1000){const mid=Math.floor((lo+hi)/2);if(Math.floor(norm(angle(new AstroTime(new Date(mid))))/width)===initial)lo=mid;else hi=mid;}return new Date(hi).toISOString();}}
 return null;
 };
 const lunar=(t:AstroTime)=>Ecliptic(GeoVector(Body.Moon,t,true)).elon;
 const phase=(t:AstroTime)=>norm(lunar(t)-SunPosition(t).elon);
 const transitions={moonRasi:transition(t=>norm(lunar(t)-ayanamsha(t)),30),solarSign:transition(siderealSun,30),tithi:transition(phase,12),karana:transition(phase,6),nakshatra:transition(t=>norm(lunar(t)-ayanamsha(t)),360/27),yoga:transition(t=>norm(siderealSun(t)+lunar(t)-ayanamsha(t)),360/27)};
 // Locate adjacent new moons by unwrapping the phase crossing at 360 degrees.
 const newMoon=(direction:1|-1)=>{
 const origin=at.date.getTime();let prev=origin;
 for(let i=1;i<=35*4;i++){
 const cur=origin+direction*i*21600000;
 let lo=Math.min(prev,cur),hi=Math.max(prev,cur);
 if(phase(new AstroTime(new Date(lo)))>300&&phase(new AstroTime(new Date(hi)))<60){
 while(hi-lo>1000){const mid=Math.floor((lo+hi)/2);if(phase(new AstroTime(new Date(mid)))>180)lo=mid;else hi=mid;}
 return new AstroTime(new Date(hi));
 }prev=cur;
 }return null;
 };
 const previousNewMoon=newMoon(-1),nextNewMoon=newMoon(1);
 const startSign=previousNewMoon?Math.floor(siderealSun(previousNewMoon)/30):null;
 const endSign=nextNewMoon?Math.floor(siderealSun(nextNewMoon)/30):null;
 const lunarMonth={number:startSign===null?null:(startSign+1)%12+1,adhika:startSign===null||endSign===null?null:startSign===endSign,previousNewMoon:previousNewMoon?.date.toISOString()??null,nextNewMoon:nextNewMoon?.date.toISOString()??null,method:"Approximate amanta lunar month from new moon solar sign; not a verified festival date"};
 // Find the beginning of the sunrise nakshatra, including a previous civil date.
 const starAngle=(t:AstroTime)=>norm(lunar(t)-ayanamsha(t));
 const starIndex=(ms:number)=>Math.floor(starAngle(new AstroTime(new Date(ms)))/(360/27));
 const starOrigin=at.date.getTime();
 let starStart:string|null=null;
 for(let i=1;i<=72;i++){
 let lo=starOrigin-i*3600000,hi=lo+3600000;
 if(starIndex(lo)!==nakshatra-1){
 while(hi-lo>1000){const mid=Math.floor((lo+hi)/2);if(starIndex(mid)===nakshatra-1)hi=mid;else lo=mid;}
 starStart=new Date(hi).toISOString();break;
 }
 }
 const nakshatraWindow={start:starStart,end:transitions.nakshatra,durationMinutes:starStart&&transitions.nakshatra?(Date.parse(transitions.nakshatra)-Date.parse(starStart))/60000:null};
 // Traditional Tamil units, independent of auspicious timing classifications.
 const traditionalUnits={nazhigaiSeconds:1440,vinadiSeconds:24,dayNazhigai:60};
 const planetPositions=[Body.Mercury,Body.Venus,Body.Mars,Body.Jupiter,Body.Saturn].map(body=>{
 const longitude=norm(Ecliptic(GeoVector(body,at,true)).elon-ayanamsha(at));
 const later=new AstroTime(new Date(at.date.getTime()+86400000));
 const next=norm(Ecliptic(GeoVector(body,later,true)).elon-ayanamsha(later));
 return {body,longitude,rasi:Math.floor(longitude/30)+1,degree:longitude%30,retrograde:norm(next-longitude+180)-180<0};
 });
 // Mean ascending lunar node, polynomial in Julian centuries from J2000.
 const centuries=at.tt/36525;
 const rahuLongitude=norm(125.0445479-1934.1362891*centuries+0.0020754*centuries**2+centuries**3/467441-centuries**4/60616000-ayanamsha(at));
 const lunarNodes=[{body:"Rahu",longitude:rahuLongitude},{body:"Ketu",longitude:norm(rahuLongitude+180)}].map(p=>({...p,rasi:Math.floor(p.longitude/30)+1,degree:p.longitude%30,retrograde:true}));
 const planetaryPositions={at:at.date.toISOString(),positions:[{body:Body.Sun,longitude:siderealSun(at),rasi:solarMonth,degree:siderealSun(at)%30,retrograde:false},{body:Body.Moon,longitude:siderealMoon,rasi:Math.floor(siderealMoon/30)+1,degree:siderealMoon%30,retrograde:false},...planetPositions,...lunarNodes],method:"Approximate geocentric sidereal longitude at sunrise; retrograde estimated over next 24 hours; mean lunar nodes (not true nodes)"};
 const tamilYear=Number(date.slice(0,4))-(Number(date.slice(5,7))<4||(Number(date.slice(5,7))===4&&solarMonth===12)?1:0);
 const yearIndex=((tamilYear-1987)%60+60)%60;
 const season=Math.floor((solarMonth-1)/2)+1;
 const daylightMinutes=sunrise&&sunset?(Date.parse(sunset)-Date.parse(sunrise))/60000:null;
 const observances=[tithi===15?"Purnima":tithi===30?"Amavasya":null,tithi===11||tithi===26?"Ekadashi tithi":null,tithi===6||tithi===21?"Sashti tithi":null,nakshatra===3?"Krittika nakshatra":null].filter(Boolean);
 const solarCalendar={month:solarMonth,day:solarDay,yearIndex,season,method:"Approximate Lahiri, sunrise-based solar sign; Tamil regional month-boundary conventions not verified"};
 const panchangam={nakshatra,pada,yoga,ayanamsha:ayanamsha(at),at:at.date.toISOString(),tithi,fortnight:tithi<=15?"Shukla":"Krishna",karana,reference:sunrise?"sunrise":"midnight fallback",method:"Geocentric ecliptic Sun–Moon elongation; snapshot, not transition times"};
 const nextRise=SearchRiseSet(Body.Sun,observer,1,new AstroTime(new Date(start.getTime()+86400000)),1);
 const interval=(a:number,b:number)=>({start:new Date(a).toISOString(),end:new Date(b).toISOString()});
 const horas:{planet:string;start:string;end:string}[]=[];
 const planets=["Saturn","Jupiter","Mars","Sun","Venus","Mercury","Moon"];
 const firstPlanet=[3,6,2,5,1,4,0][day];
 if(sunrise&&sunset&&nextRise){
 const a=Date.parse(sunrise),b=Date.parse(sunset),c=nextRise.date.getTime();
 if(a<b&&b<c)for(let i=0;i<24;i++){const base=i<12?a:b,step=i<12?(b-a)/12:(c-b)/12,j=i%12;horas.push({planet:planets[(firstPlanet+i)%7],...interval(base+j*step,base+(j+1)*step)});}
 }
 const abhijit=sunrise&&sunset?(()=>{const a=Date.parse(sunrise),b=Date.parse(sunset),step=(b-a)/15;return interval(a+7*step,a+8*step);})():null;
 const brahma=sunrise?interval(Date.parse(sunrise)-96*60000,Date.parse(sunrise)-48*60000):null;
 // Expose the time divisions independently of regional Gowri label tables.
 const gowriSlots:{period:"day"|"night";index:number;start:string;end:string}[]=[];
 if(sunrise&&sunset&&nextRise){
 const a=Date.parse(sunrise),b=Date.parse(sunset),c=nextRise.date.getTime();
 if(a<b&&b<c)for(const [period,from,to] of [["day",a,b],["night",b,c]] as const){
 for(let i=0;i<8;i++)gowriSlots.push({period,index:i+1,...interval(from+i*(to-from)/8,from+(i+1)*(to-from)/8)});
 }
 }
 // Candidate weekday convention; independent source verification pending.
 // Saturday final night slot differs in some almanacs (Rogam versus Soram).
 const names=["Uthi","Amirtham","Rogam","Laabam","Dhanam","Sugam","Soram","Visham"];
 const dayOrder=[[0,1,2,3,4,5,6,7],[1,7,2,3,4,5,6,0],[2,3,4,5,6,0,7,1],[3,4,5,6,7,0,1,2],[4,5,6,0,1,7,2,3],[5,6,0,7,1,2,3,4],[6,0,7,1,2,3,4,5]];
 const nightOrder=[[4,5,6,7,0,1,2,3],[5,6,0,1,7,2,3,4],[6,0,7,1,2,3,4,5],[0,1,2,3,4,5,6,7],[1,7,2,3,4,5,6,0],[2,3,4,5,6,0,7,1],[3,4,5,6,0,7,1,2]];
 const labeledGowri=gowriSlots.map(slot=>{const code=(slot.period==="day"?dayOrder:nightOrder)[day][slot.index-1];return {...slot,label:names[code],favorable:[0,1,3,4,5].includes(code)};});
 const durmuhurtham:{start:string;end:string;period:"day"|"night"}[]=[];
 if(sunrise&&sunset){const a=Date.parse(sunrise),b=Date.parse(sunset);const add=(from:number,to:number,index:number,period:"day"|"night")=>{if(to>from){const step=(to-from)/15;durmuhurtham.push({...interval(from+(index-1)*step,from+index*step),period});}};for(const index of [[14],[9,12],[4],[8],[6,12],[4,9],[1,2]][day])add(a,b,index,"day");if(day===2&&nextRise)add(b,nextRise.date.getTime(),7,"night");}
 const traditionalTimings={durmuhurtham,durmuhurthamSource:"https://panchangtime.com/about/dur-muhurtam",gowriSlots:labeledGowri,gowriLabelsVerified:false,gowriConvention:"Provisional weekday table; independent verification pending",gowriSources:["https://astrotamil.co.in/en/gowri-panchangam","https://www.epanchang.com/gowri-panchangam"],gowriNallaNeram:labeledGowri.filter(x=>x.favorable),nallaNeram:null,horas,abhijit,brahma,method:"Unequal planetary hours; Abhijit is eighth daylight fifteenth; Brahma uses fixed 96–48 minutes before sunrise. Traditions vary; not verified auspicious recommendations."};
 // One published Tamil almanac convention, not the separate 27 nitya yogas.
 const amirtha=[[12,13,19,21,22,26,27],[4,5,7,15,22],[4,12,19,26],[3,11,12,20,21,25],[1,7,8,10,15],[1,13,19,27],[3,4,10,15,24]];
 const marana=[[10,16,17,18,23],[3,10,16,21,25],[6,16,24,25],[1,13,19,23,27],[3,4,5,6,12,24],[4,8,9,10,18,22],[9,12,13,14,25,27]];
 const classify=(star:number)=>amirtha[day].includes(star)?"Amirtha":marana[day].includes(star)?"Marana":"Siddha";
 const amirthadiYoga={name:classify(nakshatra),until:transitions.nakshatra,next:classify(nakshatra%27+1),source:"https://navapanchangam.com/learn/muhurtha_rules/amrita-siddha-marana-yogas",method:"Weekday and sunrise nakshatra; next classification assumes same weekday; regional tables differ"};
 const moonRasi=Math.floor(siderealMoon/30)+1;
 const chandrashtamamRasi=(moonRasi+4)%12+1;
 const directionalTradition={direction:["West","East","North","North","South","West","East"][day],pariharam:["Jaggery","Curd","Milk","Milk","Oil","Jaggery","Curd"][day],verified:false};
 const lunarTradition={moonRasi,chandrashtamamRasi,method:"Eighth sign from natal Moon sign; approximate sidereal sunrise snapshot, not a personalized prediction"};
 // Solar-date candidates use the provisional Tamil month boundary convention.
 const solarObservances=[solarMonth===1&&solarDay===1?"Tamil New Year":null,solarMonth===4&&solarDay===18?"Aadi Perukku":null,solarMonth===10&&solarDay===1?"Thai Pongal":null,solarMonth===10&&solarDay===2?"Mattu Pongal":null,solarMonth===10&&solarDay===3?"Kaanum Pongal":null].filter((v):v is string=>v!==null);
 const tithiAt=(t:Date)=>Math.floor(phase(new AstroTime(t))/12)+1;
 const eveningTithi=sunset?tithiAt(new Date(sunset)):null;
 const lunarCandidates=[
 solarMonth===10&&nakshatra===8?"Thaipusam":null,
 solarMonth===8&&nakshatra===3?"Karthigai Deepam":null,
 solarMonth===12&&nakshatra===12?"Panguni Uthiram":null,
 solarMonth===2&&nakshatra===16?"Vaikasi Visakam":null
 ].filter((v):v is string=>v!==null);
 // Amanta month numbering: Chaitra=1, Bhadrapada=6, Ashvina=7, Magha=11.
 // These are sunrise matches only; actual observance windows require separate rules.
 const festivalTithiCandidates=lunarMonth.adhika===false?[
 lunarMonth.number===7&&tithi===29?"Deepavali":null,
 lunarMonth.number===7&&tithi>=1&&tithi<=9?"Navaratri day "+tithi:null,
 lunarMonth.number===7&&tithi===10?"Vijayadashami":null,
 lunarMonth.number===6&&tithi===4?"Vinayagar Chaturthi":null,
 lunarMonth.number===11&&tithi===29?"Maha Shivaratri":null,
 lunarMonth.number===8&&tithi===6?"Kanda Sashti":null
 ].filter((v):v is string=>v!==null):[];
 const observanceCandidates={festivalTithiCandidates,lunar:lunarCandidates,solar:solarObservances,pradosham:eveningTithi===13||eveningTithi===28,eveningTithi,method:"Provisional solar dates, sunrise Nakshatra matches and sunset Trayodashi indicator; not verified festival or fasting dates"};
 return {planetaryPositions,traditionalUnits,nakshatraWindow,amirthadiYoga,lunarMonth,observanceCandidates,directionalTradition,lunarTradition,traditionalTimings,transitions,observances,daylightMinutes,solarCalendar,panchangam,date,timezone:"Asia/Kolkata",latitude,longitude,sunrise,sunset,moonrise:event(Body.Moon,1),moonset:event(Body.Moon,-1),moonIllumination:Illumination(Body.Moon,new AstroTime(start)).phase_fraction,rahu:segment([8,2,7,5,6,4,3][day]),yamagandam:segment([5,4,3,2,1,7,6][day]),gulikai:segment([7,6,5,4,3,2,1][day]),convention:"Traditional eight equal daylight segments; astronomical events in UTC, display in IST"};
}
