import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {noStore} from "@/lib/storefront/http";
import {getFeatureFlags} from "@/lib/server-feature-flags";
export const runtime="nodejs";
export async function GET(_request:Request,{params}:{params:Promise<{slug:string}>}){
 if(!(await getFeatureFlags()).one2Storefront)return NextResponse.json({error:"Storefront is unavailable."},{status:404,headers:noStore});
 const {slug}=await params;if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>48)return NextResponse.json({error:"Storefront not found."},{status:404,headers:noStore});
 const supabase=await createClient();if(!supabase)return NextResponse.json({error:"Storefront service unavailable."},{status:503,headers:noStore});
 const {data:store,error}=await supabase.from("storefront_profiles").select("organization_id,slug,display_name,description,city,public_contact").eq("slug",slug).eq("is_published",true).maybeSingle();
 if(error||!store)return NextResponse.json({error:"Storefront not found."},{status:404,headers:noStore});
 const {data:items,error:itemError}=await supabase.from("storefront_items").select("id,name,description,item_type,price_paise,currency_code").eq("organization_id",store.organization_id).eq("is_active",true).order("created_at",{ascending:false}).limit(100);
 if(itemError)return NextResponse.json({error:"Could not load catalog."},{status:503,headers:noStore});
 const publicStore={slug:store.slug,display_name:store.display_name,description:store.description,city:store.city,public_contact:store.public_contact};
 return NextResponse.json({storefront:publicStore,items:items||[]},{headers:noStore});
}
