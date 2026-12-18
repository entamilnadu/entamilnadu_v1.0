import {configuredAIProviders,configuredAITimeoutMs} from "./ai-engine/provider-config";
import {recordAIProviderOutcome} from "./ai-engine/provider-health";
export type AIMessage={role:"system"|"user"|"assistant";content:string};const cooldowns=new Map<string,number>();const keyCursors=new Map<string,number>();
export function classifyIntent(s:string){if(/quiz|வினாடி|கேள்வி|tnpsc/i.test(s))return"STRUCTURED_QUIZ";if(/translate|மொழிபெயர்|தமிழாக்க/i.test(s))return"TRANSLATION";if(/grammar|சந்தி|இலக்கண|திருத்த/i.test(s))return"DEEP_TAMIL";if(/சுருக்க|summari/i.test(s))return"SUMMARY";return"FAST_CHAT";}
/** A cancelled private prompt must never be retried against another provider. */
export async function streamAI(messages:AIMessage[],signal?:AbortSignal){
 const ensureActive=()=>{if(signal?.aborted)throw Error("AI request cancelled");};
 ensureActive();
 const all=configuredAIProviders();
 if(!all.length)throw new Error("AI_PROVIDER_NOT_CONFIGURED");
 const ready=all.filter(p=>(cooldowns.get(p.id)||0)<Date.now());
 let last:unknown;
 for(const p of ready.length?ready:all){
  ensureActive();
  const start=keyCursors.get(p.id)||0;
  for(let offset=0;offset<p.keys.length;offset++){
   ensureActive();
   const key=p.keys[(start+offset)%p.keys.length];
   keyCursors.set(p.id,(start+offset+1)%p.keys.length);
   const startedAt=Date.now();let requestSignal:AbortSignal|undefined;
   try{
    const timeout=AbortSignal.timeout(configuredAITimeoutMs());
    requestSignal=signal?AbortSignal.any([signal,timeout]):timeout;
    ensureActive();
    const response=await fetch(p.endpoint,{
     method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${key}`,...p.headers},
     body:JSON.stringify({model:p.model,messages,temperature:.65,stream:true}),signal:requestSignal
    });
    ensureActive();
    if(response.status===429||response.status>=500){
     recordAIProviderOutcome(p.id,response.status===429?"rate_limited":"provider_error",Date.now()-startedAt);
     cooldowns.set(p.id,Date.now()+60000);
     last=new Error("PROVIDER_BUSY");
     continue;
    }
    if(!response.ok){recordAIProviderOutcome(p.id,"provider_error",Date.now()-startedAt);last=new Error("PROVIDER_ERROR");continue;}
    if(!response.body)throw new Error("EMPTY_STREAM");
    recordAIProviderOutcome(p.id,"success",Date.now()-startedAt);
    return {response,provider:p.id,model:p.model};
   }catch(error){
    // AbortError and transports which ignore AbortSignal both stop here.
    // Continuing to another provider after user cancellation would leak a
    // second copy of the same private prompt without new consent.
    ensureActive();
    recordAIProviderOutcome(p.id,requestSignal?.aborted?"timeout":"transport_error",Date.now()-startedAt);
    last=error;
    cooldowns.set(p.id,Date.now()+30000);
   }
  }
 }
 ensureActive();
 throw last||new Error("NO_PROVIDER");
}
export function tamilSystemPrompt(register:"pechu"|"senthamizh",toolPrompt?:string){return `நீங்கள் entamilnadu.ai — தமிழ் மக்களுக்கான உதவிகரமான AI உதவியாளர். Tanglish, தமிழ் Unicode, English ஆகியவற்றைப் புரிந்துகொள்ளுங்கள். பதில் நடை: ${register==="senthamizh"?"முறையான செந்தமிழ்":"இயல்பான பேச்சுத் தமிழ்"}. ல/ள/ழ, ந/ன/ண, ர/ற வேறுபாடுகள், இயல்பான சொற்றொடர், சந்தி ஆகியவற்றைக் கவனியுங்கள். தெரியாத தகவலை உருவாக்காதீர்கள்; அரசு/சட்ட/மருத்துவ விஷயங்களில் அதிகாரப்பூர்வ சரிபார்ப்பை நினைவூட்டுங்கள். ${toolPrompt||""}`;}
