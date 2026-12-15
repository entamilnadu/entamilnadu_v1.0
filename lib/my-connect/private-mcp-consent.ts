import {textStatistics} from "../local-utilities";
import {z} from "zod";
import {accountDocumentStorage} from "@/lib/tamil-docs/account-storage";
import type {VaultSession} from "@/lib/desktop-vault/session";
export const PRIVATE_MCP_MAX_CONSENT_MS=5*60*1000;
export const PRIVATE_MCP_MAX_DOCUMENT_BYTES=256*1024;
const encoder=new TextEncoder();
const listArgs=z.object({}).strict();
const readArgs=z.object({documentId:z.string().uuid()}).strict();
const listTool={name:"documents.list",description:"List metadata only for documents explicitly selected by the account owner for this short-lived local session.",inputSchema:{type:"object",properties:{},additionalProperties:false}} as const;
const readTool={name:"documents.read",description:"Read one explicitly selected document. Local MCP responses are limited to 256 KiB per document.",inputSchema:{type:"object",properties:{documentId:{type:"string",format:"uuid"}},required:["documentId"],additionalProperties:false}} as const;
const statisticsTool={name:"documents.statistics",description:"Aggregate text counts for the consented selection without titles, IDs or content.",inputSchema:{type:"object",properties:{},additionalProperties:false}} as const;
export type PrivateMcpTool=typeof statisticsTool|typeof listTool|typeof readTool;
export type PrivateMcpConsentSession={
 owner:string;expiresAt:number;isActive:()=>boolean;listTools:()=>PrivateMcpTool[];
 callTool:(name:string,args:unknown)=>Promise<{content:{type:"text";text:string}[];isError:false}>;revoke:()=>void;
};
export function createPrivateMcpConsentSession(input:{owner:string;vaultKey:CryptoKey;session:VaultSession;epoch:number;documentIds:string[];access:"statistics"|"read";confirmed:boolean;ttlMs?:number;clock?:()=>number}):PrivateMcpConsentSession{
 const {owner,vaultKey,session,epoch,access}=input;
 if(access!=="statistics"&&access!=="read")throw Error("Select a private MCP scope");
 if(session.ownerId!==owner||session.documentKey!==vaultKey)throw Error("Vault account or key mismatch");
 if(input.confirmed!==true)throw Error("Explicit private MCP consent required");
 if(!owner||owner.length>128||!Number.isSafeInteger(epoch)||epoch<0||!session.isCurrentEpoch(epoch))throw Error("Unlocked account session required");
 const ids=z.array(z.string().uuid()).min(1).max(20).parse(input.documentIds);
 const allowed=new Set(ids);
 if(allowed.size!==ids.length)throw Error("Duplicate document consent scope");
 const ttl=input.ttlMs??PRIVATE_MCP_MAX_CONSENT_MS;
 if(!Number.isSafeInteger(ttl)||ttl<1000||ttl>PRIVATE_MCP_MAX_CONSENT_MS)throw Error("Private MCP consent duration exceeds policy");
 const clock=input.clock??Date.now,expiresAt=clock()+ttl;
 let revoked=false;
 const active=()=>!revoked&&clock()<expiresAt&&session.isCurrentEpoch(epoch);
 const storage=accountDocumentStorage(owner,vaultKey,active);
 return {
  owner,expiresAt,isActive:active,
  listTools:()=>active()?structuredClone(access==="statistics"?[statisticsTool]:[listTool,readTool]):[],
  async callTool(name,args){
   if(!active())throw Error("Private MCP consent expired, revoked or vault locked");
   if(access==="statistics"){
    if(name!=="documents.statistics")throw Error("Private MCP tool not granted");
    listArgs.parse(args);
    const texts:string[]=[];
    let size=0;
    for(const id of allowed){
     const [doc]=await storage.readDocuments([id]);
     if(!active()||!doc)throw Error("Selection unavailable or consent expired");
     size+=encoder.encode(doc.text).length;
     if(size>PRIVATE_MCP_MAX_DOCUMENT_BYTES)throw Error("Selection exceeds local analysis limit");
     texts.push(doc.text);
    }
    const result=textStatistics(texts);
    if(!active())throw Error("Consent expired during analysis");
    return {content:[{type:"text",text:JSON.stringify(result)}],isError:false};
   }
   if(name==="documents.list"){
    listArgs.parse(args);
    const documents=await storage.readDocuments([...allowed]);
    if(!active())throw Error("Private MCP consent expired during document listing");
    return {content:[{type:"text",text:JSON.stringify(documents.map(({id,title,updated})=>({id,title,updated})))}],isError:false};
   }
   if(name==="documents.read"){
    const input=readArgs.parse(args);
    if(!allowed.has(input.documentId))throw Error("Document is outside the explicit consent scope");
    const [document]=await storage.readDocuments([input.documentId]);
    if(!active())throw Error("Private MCP consent expired during document read");
    if(!document)throw Error("Selected document is unavailable in this account");
    if(encoder.encode(document.text).byteLength>PRIVATE_MCP_MAX_DOCUMENT_BYTES)throw Error("Document exceeds local MCP response limit");
    return {content:[{type:"text",text:JSON.stringify({id:document.id,title:document.title,text:document.text,updated:document.updated})}],isError:false};
   }
   throw Error("Private MCP tool not granted");
  },
  revoke(){revoked=true;allowed.clear();}
 };
}
