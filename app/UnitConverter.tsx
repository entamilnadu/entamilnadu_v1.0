"use client";
import {useState} from "react";
import {UNIT_GROUPS,convertUnit} from "@/lib/unit-converter";
export default function UnitConverter({id}:{id:string}){
 const group=UNIT_GROUPS.find(g=>g.id===id)!;
 const [from,setFrom]=useState<string>(group.units[0][0]),[to,setTo]=useState<string>(group.units[1][0]),[value,setValue]=useState("");
 let result="";try{if(value.trim())result=convertUnit(id,from,to,value);}catch{result="சரியான எண்ணை உள்ளிடவும்";}
 const field="mt-1 w-full rounded-xl border border-line bg-white p-3 text-sm focus:border-terracotta focus:outline-none";
 return <div className="space-y-4"><h3 className="tamil font-semibold">{group.title}</h3><label className="block text-sm">அளவு<input type="number" min="0" step="any" value={value} onChange={e=>setValue(e.target.value)} className={field}/></label><div className="grid grid-cols-2 gap-3"><label className="text-sm">இருந்து<select value={from} onChange={e=>setFrom(e.target.value)} className={field}>{group.units.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label><label className="text-sm">வரை<select value={to} onChange={e=>setTo(e.target.value)} className={field}>{group.units.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label></div><div className="flex gap-2"><button type="button" className="rounded-lg border border-line px-3 py-2 text-sm" onClick={()=>{setFrom(to);setTo(from);}}>⇄ மாற்று</button><button type="button" className="rounded-lg border border-line px-3 py-2 text-sm" onClick={()=>setValue("")}>அழி</button></div><output className="block break-all rounded-xl border border-line bg-white p-4 text-lg font-semibold text-terracotta" aria-live="polite">{result||"—"}</output>{id==="land"&&<p className="text-xs text-mutedink">1 கிரவுண்ட் = 2,400 சதுர அடி. உள்ளூர் ஆவணங்களில் அளவுகளை உறுதிசெய்யவும்.</p>}</div>;
}
