import {z} from "zod";
import {accountDocumentStorage} from "@/lib/tamil-docs/account-storage";
import type {VaultSession} from "@/lib/desktop-vault/session";
export const PRIVATE_MCP_MAX_CONSENT_MS=5*60*1000;
const readArgs=z.object({documentId:z.string().uuid()}).strict();
const readTool={name:"documents.read",description:"Read one document explicitly selected by the account owner for this short-lived local session.",inputSchema:{type:"object",properties:{documentId:{type:"string",format:"uuid"}},required:["documentId"],additionalProperties:false}};
export type PrivateMcpConsentSession={
 owner:string;expiresAt:number;isActive:()=>boolean;listTools:()=>typeof readTool[];callTool:(name:string,args:unknown)=>Promise<{content:{type:"text";text:string}[];isError:false}>;revoke:()=>void;
};
export function createPrivateMcpConsentSession(input:{owner:string;vaultKey:CryptoKey;session:VaultSession;epoch:number;documentIds:string[];confirmed:boolean;ttlMs?:number;clock?:()=>number}):PrivateMcpConsentSession{
 const {owner,vaultKey,session,epoch}=input;
 if(!input.confirmed)throw Error("Explicit private MCP consent required");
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
  listTools:()=>active()?[{...readTool,inputSchema:{...readTool.inputSchema,properties:{...readTool.inputSchema.properties}}}]:[],
  async callTool(name,args){
   if(!active())throw Error("Private MCP consent expired, revoked or vault locked");
   if(name!=="documents.read")throw Error("Private MCP tool not granted");
   const input=readArgs.parse(args);
   if(!allowed.has(input.documentId))throw Error("Document is outside the explicit consent scope");
   const [document]=await storage.readDocuments([input.documentId]);
   if(!active())throw Error("Private MCP consent expired during document read");
   if(!document)throw Error("Selected document is unavailable in this account");
   return {content:[{type:"text",text:JSON.stringify({id:document.id,title:document.title,text:document.text,updated:document.updated})}],isError:false};
  },
  revoke(){revoked=true;allowed.clear();}
 };
}
