import {NextResponse} from "next/server";
import {getFeatureFlags} from "@/lib/server-feature-flags";
import {createClient} from "@/lib/supabase/server";
import {resolveOrganizationContext} from "@/lib/auth/organization-context";
import {hasOrganizationPermission} from "@/lib/auth/roles";
import {readBoundedJson,noStore,uuidPattern} from "@/lib/storefront/http";
export const runtime="nodejs";
async function getContext(organizationId?:string|null){
 if(!(await getFeatureFlags()).one2Storefront)return {response:NextResponse.json({error:"Storefront is unavailable."},{status:404,headers:noStore})};
 const supabase=await createClient();if(!supabase)return {response:NextResponse.json({error:"Organization service is not configured."},{status:503,headers:noStore})};
 const {data:{user},error}=await supabase.auth.getUser();if(error||!user)return {response:NextResponse.json({error:"Sign in required."},{status:401,headers:noStore})};
 const resolved=await resolveOrganizationContext(supabase,user.id,organizationId);if(!resolved.ok)return {response:resolved.response};
 return {supabase,user,organization:resolved.context};
}
export async function GET(request:Request){
 const state=await getContext(new URL(request.url).searchParams.get("organizationId"));if("response" in state)return state.response;
 const {supabase,user,organization}=state;
 if(!hasOrganizationPermission(organization.role,"admin"))return NextResponse.json({members:[],currentUserId:user.id,canManageMembers:false,canEditMembers:false},{headers:noStore});
 const {data,error}=await supabase.from("organization_members").select("user_id,role,created_at").eq("organization_id",organization.organizationId).order("created_at",{ascending:true}).limit(200);
 if(error)return NextResponse.json({error:"Could not load organization members. Apply the membership migration first."},{status:503,headers:noStore});
 return NextResponse.json({members:data||[],currentUserId:user.id,canManageMembers:true,canEditMembers:hasOrganizationPermission(organization.role,"owner")},{headers:noStore});
}
export async function PATCH(request:Request){
 const parsed=await readBoundedJson(request,4000);if(!parsed.ok)return parsed.response;const body=parsed.value;
 if(typeof body.targetUserId!=="string"||!uuidPattern.test(body.targetUserId)||!["admin","manager","member"].includes(String(body.role)))return NextResponse.json({error:"Provide a valid member and role."},{status:400,headers:noStore});
 const state=await getContext(typeof body.organizationId==="string"?body.organizationId:null);if("response" in state)return state.response;
 if(!hasOrganizationPermission(state.organization.role,"owner"))return NextResponse.json({error:"Only the organization owner can change member roles."},{status:403,headers:noStore});
 const {error}=await state.supabase.rpc("manage_organization_member",{p_organization_id:state.organization.organizationId,p_target_user_id:body.targetUserId,p_action:"set_role",p_role:body.role});
 if(error)return NextResponse.json({error:"Could not change member role. Verify the membership migration and owner permissions."},{status:409,headers:noStore});
 return NextResponse.json({success:true},{headers:noStore});
}
export async function DELETE(request:Request){
 const parsed=await readBoundedJson(request,4000);if(!parsed.ok)return parsed.response;const body=parsed.value;
 if(typeof body.targetUserId!=="string"||!uuidPattern.test(body.targetUserId))return NextResponse.json({error:"Provide a valid member."},{status:400,headers:noStore});
 const state=await getContext(typeof body.organizationId==="string"?body.organizationId:null);if("response" in state)return state.response;
 if(!hasOrganizationPermission(state.organization.role,"owner"))return NextResponse.json({error:"Only the organization owner can remove members."},{status:403,headers:noStore});
 const {error}=await state.supabase.rpc("manage_organization_member",{p_organization_id:state.organization.organizationId,p_target_user_id:body.targetUserId,p_action:"remove",p_role:null});
 if(error)return NextResponse.json({error:"Could not remove member. Owners cannot be removed."},{status:409,headers:noStore});
 return NextResponse.json({success:true},{headers:noStore});
}
