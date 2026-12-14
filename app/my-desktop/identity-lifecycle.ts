export type VerifiedDesktopAccount={id:string;email:string};
export type VerifiedDesktopState={ready:boolean;account:VerifiedDesktopAccount|null};
/** Server getUser() is authoritative; never trust the browser Supabase auth event alone. */
export async function readVerifiedDesktopAccount(signal:AbortSignal,fetcher:typeof fetch=fetch):Promise<VerifiedDesktopAccount|null>{
 const response=await fetcher("/api/desktop/session",{cache:"no-store",credentials:"same-origin",signal});
 if(!response.ok)return null;
 const data:unknown=await response.json();
 if(!data||typeof data!=="object"||Array.isArray(data))return null;
 const account=(data as Record<string,unknown>).account;
 if(!account||typeof account!=="object"||Array.isArray(account))return null;
 const parsed=account as Record<string,unknown>;
 if(typeof parsed.id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(parsed.id)||typeof parsed.email!=="string"||parsed.email.length>320)return null;
 return {id:parsed.id,email:parsed.email};
}
/** Cancels superseded verification and clears the identity before any async fetch. */
export function makeDesktopAccountRefresh(publish:(state:VerifiedDesktopState)=>void,isLive:()=>boolean,fetcher:typeof fetch=fetch){
 let revision=0,controller:AbortController|null=null;
 function invalidate(){revision++;controller?.abort();controller=null;}
 async function refresh(){
  invalidate();
  if(!isLive())return;
  const current=revision,request=new AbortController();controller=request;
  publish({ready:false,account:null});
  let account:VerifiedDesktopAccount|null=null;
  try{account=await readVerifiedDesktopAccount(request.signal,fetcher);}catch{}
  if(isLive()&&current===revision&&!request.signal.aborted)publish({ready:true,account});
 }
 return {refresh,invalidate};
}
