export const MAX_DOCX_TEXT_LENGTH=30000;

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
 const root=doc.documentElement;
 if(root.namespaceURI!==ns||root.localName!=="document")throw Error("Invalid Word document");
 const body=Array.from(root.children).find(node=>node.namespaceURI===ns&&node.localName==="body");
 if(!body)throw Error("Missing document body");
 const parts:string[]=[];let length=0,paragraphs=0;
 function append(value:string){
  length+=value.length;
  if(length>MAX_DOCX_TEXT_LENGTH)throw Error("DOCX உரை 30,000 எழுத்துகளை மீறுகிறது.");
  parts.push(value);
 }
 const walker=doc.createTreeWalker(body,NodeFilter.SHOW_ELEMENT,{acceptNode(node){
  const el=node as Element;
  if(el.namespaceURI!==ns||["del","moveFrom","drawing","pict","object"].includes(el.localName))return NodeFilter.FILTER_REJECT;
  if(el.localName==="r"&&el.getElementsByTagNameNS(ns,"vanish").length)return NodeFilter.FILTER_REJECT;
  return NodeFilter.FILTER_ACCEPT;
 }});
 for(let node=walker.nextNode();node;node=walker.nextNode()){
  const el=node as Element;
  if(el.localName==="p"){if(paragraphs++)append("\n");}
  else if(el.localName==="t")append(el.textContent||"");
  else if(el.localName==="tab")append("\t");
  else if(el.localName==="br"||el.localName==="cr")append("\n");
 }
 const text=parts.join("");
 if(!paragraphs||!text.trim())throw Error("DOCX உரை கிடைக்கவில்லை.");
 return text;
}
