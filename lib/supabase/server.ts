import {createServerClient} from "@supabase/ssr";
import {cookies} from "next/headers";
import {resolveSupabasePublicConfig} from "./public-config";
export async function createClient(){
 const config=resolveSupabasePublicConfig(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
 if(!config)return null;
 const store=await cookies();
 type CookieOptions=Parameters<typeof store.set>[2];
 return createServerClient(config.url,config.key,{cookies:{
  getAll(){return store.getAll()},
  setAll(values:{name:string;value:string;options?:CookieOptions}[]){try{values.forEach(({name,value,options})=>store.set(name,value,options))}catch{/* middleware refreshes cookies */}}
 }});
}
