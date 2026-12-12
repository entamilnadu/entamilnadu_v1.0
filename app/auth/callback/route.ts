import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";

export async function GET(req:Request){
 const url=new URL(req.url);
 const code=url.searchParams.get("code");
 const requestedNext=url.searchParams.get("next")||"/";
 let destination="/";
 try{
  const candidate=new URL(requestedNext,url.origin);
  if(candidate.origin===url.origin&&!requestedNext.startsWith("//")&&!requestedNext.includes("\\"))destination=candidate.pathname+candidate.search+candidate.hash;
 }catch{}
 const supabase=await createClient();
 if(code&&supabase){
  const {error}=await supabase.auth.exchangeCodeForSession(code);
  if(!error)return NextResponse.redirect(new URL(destination,url.origin));
 }
 return NextResponse.redirect(new URL("/?auth=error",url.origin));
}
