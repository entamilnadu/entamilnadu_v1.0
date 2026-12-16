"use client";

import {useEffect,useRef,useState} from "react";

const checkoutPath="/api/donations/checkout";
const gatewayActions=new Set(["https://test.payu.in/_payment","https://secure.payu.in/_payment"]);

export default function PayuDonation({language}:{language:"ta"|"en"}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [available,setAvailable]=useState<{enabled:boolean;test?:boolean}|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 const request=useRef<AbortController|null>(null);
 useEffect(()=>{
  const control=new AbortController();
  fetch(checkoutPath,{cache:"no-store",credentials:"same-origin",signal:control.signal})
   .then(response=>response.ok?response.json():null)
   .then(value=>{if(!control.signal.aborted)setAvailable(value??{enabled:false});})
   .catch(()=>{if(!control.signal.aborted)setAvailable({enabled:false});});
  const returned=(event:PageTransitionEvent)=>{
   if(event.persisted){request.current?.abort();request.current=null;setBusy(false);}
  };
  window.addEventListener("pageshow",returned);
  return()=>{control.abort();request.current?.abort();window.removeEventListener("pageshow",returned);};
 },[]);

 async function submit(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(!available?.enabled||request.current)return;
  const formData=new FormData(event.currentTarget);
  const payload=Object.fromEntries(["amount","name","email","phone"].map(name=>[name,formData.get(name)]));
  const control=new AbortController();
  request.current=control;setBusy(true);setError("");
  let redirecting=false;
  try{
   const response=await fetch(checkoutPath,{
    method:"POST",cache:"no-store",credentials:"same-origin",redirect:"error",signal:control.signal,
    headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)
   });
   if(!response.ok)throw Error("Checkout unavailable");
   const result=await response.json();
   if(control.signal.aborted)return;
   if(!gatewayActions.has(result.action)||!result.fields||Array.isArray(result.fields)||
     Object.values(result.fields).some(value=>typeof value!=="string"))throw Error("Invalid checkout response");
   const form=document.createElement("form");
   form.method="POST";form.action=result.action;form.acceptCharset="UTF-8";
   for(const [name,value] of Object.entries(result.fields)){
    const input=document.createElement("input");
    input.type="hidden";input.name=name;input.value=String(value);form.append(input);
   }
   document.body.append(form);
   try{HTMLFormElement.prototype.submit.call(form);redirecting=true;}
   finally{form.remove();}
  }catch{
   if(!control.signal.aborted)setError(tr("நன்கொடைப் பக்கத்தைத் திறக்க முடியவில்லை. விவரங்களைச் சரிபார்க்கவும்.","Could not open PayU checkout. Check your details and try again."));
  }finally{
   if(!redirecting){request.current=null;if(!control.signal.aborted)setBusy(false);}
  }
 }

 return <section className="mt-3 rounded-xl border border-line p-3 text-sm" aria-label={tr("நன்கொடை","Donation")}>
  <h3 className="font-semibold">{tr("தமிழகத்தின் AI வளர்ச்சிக்கு உதவுங்கள்","Support AI development in Tamil Nadu")}</h3>
  {available?.enabled?<form className="mt-2 space-y-2" onSubmit={event=>void submit(event)}>
   {available.test&&<p role="status">{tr("PayU சோதனை முறை","PayU test mode")}</p>}
   <p>{tr("இந்திய ரூபாயில் PayU வழியாகச் செலுத்தலாம்.","Pay in INR through PayU.")}</p>
   <fieldset disabled={busy} className="space-y-2">
    <label className="block">{tr("தொகை (₹)","Amount (₹)")}<input className="block w-full rounded border p-2" name="amount" type="number" min="10" max="10000" step="0.01" required defaultValue="100"/></label>
    <label className="block">{tr("பெயர்","Name")}<input className="block w-full rounded border p-2" name="name" autoComplete="given-name" maxLength={60} required/></label>
    <label className="block">{tr("மின்னஞ்சல்","Email")}<input className="block w-full rounded border p-2" name="email" type="email" autoComplete="email" maxLength={120} required/></label>
    <label className="block">{tr("தொலைபேசி","Phone")}<input className="block w-full rounded border p-2" name="phone" type="tel" autoComplete="tel" maxLength={16} required/></label>
    <button className="rounded border px-3 py-2" type="submit">{busy?tr("PayU திறக்கிறது…","Opening PayU…"):tr("PayU வழியாகத் தொடர்க","Continue to PayU")}</button>
   </fieldset>
   {error&&<p role="alert">{error}</p>}
  </form>:<p className="mt-2">{available?tr("நன்கொடை இப்போது கிடைக்கவில்லை.","Donations are currently unavailable."):
   tr("நன்கொடை வசதியைச் சரிபார்க்கிறது…","Checking donation availability…")}</p>}
 </section>;
}
