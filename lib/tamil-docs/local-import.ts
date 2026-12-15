import {z} from "zod";
import {documentSchema} from "./storage";

const backup=z.object({version:z.literal(1),document:documentSchema}).strict();
export async function readLocalDocument(file:File){
 if(file.size>6000000||!/\.(txt|json|docx)$/i.test(file.name))throw Error("Unsupported import");
 let title=file.name.slice(0,200),text:string;
 if(/\.docx$/i.test(file.name)){
  text=await (await import("../docx-text")).extractDocxText(file);
 }else{
  text=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());
  if(/\.json$/i.test(file.name)){
   const parsed=backup.parse(JSON.parse(text));
   ({title,text}=parsed.document);
  }
 }
 if(!title.trim()||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)||text.length>1000000)
  throw Error("Invalid document");
 return {title,text};
}
