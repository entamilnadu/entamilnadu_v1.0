"use client";
import TamilTextReview from "./TamilTextReview";
import TamilDocsVoice from "./TamilDocsVoice";
import {useEffect,useState,useRef} from "react";
import {tanglishSuggestions,TANGLISH_NOTICE} from "@/lib/tanglish";
import {documentSchema,listDocuments,saveDocument,type TamilDocument} from "@/lib/tamil-docs/storage";
import {accountDocumentStorage} from "@/lib/tamil-docs/account-storage";
import {reconcileDocumentSave} from "@/lib/tamil-docs/editor-save";
type TamilDocsProps={language?:"ta"|"en";dictation?:boolean;readAloud?:boolean;accountId?:string;dataKey?:CryptoKey;sessionActive?:()=>boolean;onPendingChanges?:(pending:boolean)=>void};
/** A new unlocked encryption key always remounts the editor, clearing prior document state. */
const keyIds=new WeakMap<CryptoKey,number>();
let nextKeyId=0;
function keyIdentity(key:CryptoKey){let id=keyIds.get(key);if(id===undefined){id=++nextKeyId;keyIds.set(key,id);}return id;}
export default function TamilDocs(props:TamilDocsProps){
 const {accountId,dataKey}=props;
 if(accountId===undefined&&dataKey===undefined)return <TamilDocsEditor key="standalone" {...props}/>;
 if(!accountId||accountId.length>128||!dataKey||typeof props.sessionActive!=="function"||!props.sessionActive())return <p role="alert">{props.language==="en"?"Unlock your account vault to open documents.":"ஆவணங்களைத் திறக்க கணக்குப் பெட்டகத்தைத் திறக்கவும்."}</p>;
 return <TamilDocsEditor key={"account:"+accountId+":"+keyIdentity(dataKey)} {...props}/>;
}
function TamilDocsEditor({language="ta",dictation=false,readAloud=false,accountId,dataKey,sessionActive,onPendingChanges}:TamilDocsProps){
 // The parent rejects missing/locked account sessions; also fail closed here for TypeScript and nested callers.
 const [persistence]=useState(()=>accountId===undefined?{listDocuments,saveDocument}:accountDocumentStorage(accountId,dataKey!,()=>sessionActive?.()===true));
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [docs,D]=useState<TamilDocument[]>([]),[doc,S]=useState<TamilDocument|null>(null),[dirty,Q]=useState(false),[busy,B]=useState(false),[ready,R]=useState(false),[error,E]=useState("");
 const running=useRef(false);
 const currentDraft=useRef<TamilDocument|null>(null),storedDocs=useRef<TamilDocument[]>([]),editVersion=useRef(0),liveEditor=useRef(true);
 useEffect(()=>{liveEditor.current=true;return()=>{liveEditor.current=false;editVersion.current++;currentDraft.current=null;};},[]);
 function editDraft(updater:(current:TamilDocument)=>TamilDocument|null){const current=currentDraft.current;if(!current)return;const next=updater(current);if(!next)return;currentDraft.current=next;editVersion.current++;S(next);Q(true);}
 // Let the Desktop warn before a minimize/close would discard a private draft.
 useEffect(()=>{onPendingChanges?.(dirty||busy);},[dirty,busy,onPendingChanges]);
 useEffect(()=>()=>{onPendingChanges?.(false);},[onPendingChanges]);
 const [auto,A]=useState(true),[size,Z]=useState(16),[voiceActive,V]=useState(false);
 useEffect(()=>{if(!auto||!dirty||busy||voiceActive||error||!doc?.title.trim())return;const timer=setTimeout(()=>void save(),1200);return()=>clearTimeout(timer);},[auto,dirty,busy,voiceActive,error,doc]);
 const editor=useRef<HTMLTextAreaElement>(null);
 const [phonetic,P]=useState(false),[keyboard,K]=useState(false),[font,F]=useState("Noto Sans Tamil"),[caret,C]=useState(0);
 const suggestions=phonetic&&doc?tanglishSuggestions(doc.text.slice(0,caret)):[];
 function insert(value:string,replaceWord=false){const current=currentDraft.current;if(!current)return;const el=editor.current;const end=el?.selectionEnd??caret;let start=el?.selectionStart??caret;if(replaceWord){const m=current.text.slice(0,start).match(/[a-zA-Z]+$/);if(!m)return;start-=m[0].length;}const text=current.text.slice(0,start)+value+current.text.slice(end);if(text.length>1000000)return;editDraft(v=>({...v,text}));C(start+value.length);requestAnimationFrame(()=>{el?.focus();el?.setSelectionRange(start+value.length,start+value.length);});}
 const keys=Array.from("அஆஇஈஉஊஎஏஐஒஓஔகஙசஞடணதநபமயரலவழளறனஜஷஸஹ").concat(["ா","ி","ீ","ு","ூ","ெ","ே","ை","ொ","ோ","ௌ","்","ஃ"," "]);
 useEffect(()=>{let live=true;persistence.listDocuments().then(v=>{if(live){storedDocs.current=v;D(v);R(true);}}).catch(()=>{if(live)E(tr("சேமிப்பகம் கிடைக்கவில்லை","Storage unavailable"));});return()=>{live=false;};},[persistence]);
 function choose(v:TamilDocument){if(running.current||dirty&&!confirm(tr("சேமிக்காத மாற்றங்களை விடவா?","Discard unsaved changes?")))return;currentDraft.current=v;editVersion.current++;S(v);Q(!storedDocs.current.some(d=>d.id===v.id));E("");}
 function fresh(){choose({id:crypto.randomUUID(),title:tr("புதிய ஆவணம்","New document"),text:"",updated:0,revision:0});}
 async function save(){
  const snapshot=currentDraft.current;if(!snapshot||running.current||voiceActive)return;
  const version=editVersion.current;
  const previous=storedDocs.current.find(d=>d.id===snapshot.id);
  running.current=true;B(true);E("");
  try{
   const saved=await persistence.saveDocument(snapshot,previous?.revision??null);
   if(!liveEditor.current)return;
   storedDocs.current=[saved,...storedDocs.current.filter(d=>d.id!==saved.id)];D(storedDocs.current);
   const merged=reconcileDocumentSave(currentDraft.current,saved,snapshot.id,version,editVersion.current);
   currentDraft.current=merged.document;S(merged.document);Q(merged.dirty);
  }catch{if(liveEditor.current)E(tr("சேமிக்க முடியவில்லை. உரையை நகலெடுத்து பாதுகாக்கவும்.","Save failed. Copy your text to preserve changes."));}
  finally{running.current=false;if(liveEditor.current)B(false);}
 }
 function print(){if(!doc)return;const w=window.open("","_blank");if(!w){E(tr("அச்சு சாளரத்தை அனுமதிக்கவும்","Allow print pop-up"));return;}const d=w.document;d.title=doc.title;const style=d.createElement("style");style.textContent="@page{size:A4;margin:20mm}body{white-space:pre-wrap;overflow-wrap:anywhere;font-size:"+size+"pt;font-family:"+JSON.stringify(font)+",sans-serif}";d.head.append(style);d.body.textContent=doc.text;w.focus();w.print();}
 function exportFile(body:string,type:string,ext:string){if(!doc)return;const url=URL.createObjectURL(new Blob([body],{type}));const a=document.createElement("a");a.href=url;a.download=doc.title.replace(/[\\/:*?"<>|]/g,"_")+"."+ext;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function html(){if(!doc)return;const escape=(v:string)=>v.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");exportFile("<!doctype html><html lang=\"ta\"><meta charset=\"utf-8\"><title>"+escape(doc.title)+"</title><body style=\"white-space:pre-wrap;overflow-wrap:anywhere\">"+escape(doc.text)+"</body></html>","text/html;charset=utf-8","html");}
 function backup(){if(doc)exportFile(JSON.stringify({version:1,document:doc}),"application/json","json");}
 async function importFile(file:File){if(running.current||file.size>6000000)return;try{const raw=file.name.toLowerCase().endsWith(".docx")?await (await import("@/lib/docx-text")).extractDocxText(file):await file.text();let title=file.name.slice(0,200),text=raw;if(file.name.toLowerCase().endsWith(".json")){const b=JSON.parse(raw);if(b.version!==1)throw Error("Version");const parsed=documentSchema.parse(b.document);title=parsed.title;text=parsed.text;}choose(documentSchema.parse({id:crypto.randomUUID(),title,text,updated:0,revision:0}));}catch{E(tr("கோப்பைத் திறக்க முடியவில்லை","Unable to import file"));}}
 async function word(){if(!doc)return;try{const {exportDocx}=await import("@/lib/tamil-docs/docx");const bytes=exportDocx(doc.text,font,size);const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"}));const a=document.createElement("a");a.href=url;a.download=doc.title.replace(/[\\/:*?"<>|]/g,"_")+".docx";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{E(tr("ஏற்றுமதி தோல்வி","Export failed"));}}
 function download(){if(!doc)return;const url=URL.createObjectURL(new Blob([doc.text],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=doc.title.replace(/[\\/:*?"<>|]/g,"_")+".txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 useEffect(()=>{if(!dirty)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue="";};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[dirty]);
 return <section className="space-y-3 rounded-xl border p-4"><h3 className="font-semibold">{tr("தமிழ் ஆவணம்","Tamil Docs")}</h3><p className="text-xs">{accountId===undefined?tr("ஆவணங்கள் இந்த உலாவியில் மட்டும் சேமிக்கப்படும். பாதுகாப்பு நகலை பதிவிறக்கவும்.","Documents are stored only in this browser. Download a backup."):tr("இந்தக் கணக்கின் ஆவணங்கள் மறையாக்கம் செய்து இந்த உலாவியில் சேமிக்கப்படும். பதிவிறக்கும் கோப்புகள் மறையாக்கப்படாதவை.","This account’s documents are encrypted in this browser. Downloaded files are not encrypted.")}</p>{error&&<p role="alert">{error}</p>}<label>{tr("கோப்பைத் திற","Import file")}<input type="file" accept=".txt,.json,.docx" disabled={!ready||busy} onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void importFile(file);}}/></label><button disabled={!ready||busy} onClick={fresh}>{tr("புதிய ஆவணம்","New document")}</button><select aria-label={tr("ஆவணங்கள்","Documents")} disabled={busy} value={docs.some(d=>d.id===doc?.id)?doc?.id:""} onChange={e=>{const d=docs.find(x=>x.id===e.target.value);if(d)choose(d);}}><option value="">{tr("ஆவணத்தைத் தேர்ந்தெடு","Select document")}</option>{docs.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}</select>{doc&&<><TamilDocsVoice key={doc.id} dictation={dictation} readAloud={readAloud} text={doc.text} language={language} disabled={busy} onListening={V} append={value=>{editDraft(v=>v.text.length+value.length+1<=1000000?{...v,text:v.text+(v.text?" ":"")+value}:null);}}/><input aria-label={tr("தலைப்பு","Title")} maxLength={200} value={doc.title} onChange={e=>editDraft(v=>({...v,title:e.target.value}))} className="w-full rounded border p-2"/><div className="flex flex-wrap gap-3"><label><input type="checkbox" checked={phonetic} onChange={e=>P(e.target.checked)}/> {tr("ஒலிவழிப் பரிந்துரை","Phonetic suggestions")}</label><button onClick={()=>K(v=>!v)}>{tr("தமிழ் விசைப்பலகை","Tamil keyboard")}</button><select aria-label={tr("எழுத்துரு","Font")} value={font} onChange={e=>F(e.target.value)}>{["Noto Sans Tamil","Noto Serif Tamil","Latha","Vijaya","Catamaran","Hind Madurai"].map(v=><option key={v}>{v}</option>)}</select></div><label>{tr("எழுத்து அளவு","Font size")} <select value={size} onChange={e=>Z(Number(e.target.value))}>{[12,14,16,18,20,24,28,32].map(n=><option key={n}>{n}</option>)}</select></label>{phonetic&&<p className="text-xs">{language==="ta"?TANGLISH_NOTICE:"Common-word dictionary only, not full transliteration."}</p>}{keyboard&&<div className="flex flex-wrap gap-1">{keys.map(k=><button key={k} disabled={busy} onMouseDown={e=>e.preventDefault()} onClick={()=>insert(k)} className="rounded border p-2">{k===" "?"␣":k}</button>)}</div>}<TamilTextReview key={doc.id} text={doc.text} language={language} disabled={busy||voiceActive} apply={value=>{
  if(accountId&&!sessionActive?.())return;
  editDraft(current=>current.id===doc.id&&current.text===doc.text?{...current,text:value}:null);
  C(0);
 }}/><textarea ref={editor} style={{fontFamily:font+", sans-serif",fontSize:size+"px"}} onSelect={e=>C(e.currentTarget.selectionStart)} aria-label={tr("உரை","Text")} maxLength={1000000} value={doc.text} onChange={e=>{editDraft(v=>({...v,text:e.target.value}));C(e.target.selectionStart);}} className="min-h-[320px] w-full rounded border p-4"/>{suggestions.length>0&&<div className="flex gap-2">{suggestions.map(v=><button key={v} onMouseDown={e=>e.preventDefault()} onClick={()=>insert(v+" ",true)}>{v}</button>)}</div>}<div className="flex flex-wrap gap-3"><button disabled={busy||voiceActive||!doc.title.trim()} onClick={()=>void save()}>{tr("சேமி","Save")}</button><label><input type="checkbox" checked={auto} onChange={e=>A(e.target.checked)}/> {tr("தானியங்கி சேமிப்பு","Autosave")}</label><button onClick={print}>{tr("அச்சு / PDF","Print / PDF")}</button><button onClick={()=>void word()}>DOCX</button><button onClick={html}>HTML</button><button onClick={backup}>{tr("பாதுகாப்பு நகல்","Backup JSON")}</button><button onClick={download}>{tr("உரை பதிவிறக்கம்","Download TXT")}</button><span role="status">{dirty?tr("சேமிக்கப்படவில்லை","Unsaved"):docs.some(d=>d.id===doc.id)?tr("சேமிக்கப்பட்டது","Saved"):""}</span></div></>}</section>;
}
