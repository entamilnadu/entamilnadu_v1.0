import {createHash,createHmac,randomBytes,timingSafeEqual} from "node:crypto";
import {z} from "zod";

const PRODUCT="EnTamilNadu voluntary donation";
const sha=(value:string)=>createHash("sha512").update(value).digest("hex");
const joined=(fields:string[])=>fields.join("|");
const field=(max:number)=>z.string().trim().min(1).max(max).regex(/^[^|\u0000-\u001f\u007f]+$/);
const donorSchema=z.object({
 amount:z.string().max(8),
 name:field(60),
 email:field(120).pipe(z.string().email()),
 phone:z.string().trim().regex(/^\+?[0-9]{10,15}$/)
}).strict();

export function donationPaise(value:string){
 if(!/^\d{1,5}(\.\d{1,2})?$/.test(value))throw Error("Invalid INR amount");
 const [whole,fraction=""]=value.split(".");
 const paise=Number(whole)*100+Number(fraction.padEnd(2,"0"));
 if(paise<1000||paise>1000000)throw Error("Donation outside limits");
 return paise;
}

export function payuConfig(env:NodeJS.ProcessEnv=process.env){
 const mode=env.PAYU_DONATIONS_MODE,key=env.PAYU_MERCHANT_KEY,salt=env.PAYU_MERCHANT_SALT,origin=env.PAYU_DONATIONS_ORIGIN;
 if((mode!=="test"&&mode!=="live")||!key||!salt||!origin||/[|\s]/.test(key+salt))return null;
 try{
  const url=new URL(origin);
  if(url.protocol!=="https:"||url.origin!==origin)return null;
 }catch{return null;}
 return {
  mode,key,salt,origin,
  action:mode==="test"?"https://test.payu.in/_payment":"https://secure.payu.in/_payment",
  verifyUrl:mode==="test"?"https://test.payu.in/merchant/postservice.php?form=2":"https://info.payu.in/merchant/postservice.php?form=2"
 };
}
type Config=NonNullable<ReturnType<typeof payuConfig>>;

function donationTag(config:Config,txnid:string,amount:string){
 return createHmac("sha256",config.salt).update(joined(["entamilnadu-donation-v1",config.mode,config.key,txnid,amount])).digest("hex");
}
function sameHash(provided:string,expected:string){
 if(provided.length!==expected.length||!/^[0-9a-f]+$/i.test(provided))return false;
 return timingSafeEqual(Buffer.from(provided,"hex"),Buffer.from(expected,"hex"));
}

export function createDonationCheckout(config:Config,input:unknown){
 const donor=donorSchema.parse(input);
 const amount=(donationPaise(donor.amount)/100).toFixed(2);
 const txnid="don"+randomBytes(10).toString("hex");
 const udf1=donationTag(config,txnid,amount);
 const callback=config.origin+"/api/donations/callback";
 const fields={
  key:config.key,txnid,amount,productinfo:PRODUCT,firstname:donor.name,email:donor.email,
  phone:donor.phone,surl:callback,furl:callback,udf1,
  hash:sha(joined([config.key,txnid,amount,PRODUCT,donor.name,donor.email,udf1,...Array<string>(9).fill(""),config.salt]))
 };
 return {action:config.action,fields};
}

export function authenticatedDonation(config:Config,form:URLSearchParams){
 const required=["txnid","amount","productinfo","firstname","email","key","udf1","status","hash"] as const;
 for(const name of required)if(form.getAll(name).length!==1)return null;
 const get=(name:string)=>form.get(name)??"";
 const txnid=get("txnid"),amount=get("amount"),status=get("status"),udf1=get("udf1");
 if(!/^don[0-9a-f]{20}$/.test(txnid)||get("productinfo")!==PRODUCT||get("key")!==config.key||
    !["success","failure","pending","cancelled"].includes(status))return null;
 let canonicalAmount:string;
 try{canonicalAmount=(donationPaise(amount)/100).toFixed(2);}catch{return null;}
 if(!sameHash(udf1,donationTag(config,txnid,canonicalAmount)))return null;
 for(const name of ["udf2","udf3","udf4","udf5","additionalCharges","additional_charges"])
  if(form.getAll(name).length>1)return null;
 if(["udf2","udf3","udf4","udf5"].some(name=>get(name)!==""))return null;
 const extras=form.getAll("additionalCharges").concat(form.getAll("additional_charges"));
 if(extras.length>1||extras.some(value=>value!==""&&!/^\d{1,8}(\.\d{1,2})?$/.test(value)))return null;
 const hash=sha(joined([
  ...(extras[0]?[extras[0]]:[]),config.salt,status,...Array<string>(9).fill(""),udf1,
  get("email"),get("firstname"),PRODUCT,amount,txnid,config.key
 ]));
 return sameHash(get("hash"),hash)?{txnid,amount:canonicalAmount,status}:null;
}

export async function verifyCapturedDonation(config:Config,donation:{txnid:string;amount:string},transport:typeof fetch=fetch){
 const command="verify_payment";
 const response=await transport(config.verifyUrl,{
  method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(8000),
  body:new URLSearchParams({key:config.key,command,var1:donation.txnid,
   hash:sha(joined([config.key,command,donation.txnid,config.salt]))})
 });
 if(!response.ok)return false;
 const text=await readBoundedBody(response,65536);
 const result=JSON.parse(text);
 const row=result?.transaction_details?.[donation.txnid];
 if(String(result?.status)!=="1"||row?.txnid!==donation.txnid||row.productinfo!==PRODUCT||
   row.status!=="success"||row.unmappedstatus!=="captured"||!row.mihpayid)return false;
 try{
  return donationPaise(String(row.amt))===donationPaise(donation.amount)&&
   (row.transaction_amount==null||donationPaise(String(row.transaction_amount))===donationPaise(donation.amount));
 }catch{return false;}
}

export async function readBoundedBody(message:Request|Response,max:number){
 if(!message.body)throw Error("Missing body");
 const reader=message.body.getReader();
 const decoder=new TextDecoder("utf-8",{fatal:true});
 let bytes=0,text="";
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(done)return text+decoder.decode();
   bytes+=value.byteLength;
   if(bytes>max){await reader.cancel();throw Error("Body exceeds limit");}
   text+=decoder.decode(value,{stream:true});
  }
 }finally{reader.releaseLock();}
}
