import {NextRequest} from "next/server";
import {checkRateLimit} from "@/lib/rate-limit";
export const runtime="nodejs";
const MAX=4*1024*1024;
export async function POST(req:NextRequest){
 const declared=Number(req.headers.get("content-length")||0);
 if(declared>MAX+65536)return Response.json({error:"Audio exceeds 4 MB."},{status:413});
 const quota=await checkRateLimit("transcribe:"+(req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown"),5);
 if(!quota.allowed)return Response.json({error:"Audio quota exceeded."},{status:429});
 const form=await req.formData().catch(()=>null),file=form?.get("file"),language=form?.get("language");
 if(!(file instanceof File)||!file.size||file.size>MAX)return Response.json({error:"Select audio up to 4 MB."},{status:400});
 if(language!=="ta"&&language!=="en")return Response.json({error:"Invalid language."},{status:400});
 const ext=file.name.split(".").pop()?.toLowerCase();
 const b=new Uint8Array(await file.slice(0,16).arrayBuffer());const ascii=(a:number,z:number)=>String.fromCharCode(...b.slice(a,z));
 const valid=ext==="wav"?ascii(0,4)==="RIFF"&&ascii(8,12)==="WAVE":ext==="mp3"?ascii(0,3)==="ID3"||(b[0]===255&&(b[1]&224)===224):ext==="m4a"?ascii(4,8)==="ftyp":false;
 if(!valid)return Response.json({error:"Unsupported audio format."},{status:415});
 const key=process.env.GROQ_API_KEYS?.split(",").map(k=>k.trim()).find(Boolean);
 if(!key)return Response.json({error:"Audio provider not configured."},{status:503});
 const payload=new FormData();payload.append("file",file,"audio."+ext);payload.append("model","whisper-large-v3");payload.append("language",language);payload.append("response_format","json");
 try{const response=await fetch("https://api.groq.com/openai/v1/audio/transcriptions",{method:"POST",headers:{Authorization:"Bearer "+key},body:payload,signal:AbortSignal.timeout(60000)});if(!response.ok)return Response.json({error:"Audio provider unavailable."},{status:502});const data=await response.json();if(typeof data.text!=="string"||!data.text.trim()||data.text.length>30000)return Response.json({error:"Empty or oversized transcript."},{status:422});return Response.json({text:data.text.normalize("NFC")});}catch{return Response.json({error:"Transcription failed."},{status:502});}
}
