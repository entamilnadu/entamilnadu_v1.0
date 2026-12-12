"use client";
import { useMemo, useState } from "react";
import type { TamizhagamEntry, TamizhagamFeed } from "./feed";

const categories=[
 ["all","அனைத்தும்"],["news","செய்திகள்"],["announcements","அறிவிப்புகள்"],["power","மின்தடை"],["education","கல்வி"],["schemes","அரசுத் திட்டங்கள்"],["services","மக்கள் சேவைகள்"],["safety","பாதுகாப்பு"]
] as const;
const districts=[
 ["ariyalur","அரியலூர்"],["chengalpattu","செங்கல்பட்டு"],["chennai","சென்னை"],["coimbatore","கோயம்புத்தூர்"],
 ["cuddalore","கடலூர்"],["dharmapuri","தர்மபுரி"],["dindigul","திண்டுக்கல்"],["erode","ஈரோடு"],["kallakurichi","கள்ளக்குறிச்சி"],
 ["kanchipuram","காஞ்சிபுரம்"],["kanyakumari","கன்னியாகுமரி"],["karur","கரூர்"],["krishnagiri","கிருஷ்ணகிரி"],
 ["madurai","மதுரை"],["mayiladuthurai","மயிலாடுதுறை"],["nagapattinam","நாகப்பட்டினம்"],["namakkal","நாமக்கல்"],
 ["nilgiris","நீலகிரி"],["perambalur","பெரம்பலூர்"],["pudukkottai","புதுக்கோட்டை"],["ramanathapuram","ராமநாதபுரம்"],
 ["ranipet","ராணிப்பேட்டை"],["salem","சேலம்"],["sivaganga","சிவகங்கை"],["tenkasi","தென்காசி"],
 ["thanjavur","தஞ்சாவூர்"],["theni","தேனி"],["thoothukudi","தூத்துக்குடி"],["tiruchirappalli","திருச்சிராப்பள்ளி"],
 ["tirunelveli","திருநெல்வேலி"],["tirupathur","திருப்பத்தூர்"],["tiruppur","திருப்பூர்"],["tiruvallur","திருவள்ளூர்"],
 ["tiruvannamalai","திருவண்ணாமலை"],["tiruvarur","திருவாரூர்"],["vellore","வேலூர்"],["viluppuram","விழுப்புரம்"],
 ["virudhunagar","விருதுநகர்"]
] as const;
const districtName=new Map<string,string>(districts as unknown as [string,string][]);
const categoryName=new Map<string,string>(categories as unknown as [string,string][]);
function formatDate(value:string){try{return new Intl.DateTimeFormat("ta-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"}).format(new Date(value));}catch{return value;}}
function Notice({item}:{item:TamizhagamEntry}){
 return <article className="rounded-2xl border border-line bg-white p-4 transition-colors hover:bg-sidebar/30">
  <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px] text-mutedink"><span className="rounded-full bg-[#f3e5df] px-2 py-1 text-terracotta">{categoryName.get(item.category)||item.category}</span><span>{item.district?districtName.get(item.district)||item.district:"தமிழ்நாடு முழுவதும்"}</span></div>
  <h2 className="tamil text-base font-semibold">{item.title_ta}</h2>
  <p className="tamil mt-2 whitespace-pre-line text-sm text-mutedink">{item.summary_ta}</p>
  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 text-xs text-mutedink">
   <span>வெளியீடு: {formatDate(item.published_at)} · சரிபார்ப்பு: {formatDate(item.verified_at)}</span>
   <a href={item.source_url} target="_blank" rel="noopener noreferrer" className="focus-ring text-terracotta underline underline-offset-2">அசல் ஆதாரம் ↗</a>
  </div>
 </article>;
}
export function EnTamizhagamFeed({feed}:{feed:TamizhagamFeed}){
 const [district,setDistrict]=useState("all");
 const [category,setCategory]=useState("all");
 const [search,setSearch]=useState("");
 const results=useMemo(()=>{
  const q=search.trim().normalize("NFC").toLocaleLowerCase();
  return feed.items.filter(item=>{
   if(district!=="all"&&item.district!==district&&item.district!==null)return false;
   if(category!=="all"&&item.category!==category)return false;
   return !q||[item.title_ta,item.summary_ta,districtName.get(item.district||"")||""].some(s=>s.normalize("NFC").toLocaleLowerCase().includes(q));
  });
 },[feed.items,district,category,search]);
 const stale=feed.updatedAt?Date.now()-Date.parse(feed.updatedAt)>36*3600*1000:false;
 return <section aria-label="தமிழகத் தகவல்கள்" className="space-y-5">
  <div className="rounded-2xl border border-line bg-white p-4 shadow-sm md:p-5">
   <label htmlFor="tamizhagam-search" className="tamil mb-2 block text-sm font-medium">தமிழகத் தகவல்களைத் தேடுங்கள்</label>
   <input id="tamizhagam-search" value={search} onChange={e=>setSearch(e.target.value)} maxLength={120} placeholder="செய்திகள், திட்டங்கள், மாவட்டம்..." className="focus-ring w-full min-w-0 rounded-xl border border-line bg-paper px-4 py-3 text-sm"/>
   <div className="mt-4 grid gap-3 sm:grid-cols-2">
    <label className="text-xs text-mutedink">மாவட்டம்
     <select aria-label="மாவட்டம்" value={district} onChange={e=>setDistrict(e.target.value)} className="focus-ring mt-1 w-full rounded-lg border border-line bg-white p-3 text-sm text-ink"><option value="all">அனைத்து மாவட்டங்களும்</option>{districts.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>
    </label>
    <label className="text-xs text-mutedink">வகை
     <select aria-label="வகை" value={category} onChange={e=>setCategory(e.target.value)} className="focus-ring mt-1 w-full rounded-lg border border-line bg-white p-3 text-sm text-ink">{categories.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>
    </label>
   </div>
  </div>
  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-mutedink">
   <span role="status">{results.length} தகவல்கள்</span>
   {feed.updatedAt&&<span>கடைசிப் புதுப்பிப்பு: {formatDate(feed.updatedAt)}</span>}
  </div>
  {feed.error?<div role="status" className="rounded-2xl border border-line bg-white p-6"><p className="tamil font-medium">தகவல்களை இப்போது ஏற்ற முடியவில்லை.</p><p className="mt-1 text-sm text-mutedink">பின்னர் மீண்டும் முயற்சிக்கவும். அதிகாரப்பூர்வ ஆதாரங்களில் நேரடியாகச் சரிபார்க்கவும்.</p></div>
  :stale?<div role="status" className="rounded-xl border border-line bg-white p-4 text-sm text-mutedink">இந்தத் தகவல் தொகுப்பு 36 மணிநேரத்திற்கும் மேலாகப் புதுப்பிக்கப்படவில்லை. சமீபத்திய அறிவிப்புகளுக்கு அசல் ஆதாரங்களைப் பாருங்கள்.</div>:null}
  {results.length>0?<div className="grid gap-4 md:grid-cols-2">{results.map(item=><Notice key={item.id} item={item}/>)}</div>
  :!feed.error?<div className="rounded-2xl border border-line bg-white p-7 text-center"><p className="tamil font-medium">தற்போது சரிபார்க்கப்பட்ட தகவல்கள் இல்லை.</p><p className="tamil mt-1 text-sm text-mutedink">உங்கள் தேடல் அல்லது மாவட்டத் தேர்வை மாற்றிப் பாருங்கள். உறுதிப்படுத்தப்படாத தகவல்களை நாங்கள் வெளியிடுவதில்லை.</p></div>:null}
 </section>;
}
