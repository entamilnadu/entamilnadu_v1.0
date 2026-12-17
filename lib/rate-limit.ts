type Bucket={count:number;resetAt:number};const memory=new Map<string,Bucket>();
/** Durable quota mode is essential for paid or network-backed capabilities:
 * never fall back to a per-process count when Redis is unavailable.
 * Other existing callers retain their historical best-effort behavior.
 */
export async function checkRateLimit(key:string,limit=30,options:{durable?:boolean;fixedWindow?:boolean}={}){
 if(!key||!Number.isSafeInteger(limit)||limit<1)throw Error("Invalid quota");
 const url=process.env.UPSTASH_REDIS_REST_URL,token=process.env.UPSTASH_REDIS_REST_TOKEN;
 if(url&&token){
  try{
   const response=await fetch(`${url}/pipeline`,{
    method:"POST",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},
    body:JSON.stringify([["INCR",`entamilnadu:rl:${key}`],["EXPIRE",`entamilnadu:rl:${key}`,86400,...(options.fixedWindow?["NX"]:[])]])
   });
   if(response.ok){
    const data:unknown=await response.json();
    const count=Array.isArray(data)&&data[0]&&typeof data[0]==="object"&&"result" in data[0]?Number(data[0].result):NaN;
    if(Number.isSafeInteger(count)&&count>0)
     return {allowed:count<=limit,remaining:Math.max(0,limit-count),limit};
   }
  }catch{/* fail closed in durable mode */}
 }
 if(options.durable)return {allowed:false,remaining:0,limit,unavailable:true};
 const now=Date.now(),old=memory.get(key),bucket=!old||old.resetAt<now?{count:0,resetAt:now+86400000}:old;
 bucket.count++;memory.set(key,bucket);
 return {allowed:bucket.count<=limit,remaining:Math.max(0,limit-bucket.count),limit};
}
