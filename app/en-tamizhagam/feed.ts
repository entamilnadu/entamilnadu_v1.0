import { z } from "zod";
import {districtIds,districts} from "./districts";
import {sourceDomain} from "./presentation";
const entrySchema=z.object({
 id:z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/),
 title_ta:z.string().trim().min(1).max(180),
 summary_ta:z.string().trim().min(1).max(1200),
 category:z.enum(["news","announcements","power","education","schemes","services","safety"]),
 district:z.string().refine(v=>districtIds.has(v),"Unknown Tamil Nadu district").nullable(),
 source_url:z.string().url().refine(v=>{try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password&&!u.hash&&u.hostname.includes(".")&&u.hostname!=="localhost"&&!u.hostname.endsWith(".localhost")&&!/^\d{1,3}(\.\d{1,3}){3}$/.test(u.hostname);}catch{return false;}}),
 published_at:z.string().datetime({offset:true}),
 verified_at:z.string().datetime({offset:true}),
 expires_at:z.string().datetime({offset:true}).nullable()
}).strict();
const envelopeSchema=z.object({version:z.literal(1),updated_at:z.string().datetime({offset:true}),items:z.array(z.unknown()).max(300)}).strict();
export type TamizhagamEntry=z.infer<typeof entrySchema>;
export type DistrictCoverage={covered:number;total:number;missing:string[];statewide:number;sourceCount:number};
export type TamizhagamFeed={items:TamizhagamEntry[];updatedAt:string|null;error:boolean;coverage:DistrictCoverage|null;rejectedCount:number;filteredCount:number};
const FEED_URL="https://raw.githubusercontent.com/1topstarai/entamilnadu_daily/main/data/latest.json";
const MAX_FEED_BYTES=512000;
function emptyFeed(error:boolean):TamizhagamFeed{return {items:[],updatedAt:null,error,coverage:null,rejectedCount:0,filteredCount:0};}
function coverageFor(items:TamizhagamEntry[]):DistrictCoverage{
 const present=new Set(items.map(item=>item.district).filter((id):id is string=>!!id));
 const sources=new Set(items.map(item=>sourceDomain(item.source_url)));
 return {covered:present.size,total:districts.length,missing:districts.filter(([id])=>!present.has(id)).map(([id])=>id),statewide:items.filter(item=>item.district===null).length,sourceCount:sources.size};
}
export function parseTamizhagamFeed(value:unknown,now=Date.now()):TamizhagamFeed{
 const data=envelopeSchema.parse(value);
 if(Date.parse(data.updated_at)>now+300000)throw new Error("Feed update timestamp is in the future");
 const unique=new Set<string>(),items:TamizhagamEntry[]=[];
 let rejectedCount=0,filteredCount=0;
 for(const raw of data.items){
  const parsed=entrySchema.safeParse(raw);
  if(!parsed.success){rejectedCount++;continue;}
  const item=parsed.data;
  const published=Date.parse(item.published_at),verified=Date.parse(item.verified_at),expires=item.expires_at?Date.parse(item.expires_at):null;
  if(published>now+300000||verified>now+300000||verified<published){filteredCount++;continue;}
  if(expires!==null&&(expires<=now||expires<published)){filteredCount++;continue;}
  // Only an eligible item may claim an ID; an expired/future duplicate must not
  // suppress a later valid revision of the same notice.
  if(unique.has(item.id)){filteredCount++;continue;}
  unique.add(item.id);
  items.push(item);
 }
 items.sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at));
 const visible=items.slice(0,120);
 filteredCount+=Math.max(0,items.length-visible.length);
 return {items:visible,updatedAt:data.updated_at,error:false,coverage:coverageFor(visible),rejectedCount,filteredCount};
}
export async function readBoundedFeedJson(response:Response):Promise<unknown>{
 const declared=Number(response.headers.get("content-length")??"0");
 if(Number.isFinite(declared)&&declared>MAX_FEED_BYTES)throw new Error("Feed too large");
 const reader=response.body?.getReader();
 if(!reader){const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.byteLength>MAX_FEED_BYTES)throw new Error("Feed too large");return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));}
 const chunks:Uint8Array[]=[];let total=0;
 try{
  for(;;){const next=await reader.read();if(next.done)break;total+=next.value.byteLength;if(total>MAX_FEED_BYTES){await reader.cancel().catch(()=>{});throw new Error("Feed too large");}chunks.push(next.value);}
 }finally{reader.releaseLock();}
 const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
 return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
}
export async function fetchTamizhagamFeed():Promise<TamizhagamFeed>{
 try{
  const response=await fetch(FEED_URL,{next:{revalidate:1800},signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw new Error("Feed unavailable");
  return parseTamizhagamFeed(await readBoundedFeedJson(response));
 }catch{return emptyFeed(true);}
}
