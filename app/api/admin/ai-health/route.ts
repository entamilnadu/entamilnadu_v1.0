import {checkRateLimit} from "@/lib/rate-limit";
import {isValidPlatformAdminRequest} from "@/lib/admin-token";
import {getAIProviderHealth} from "@/lib/ai-engine/provider-health";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const headers={"Cache-Control":"private, no-store"};
 const secret=process.env.PLATFORM_ADMIN_TOKEN;
 if(!isValidPlatformAdminRequest(request,secret)){
  const ip=request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown";
  const quota=await checkRateLimit(`admin-ai-health-failed:${ip}`,20);
  return Response.json({error:quota.allowed?"Unauthorized":"Too many attempts"},{status:quota.allowed?401:429,headers});
 }
 return Response.json({providers:getAIProviderHealth(),scope:"This server instance only; counters reset when the process restarts."},{headers});
}
