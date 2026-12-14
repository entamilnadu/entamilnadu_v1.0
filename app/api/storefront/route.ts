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
 const orgId=new URL(request.url).searchParams.get("organizationId");const resolved=await resolveOrganizationContext(supabase,user.id,orgId);if(!resolved.ok)return resolved.response;
 const {data,error}=await supabase.from("storefront_profiles").select("slug,display_name,description,city,public_contact,is_published").eq("organization_id",resolved.context.organizationId).maybeSingle();
 if(error)return NextResponse.json({error:"Could not load storefront."},{status:500});return NextResponse.json({storefront:data},{headers:noStore});
}
export async function POST(request:Request){
 if(!(await getFeatureFlags()).one2Storefront)return NextResponse.json({error:"Storefront is unavailable."},{status:404});
 const supabase=await createClient();if(!supabase)return NextResponse.json({error:"Storefront service is not configured."},{status:503});
 const {data:{user},error:authError}=await supabase.auth.getUser();if(authError||!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const parsed=await readBoundedJson(request,12000);if(!parsed.ok)return parsed.response;const body=parsed.value;
 const resolved=await resolveOrganizationContext(supabase,user.id,typeof body.organizationId==="string"?body.organizationId:null);if(!resolved.ok)return resolved.response;
 if(!hasOrganizationPermission(resolved.context.role,"manage"))return NextResponse.json({error:"Manager permission required."},{status:403});
 const slug=typeof body.slug==="string"?body.slug.trim().toLowerCase():"",displayName=typeof body.displayName==="string"?body.displayName.trim():"";
 const description=typeof body.description==="string"?body.description.trim():"",city=typeof body.city==="string"?body.city.trim():"",contact=typeof body.publicContact==="string"?body.publicContact.trim():"";
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length<3||slug.length>48||displayName.length<2||displayName.length>120||description.length>2000||city.length>120||contact.length>80||/[\r\n]/.test(contact))return NextResponse.json({error:"Check the storefront fields."},{status:400});
 const {data,error}=await supabase.from("storefront_profiles").upsert({organization_id:resolved.context.organizationId,slug,display_name:displayName,description,city,public_contact:contact||null,is_published:body.isPublished===true,updated_at:new Date().toISOString()},{onConflict:"organization_id"}).select("slug,display_name,is_published").single();
 if(error)return NextResponse.json({error:"Could not save storefront. The slug may already be in use."},{status:409});
 return NextResponse.json({storefront:data,url:"/s/"+data.slug},{headers:noStore});
}
