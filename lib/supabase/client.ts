"use client";
import {createBrowserClient} from "@supabase/ssr";
import {resolveSupabasePublicConfig} from "./public-config";
let client:ReturnType<typeof createBrowserClient>|undefined;
export function createClient(){
 const config=resolveSupabasePublicConfig(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
 if(!config)return null;
 client ||= createBrowserClient(config.url,config.key);
 return client;
}
