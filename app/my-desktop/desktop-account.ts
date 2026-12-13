"use client";
import {useEffect,useState} from "react";
import {createClient} from "@/lib/supabase/client";
type Account={id:string;email:string};
export function useDesktopAccount(enabled:boolean){
 const [state,setState]=useState<{ready:boolean;account:Account|null}>({ready:false,account:null});
 useEffect(()=>{
  let live=true,revision=0;
  const client=enabled?createClient():null;
  if(!client){setState({ready:true,account:null});return;}
  setState({ready:false,account:null});
  const apply=(user:{id:string;email?:string}|null)=>{if(live)setState({ready:true,account:user?{id:user.id,email:user.email??""}:null});};
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{revision++;apply(session?.user??null);});
  const initial=revision;
  void client.auth.getUser().then(({data,error})=>{if(revision===initial)apply(error?null:data.user);}).catch(()=>{if(revision===initial)apply(null);});
  return()=>{live=false;subscription.unsubscribe();};
 },[enabled]);
 return enabled?state:{ready:true,account:null};
}
