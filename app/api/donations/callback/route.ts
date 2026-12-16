import {authenticatedDonation,payuConfig,readBoundedBody,verifyCapturedDonation} from "@/lib/donations/payu";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","Content-Type":"text/html; charset=utf-8",
 "X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer",
 "Content-Security-Policy":"default-src 'none'; base-uri 'none'; frame-ancestors 'none'"};
const page=(message:string,status=200)=>new Response(
 "<!doctype html><html lang='ta'><meta charset='utf-8'><meta name='viewport' content='width=device-width, initial-scale=1'><title>EnTamilNadu donation</title><main><h1>"+
 message+"</h1><p><a href='/'>முகப்பு / Return to EnTamilNadu</a></p></main></html>",{status,headers});

export async function POST(request:Request){
 const config=payuConfig();
 if(!config||request.headers.get("content-type")?.split(";")[0]!=="application/x-www-form-urlencoded")
  return page("நன்கொடை முடிவைச் சரிபார்க்க முடியவில்லை / Donation result unavailable",400);
 try{
  const result=authenticatedDonation(config,new URLSearchParams(await readBoundedBody(request,16384)));
  if(!result)return page("நன்கொடை முடிவைச் சரிபார்க்க முடியவில்லை / Donation result unavailable",400);
  if(result.status==="failure"||result.status==="cancelled")
   return page("பணம் செலுத்துதல் நிறைவடையவில்லை / Payment did not complete");
  if(result.status==="success"&&await verifyCapturedDonation(config,result))
   return page(config.mode==="test"?"சோதனை நன்கொடை உறுதி செய்யப்பட்டது / Test donation verified":
    "நன்கொடை உறுதி செய்யப்பட்டது. நன்றி! / Donation verified. Thank you!");
 }catch{
  // Treat an unavailable verification endpoint as unconfirmed.
 }
 return page("பணம் இன்னும் உறுதி செய்யப்படவில்லை. மீண்டும் செலுத்தும் முன் சரிபார்க்கவும். / Payment is unconfirmed. Check its status before paying again.");
}
