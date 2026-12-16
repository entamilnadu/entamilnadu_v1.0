"use client";

import {useEffect,useRef,useState} from "react";
import type {TamilDocument} from "@/lib/tamil-docs/storage";
import {MAX_DOCX_TEXT_LENGTH} from "@/lib/docx-text";
import {downloadName,renderDocumentHtml} from "@/lib/tamil-docs/export";

type Format="txt"|"html"|"docx"|"json"|"print";
type Preview={source:TamilDocument;title:string;text:string;selection:boolean};
const types={
 txt:"text/plain;charset=utf-8",html:"text/html;charset=utf-8",
 docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
 json:"application/json"
};

export default function TamilDocumentExport({document:doc,language,font,size,disabled,active,selection}:{
 document:TamilDocument;language:"ta"|"en";font:string;size:number;disabled:boolean;
 active:()=>boolean;selection:()=>string;
}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [preview,setPreview]=useState<Preview|null>(null);
 const [format,setFormat]=useState<Format>("txt");
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 const printWindow=useRef<Window|null>(null);
 const operation=useRef<AbortController|null>(null);
 useEffect(()=>{
  const closePrint=()=>{printWindow.current?.close();printWindow.current=null;};
  const abort=()=>{closePrint();operation.current?.abort();operation.current=null;setPreview(null);setBusy(false);setError("");};
  const hide=()=>{if(window.document.visibilityState!=="visible")abort();};
  window.addEventListener("pagehide",abort);
  window.document.addEventListener("freeze",abort);
  window.document.addEventListener("visibilitychange",hide);
  return()=>{
   closePrint();operation.current?.abort();operation.current=null;
   window.removeEventListener("pagehide",abort);
   window.document.removeEventListener("freeze",abort);
   window.document.removeEventListener("visibilitychange",hide);
  };
 },[]);
 const reviewed=preview?.source.id===doc.id&&preview.source.title===doc.title&&preview.source.text===doc.text?preview:null;
 const docxUnavailable=format==="docx"&&!!reviewed&&(!reviewed.text.trim()||reviewed.text.length>MAX_DOCX_TEXT_LENGTH);

 function review(selected:boolean){
  if(disabled||!active())return;
  const text=selected?selection():doc.text;
  setError("");
  if(selected&&!text){setPreview(null);setError(tr("முதலில் உரையைத் தேர்ந்தெடுக்கவும்.","Select text in the editor first."));return;}
  setPreview({source:doc,title:selected?tr("தேர்ந்த உரை","Selected text"):doc.title,text,selection:selected});
 }
 async function publish(){
  if(!reviewed||disabled||docxUnavailable||operation.current||!active())return;
  const task=new AbortController();
  operation.current=task;setBusy(true);setError("");
  const current=()=>!task.signal.aborted&&operation.current===task&&active();
  try{
   if(format==="print"){
    const popup=window.open("","_blank");
    if(!popup)throw Error("Print pop-up blocked");
    printWindow.current?.close();printWindow.current=popup;
    try{
     popup.opener=null;
     const view=popup.document;
     view.title=reviewed.title;
     view.documentElement.lang=language;
     const style=view.createElement("style");
     style.textContent="@page{size:A4;margin:20mm}body{white-space:pre-wrap;overflow-wrap:anywhere}";
     view.head.append(style);
     view.body.style.fontFamily=JSON.stringify(font)+",sans-serif";
     view.body.style.fontSize=size+"pt";
     view.body.textContent=reviewed.text;
     popup.addEventListener("afterprint",()=>{
      popup.close();
      if(printWindow.current===popup)printWindow.current=null;
     },{once:true});
     popup.focus();popup.print();
    }catch(error){popup.close();printWindow.current=null;throw error;}
   }else{
    let data:BlobPart=reviewed.text;
    if(format==="docx"){
     const {exportDocx}=await import("@/lib/tamil-docs/docx");
     if(!current())return;
     data=new Uint8Array(exportDocx(reviewed.text,font,size));
    }else if(format==="html"){
     data=renderDocumentHtml(reviewed.title,reviewed.text,language);
    }else if(format==="json"){
     const document=reviewed.selection?{
      id:crypto.randomUUID(),title:reviewed.title,text:reviewed.text,revision:0,updated:0
     }:{...reviewed.source,title:reviewed.title};
     data=JSON.stringify({version:1,document});
    }
    if(!current())return;
    const url=URL.createObjectURL(new Blob([data],{type:types[format]}));
    try{
     const link=window.document.createElement("a");
     link.href=url;link.download=downloadName(reviewed.title,format);link.click();
    }finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}
   }
   if(current())setPreview(null);
  }catch{if(current())setError(tr("ஏற்றுமதி தோல்வி. அச்சிடும் சாளரம் அனுமதிக்கப்பட்டுள்ளதா எனப் பார்க்கவும்.","Export failed. For printing, check that pop-ups are allowed."));}
  finally{if(operation.current===task){operation.current=null;setBusy(false);}}
 }
 return <div className="space-y-2 rounded border p-2">
  <button type="button" className="mr-3" disabled={disabled||busy} onClick={()=>review(false)}>
   {tr("ஆவண ஏற்றுமதியைச் சரிபார்","Review document export")}
  </button>
  <button type="button" disabled={disabled||busy} onMouseDown={e=>e.preventDefault()} onClick={()=>review(true)}>
   {tr("தேர்ந்த உரை ஏற்றுமதியைச் சரிபார்","Review selected text export")}
  </button>
  {reviewed&&<div className="space-y-2">
   <label className="block">{tr("ஏற்றுமதித் தலைப்பு","Export title")}
    <input className="block w-full border" disabled={busy} maxLength={200} value={reviewed.title}
     onChange={e=>setPreview({...reviewed,title:e.target.value})}/>
   </label>
   <label className="block">{tr("ஏற்றுமதி வடிவம்","Export format")}
    <select className="ml-2" disabled={busy} value={format} onChange={e=>setFormat(e.target.value as Format)}>
     <option value="txt">TXT</option><option value="html">HTML</option><option value="docx">DOCX</option>
     <option value="json">JSON</option><option value="print">{tr("அச்சு / PDF","Print / PDF")}</option>
    </select>
   </label>
   <p>{tr("கோப்பும் அச்சு நகலும் மறையாக்கப்படாது.","Downloaded and printed copies are unencrypted.")}</p>
   <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words">{reviewed.text.slice(0,4000)}</pre>
   {reviewed.text.length>4000&&<p>{tr("முன்னோட்டம் முதல் 4,000 UTF-16 அலகுகளை மட்டும் காட்டுகிறது.","Preview shows the first 4,000 UTF-16 units.")}</p>}
   {docxUnavailable&&<p>{tr("DOCX-க்கு உரை தேவை. 30,000 UTF-16 அலகுகள் வரை ஏற்றுமதி செய்யலாம்.","DOCX requires text and supports up to 30,000 UTF-16 units.")}</p>}
   <button className="mr-3" type="button" disabled={disabled||busy||docxUnavailable||!reviewed.title.trim()} onClick={()=>void publish()}>
    {format==="print"?tr("அச்சிடு","Print reviewed copy"):tr("பதிவிறக்கு","Download reviewed copy")}
   </button>
   <button type="button" disabled={busy} onClick={()=>{setPreview(null);setError("");}}>{tr("ரத்து செய்","Discard export")}</button>
  </div>}
  {error&&<p role="alert">{error}</p>}
 </div>;
}
