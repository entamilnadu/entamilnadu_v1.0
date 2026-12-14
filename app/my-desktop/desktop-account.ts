"use client";
import {useEffect,useState} from "react";
import {createClient} from "@/lib/supabase/client";
type Account={id:string;email:string};
export function useDesktopAccount(enabled:boolean){
 const [state,setState]=useState<{ready:boolean;account:Account|null}>({ready:false,account:null});
 useEffect(()=>{
  let live=true,revision=0;
  let pending:AbortController|undefined;
  const client=enabled?createClient():null;
  if(!client){setState({ready:true,account:null});return;}
  async function refresh(){
   if(!live)return;
   const current=++revision;
   pending?.abort();
   const controller=new AbortController();pending=controller;
   setState({ready:false,account:null});
   let account:Account|null=null;
   try{
    const response=await fetch("/api/desktop/session",{cache:"no-store",signal:controller.signal});
    if(response.ok){const data=await response.json();if(typeof data.account?.id==="string"&&typeof data.account?.email==="string")account=data.account;}
   }catch{}
   if(live&&current===revision)setState({ready:true,account});
  }
  const {data:{subscription}}=client.auth.onAuthStateChange((event)=>{
   if(event==="SIGNED_OUT"){revision++;pending?.abort();setState({ready:true,account:null});}
   else if(event==="TOKEN_REFRESHED"||event==="SIGNED_IN"||event==="USER_UPDATED"||event==="INITIAL_SESSION")void refresh();
  });
  // Revalidate when returning from the background; server verification is authoritative.
  const onVisibility=()=>{if(document.visibilityState==="visible")void refresh();};
  const onFocus=()=>{if(document.visibilityState==="visible")void refresh();};
  document.addEventListener("visibilitychange",onVisibility);
  window.addEventListener("focus",onFocus);
  void refresh();
  return()=>{live=false;pending?.abort();subscription.unsubscribe();document.removeEventListener("visibilitychange",onVisibility);window.removeEventListener("focus",onFocus);};
 },[enabled]);
 return enabled?state:{ready:true,account:null};
}
