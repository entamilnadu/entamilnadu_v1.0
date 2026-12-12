import { z } from "zod";

const entrySchema=z.object({
 id:z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/),
 title_ta:z.string().min(1).max(180),
 summary_ta:z.string().min(1).max(1200),
 category:z.enum(["news","announcements","power","education","schemes","services","safety"]),
 district:z.string().regex(/^[a-z][a-z-]{1,64}$/).nullable(),
 source_url:z.string().url().refine(v=>{try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password&&!u.hash;}catch{return false;}}),
 published_at:z.string().datetime({offset:true}),
 verified_at:z.string().datetime({offset:true}),
 expires_at:z.string().datetime({offset:true}).nullable()
}).strict();
const schema=z.object({version:z.literal(1),updated_at:z.string().datetime({offset:true}),items:z.array(entrySchema).max(300)}).strict();
export type TamizhagamEntry=z.infer<typeof entrySchema>;
export type TamizhagamFeed={items:TamizhagamEntry[];updatedAt:string|null;error:boolean};
const FEED_URL="https://raw.githubusercontent.com/1topstarai/entamilnadu_daily/main/data/latest.json";
export async function fetchTamizhagamFeed():Promise<TamizhagamFeed>{
 try{
  const response=await fetch(FEED_URL,{next:{revalidate:1800},signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw new Error("feed unavailable");
  if(Number(response.headers.get("content-length")||0)>512000)throw new Error("feed too large");
  const data=schema.parse(await response.json());
  const now=Date.now();
  const unique=new Set<string>();
  const items=data.items.filter(item=>{
   if(unique.has(item.id))return false;
   unique.add(item.id);
   if(new Date(item.published_at).getTime()>now+300000)return false;
   if(item.expires_at&&new Date(item.expires_at).getTime()<=now)return false;
   if(new Date(item.verified_at).getTime()>now+300000)return false;
   return true;
  }).sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at)).slice(0,120);
  return {items,updatedAt:data.updated_at,error:false};
 }catch{
  return {items:[],updatedAt:null,error:true};
 }
}
