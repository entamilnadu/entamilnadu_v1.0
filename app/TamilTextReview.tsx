"use client";
import {formatTamilTotals,tamilLetterInventory,inventoryComponents,type TamilLetterKind} from "@/lib/tamil-letter-analysis";
import {useState} from "react";
import {UTILITIES,formatStatistics,textStatistics} from "@/lib/local-utilities";

const operations=["nfc","digits-ta","digits-en","unique-lines","trim"] as const;
const labels=["Unicode NFC","Tamil digits","Western digits","Remove duplicate lines","Trim edges"];
export default function TamilTextReview({text,language,disabled,apply}:{
 text:string;language:"ta"|"en";disabled:boolean;apply:(value:string)=>void;
}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [operation,select]=useState(0);
 const [preview,setPreview]=useState<{source:string;value:string;counts:string}|null>(null);
 const tools=operations.map(id=>UTILITIES.find(tool=>tool.id===id)!);
 const ready=preview&&preview.source===text;
 const [report,setReport]=useState<{source:string;rows:ReturnType<typeof tamilLetterInventory>}|null>(null);
 const [category,setCategory]=useState("all");
 const [page,setPage]=useState(0);
 const rows=report?.source===text?report.rows:null;
 const totals={uyir:0,mei:0,uyirmei:0,aytham:0,other:0};
 for(const row of rows??[])totals[row.kind]+=row.count;
 const filtered=rows?.filter(r=>category==="all"||category===r.kind)??[];
 const visible=filtered.slice(page*20,page*20+20);
 const parts=new Map(inventoryComponents(visible).map(r=>[r.letter,r.mei+" + "+r.uyir]));
 const categoryLabels:Record<TamilLetterKind,string>={
  uyir:tr("உயிர்","Vowels"),mei:tr("மெய்","Pure consonants"),uyirmei:tr("உயிர்மெய்","Consonant-vowels"),
  aytham:tr("ஆய்தம்","Aytham"),other:tr("மற்றவை","Other Tamil clusters")
 };
 const large=text.length>65536;
 return <details className="rounded border p-2 text-sm">
  <summary className="cursor-pointer">{tr("உரையைச் சீரமை","Review text")}</summary>
  <div className="mt-2 flex flex-wrap gap-2">
   <select aria-label={tr("மாற்றம்","Transformation")} disabled={disabled} className="rounded border p-2" value={operation}
    onChange={e=>{select(Number(e.target.value));setPreview(null);}}>
    {tools.map((tool,i)=><option key={tool.id} value={i}>{tr(tool.title,labels[i])}</option>)}
   </select>
   <button type="button" disabled={disabled||large||!text} className="rounded border p-2" onClick={()=>{
    const value=tools[operation].run(text);
    setPreview({source:text,value,counts:formatStatistics(textStatistics([value]),language)});
   }}>{tr("முன்னோட்டம்","Preview changes")}</button>
  </div>
  <button type="button" className="rounded border p-2" disabled={disabled||large||!text} onClick={()=>{
   setReport({source:text,rows:tamilLetterInventory(text)});setPage(0);setCategory("all");
  }}>{tr("தமிழ் எழுத்துகளைப் பகுப்பாய்வு செய்","Analyze Tamil letters")}</button>
  {rows&&<div className="space-y-2">
   <p className="whitespace-pre-line">{formatTamilTotals(totals,language)}</p>
   <select aria-label={tr("எழுத்து வகை","Letter category")} value={category} onChange={e=>{setCategory(e.target.value);setPage(0);}}>
    <option value="all">{tr("அனைத்தும்","All")}</option>
    {Object.entries(categoryLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}
   </select>
   {!visible.length?<p>{tr("எழுத்துகள் இல்லை","No matching letters")}</p>:<table className="w-full text-left">
    <thead><tr><th>{tr("எழுத்து","Letter")}</th><th>{tr("வகை","Category")}</th><th>{tr("பிரிப்பு","Components")}</th><th>{tr("எண்ணிக்கை","Count")}</th></tr></thead>
    <tbody>{visible.map(r=><tr key={r.letter}><td className="break-all"><bdi>{r.letter}</bdi></td><td>{categoryLabels[r.kind]}</td><td>{parts.get(r.letter)??"—"}</td><td>{r.count}</td></tr>)}</tbody>
   </table>}
   {filtered.length>20&&<div>
    <button type="button" disabled={!page} onClick={()=>setPage(page-1)}>{tr("முந்தைய","Previous")}</button>
    {" "}{page+1}/{Math.ceil(filtered.length/20)}{" "}
    <button type="button" disabled={(page+1)*20>=filtered.length} onClick={()=>setPage(page+1)}>{tr("அடுத்து","Next")}</button>
   </div>}
   <button type="button" onClick={()=>setReport(null)}>{tr("பகுப்பாய்வை மூடு","Close analysis")}</button>
  </div>}
  {large&&<p>{tr("முன்னோட்ட வரம்பு 65,536 எழுத்துகள்.","Preview limited to 65,536 UTF-16 units.")}</p>}
  {ready&&<div className="space-y-2">
   <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words">{preview.value}</pre>
   <p className="whitespace-pre-line text-xs">{preview.counts}</p>
   {preview.value===text?<p>{tr("மாற்றம் இல்லை","No changes")}</p>:
    <button type="button" className="rounded border p-2" disabled={disabled||!preview.value.trim()} onClick={()=>{apply(preview.value);setPreview(null);}}>{tr("மாற்றத்தைப் பயன்படுத்து","Apply changes")}</button>}
   <button type="button" className="rounded border p-2" onClick={()=>setPreview(null)}>{tr("ரத்து செய்","Discard preview")}</button>
  </div>}
 </details>;
}
