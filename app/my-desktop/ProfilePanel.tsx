"use client";
import {useEffect,useRef,useState} from "react";
type Profile={id:string;email:string;full_name:string;preferred_register:"pechu"|"senthamizh";created_at?:string;updated_at?:string};
export default function ProfilePanel({accountId,language,onPendingChanges}:{accountId:string;language:"ta"|"en";onPendingChanges:(pending:boolean)=>void}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [profile,setProfile]=useState<Profile|null>(null),[name,setName]=useState(""),[register,setRegister]=useState<"pechu"|"senthamizh">("pechu");
 const [dirty,setDirty]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const mounted=useRef(true);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[accountId]);
 useEffect(()=>{let live=true;const controller=new AbortController();setProfile(null);setDirty(false);setError("");
  fetch("/api/profile",{cache:"no-store",credentials:"same-origin",signal:controller.signal}).then(async response=>{if(!response.ok)throw Error("Profile unavailable; check the Profiles feature flag.");return response.json();}).then(data=>{if(!live)return;const p=data.profile as Profile;setProfile(p);setName(p.full_name??"");setRegister(p.preferred_register==="senthamizh"?"senthamizh":"pechu");}).catch(e=>{if(live&&!controller.signal.aborted)setError(e instanceof Error?e.message:"Could not load profile");});
  return()=>{live=false;controller.abort();};
 },[accountId]);
 useEffect(()=>{onPendingChanges(dirty||busy);},[dirty,busy,onPendingChanges]);
 useEffect(()=>()=>onPendingChanges(false),[onPendingChanges]);
 async function save(){
  if(!profile||busy)return;setBusy(true);setError("");
  try{const response=await fetch("/api/profile",{method:"PATCH",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify({full_name:name,preferred_register:register})});const data=await response.json().catch(()=>null);if(!response.ok||!data?.profile)throw Error(data?.error??"Could not save profile");if(!mounted.current)return;setProfile(data.profile);setName(data.profile.full_name??"");setRegister(data.profile.preferred_register==="senthamizh"?"senthamizh":"pechu");setDirty(false);}
  catch(e){if(mounted.current)setError(e instanceof Error?e.message:"Profile save failed");}
  finally{if(mounted.current)setBusy(false);}
 }
 return <section className="mx-auto max-w-2xl space-y-4">
  <h2 className="text-lg font-semibold">{tr("என் சுயவிவரம்","My profile")}</h2>
  {error&&<p role="alert" className="text-sm">{error}</p>}
  {!profile?<p role="status">{tr("சுயவிவரம் ஏற்றப்படுகிறது…","Loading profile…")}</p>:<div className="space-y-3 rounded border border-line p-4">
   <p className="break-all text-sm"><strong>{tr("கணக்கு மின்னஞ்சல்","Account email")}:</strong> {profile.email}</p>
   <label className="block text-sm">{tr("பெயர்","Display name")}<input className="mt-1 w-full rounded border p-2" maxLength={80} disabled={busy} value={name} onChange={e=>{setName(e.target.value);setDirty(true);}}/></label>
   <label className="block text-sm">{tr("தமிழ் எழுத்துமுறை","Tamil register")}<select className="mt-1 w-full rounded border p-2" value={register} disabled={busy} onChange={e=>{setRegister(e.target.value as "pechu"|"senthamizh");setDirty(true);}}><option value="pechu">{tr("பேச்சுத் தமிழ்","Spoken Tamil")}</option><option value="senthamizh">{tr("செந்தமிழ்","Classical Tamil")}</option></select></label>
   <button className="rounded border px-3 py-2" disabled={!dirty||busy} onClick={()=>void save()}>{busy?tr("சேமிக்கிறது…","Saving…"):tr("சுயவிவரத்தைச் சேமி","Save profile")}</button>
  </div>}
  <div className="rounded border border-line p-4 space-y-2"><h3 className="font-semibold">{tr("என் தரவைப் பதிவிறக்கு","Export my data")}</h3><p className="text-xs">{tr("இந்த ஏற்றுமதியில் சுயவிவரம், cloud chat வரலாறு மற்றும் artifacts அடங்கும். உள்ளக மறையாக்க ஆவணங்களுக்கு தனி backup தேவை.","This export includes your profile, cloud chat history and artifacts. Local encrypted documents require their own backup.")}</p><a className="inline-block rounded border px-3 py-2 text-sm" href="/api/account/export">{tr("கணக்கு JSON ஏற்றுமதி","Download account JSON export")}</a></div>
 </section>;
}
