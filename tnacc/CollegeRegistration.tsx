"use client";
import {useState} from "react";
export default function CollegeRegistration(){
 const [status,setStatus]=useState("");
 const [busy,setBusy]=useState(false);
 return <form className="space-y-4" onSubmit={async e=>{
 e.preventDefault();if(busy)return;setBusy(true);setStatus("");
 const data=Object.fromEntries(new FormData(e.currentTarget));
 try{const response=await fetch("/api/tnacc/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
 if(!response.ok)throw new Error("Submission unavailable. Please try again after signing in.");
 setStatus("Application received for manual verification.");
 }catch(error){setStatus(error instanceof Error?error.message:"Submission failed.");}finally{setBusy(false);}
 }}>
 {([{name:"name",label:"College / Institution name",max:200},{name:"district",label:"District",max:100},{name:"official_email",label:"Official institutional email",max:254,type:"email"},{name:"website",label:"Official website",max:500,type:"url"}]).map(f=><label key={f.name} className="block text-sm font-medium">{f.label}<input name={f.name} type={f.type||"text"} required maxLength={f.max} className="mt-1 block w-full rounded-lg border p-3"/></label>)}
 <label className="flex gap-2 text-sm"><input type="checkbox" required name="authorized" value="yes"/>I am authorized to submit this application on behalf of the institution.</label>
 <p className="text-sm">Applications require manual approval. Do not enter API keys or server credentials. Infrastructure details will be collected during verified node enrollment.</p>
 <button disabled={busy} className="rounded-lg bg-slate-900 px-5 py-3 text-white">{busy?"Submitting…":"Submit application"}</button>
 <p role="status" className="text-sm">{status}</p>
 </form>;
}
