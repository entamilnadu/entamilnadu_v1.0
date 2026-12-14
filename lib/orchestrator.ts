export type AIMessage={role:"system"|"user"|"assistant";content:string};type Provider={id:string;endpoint:string;model:string;keys:string[];headers?:Record<string,string>};const cooldowns=new Map<string,number>();const keyCursors=new Map<string,number>();
const parseKeys=(s?:string)=>(s||"").split(",").map(x=>x.trim()).filter(Boolean);
function providers():Provider[]{const p:Provider[]=[];const groq=parseKeys(process.env.GROQ_API_KEYS),google=parseKeys(process.env.GOOGLE_AI_STUDIO_KEYS),router=parseKeys(process.env.OPENROUTER_API_KEYS);if(groq.length)p.push({id:"groq",endpoint:"https://api.groq.com/openai/v1/chat/completions",model:"llama-3.3-70b-versatile",keys:groq});if(google.length)p.push({id:"google-ai-studio",endpoint:"https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",model:"gemini-2.5-flash",keys:google});if(router.length)p.push({id:"openrouter",endpoint:"https://openrouter.ai/api/v1/chat/completions",model:"openrouter/free",keys:router,headers:{"HTTP-Referer":"https://entamilnadu.ai","X-Title":"entamilnadu.ai"}});return p;}
export function classifyIntent(s:string){if(/quiz|வினாடி|கேள்வி|tnpsc/i.test(s))return"STRUCTURED_QUIZ";if(/translate|மொழிபெயர்|தமிழாக்க/i.test(s))return"TRANSLATION";if(/grammar|சந்தி|இலக்கண|திருத்த/i.test(s))return"DEEP_TAMIL";if(/சுருக்க|summari/i.test(s))return"SUMMARY";return"FAST_CHAT";}
/** A cancelled private prompt must never be retried against another provider. */
export async function streamAI(messages:AIMessage[],signal?:AbortSignal){
 const ensureActive=()=>{if(signal?.aborted)throw Error("AI request cancelled");};
 ensureActive();
 const all=providers();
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
   try{
    const timeout=AbortSignal.timeout(Number(process.env.AI_TIMEOUT_MS||45000));
    const requestSignal=signal?AbortSignal.any([signal,timeout]):timeout;
    ensureActive();
    const response=await fetch(p.endpoint,{
     method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${key}`,...p.headers},
     body:JSON.stringify({model:p.model,messages,temperature:.65,stream:true}),signal:requestSignal
    });
    ensureActive();
    if(response.status===429||response.status>=500){
     cooldowns.set(p.id,Date.now()+60000);
     last=new Error("PROVIDER_BUSY");
     continue;
    }
    if(!response.ok){last=new Error("PROVIDER_ERROR");continue;}
    if(!response.body)throw new Error("EMPTY_STREAM");
    return {response,provider:p.id,model:p.model};
   }catch(error){
    // AbortError and transports which ignore AbortSignal both stop here.
    // Continuing to another provider after user cancellation would leak a
    // second copy of the same private prompt without new consent.
    ensureActive();
    last=error;
    cooldowns.set(p.id,Date.now()+30000);
   }
  }
 }
 ensureActive();
 throw last||new Error("NO_PROVIDER");
}
export function tamilSystemPrompt(register:"pechu"|"senthamizh",toolPrompt?:string){return `நீங்கள் entamilnadu.ai — தமிழ் மக்களுக்கான உதவிகரமான AI உதவியாளர். Tanglish, தமிழ் Unicode, English ஆகியவற்றைப் புரிந்துகொள்ளுங்கள். பதில் நடை: ${register==="senthamizh"?"முறையான செந்தமிழ்":"இயல்பான பேச்சுத் தமிழ்"}. ல/ள/ழ, ந/ன/ண, ர/ற வேறுபாடுகள், இயல்பான சொற்றொடர், சந்தி ஆகியவற்றைக் கவனியுங்கள். தெரியாத தகவலை உருவாக்காதீர்கள்; அரசு/சட்ட/மருத்துவ விஷயங்களில் அதிகாரப்பூர்வ சரிபார்ப்பை நினைவூட்டுங்கள். ${toolPrompt||""}`;}