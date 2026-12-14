import {NextResponse} from "next/server";
import {getFeatureFlags} from "@/lib/server-feature-flags";
import {createClient} from "@/lib/supabase/server";
import {resolveOrganizationContext} from "@/lib/auth/organization-context";
import {hasOrganizationPermission} from "@/lib/auth/roles";
import {readBoundedJson,noStore} from "@/lib/storefront/http";
export const runtime="nodejs";
export async function GET(request:Request){
 if(!(await getFeatureFlags()).one2Storefront)return NextResponse.json({error:"Storefront is unavailable."},{status:404});
 const supabase=await createClient();if(!supabase)return NextResponse.json({error:"Storefront service is not configured."},{status:503});
 const {data:{user},error:authError}=await supabase.auth.getUser();if(authError||!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const resolved=await resolveOrganizationContext(supabase,user.id,new URL(request.url).searchParams.get("organizationId"));if(!resolved.ok)return resolved.response;
 const {data,error}=await supabase.from("storefront_items").select("id,name,description,item_type,price_paise,currency_code,is_active,created_at").eq("organization_id",resolved.context.organizationId).order("created_at",{ascending:false}).limit(200);
 if(error)return NextResponse.json({error:"Could not load catalog."},{status:500});return NextResponse.json({items:data||[]},{headers:noStore});
}
export async function POST(request:Request){
 if(!(await getFeatureFlags()).one2Storefront)return NextResponse.json({error:"Storefront is unavailable."},{status:404});
 const supabase=await createClient();if(!supabase)return NextResponse.json({error:"Storefront service is not configured."},{status:503});
 const {data:{user},error:authError}=await supabase.auth.getUser();if(authError||!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const parsed=await readBoundedJson(request,8000);if(!parsed.ok)return parsed.response;const body=parsed.value;
 const resolved=await resolveOrganizationContext(supabase,user.id,typeof body.organizationId==="string"?body.organizationId:null);if(!resolved.ok)return resolved.response;
 if(!hasOrganizationPermission(resolved.context.role,"manage"))return NextResponse.json({error:"Manager permission required."},{status:403});
 const name=typeof body.name==="string"?body.name.trim():"",description=typeof body.description==="string"?body.description.trim():"",price=body.pricePaise,itemType=body.itemType==="service"?"service":"product";
 if(name.length<2||name.length>160||description.length>2000||!Number.isSafeInteger(price)||Number(price)<0||Number(price)>90000000000000)return NextResponse.json({error:"Provide a valid item name, description and paise price."},{status:400});
 const {data,error}=await supabase.from("storefront_items").insert({organization_id:resolved.context.organizationId,name,description,item_type:itemType,price_paise:Number(price),currency_code:"INR",is_active:body.isActive!==false}).select("id,name,description,item_type,price_paise,is_active").single();
 if(error)return NextResponse.json({error:"Could not create catalog item."},{status:400});return NextResponse.json({item:data},{status:201,headers:noStore});
}
export async function PATCH(request:Request){
 if(!(await getFeatureFlags()).one2Storefront)return NextResponse.json({error:"Storefront is unavailable."},{status:404,headers:noStore});
 const supabase=await createClient();if(!supabase)return NextResponse.json({error:"Storefront service is not configured."},{status:503,headers:noStore});
 const {data:{user},error:authError}=await supabase.auth.getUser();if(authError||!user)return NextResponse.json({error:"Sign in required."},{status:401,headers:noStore});
 const parsed=await readBoundedJson(request,8000);if(!parsed.ok)return parsed.response;const body=parsed.value;
 if(typeof body.id!=="string"||! /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.id))return NextResponse.json({error:"Provide a valid catalog item."},{status:400,headers:noStore});
 const resolved=await resolveOrganizationContext(supabase,user.id,typeof body.organizationId==="string"?body.organizationId:null);if(!resolved.ok)return resolved.response;
 if(!hasOrganizationPermission(resolved.context.role,"manage"))return NextResponse.json({error:"Manager permission required."},{status:403,headers:noStore});
 const update:Record<string,unknown>={updated_at:new Date().toISOString()};
 if(body.name!==undefined){if(typeof body.name!=="string"||body.name.trim().length<2||body.name.trim().length>160)return NextResponse.json({error:"Item name must be 2–160 characters."},{status:400,headers:noStore});update.name=body.name.trim();}
 if(body.description!==undefined){if(typeof body.description!=="string"||body.description.trim().length>2000)return NextResponse.json({error:"Description must be at most 2,000 characters."},{status:400,headers:noStore});update.description=body.description.trim();}
 if(body.pricePaise!==undefined){if(!Number.isSafeInteger(body.pricePaise)||Number(body.pricePaise)<0||Number(body.pricePaise)>90000000000000)return NextResponse.json({error:"Provide a valid paise price."},{status:400,headers:noStore});update.price_paise=Number(body.pricePaise);}
 if(body.isActive!==undefined){if(typeof body.isActive!=="boolean")return NextResponse.json({error:"Availability must be true or false."},{status:400,headers:noStore});update.is_active=body.isActive;}
 if(Object.keys(update).length===1)return NextResponse.json({error:"No catalog changes supplied."},{status:400,headers:noStore});
 const {data,error}=await supabase.from("storefront_items").update(update).eq("id",body.id).eq("organization_id",resolved.context.organizationId).select("id,name,description,item_type,price_paise,is_active").maybeSingle();
 if(error)return NextResponse.json({error:"Could not update catalog item."},{status:400,headers:noStore});
 if(!data)return NextResponse.json({error:"Catalog item not found in this organization."},{status:404,headers:noStore});
 return NextResponse.json({item:data},{headers:noStore});
}
