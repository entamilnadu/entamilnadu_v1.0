const escapeHtml=(value:string)=>value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

export function downloadName(title:string,extension:string){
 let base=title.replace(/[\x00-\x1f\x7f\\/:*?"<>|]/g,"_").trim().replace(/[. ]+$/g,"");
 if(/^(?:CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])(?:\.|$)/i.test(base))base="_"+base;
 return (base||"tamil-document")+"."+extension;
}

export function renderDocumentHtml(title:string,text:string,language:"ta"|"en"){
 return '<!doctype html><html lang="'+language+'"><head><meta charset="utf-8"><title>'+escapeHtml(title)+
  '</title></head><body style="white-space:pre-wrap;overflow-wrap:anywhere">'+escapeHtml(text)+'</body></html>';
}
