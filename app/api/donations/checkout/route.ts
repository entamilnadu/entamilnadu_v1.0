import {getFeatureFlags} from "@/lib/server-feature-flags";
import {createDonationCheckout,payuConfig,readBoundedBody} from "@/lib/donations/payu";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store"};

export async function GET(){
 const config=payuConfig();
 const enabled=!!config&&(await getFeatureFlags()).donations;
 return Response.json({enabled,test:enabled&&config?.mode==="test"},{headers});
}

export async function POST(request:Request){
 const config=payuConfig();
 if(!config||!(await getFeatureFlags()).donations||request.headers.get("origin")!==config.origin)
  return Response.json({error:"Donation checkout unavailable"},{status:403,headers});
 if(request.headers.get("content-type")?.split(";")[0]!=="application/json")
  return Response.json({error:"Invalid checkout request"},{status:415,headers});
 try{
  return Response.json(createDonationCheckout(config,JSON.parse(await readBoundedBody(request,2048))),{headers});
 }catch{return Response.json({error:"Check donation details"},{status:400,headers});}
}
