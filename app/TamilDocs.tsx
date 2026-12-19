"use client";
import LocalDocumentReview from "./LocalDocumentReview";
import TamilDocumentExport from "./TamilDocumentExport";
import TamilTextReview from "./TamilTextReview";
import TamilDocsVoice from "./TamilDocsVoice";
import {useEffect,useState,useRef,type KeyboardEvent as ReactKeyboardEvent} from "react";
import {tanglishSuggestions,TANGLISH_NOTICE,phoneticCandidates} from "@/lib/tanglish";
import {physicalTamilKey,tamilKeyboardRows,TAMIL_GRANTHA_KEYS,TAMIL_VOWEL_SIGNS,type TamilKeyboardMode} from "@/lib/tamil-keyboard";
import {listDocuments,saveDocument,type TamilDocument} from "@/lib/tamil-docs/storage";
import {accountDocumentStorage} from "@/lib/tamil-docs/account-storage";
import {reconcileDocumentSave} from "@/lib/tamil-docs/editor-save";
type TamilDocsProps={language?:"ta"|"en";dictation?:boolean;readAloud?:boolean;accountId?:string;dataKey?:CryptoKey;sessionActive?:()=>boolean;subscribeVaultLock?:(callback:()=>void)=>()=>void;onPendingChanges?:(pending:boolean)=>void};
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
function TamilDocsEditor({language="ta",dictation=false,readAloud=false,accountId,dataKey,sessionActive,subscribeVaultLock,onPendingChanges}:TamilDocsProps){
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
 const [keyboardMode,KM]=useState<TamilKeyboardMode>("phonetic"),[keyboardShift,KS]=useState(false),[latinBuffer,LB]=useState("");
 const suggestions=phonetic&&doc?tanglishSuggestions(doc.text.slice(0,caret)):[];
 const keyboardCandidates=phoneticCandidates(latinBuffer);
 function insert(value:string,replaceWord=false){const current=currentDraft.current;if(!current)return;const el=editor.current;const end=el?.selectionEnd??caret;let start=el?.selectionStart??caret;if(replaceWord){const m=current.text.slice(0,start).match(/[a-zA-Z]+$/);if(!m)return;start-=m[0].length;}const text=current.text.slice(0,start)+value+current.text.slice(end);if(text.length>1000000)return;editDraft(v=>({...v,text}));C(start+value.length);requestAnimationFrame(()=>{el?.focus();el?.setSelectionRange(start+value.length,start+value.length);});}
 function commitBuffer(value?:string,spaceAfter=false){if(!latinBuffer)return;insert((value??keyboardCandidates[0]??latinBuffer)+(spaceAfter?" ":""));LB("");}
 function typeKeyboardValue(value:string){if(keyboardMode==="phonetic")LB(current=>current+value.toLowerCase());else insert(value);}
 function applyVowelSign(sign:string){const el=editor.current,current=currentDraft.current;if(!el||!current)return;const start=el.selectionStart,end=el.selectionEnd,prefix=current.text.slice(0,start);let value="க"+sign;let from=start;if(start===end){const last=Array.from(prefix).at(-1)??"",beforeLast=Array.from(prefix).at(-2)??"";const consonants="கஙசஞடணதநபமயரலவழளறனஜஷஸஹஶ";if(sign&&last==="்"&&consonants.includes(beforeLast)){from=start-1;value=sign;}else if(sign==="்"&&consonants.includes(last)){from=start-1;value=last+sign;}else if(consonants.includes(last)){from=start-1;value=last+sign;}else if(sign==="்")value="க்";else if(!sign)value="க";}el.setSelectionRange(from,end);insert(value);}
 const granthaKeys=TAMIL_GRANTHA_KEYS;
 function handleTamilKeyDown(e:ReactKeyboardEvent<HTMLTextAreaElement>){if(!keyboard||e.nativeEvent.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;if(keyboardMode==="phonetic"){
  if(/^[a-z]$/i.test(e.key)){e.preventDefault();LB(value=>value+e.key.toLowerCase());return;}
  if(e.key==="Backspace"&&latinBuffer){e.preventDefault();LB(value=>value.slice(0,-1));return;}
  if(e.key===" "&&latinBuffer){e.preventDefault();commitBuffer(undefined,true);return;}
  if(e.key==="Enter"&&latinBuffer){e.preventDefault();commitBuffer();return;}
  return;
 }
 const value=physicalTamilKey(keyboardMode,e.key,e.shiftKey||keyboardShift);if(value){e.preventDefault();insert(value);}
 }
 useEffect(()=>{let live=true;persistence.listDocuments().then(v=>{if(live){storedDocs.current=v;D(v);R(true);}}).catch(()=>{if(live)E(tr("சேமிப்பகம் கிடைக்கவில்லை","Storage unavailable"));});return()=>{live=false;};},[persistence]);
 function choose(v:TamilDocument){if(running.current||dirty&&!confirm(tr("சேமிக்காத மாற்றங்களை விடவா?","Discard unsaved changes?")))return false;currentDraft.current=v;editVersion.current++;S(v);Q(!storedDocs.current.some(d=>d.id===v.id));E("");return true;}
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
 useEffect(()=>{if(!dirty)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue="";};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[dirty]);
 return <section className="space-y-3 rounded-xl border p-4"><h3 className="font-semibold">{tr("தமிழ் ஆவணம்","Tamil Docs")}</h3><p className="text-xs">{accountId===undefined?tr("ஆவணங்கள் இந்த உலாவியில் மட்டும் சேமிக்கப்படும். பாதுகாப்பு நகலை பதிவிறக்கவும்.","Documents are stored only in this browser. Download a backup."):tr("இந்தக் கணக்கின் ஆவணங்கள் மறையாக்கம் செய்து இந்த உலாவியில் சேமிக்கப்படும். பதிவிறக்கும் கோப்புகள் மறையாக்கப்படாதவை.","This account’s documents are encrypted in this browser. Downloaded files are not encrypted.")}</p>{error&&<p role="alert">{error}</p>}<LocalDocumentReview language={language} disabled={!ready||busy||voiceActive} active={()=>liveEditor.current&&(accountId===undefined||sessionActive?.()===true)} apply={draft=>choose({...draft,id:crypto.randomUUID(),updated:0,revision:0})}/><button disabled={!ready||busy} onClick={fresh}>{tr("புதிய ஆவணம்","New document")}</button><select aria-label={tr("ஆவணங்கள்","Documents")} disabled={busy} value={docs.some(d=>d.id===doc?.id)?doc?.id:""} onChange={e=>{const d=docs.find(x=>x.id===e.target.value);if(d)choose(d);}}><option value="">{tr("ஆவணத்தைத் தேர்ந்தெடு","Select document")}</option>{docs.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}</select>{doc&&<><TamilDocsVoice key={"voice:"+doc.id} privateDocument={accountId!==undefined} active={()=>liveEditor.current&&(accountId===undefined||sessionActive?.()===true)} subscribeLock={subscribeVaultLock} dictation={dictation} readAloud={readAloud} text={doc.text} language={language} disabled={busy} onListening={V} append={value=>{editDraft(v=>v.text.length+value.length+1<=1000000?{...v,text:v.text+(v.text?" ":"")+value}:null);}}/><input aria-label={tr("தலைப்பு","Title")} maxLength={200} value={doc.title} onChange={e=>editDraft(v=>({...v,title:e.target.value}))} className="w-full rounded border p-2"/><div className="flex flex-wrap gap-3"><label><input type="checkbox" checked={phonetic} onChange={e=>P(e.target.checked)}/> {tr("ஒலிவழிப் பரிந்துரை","Phonetic suggestions")}</label><button onClick={()=>{if(keyboard&&latinBuffer)commitBuffer();K(!keyboard);}}>{tr("தமிழ் விசைப்பலகை","Tamil keyboard")}</button><select aria-label={tr("எழுத்துரு","Font")} value={font} onChange={e=>F(e.target.value)}>{["Noto Sans Tamil","Noto Serif Tamil","Latha","Vijaya","Catamaran","Hind Madurai"].map(v=><option key={v}>{v}</option>)}</select></div><label>{tr("எழுத்து அளவு","Font size")} <select value={size} onChange={e=>Z(Number(e.target.value))}>{[12,14,16,18,20,24,28,32].map(n=><option key={n}>{n}</option>)}</select></label>{phonetic&&<p className="text-xs">{language==="ta"?TANGLISH_NOTICE:"The Tanglish keyboard converts locally in your browser."}</p>}{keyboard&&<section className="space-y-3 rounded-xl border border-line bg-paper p-3" aria-label={tr("தமிழ் விசைப்பலகை","Tamil keyboard")}>
 <div className="flex flex-wrap gap-2" role="group" aria-label={tr("விசைப்பலகை அமைப்பு","Keyboard layout")}>
  {([["phonetic",tr("ஒலிப்பியல்","Phonetic / Tanglish")],["tamil99","Tamil 99"],["inscript","InScript"]] as [TamilKeyboardMode,string][]).map(([mode,label])=><button key={mode} type="button" aria-pressed={keyboardMode===mode} onMouseDown={e=>e.preventDefault()} onClick={()=>{if(latinBuffer)commitBuffer();KM(mode);KS(false);editor.current?.focus();}} className={`rounded-lg border px-3 py-2 text-xs ${keyboardMode===mode?"border-terracotta bg-[#f3e5df] text-terracotta":"border-line bg-white"}`}>{label}</button>)}
 </div>
 {keyboardMode==="phonetic"&&<div className="flex min-h-11 flex-wrap items-center gap-2 rounded-lg border border-line bg-white px-3 py-2" aria-live="polite"><span className="text-xs text-mutedink">{tr("ஒலிப்பியல் இடைநிலை","Buffer")}</span><code className="rounded bg-paper px-2 text-sm">{latinBuffer||"—"}</code>{keyboardCandidates.map((candidate,index)=><button key={candidate} type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>commitBuffer(candidate)} className={`rounded border px-2 py-1 text-sm ${index===0?"border-terracotta bg-terracotta text-white":"border-line"}`}>{candidate}</button>)}</div>}
 <div className="flex items-center gap-2 overflow-x-auto pb-1"><span className="shrink-0 text-xs text-mutedink">உயிர்மெய்</span>{TAMIL_VOWEL_SIGNS.map(item=><button key={item.label} type="button" disabled={busy} onMouseDown={e=>e.preventDefault()} onClick={()=>{applyVowelSign(item.sign);}} className="shrink-0 rounded-lg border border-line bg-white px-2.5 py-2 text-sm">{item.label}</button>)}</div>
 <div className="flex items-center gap-2 overflow-x-auto pb-1"><span className="shrink-0 text-xs text-mutedink">கிரந்தம்</span>{granthaKeys.map(value=><button key={value} type="button" disabled={busy} onMouseDown={e=>e.preventDefault()} onClick={()=>{if(latinBuffer)commitBuffer();insert(value);}} className="shrink-0 rounded-lg border border-line bg-white px-2.5 py-2 text-sm">{value}</button>)}</div>
 <div className="space-y-1.5">{tamilKeyboardRows(keyboardMode,keyboardShift).map((row,rowIndex)=><div key={rowIndex} className="flex justify-center gap-1">{row.map(key=><button key={key.key} type="button" disabled={busy} onMouseDown={e=>e.preventDefault()} onClick={()=>typeKeyboardValue(keyboardMode==="phonetic"?key.key:key.value)} className="min-h-11 min-w-8 flex-1 rounded-lg border border-line bg-white px-2 text-sm hover:border-terracotta">{key.label}<span className="block text-[9px] text-mutedink">{key.key}</span></button>)}</div>)}</div>
 <div className="flex flex-wrap gap-2"><button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>{KS(value=>!value);editor.current?.focus();}} aria-pressed={keyboardShift} className="rounded-lg border border-line bg-white px-3 py-2 text-xs">{keyboardShift?"Shift ✓":"Shift"}</button><button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>commitBuffer()} className="rounded-lg border border-line bg-white px-3 py-2 text-xs">{tr("இடைநிலையைச் சேர்","Commit buffer")}</button><button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>latinBuffer?commitBuffer(undefined,true):insert(" ")} className="rounded-lg border border-line bg-white px-3 py-2 text-xs">Space</button><button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>{if(latinBuffer)LB(value=>value.slice(0,-1));else{const el=editor.current;if(el&&el.selectionEnd>0){const start=el.selectionStart,end=el.selectionEnd;el.setSelectionRange(start===end?start-1:start,end);insert("");}}}} className="rounded-lg border border-line bg-white px-3 py-2 text-xs">⌫ Backspace</button><button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>{if(latinBuffer)commitBuffer();insert("\n");}} className="rounded-lg border border-line bg-white px-3 py-2 text-xs">↵ Enter</button></div>
