import {z} from "zod";
export const workIds=["thirukkural","aathichudi","thiruvasagam","vel-maaral"] as const;
export type WorkId=typeof workIds[number];
const entrySchema=z.object({id:z.string().min(1).max(80),text:z.string().min(1).max(20000),section:z.string().max(200).optional(),meaningTa:z.string().max(10000).optional(),meaningEn:z.string().max(10000).optional()}).strict();
const editionSchema=z.object({work:z.enum(workIds),edition:z.string().min(1),source:z.string().min(1),rights:z.string().min(1),entries:z.array(entrySchema).min(1).max(10000)}).strict();
export type Edition=z.infer<typeof editionSchema>;
export function validateEdition(raw:unknown):Edition{
 const e=editionSchema.parse(raw);
 if(new Set(e.entries.map(x=>x.id)).size!==e.entries.length)throw Error("Duplicate entry IDs");
 if(e.work==="thirukkural"&&(e.entries.length!==1330||e.entries.some((x,i)=>x.id!==String(i+1))))throw Error("Incomplete or unordered Kural edition");
 return e;
}
export function getVerse(e:Edition,id:string){const entry=e.entries.find(x=>x.id===id);if(!entry)throw Error("Entry not found");return {work:e.work,edition:e.edition,source:e.source,entry};}
export function searchVerses(e:Edition,args:unknown){
 const a=z.object({query:z.string().trim().min(1).max(200),offset:z.number().int().min(0).max(10000).default(0),limit:z.number().int().min(1).max(50).default(20)}).strict().parse(args);
 const q=a.query.normalize("NFC").toLocaleLowerCase("ta");
 const hits=e.entries.filter(x=>[x.id,x.text,x.section,x.meaningTa,x.meaningEn].some(v=>v?.normalize("NFC").toLocaleLowerCase("ta").includes(q)));
 return {work:e.work,edition:e.edition,source:e.source,total:hits.length,entries:hits.slice(a.offset,a.offset+a.limit)};
}
