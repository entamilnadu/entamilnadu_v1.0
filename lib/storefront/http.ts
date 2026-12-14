import {NextResponse} from "next/server";
export async function readBoundedJson(request:Request,maxBytes:number):Promise<{ok:true;value:Record<string,unknown>}|{ok:false;response:NextResponse}>{
 const length=Number(request.headers.get("content-length")||0);
 if(Number.isFinite(length)&&length>maxBytes)return {ok:false,response:NextResponse.json({error:"Request body too large."},{status:413})};
 let raw:string;try{raw=await request.text();}catch{return {ok:false,response:NextResponse.json({error:"Invalid request body."},{status:400})};}
 if(new TextEncoder().encode(raw).byteLength>maxBytes)return {ok:false,response:NextResponse.json({error:"Request body too large."},{status:413})};
 let value:unknown;try{value=JSON.parse(raw);}catch{return {ok:false,response:NextResponse.json({error:"Invalid JSON."},{status:400})};}
 if(!value||typeof value!=="object"||Array.isArray(value))return {ok:false,response:NextResponse.json({error:"Expected a JSON object."},{status:400})};
 return {ok:true,value:value as Record<string,unknown>};
}
export const noStore={"Cache-Control":"no-store, max-age=0","Referrer-Policy":"no-referrer"};
export const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
