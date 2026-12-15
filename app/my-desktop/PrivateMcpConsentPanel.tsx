"use client";
import {useEffect,useRef,useState} from "react";
import type {VaultSession} from "@/lib/desktop-vault/session";
import {accountDocumentStorage} from "@/lib/tamil-docs/account-storage";
import {createPrivateMcpConsentSession,type PrivateMcpConsentSession} from "@/lib/my-connect/private-mcp-consent";
import {createPrivateMcpProtocol} from "@/lib/my-connect/private-mcp-protocol";
type Choice={id:string;title:string;updated:number};
export default function PrivateMcpConsentPanel({owner,vaultKey,session,epoch,language}:{owner:string;vaultKey:CryptoKey;session:VaultSession;epoch:number;language:"ta"|"en"}){
 const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const [documents,setDocuments]=useState<Choice[]>([]);
 const [selected,setSelected]=useState<string[]>([]);
 const [consent,setConsent]=useState(false);
 const [broker,setBroker]=useState<PrivateMcpConsentSession|null>(null);
 const [loading,setLoading]=useState(true);
 const [message,setMessage]=useState("");
 const brokerRef=useRef<PrivateMcpConsentSession|null>(null);
 useEffect(()=>{
  let live=true;
  const hidden=()=>{if(document.visibilityState!=="visible"){brokerRef.current?.revoke();brokerRef.current=null;setBroker(null);setConsent(false);setMessage(tr("தாவல் மறைக்கப்பட்டது; தனிப்பட்ட MCP ஒப்புதல் திரும்பப் பெறப்பட்டது.","Tab hidden; private MCP consent revoked."));}};
  document.addEventListener("visibilitychange",hidden);
  setLoading(true);
  accountDocumentStorage(owner,vaultKey,()=>session.isCurrentEpoch(epoch)).listDocuments().then(docs=>{
   if(live&&session.isCurrentEpoch(epoch))setDocuments(docs.map(({id,title,updated})=>({id,title,updated})));
  }).catch(error=>{if(live)setMessage(error instanceof Error?error.message:"Private documents unavailable");})
   .finally(()=>{if(live)setLoading(false);});
  return()=>{live=false;document.removeEventListener("visibilitychange",hidden);brokerRef.current?.revoke();brokerRef.current=null;};
 },[owner,vaultKey,session,epoch]);
 useEffect(()=>{
  if(!broker)return;
  const timer=window.setInterval(()=>{
   if(!broker.isActive()){
    broker.revoke();brokerRef.current=null;setBroker(null);setConsent(false);
    setMessage(tr("ஒப்புதல் காலாவதியானது அல்லது பெட்டகம் பூட்டப்பட்டது.","Consent expired or the vault was locked."));
   }
  },1000);
  return()=>window.clearInterval(timer);
 },[broker]);
 function toggle(id:string,checked:boolean){setSelected(old=>checked?[...old.filter(x=>x!==id),id]:old.filter(x=>x!==id));}
 function grant(){
  if(!consent||!selected.length||!session.isCurrentEpoch(epoch))return;
  try{
   brokerRef.current?.revoke();
   const next=createPrivateMcpConsentSession({owner,vaultKey,session,epoch,documentIds:selected,confirmed:true,ttlMs:5*60*1000});
   brokerRef.current=next;setBroker(next);setConsent(false);
   setMessage(tr("தேர்ந்தெடுத்த ஆவணங்களுக்கு மட்டும் 5 நிமிட உள்ளக MCP ஒப்புதல் வழங்கப்பட்டது.","Five-minute local MCP consent granted for the selected documents only."));
  }catch(error){setMessage(error instanceof Error?error.message:"Could not grant private MCP consent");}
 }
 function revoke(){
  brokerRef.current?.revoke();brokerRef.current=null;setBroker(null);setConsent(false);
  setMessage(tr("தனிப்பட்ட MCP ஒப்புதல் திரும்பப் பெறப்பட்டது.","Private MCP consent revoked."));
 }
 async function verifyScope(){
  if(!broker||!selected[0])return;
  try{
   const protocol=createPrivateMcpProtocol(broker);
   const init=await protocol.handle({jsonrpc:"2.0",id:1,method:"initialize",params:{protocolVersion:"2026-07-28",capabilities:{},clientInfo:{name:"entamilnadu-my-connect",version:"1.0.0"}}});
   if(!init||!("result" in init))throw Error("Local MCP initialize failed");
   await protocol.handle({jsonrpc:"2.0",method:"notifications/initialized"});
   const listed=await protocol.handle({jsonrpc:"2.0",id:2,method:"tools/list"});
   if(!listed||!("result" in listed))throw Error("Local MCP tools/list failed");
   const tools=(listed.result as {tools:{name:string}[]}).tools;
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
   setMessage(tr("உள்ளக MCP initialize, tools/list, தேர்ந்தெடுத்த documents.list/read அனைத்தும் சரிபார்க்கப்பட்டன; எந்தத் தரவும் நெட்வொர்க்கிற்கு அனுப்பப்படவில்லை.","Local MCP initialize, tools/list and selected documents.list/read passed; no document content was sent over the network."));
  }catch(error){setMessage(error instanceof Error?error.message:"Private MCP access denied");}
 }
 return <section className="space-y-3 rounded border border-line p-3">
  <h3 className="font-semibold">{tr("தனிப்பட்ட MCP ஒப்புதல்","Private MCP consent")}</h3>
  <p className="text-xs">{tr("தேர்ந்தெடுத்த மறையாக்க ஆவணங்களுக்கு மட்டும் உலாவிக்குள் 5 நிமிட read-only அனுமதி. இந்த broker எந்த network MCP endpoint-க்கும் இணைக்கப்படவில்லை.","Grant a five-minute, read-only, browser-local capability for only the encrypted documents you select. This broker is not connected to any network MCP endpoint.")}</p>
  {loading?<p>{tr("ஆவணங்கள் ஏற்றப்படுகின்றன…","Loading document list…")}</p>:documents.length===0?<p>{tr("தேர்ந்தெடுக்க ஆவணங்கள் இல்லை.","No documents available to select.")}</p>:<div className="max-h-48 space-y-1 overflow-auto">{documents.map(doc=><label key={doc.id} className="flex items-start gap-2 text-sm"><input type="checkbox" checked={selected.includes(doc.id)} disabled={!!broker} onChange={e=>toggle(doc.id,e.target.checked)}/><span>{doc.title}</span></label>)}</div>}
  {!broker?<div className="space-y-2"><label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>{tr("தேர்ந்தெடுத்த ஆவணங்களின் வாசிப்பை மட்டும் உள்ளக MCP கருவிக்கு 5 நிமிடங்கள் வழங்க நான் வெளிப்படையாக ஒப்புக்கொள்கிறேன்.","I explicitly consent to give the local MCP tool read-only access to only these selected documents for five minutes.")}</span></label><button className="rounded border px-3 py-2" disabled={!consent||selected.length===0||loading} onClick={grant}>{tr("5 நிமிட ஒப்புதல் வழங்கு","Grant 5-minute consent")}</button></div>:<div className="space-y-2"><p role="status" className="text-xs">{tr("செயலில் உள்ள கருவி: documents.list + documents.read · தேர்ந்தெடுத்த ஆவணங்கள் மட்டும் · காலாவதி: ","Active tool: documents.list + documents.read · selected documents only · expires: ")+new Date(broker.expiresAt).toLocaleTimeString()}</p><div className="flex flex-wrap gap-2"><button className="rounded border px-3 py-2" onClick={()=>void verifyScope()}>{tr("உள்ளக MCP சோதனை","Test local MCP protocol")}</button><button className="rounded border px-3 py-2" onClick={revoke}>{tr("ஒப்புதலைத் திரும்பப் பெறு","Revoke consent")}</button></div></div>}
  {message&&<p role="status" className="text-xs">{message}</p>}
 </section>;
}
