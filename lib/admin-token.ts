import {createHash,timingSafeEqual} from "node:crypto";

/** Shared fail-closed bearer-token policy for Super Admin server endpoints. */
export function isValidPlatformAdminRequest(request:Request,secret:string|undefined):boolean{
 if(typeof secret!=="string"||secret.length<32)return false;
 const supplied=request.headers.get("authorization")??"";
 const hash=(value:string)=>createHash("sha256").update(value).digest();
 return timingSafeEqual(hash(supplied),hash(`Bearer ${secret}`));
}
