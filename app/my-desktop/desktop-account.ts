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
  const {data:{subscription}}=client.auth.onAuthStateChange((event)=>{
   if(event==="SIGNED_OUT"){lifecycle.invalidate();setState({ready:true,account:null,enabled});}
   else if(event==="TOKEN_REFRESHED"||event==="SIGNED_IN"||event==="USER_UPDATED"||event==="INITIAL_SESSION")void lifecycle.refresh();
  });
  const onVisibility=()=>{if(document.visibilityState==="visible")void lifecycle.refresh();};
  const onFocus=()=>{if(document.visibilityState==="visible")void lifecycle.refresh();};
  const onPageshow=()=>{void lifecycle.refresh();};
  document.addEventListener("visibilitychange",onVisibility);
  window.addEventListener("focus",onFocus);
  window.addEventListener("pageshow",onPageshow);
  void lifecycle.refresh();
  return()=>{live=false;lifecycle.invalidate();subscription.unsubscribe();document.removeEventListener("visibilitychange",onVisibility);window.removeEventListener("focus",onFocus);window.removeEventListener("pageshow",onPageshow);};
 },[enabled]);
 return !enabled?{ready:true,account:null}:state.enabled===enabled?state:{ready:false,account:null};
}
