export async function extractDocxText(file:File):Promise<string>{
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(bytes.length>5*1024*1024||bytes[0]!==80||bytes[1]!==75||bytes[2]!==3||bytes[3]!==4)throw new Error("செல்லுபடியாகும் DOCX கோப்பு தேவை.");
 const {Unzip,UnzipInflate}=await import("fflate");
 const chunks:Uint8Array[]=[];let size=0,found=false,finished=false,entries=0;
 const zip=new Unzip(entry=>{
 if(++entries>1000)throw new Error("DOCX கோப்பில் அதிகமான ZIP பதிவுகள்.");
 if(entry.name!=="word/document.xml")return;
 if(found)throw new Error("Duplicate document XML");
 found=true;
 if(entry.originalSize!==undefined&&entry.originalSize>2000000)throw new Error("DOCX XML அளவு அதிகம்.");
 entry.ondata=(err,data,final)=>{if(err)throw err;size+=data.length;if(size>2000000)throw new Error("DOCX XML அளவு அதிகம்.");chunks.push(data);if(final)finished=true;};
 entry.start();
 });
 zip.register(UnzipInflate);
 for(let i=0;i<bytes.length;i+=4096)zip.push(bytes.subarray(i,i+4096),i+4096>=bytes.length);
 if(!found||!finished)throw new Error("DOCX உரை கிடைக்கவில்லை.");
 const xmlBytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){xmlBytes.set(chunk,offset);offset+=chunk.length;}
 const xml=new TextDecoder("utf-8",{fatal:true}).decode(xmlBytes);
 if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw new Error("Unsafe XML");
 const doc=new DOMParser().parseFromString(xml,"application/xml");
 if(doc.getElementsByTagName("parsererror").length)throw new Error("Invalid DOCX XML");
 const ns="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
 const paragraphs=Array.from(doc.getElementsByTagNameNS(ns,"p"));
 const lines:string[]=[];let length=0;
 for(const p of paragraphs){const text=Array.from(p.getElementsByTagNameNS(ns,"t")).map(t=>t.textContent||"").join("");if(text.trim()){length+=text.length+1;if(length>30000)throw new Error("DOCX உரை 30,000 எழுத்துகளை மீறுகிறது.");lines.push(text);}}
 if(!lines.length)throw new Error("DOCX உரை கிடைக்கவில்லை.");
 return lines.join("\n");
}
