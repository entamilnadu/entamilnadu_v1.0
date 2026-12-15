import {getFeatureFlags} from "@/lib/server-feature-flags";
import {checkRateLimit} from "@/lib/rate-limit";

/**
 * Canonical public MCP transport lives at /api/mcp.
 * Keep /mcp as a compatibility alias without a second registry, auth model,
 * protocol parser or execution path.
 */
export const runtime="nodejs";
export const dynamic="force-dynamic";

async function redirect(request:Request,status:307|308){
 const flags=await getFeatureFlags();
 const configured=!!process.env.UPSTASH_REDIS_REST_URL&&!!process.env.UPSTASH_REDIS_REST_TOKEN;
 if(!flags.instantApps||!flags.publicToolMcp||!configured){
  return new Response(null,{status:404,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 }
 const ip=request.headers.get("x-real-ip")??request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()??"anonymous";
 if(!(await checkRateLimit("public-mcp-alias:"+ip,20)).allowed){
  return new Response(null,{status:429,headers:{"Cache-Control":"no-store","Retry-After":"86400"}});
 }
 return Response.redirect(new URL("/api/mcp",request.url),status);
}

export async function GET(request:Request){return redirect(request,308);}
export async function POST(request:Request){return redirect(request,307);}
export async function OPTIONS(request:Request){return redirect(request,308);}
