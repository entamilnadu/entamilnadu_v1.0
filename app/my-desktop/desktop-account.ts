"use client";
import {useEffect,useState} from "react";
import {createClient} from "@/lib/supabase/client";
import {makeDesktopAccountRefresh,type VerifiedDesktopState} from "./identity-lifecycle";
export function useDesktopAccount(enabled:boolean){
 const [state,setState]=useState<VerifiedDesktopState & {enabled:boolean}>({ready:false,account:null,enabled});
 useEffect(()=>{
  let live=true;
  const client=enabled?createClient():null;
  if(!client){setState({ready:true,account:null,enabled});return;}
  const lifecycle=makeDesktopAccountRefresh(s=>{if(live)setState({...s,enabled});},()=>live);
  let suspended=document.visibilityState!=="visible";
  const suspend=()=>{
   suspended=true;
   lifecycle.invalidate();
   setState({ready:false,account:null,enabled});
  };
  const refresh=()=>{
   if(document.visibilityState!=="visible"){suspend();return;}
   suspended=false;
   void lifecycle.refresh();
  };
  const {data:{subscription}}=client.auth.onAuthStateChange((event)=>{
   if(event==="SIGNED_OUT"){lifecycle.invalidate();setState({ready:true,account:null,enabled});}
   else if(event==="TOKEN_REFRESHED"||event==="SIGNED_IN"||event==="USER_UPDATED"||event==="INITIAL_SESSION"){if(!suspended)refresh();}
  });
  document.addEventListener("visibilitychange",refresh);
  document.addEventListener("freeze",suspend);
  document.addEventListener("resume",refresh);
  window.addEventListener("pagehide",suspend);
  window.addEventListener("focus",refresh);
  window.addEventListener("pageshow",refresh);
  refresh();
  return()=>{
   live=false;
   lifecycle.invalidate();
   subscription.unsubscribe();
   document.removeEventListener("visibilitychange",refresh);
   document.removeEventListener("freeze",suspend);
   document.removeEventListener("resume",refresh);
   window.removeEventListener("pagehide",suspend);
   window.removeEventListener("focus",refresh);
   window.removeEventListener("pageshow",refresh);
  };
 },[enabled]);
 return !enabled?{ready:true,account:null}:state.enabled===enabled?state:{ready:false,account:null};
}
