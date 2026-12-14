import {getFeatureFlags} from "@/lib/server-feature-flags";
import {checkRateLimit} from "@/lib/rate-limit";
import {handlePublicToolHttp} from "@/lib/public-tools/http";
export const runtime="nodejs";
export const dynamic="force-dynamic";
async function handle(request:Request){
 const flags=await getFeatureFlags();
 const configured=!!process.env.UPSTASH_REDIS_REST_URL&&!!process.env.UPSTASH_REDIS_REST_TOKEN;
 const enabled=flags.instantApps&&flags.publicToolApi&&configured;
 const ip=request.headers.get("x-real-ip")??request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()??"anonymous";
 return handlePublicToolHttp(request,"api",enabled,async()=>(await checkRateLimit("public-tools:"+ip,100)).allowed);
}
export const GET=handle;
export const POST=handle;