</section>}<TamilTextReview key={"review:"+doc.id} text={doc.text} language={language} disabled={busy||voiceActive} apply={value=>{
  if(accountId&&!sessionActive?.())return;
  editDraft(current=>current.id===doc.id&&current.text===doc.text?{...current,text:value}:null);
  C(0);
 }}/><textarea ref={editor} style={{fontFamily:font+", sans-serif",fontSize:size+"px"}} onSelect={e=>C(e.currentTarget.selectionStart)} onKeyDown={handleTamilKeyDown} aria-label={tr("உரை","Text")} maxLength={1000000} value={doc.text} onChange={e=>{editDraft(v=>({...v,text:e.target.value}));C(e.target.selectionStart);}} className="min-h-[320px] w-full rounded border p-4"/>{suggestions.length>0&&<div className="flex gap-2">{suggestions.map(v=><button key={v} onMouseDown={e=>e.preventDefault()} onClick={()=>insert(v+" ",true)}>{v}</button>)}</div>}<div className="flex flex-wrap gap-3"><button disabled={busy||voiceActive||!doc.title.trim()} onClick={()=>void save()}>{tr("சேமி","Save")}</button><label><input type="checkbox" checked={auto} onChange={e=>A(e.target.checked)}/> {tr("தானியங்கி சேமிப்பு","Autosave")}</label><span role="status">{dirty?tr("சேமிக்கப்படவில்லை","Unsaved"):docs.some(d=>d.id===doc.id)?tr("சேமிக்கப்பட்டது","Saved"):""}</span></div><TamilDocumentExport key={JSON.stringify([doc.id,doc.title,editVersion.current])} document={doc} language={language} font={font} size={size} disabled={busy||voiceActive} active={()=>liveEditor.current&&(accountId===undefined||sessionActive?.()===true)} selection={()=>{const input=editor.current;return input?input.value.slice(input.selectionStart,input.selectionEnd):"";}}/></>}</section>;
}
