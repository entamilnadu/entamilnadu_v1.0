/** Prefer Supabase's publishable key and keep compatibility with legacy anon keys. */
export function resolveSupabasePublicConfig(url:string|undefined,publishableKey:string|undefined,legacyAnonKey:string|undefined){
 const key=publishableKey||legacyAnonKey;
 return url&&key?{url,key}:null;
}
