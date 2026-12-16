import {zipSync,strToU8} from "fflate";
import {MAX_DOCX_TEXT_LENGTH} from "../docx-text";
const xml=(s:string)=>s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
export function exportDocx(text:string,font:string,size:number){
 if(text.length>MAX_DOCX_TEXT_LENGTH||!text.trim()||!Number.isInteger(size)||size<12||size>32)throw Error("Invalid document");
 const body=text.split(/(\r\n|\r|\n|\t)/).map(part=>{
  if(part==="\t")return "<w:tab/>";
  if(part==="\n"||part==="\r"||part==="\r\n")return "<w:br/>";
  return '<w:t xml:space="preserve">'+xml(part)+'</w:t>';
 }).join("");
 const paragraphs='<w:p><w:r><w:rPr><w:rFonts w:ascii="'+xml(font)+'" w:hAnsi="'+xml(font)+'" w:cs="'+xml(font)+
  '"/><w:sz w:val="'+size*2+'"/><w:szCs w:val="'+size*2+'"/><w:lang w:val="ta-IN" w:bidi="ta-IN"/></w:rPr>'+body+"</w:r></w:p>";
 return zipSync({
 "[Content_Types].xml":strToU8('<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
 "_rels/.rels":strToU8('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
 "word/document.xml":strToU8('<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+paragraphs+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:bottom="1134" w:left="1134" w:right="1134"/></w:sectPr></w:body></w:document>')
 });
}
