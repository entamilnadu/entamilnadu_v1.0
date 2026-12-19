/** Open-Meteo's public endpoint is non-commercial; default to unavailable until an operator confirms eligibility. */
export function isOpenMeteoNonCommercialUseConfirmed(env:Record<string,string|undefined>=process.env):boolean{
 return env.OPEN_METEO_NON_COMMERCIAL_USE_CONFIRMED==="true";
}
