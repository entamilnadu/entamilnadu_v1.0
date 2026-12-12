import { lahiriAyanamsaDegrees } from "./ayanamsa";
export const RASHIS = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"] as const;
export const NAKSHATRAS = [
"Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha",
"Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
"Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"] as const;
export type Rashi=(typeof RASHIS)[number];
export type Nakshatra=(typeof NAKSHATRAS)[number];
function normalizeDegrees(deg:number):number {const d=deg%360;return d<0?d+360:d;}
export function siderealLongitude(tropicalLongitudeDegrees:number,date:Date):number{return normalizeDegrees(tropicalLongitudeDegrees-lahiriAyanamsaDegrees(date));}
export interface RashiPosition {rashi:Rashi;rashiIndex:number;degreesInRashi:number;}
export function rashiOf(siderealLongitudeDegrees:number):RashiPosition {
 const lon=normalizeDegrees(siderealLongitudeDegrees),rashiIndex=Math.floor(lon/30);
 return {rashi:RASHIS[rashiIndex],rashiIndex,degreesInRashi:lon-rashiIndex*30};
}
export interface NakshatraPosition {nakshatra:Nakshatra;nakshatraIndex:number;pada:number;degreesInNakshatra:number;}
const NAKSHATRA_SPAN=360/27;
const PADA_SPAN=NAKSHATRA_SPAN/4;
export function nakshatraOf(siderealLongitudeDegrees:number):NakshatraPosition {
 const lon=normalizeDegrees(siderealLongitudeDegrees),nakshatraIndex=Math.floor(lon/NAKSHATRA_SPAN);
 const degreesInNakshatra=lon-nakshatraIndex*NAKSHATRA_SPAN;
 return {nakshatra:NAKSHATRAS[nakshatraIndex],nakshatraIndex,pada:Math.floor(degreesInNakshatra/PADA_SPAN)+1,degreesInNakshatra};
}
