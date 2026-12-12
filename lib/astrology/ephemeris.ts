import * as Astronomy from "astronomy-engine";
// OpenWidgets geocentric ephemeris wrapper; astronomy-engine is MIT licensed.
export type Graha="Sun"|"Moon"|"Mercury"|"Venus"|"Mars"|"Jupiter"|"Saturn"|"Uranus"|"Neptune"|"Rahu"|"Ketu";
const CLASSICAL_BODIES:Exclude<Graha,"Rahu"|"Ketu">[]=["Sun","Moon","Mercury","Venus","Mars","Jupiter","Saturn","Uranus","Neptune"];
function normalizeDegrees(deg:number):number{const d=deg%360;return d<0?d+360:d;}
export function tropicalLongitude(body:Exclude<Graha,"Rahu"|"Ketu">,date:Date):number{
 return normalizeDegrees(Astronomy.Ecliptic(Astronomy.GeoVector(body as Astronomy.Body,date,true)).elon);
}
export function meanLunarNodeLongitude(date:Date):number{
 const T=(date.getTime()/86400000+2440587.5-2451545)/36525;
 return normalizeDegrees(125.0445479-1934.1362891*T+0.0020754*T*T+T**3/467441-T**4/60616000);
}
export function allGrahaLongitudes(date:Date):Record<Graha,number>{
 const result={} as Record<Graha,number>;
 for(const body of CLASSICAL_BODIES)result[body]=tropicalLongitude(body,date);
 result.Rahu=meanLunarNodeLongitude(date);result.Ketu=normalizeDegrees(result.Rahu+180);return result;
}
export function gastDegrees(date:Date):number{return normalizeDegrees(Astronomy.SiderealTime(date)*15);}
export function trueObliquityDegrees(date:Date):number{return Astronomy.e_tilt(Astronomy.MakeTime(date)).tobl;}
