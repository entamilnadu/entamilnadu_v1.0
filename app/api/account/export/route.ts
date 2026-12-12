import {createClient} from "@/lib/supabase/server";

export const dynamic="force-dynamic";

export async function GET(){
 const supabase=await createClient();
 if(!supabase)return Response.json({error:"Supabase is not configured."},{status:503});
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)return Response.json({error:"Sign in required."},{status:401});
 const {data:profile,error:profileError}=await supabase.from("profiles").select("id,email,full_name,preferred_register,created_at,updated_at").eq("id",user.id).maybeSingle();
 if(profileError)return Response.json({error:"Could not export profile data."},{status:500});
 const threads=[] as Array<Record<string,unknown>>;
 const pageSize=500;
 for(let from=0;from<10000;from+=pageSize){
  const {data,error}=await supabase.from("chat_threads").select("id,title,messages,is_saved,created_at,updated_at").eq("user_id",user.id).order("created_at",{ascending:true}).range(from,from+pageSize-1);
  if(error)return Response.json({error:"Could not export all chat data."},{status:500});
  threads.push(...(data||[]));
  if(!data||data.length<pageSize)break;
 }
 if(threads.length===10000)return Response.json({error:"Export limit reached. Contact support for a complete export."},{status:413});
 const artifacts=[] as Array<Record<string,unknown>>;
 for(let from=0;from<10000;from+=50){
  const {data,error}=await supabase.from("artifacts").select("id,name,content,versions,updated_at").eq("user_id",user.id).order("id",{ascending:true}).range(from,from+49);
  if(error)return Response.json({error:"Could not export artifact data."},{status:500});
  artifacts.push(...(data||[]));
  if(!data||data.length<50)break;
 }
 if(artifacts.length===10000)return Response.json({error:"Artifact export limit reached."},{status:413});
 const payload={app:"entamilnadu.ai",formatVersion:2,exportedAt:new Date().toISOString(),account:{id:user.id,email:user.email,createdAt:user.created_at,lastSignInAt:user.last_sign_in_at},profile,threads,artifacts,counts:{threads:threads.length,artifacts:artifacts.length}};
 return new Response(JSON.stringify(payload,null,2),{status:200,headers:{"Content-Type":"application/json; charset=utf-8","Content-Disposition":"attachment; filename=entamilnadu-account-export.json","Cache-Control":"private, no-store, max-age=0","X-Content-Type-Options":"nosniff"}});
}
