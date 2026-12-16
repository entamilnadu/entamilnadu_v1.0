"use client";
import {useEffect,useRef,useState} from "react";
import {formatTamilTotals} from "@/lib/tamil-letter-analysis";
import {formatStatistics} from "@/lib/local-utilities";
import type {VaultSession} from "@/lib/desktop-vault/session";
import {accountDocumentStorage} from "@/lib/tamil-docs/account-storage";
import {createPrivateMcpConsentSession,type PrivateMcpConsentSession} from "@/lib/my-connect/private-mcp-consent";
import {createPrivateMcpProtocol} from "@/lib/my-connect/private-mcp-protocol";
type Choice={id:string;title:string;updated:number;revision:number};
export default function PrivateMcpConsentPanel({owner,vaultKey,session,epoch,language}:{owner:string;vaultKey:CryptoKey;session:VaultSession;epoch:number;language:"ta"|"en"}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [documents,setDocuments]=useState<Choice[]>([]);
 const [selected,setSelected]=useState<string[]>([]);
 const [access,setAccess]=useState<"statistics"|"tamil"|"read">("statistics");
 const [consent,setConsent]=useState(false);
 const [broker,setBroker]=useState<PrivateMcpConsentSession|null>(null);
 const [loading,setLoading]=useState(true);
 const [message,setMessage]=useState("");
 const brokerRef=useRef<PrivateMcpConsentSession|null>(null);
 const loadVersion=useRef(0);
 const [busy,setBusy]=useState(false);
 const [available,setAvailable]=useState(false);
 const validVault=()=>session.ownerId===owner&&session.documentKey===vaultKey&&session.isCurrentEpoch(epoch);
 function clearGrant(){
  brokerRef.current?.revoke();brokerRef.current=null;
  setBroker(null);setConsent(false);setBusy(false);
 }
 function clearSelection(){
  loadVersion.current++;
  clearGrant();setSelected([]);setDocuments([]);setAccess("statistics");setLoading(false);setAvailable(false);
 }
 async function refreshDocuments(status=""){
  clearSelection();setMessage(status);
  if(!validVault()||document.visibilityState!=="visible")return;
  setAvailable(true);
  const version=loadVersion.current;
  const active=()=>loadVersion.current===version&&validVault()&&document.visibilityState==="visible";
  setLoading(true);
  try{
   const docs=await accountDocumentStorage(owner,vaultKey,active).listDocuments();
   if(active())setDocuments(docs.map(({id,title,updated,revision})=>({id,title,updated,revision})));
  }catch{
   if(active())setMessage(tr("ஆவணங்களை ஏற்ற முடியவில்லை. மீண்டும் முயலவும்.","Could not load documents. Refresh to retry."));
  }finally{
   if(loadVersion.current===version)setLoading(false);
  }
 }
 useEffect(()=>{
  const locked=()=>{clearSelection();setMessage("");};
  const detach=session.subscribeLock(locked);
  const hide=()=>{clearSelection();setMessage(tr("தாவல் மறைக்கப்பட்டது; தனிப்பட்ட MCP ஒப்புதல் திரும்பப் பெறப்பட்டது.","Tab hidden; private MCP consent revoked."));};
  const visible=()=>{if(document.visibilityState!=="visible")hide();else void refreshDocuments();};
  document.addEventListener("visibilitychange",visible);
  document.addEventListener("freeze",hide);
  document.addEventListener("resume",visible);
  window.addEventListener("pagehide",hide);
  window.addEventListener("pageshow",visible);
  void refreshDocuments();
  return()=>{
   loadVersion.current++;detach();
   document.removeEventListener("visibilitychange",visible);
   document.removeEventListener("freeze",hide);
   document.removeEventListener("resume",visible);
   window.removeEventListener("pagehide",hide);
   window.removeEventListener("pageshow",visible);
   brokerRef.current?.revoke();brokerRef.current=null;
  };
 },[owner,vaultKey,session,epoch]);
 useEffect(()=>{
  if(!broker)return;
  const timer=window.setInterval(()=>{
   if(brokerRef.current===broker&&!broker.isActive()){
    void refreshDocuments(tr("ஒப்புதல் காலாவதியானது அல்லது ஆவணம் மாறியது. மீண்டும் தேர்ந்தெடுக்கவும்.","Consent expired or the document changed. Review and select again."));
   }
  },1000);
  return()=>window.clearInterval(timer);
 },[broker]);
 function toggle(id:string,checked:boolean){setConsent(false);setMessage("");setSelected(old=>checked?[...old.filter(x=>x!==id),id]:old.filter(x=>x!==id));}
 function grant(){
  if(brokerRef.current||!consent||!selected.length||loading||!validVault()||document.visibilityState!=="visible")return;
  try{
   const scope=documents.filter(doc=>selected.includes(doc.id)).map(({id,revision})=>({id,revision}));
   if(scope.length!==selected.length)throw Error("Refresh the document selection before granting consent");
   const next=createPrivateMcpConsentSession({owner,vaultKey,session,epoch,documents:scope,access,confirmed:true,ttlMs:5*60*1000});
   brokerRef.current=next;setBroker(next);setConsent(false);
   setMessage(tr("தேர்ந்தெடுத்த ஆவணங்களுக்கு மட்டும் 5 நிமிட உள்ளக MCP ஒப்புதல் வழங்கப்பட்டது.","Five-minute local MCP consent granted for the selected documents only."));
  }catch(error){setMessage(error instanceof Error?error.message:"Could not grant private MCP consent");}
 }
 function revoke(){
  clearGrant();
  setMessage(tr("தனிப்பட்ட MCP ஒப்புதல் திரும்பப் பெறப்பட்டது.","Private MCP consent revoked."));
 }
 async function verifyScope(){
  if(!broker||!selected[0]||busy||brokerRef.current!==broker||!broker.isActive())return;
  setBusy(true);setMessage("");
  try{
   const protocol=createPrivateMcpProtocol(broker);
   const init=await protocol.handle({jsonrpc:"2.0",id:1,method:"initialize",params:{protocolVersion:"2026-07-28",capabilities:{},clientInfo:{name:"entamilnadu-my-connect",version:"1.0.0"}}});
   if(!init||!("result" in init))throw Error("Local MCP initialize failed");
   await protocol.handle({jsonrpc:"2.0",method:"notifications/initialized"});
   const listed=await protocol.handle({jsonrpc:"2.0",id:2,method:"tools/list"});
   if(!listed||!("result" in listed))throw Error("Local MCP tools/list failed");
   const tools=(listed.result as {tools:{name:string}[]}).tools;
   if(access!=="read"){
    const name=access==="tamil"?"documents.tamil_counts":"documents.statistics";
    if(tools.length!==1||tools[0].name!==name)throw Error("Invalid scope");
    const call=await protocol.handle({jsonrpc:"2.0",id:3,method:"tools/call",params:{name,arguments:{}}});
    const result=call?.result as {content:{text:string}[];isError:boolean}|undefined;
    if(!result||result.isError)throw Error("Statistics unavailable");
    if(brokerRef.current===broker&&broker.isActive())setMessage((access==="tamil"?formatTamilTotals:formatStatistics)(JSON.parse(result.content[0].text),language));
    return;
   }
   if(!tools.some(tool=>tool.name==="documents.list")||!tools.some(tool=>tool.name==="documents.read"))throw Error("Scoped tools unavailable");
   const listCall=await protocol.handle({jsonrpc:"2.0",id:3,method:"tools/call",params:{name:"documents.list",arguments:{}}});
   if(!listCall||!("result" in listCall))throw Error("Local MCP documents.list failed");
   const listResult=listCall.result as {content:{text:string}[];isError:boolean};
   if(listResult.isError)throw Error("Local MCP documents.list denied");
   const visible=JSON.parse(listResult.content[0].text) as {id:string}[];
   if(!visible.some(document=>document.id===selected[0]))throw Error("Selected document missing from local MCP scope");
   const readCall=await protocol.handle({jsonrpc:"2.0",id:4,method:"tools/call",params:{name:"documents.read",arguments:{documentId:selected[0]}}});
   if(!readCall||!("result" in readCall))throw Error("Local MCP documents.read failed");
   const readResult=readCall.result as {content:{text:string}[];isError:boolean};
   if(readResult.isError||!JSON.parse(readResult.content[0].text).id)throw Error("Local MCP selected-document read denied");
   if(brokerRef.current!==broker||!broker.isActive())return;
   setMessage(tr("உள்ளக MCP initialize, tools/list, தேர்ந்தெடுத்த documents.list/read அனைத்தும் சரிபார்க்கப்பட்டன; எந்தத் தரவும் நெட்வொர்க்கிற்கு அனுப்பப்படவில்லை.","Local MCP initialize, tools/list and selected documents.list/read passed; no document content was sent over the network."));
  }catch{
   if(brokerRef.current!==broker)return;
   if(!broker.isActive()){
    void refreshDocuments(tr("ஒப்புதல் காலாவதியானது அல்லது ஆவணம் மாறியது. மீண்டும் தேர்ந்தெடுக்கவும்.","Consent expired or the document changed. Review and select again."));
   }else setMessage(tr("ஆவணங்களைச் சரிபார்க்கவும். மொத்த வரம்பு 256 KiB.","Check the selected documents. Analysis is limited to 256 KiB in total."));
  }finally{
   if(brokerRef.current===broker)setBusy(false);
  }
 }
 return <section className="space-y-3 rounded border border-line p-3">
  <h3 className="font-semibold">{tr("தனிப்பட்ட MCP ஒப்புதல்","Private MCP consent")}</h3>
  <p className="text-xs">{tr("தேர்ந்தெடுத்த மறையாக்க ஆவணங்களுக்கு மட்டும் உலாவிக்குள் 5 நிமிட read-only அனுமதி. இந்த broker எந்த network MCP endpoint-க்கும் இணைக்கப்படவில்லை.","Grant a five-minute, read-only, browser-local capability for only the encrypted documents you select. This broker is not connected to any network MCP endpoint.")}</p>
  <button type="button" className="rounded border px-3 py-2 text-sm" disabled={loading||!!broker||!available} onClick={()=>void refreshDocuments()}>{tr("ஆவணப் பட்டியலைப் புதுப்பி","Refresh document list")}</button>
  {loading?<p>{tr("ஆவணங்கள் ஏற்றப்படுகின்றன…","Loading document list…")}</p>:documents.length===0?<p>{tr("தேர்ந்தெடுக்க ஆவணங்கள் இல்லை.","No documents available to select.")}</p>:<div className="max-h-48 space-y-1 overflow-auto">{documents.map(doc=><label key={doc.id} className="flex items-start gap-2 text-sm"><input type="checkbox" checked={selected.includes(doc.id)} disabled={!!broker||(!selected.includes(doc.id)&&selected.length>=20)} onChange={e=>toggle(doc.id,e.target.checked)}/><span>{doc.title} <span className="text-xs text-gray-500">· {tr("பதிப்பு","Revision")} {doc.revision}</span></span></label>)}</div>}
  {!broker?<div className="space-y-2">
   <label className="block text-sm">{tr("அனுமதி வகை","Permission")}
    <select className="block rounded border p-2" value={access} onChange={event=>{
     setConsent(false);setMessage("");setAccess(event.target.value==="read"?"read":event.target.value==="tamil"?"tamil":"statistics");
    }}>
     <option value="tamil">{tr("தமிழ் எழுத்து வகை எண்ணிக்கைகள் மட்டும்","Tamil letter category totals only")}</option>
     <option value="statistics">{tr("மொத்த எண்ணிக்கைகள் மட்டும்","Aggregate counts only")}</option>
     <option value="read">{tr("தலைப்புகள் மற்றும் முழு உரை","Titles and full text")}</option>
    </select>
   </label>
   <p className="text-xs">{selected.length}/20 · {access!=="read"?
    tr("சாதனத்தில் கணக்கிடப்படும். தலைப்பும் உரையும் MCP பதிலில் வராது. மொத்தம் 256 KiB வரை.","Computed locally. MCP receives counts only, without titles or text. Up to 256 KiB total."):
    tr("காட்டப்பட்ட பதிப்புகளின் தலைப்புகளையும் முழு உரையையும் MCP படிக்கலாம்.","MCP can read selected titles and full document text at the displayed revisions.")}</p>
   <label className="flex gap-2 text-sm"><input type="checkbox" disabled={!selected.length} checked={consent} onChange={e=>setConsent(e.target.checked)}/>
    {tr("தேர்ந்தெடுத்த ஆவணப் பதிப்புகளுக்கும் அனுமதிக்கும் ஐந்து நிமிடங்கள் ஒப்புக்கொள்கிறேன்.","I consent to this selection of document revisions and permission for five minutes.")}</label>
   <button className="rounded border px-3 py-2" disabled={!consent||!selected.length||loading} onClick={grant}>{tr("5 நிமிட ஒப்புதல் வழங்கு","Grant 5-minute consent")}</button>
  </div>:<div className="space-y-2">
   <p className="text-xs">{access==="statistics"?"documents.statistics":access==="tamil"?"documents.tamil_counts":"documents.list + documents.read"} · {tr("காலாவதி","Expires")} {new Date(broker.expiresAt).toLocaleTimeString()}</p>
   <button className="rounded border px-3 py-2" disabled={busy} onClick={()=>void verifyScope()}>{access==="tamil"?tr("எழுத்து வகைகளைக் காட்டு","Show Tamil totals"):access==="statistics"?tr("எண்ணிக்கைகளைக் காட்டு","Show counts"):tr("உள்ளக MCP சோதனை","Test local MCP protocol")}</button>
   <button className="rounded border px-3 py-2" onClick={revoke}>{tr("ஒப்புதலைத் திரும்பப் பெறு","Revoke consent")}</button>
  </div>}
  {message&&<p role="status" className="whitespace-pre-line text-sm">{message}</p>}
 </section>;
}
