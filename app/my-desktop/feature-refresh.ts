import {resolveFeatureFlags,type FeatureFlags} from "../../lib/feature-flags";
/** Only the latest live request may publish policy. Suspend revokes private feature gates. */
export function createDesktopFeatureRefresh(publish:(flags:FeatureFlags)=>void,fetcher:typeof fetch=fetch){
 let generation=0,closed=false,controller:AbortController|null=null;
 function invalidate(){generation++;controller?.abort();controller=null;}
 function suspend(){if(closed)return;invalidate();publish(resolveFeatureFlags(null));}
 async function refresh(revalidate=false){
  if(closed)return;
  invalidate();
  const current=generation,request=new AbortController();controller=request;
  if(revalidate)publish(resolveFeatureFlags(null));
  let flags=resolveFeatureFlags(null);
  const timeout=setTimeout(()=>{if(!closed&&generation===current){invalidate();publish(resolveFeatureFlags(null));}},10000);
  try{
   const response=await fetcher("/api/features",{cache:"no-store",credentials:"same-origin",signal:request.signal});
   if(response.ok)flags=resolveFeatureFlags(await response.json());
  }catch{}
  finally{clearTimeout(timeout);}
  if(!closed&&generation===current&&!request.signal.aborted){controller=null;publish(flags);}
 }
 function dispose(){closed=true;invalidate();}
 return {refresh,suspend,dispose};
}
