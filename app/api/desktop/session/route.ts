import {NextResponse} from "next/server";
import {getFeatureFlags} from "@/lib/server-feature-flags";
import {createClient} from "@/lib/supabase/server";
export const dynamic="force-dynamic";
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store","Vary":"Cookie"}});
export async function GET(){
 try{
  const flags=await getFeatureFlags();
  if(!flags.myDesktop||!flags.login)return reply({account:null},403);
  const client=await createClient();
  if(!client)return reply({account:null},503);
  const {data,error}=await client.auth.getUser();
  if(error||!data.user)return reply({account:null},401);
  return reply({account:{id:data.user.id,email:data.user.email??""}});
 }catch{return reply({account:null},503);}
}
