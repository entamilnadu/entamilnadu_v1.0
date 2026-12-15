"use client";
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
