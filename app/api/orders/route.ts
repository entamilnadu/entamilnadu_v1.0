import {NextResponse} from "next/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {checkRateLimit} from "@/lib/rate-limit";
import {readBoundedJson,noStore,uuidPattern} from "@/lib/storefront/http";
import {getFeatureFlags} from "@/lib/server-feature-flags";
export const runtime="nodejs";
export async function POST(request:Request){
 if(!(await getFeatureFlags()).one2Storefront)return NextResponse.json({error:"Storefront is unavailable."},{status:404,headers:noStore});
 if(!process.env.UPSTASH_REDIS_REST_URL||!process.env.UPSTASH_REDIS_REST_TOKEN)return NextResponse.json({error:"Public order intake is paused until durable rate limiting is configured."},{status:503,headers:noStore});
 const ip=request.headers.get("x-real-ip")||"anonymous";
 const quota=await checkRateLimit("storefront-order:"+ip,5,{durable:true});
 if(!quota.allowed)return NextResponse.json({error:"Too many order requests. Try again later."},{status:429,headers:noStore});
 const parsed=await readBoundedJson(request,12000);if(!parsed.ok)return parsed.response;const body=parsed.value;
 const slug=typeof body.slug==="string"?body.slug.trim().toLowerCase():"",name=typeof body.name==="string"?body.name.trim():"",contact=typeof body.contact==="string"?body.contact.trim():"";
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length<3||slug.length>48||name.length<2||name.length>100||contact.length<5||contact.length>160||/[\r\n]/.test(contact)||!Array.isArray(body.items)||body.items.length<1||body.items.length>20)return NextResponse.json({error:"Check the storefront, buyer and order details."},{status:400,headers:noStore});
 const items=body.items as unknown[];
 if(!items.every(x=>!!x&&typeof x==="object"&&!Array.isArray(x)&&typeof (x as Record<string,unknown>).itemId==="string"&&uuidPattern.test((x as Record<string,string>).itemId)&&Number.isInteger((x as Record<string,unknown>).quantity)&&Number((x as Record<string,unknown>).quantity)>=1&&Number((x as Record<string,unknown>).quantity)<=99))return NextResponse.json({error:"Select valid items and quantities."},{status:400,headers:noStore});
 if(new Set(items.map(x=>(x as Record<string,string>).itemId)).size!==items.length)return NextResponse.json({error:"Duplicate catalog items are not allowed."},{status:400,headers:noStore});
 const supabase=createAdminClient();if(!supabase)return NextResponse.json({error:"Order intake is not configured."},{status:503,headers:noStore});
 const {data,error}=await supabase.rpc("create_storefront_order",{p_slug:slug,p_buyer_name:name,p_buyer_contact:contact,p_items:items});
 if(error||!data?.[0])return NextResponse.json({error:"Could not place order. The seller catalogue may have changed."},{status:400,headers:noStore});
 const order=data[0] as {order_id:string;subtotal_paise:number;currency_code:string};
 return NextResponse.json({success:true,order:{id:order.order_id,subtotalPaise:Number(order.subtotal_paise),currencyCode:order.currency_code,orderStatus:"received",paymentStatus:"unpaid"},message:"Order request received. Payment has not been collected."},{status:201,headers:noStore});
}
