import {createHmac} from "node:crypto";
import {NextRequest} from "next/server";
import {buildOpenDataTarget,openDataGateway} from "@/lib/open-api";
import {isOpenMeteoNonCommercialUseConfirmed} from "@/lib/open-api-policy";
import {checkRateLimit} from "@/lib/rate-limit";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const json=(body:unknown,status:number,headers:Record<string,string>={})=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store",...headers}});

export async function GET(request:NextRequest){
  const target=buildOpenDataTarget(request.nextUrl.searchParams);
  if(!target)return json({error:"Unsupported open-data request."},400);
  if(target.provider==="open-meteo"&&!isOpenMeteoNonCommercialUseConfirmed())
    return json({error:"Open-Meteo service is unavailable until non-commercial use eligibility is confirmed."},503);
  if(!process.env.UPSTASH_REDIS_REST_URL||!process.env.UPSTASH_REDIS_REST_TOKEN)
    return json({error:"Open-data service is not configured."},503);
  const address=(request.headers.get("x-vercel-forwarded-for")??request.headers.get("x-real-ip")??"").split(",")[0].trim();
  if(!address)return json({error:"Open-data service is not configured."},503);
  const addressHash=createHmac("sha256",process.env.UPSTASH_REDIS_REST_TOKEN).update(address).digest("hex");
  const quota=await checkRateLimit(`open-data:${addressHash}`,60,{durable:true,fixedWindow:true});
  if(!quota.allowed)return quota.unavailable
    ?json({error:"Open-data service is not configured."},503)
    :json({error:"Open-data request limit reached. Try again later."},429,{"Retry-After":"86400"});
  const providerBudget=await checkRateLimit(`open-data-provider:${target.provider}`,target.provider==="open-meteo"?8000:50000,{durable:true,fixedWindow:true});
  if(!providerBudget.allowed)return providerBudget.unavailable
    ?json({error:"Open-data service is not configured."},503)
    :json({error:"The provider's daily request budget is temporarily exhausted."},429,{"Retry-After":"86400"});
  try{
    const result=await openDataGateway(target);
    return json(result.body,200,{
      "X-Data-Provider":target.provider,
      "X-Data-Retrieved-At":result.retrievedAt,
      "X-Data-Cache":result.cached?"HIT":"MISS",
    });
  }catch{
    return json({error:"The selected data provider is temporarily unavailable."},502);
  }
}
