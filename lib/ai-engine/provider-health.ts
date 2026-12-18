import type {AIProviderId} from "./provider-config";
export type AIProviderOutcome="success"|"rate_limited"|"provider_error"|"timeout"|"transport_error";
export type AIProviderHealth={provider:AIProviderId;attempts:number;successes:number;rateLimited:number;providerErrors:number;timeouts:number;transportErrors:number;lastLatencyMs:number|null;lastAttemptAt:string|null};
const rows=new Map<AIProviderId,AIProviderHealth>();
const ids:readonly AIProviderId[]=["groq","google-ai-studio","openrouter"];
const empty=(provider:AIProviderId):AIProviderHealth=>({provider,attempts:0,successes:0,rateLimited:0,providerErrors:0,timeouts:0,transportErrors:0,lastLatencyMs:null,lastAttemptAt:null});
/** Process-local counters and structured server log contain no prompt, user, key, or raw provider error. */
export function recordAIProviderOutcome(provider:AIProviderId,outcome:AIProviderOutcome,latencyMs:number,now=Date.now()):void{
 const current=rows.get(provider)??empty(provider);
 current.attempts++;
 if(outcome==="success")current.successes++;
 else if(outcome==="rate_limited")current.rateLimited++;
 else if(outcome==="provider_error")current.providerErrors++;
 else if(outcome==="timeout")current.timeouts++;
 else current.transportErrors++;
 current.lastLatencyMs=Math.max(0,Math.min(600000,Math.round(latencyMs)));
 current.lastAttemptAt=new Date(now).toISOString();
 rows.set(provider,current);
 console.info(JSON.stringify({event:"ai_provider_attempt",provider,outcome,latencyMs:current.lastLatencyMs,at:current.lastAttemptAt}));
}
export function getAIProviderHealth():AIProviderHealth[]{return ids.map(id=>({...rows.get(id)??empty(id)}));}
export function resetAIProviderHealthForTests():void{rows.clear();}
