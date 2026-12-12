// OpenWidgets Lahiri approximation, IAU 2006 precession.
const LAHIRI_J2000_DEGREES = 23.853222;
function normalizeDegrees(deg: number): number {
 const d=deg%360; return d<0?d+360:d;
}
function iau2006PrecessionArcsec(T:number):number {
 return 5028.796195*T+1.1054348*T*T+0.00079640*T**3-0.000023857*T**4-0.0000000383*T**5;
}
export function lahiriAyanamsaDegrees(date:Date):number {
 const jd=date.getTime()/86400000+2440587.5;
 return normalizeDegrees(LAHIRI_J2000_DEGREES+iau2006PrecessionArcsec((jd-2451545)/36525)/3600);
}
