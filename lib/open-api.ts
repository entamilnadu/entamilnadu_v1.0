export type OpenDataTarget={
  provider:"open-meteo"|"frankfurter";
  resource:"geocode"|"forecast"|"air-quality"|"rates";
  url:URL;
  ttlMs:number;
};

const numberParam=(params:URLSearchParams,key:string,min:number,max:number)=>{
  const raw=params.get(key);
  if(raw===null||raw.trim()==="")return null;
  const value=Number(raw);
  return Number.isFinite(value)&&value>=min&&value<=max?value:null;
};
const only=(params:URLSearchParams,keys:string[])=>[...params.keys()].every(key=>keys.includes(key)&&params.getAll(key).length===1);
const currencyCodes=new Set(["INR","USD","EUR","GBP","JPY","AUD","CAD","SGD","CHF","CNY","NZD","HKD"]);
const isRecord=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==="object"&&!Array.isArray(value);
const isFiniteNumber=(value:unknown)=>typeof value==="number"&&Number.isFinite(value);
function isExpectedResponse(target:OpenDataTarget,body:unknown){
  if(!isRecord(body))return false;
  if(target.resource==="geocode")return Array.isArray(body.results)&&body.results.length<=10&&body.results.every(place=>isRecord(place)&&Number.isSafeInteger(place.id)&&typeof place.name==="string"&&typeof place.country==="string"&&isFiniteNumber(place.latitude)&&isFiniteNumber(place.longitude));
  if(target.resource==="forecast"){
    if(!isRecord(body.current)||!isRecord(body.daily))return false;
    const current=body.current,daily=body.daily;
    const days=Array.isArray(daily.time)?daily.time:null;
    return isFiniteNumber(current.temperature_2m)&&isFiniteNumber(current.relative_humidity_2m)&&isFiniteNumber(current.wind_speed_10m)&&typeof current.time==="string"
      &&days!==null&&days.length<=7&&days.every(day=>typeof day==="string")
      &&[daily.temperature_2m_min,daily.temperature_2m_max,daily.precipitation_probability_max].every(values=>Array.isArray(values)&&values.length===days.length&&values.every(value=>value===null||isFiniteNumber(value)));
  }
  if(target.resource==="air-quality")return isRecord(body.current)&&typeof body.current.time==="string"&&[body.current.us_aqi,body.current.pm2_5,body.current.pm10].every(value=>value===null||isFiniteNumber(value));
  const quote=target.url.searchParams.get("symbols")??"";
  return typeof body.date==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(body.date)&&body.base===target.url.searchParams.get("base")&&isRecord(body.rates)&&isFiniteNumber(body.rates[quote])&&Number(body.rates[quote])>0;
}

/** Construct provider URLs only from this finite operation catalogue. */
export function buildOpenDataTarget(params:URLSearchParams):OpenDataTarget|null{
  const provider=params.get("provider"),resource=params.get("resource");
  if(provider==="open-meteo"&&resource==="geocode"){
    if(!only(params,["provider","resource","name","language"]))return null;
    const name=params.get("name")?.trim()??"";
    const language=params.get("language")??"en";
    if(name.length<2||name.length>80||!/^[\p{L}\p{N} .,'’()-]+$/u.test(name)||!(["en","ta"].includes(language)))return null;
    const url=new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.search=new URLSearchParams({name,count:"10",countryCode:"IN",language}).toString();
    return {provider,resource,url,ttlMs:6*60*60*1000};
  }
  if(provider==="open-meteo"&&(resource==="forecast"||resource==="air-quality")){
    if(!only(params,["provider","resource","latitude","longitude"]))return null;
    const latitude=numberParam(params,"latitude",-90,90),longitude=numberParam(params,"longitude",-180,180);
    if(latitude===null||longitude===null)return null;
    const roundedLat=String(Math.round(latitude*1000)/1000),roundedLon=String(Math.round(longitude*1000)/1000);
    const url=new URL(resource==="forecast"?"https://api.open-meteo.com/v1/forecast":"https://air-quality-api.open-meteo.com/v1/air-quality");
    const query:Record<string,string>=resource==="forecast"
      ?{latitude:roundedLat,longitude:roundedLon,current:"temperature_2m,relative_humidity_2m,wind_speed_10m",daily:"temperature_2m_max,temperature_2m_min,precipitation_probability_max",timezone:"auto",forecast_days:"7"}
      :{latitude:roundedLat,longitude:roundedLon,current:"us_aqi,pm2_5,pm10",timezone:"auto"};
    url.search=new URLSearchParams(query).toString();
    return {provider,resource,url,ttlMs:resource==="forecast"?15*60*1000:60*60*1000};
  }
  if(provider==="frankfurter"&&resource==="rates"){
    if(!only(params,["provider","resource","base","quote"]))return null;
    const base=params.get("base")??"",quote=params.get("quote")??"";
    if(!currencyCodes.has(base)||!currencyCodes.has(quote)||base===quote)return null;
    const url=new URL("https://api.frankfurter.dev/v1/latest");
    url.search=new URLSearchParams({base,symbols:quote}).toString();
    return {provider,resource,url,ttlMs:60*60*1000};
  }
  return null;
}

type CacheEntry={expiresAt:number;body:unknown;retrievedAt:string};
export function createOpenDataGateway(fetcher:typeof fetch=fetch,clock:()=>number=Date.now){
  const cache=new Map<string,CacheEntry>();
  return async(target:OpenDataTarget)=>{
    const key=target.url.toString(),now=clock(),cached=cache.get(key);
    if(cached&&cached.expiresAt>now){cache.delete(key);cache.set(key,cached);return {body:cached.body,retrievedAt:cached.retrievedAt,cached:true};}
    if(cached)cache.delete(key);
    const response=await fetcher(target.url,{method:"GET",headers:{Accept:"application/json"},signal:AbortSignal.timeout(5000),cache:"no-store",redirect:"error"});
    const size=Number(response.headers.get("content-length")??0);
    if(!response.ok||size>256*1024||!response.headers.get("content-type")?.toLowerCase().includes("application/json")||!response.body)throw Error("provider_unavailable");
    const reader=response.body.getReader(),chunks:Uint8Array[]=[];
    let total=0;
    try{
      while(true){
        const {done,value}=await reader.read();
        if(done)break;
        total+=value.byteLength;
        if(total>256*1024){await reader.cancel();throw Error("provider_unavailable");}
        chunks.push(value);
      }
    }finally{reader.releaseLock();}
    const bytes=new Uint8Array(total);let offset=0;
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
    let body:unknown;
    try{body=JSON.parse(new TextDecoder().decode(bytes));}catch{throw Error("provider_invalid_response");}
    if(!isExpectedResponse(target,body))throw Error("provider_invalid_response");
    const retrievedAt=new Date(clock()).toISOString();
    cache.set(key,{body,expiresAt:clock()+target.ttlMs,retrievedAt});
    while(cache.size>200)cache.delete(cache.keys().next().value!);
    return {body,retrievedAt,cached:false};
  };
}

export const openDataGateway=createOpenDataGateway();
