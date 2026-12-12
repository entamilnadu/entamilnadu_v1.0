export async function extractPdfText(file:File):Promise<string>{
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(bytes.length>5*1024*1024||new TextDecoder().decode(bytes.slice(0,5))!=="%PDF-")throw new Error("செல்லுபடியாகும் PDF கோப்பு தேவை.");
 const pdfjs=await import("pdfjs-dist");
 pdfjs.GlobalWorkerOptions.workerSrc=new URL("pdfjs-dist/build/pdf.worker.min.mjs",import.meta.url).toString();
 const task=pdfjs.getDocument({data:bytes,isEvalSupported:false,disableFontFace:true,useSystemFonts:false,stopAtErrors:true});
 try{
 const pdf=await task.promise;
 if(pdf.numPages>50)throw new Error("அதிகபட்சம் 50 PDF பக்கங்கள்.");
 const pages:string[]=[];let length=0;
 for(let i=1;i<=pdf.numPages;i++){
 const page=await pdf.getPage(i);
 try{const content=await page.getTextContent();const text=content.items.map(item=>"str" in item?item.str+(item.hasEOL?"\n":" "):"").join("").trim();
 if(text){const section="[பக்கம் "+i+"]\n"+text;length+=section.length+2;if(length>30000)throw new Error("PDF உரை 30,000 எழுத்துகளை மீறுகிறது.");pages.push(section);}}finally{page.cleanup();}
 }
 return pages.join("\n\n");
 }catch(e){if(e instanceof Error&&e.name==="PasswordException")throw new Error("கடவுச்சொல் பாதுகாப்புள்ள PDF ஆதரிக்கப்படவில்லை.");throw e;}finally{await task.destroy();}
}
