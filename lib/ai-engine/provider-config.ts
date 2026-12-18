export type AIProviderId="groq"|"google-ai-studio"|"openrouter";
export type AIProviderConfig={id:AIProviderId;endpoint:string;model:string;keys:string[];headers?:Record<string,string>};
export const DEFAULT_AI_TIMEOUT_MS=45000;
export const MIN_AI_TIMEOUT_MS=1000;
export const MAX_AI_TIMEOUT_MS=120000;
const providers:readonly Omit<AIProviderConfig,"keys">[]=[
 {id:"groq",endpoint:"https://api.groq.com/openai/v1/chat/completions",model:"llama-3.3-70b-versatile"},
 {id:"google-ai-studio",endpoint:"https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",model:"gemini-2.5-flash"},
 {id:"openrouter",endpoint:"https://openrouter.ai/api/v1/chat/completions",model:"openrouter/free",headers:{"HTTP-Referer":"https://entamilnadu.ai","X-Title":"entamilnadu.ai"}}
];
export function configuredAIProviders(env:Record<string,string|undefined>=process.env):AIProviderConfig[]{
 const variables:Record<AIProviderId,string>={groq:"GROQ_API_KEYS","google-ai-studio":"GOOGLE_AI_STUDIO_KEYS",openrouter:"OPENROUTER_API_KEYS"};
 return providers.flatMap(provider=>{
  const keys=(env[variables[provider.id]]??"").split(",").map(key=>key.trim()).filter(Boolean);
  return keys.length?[{...provider,keys}]:[];
 });
}
export function configuredAITimeoutMs(value:string|undefined=process.env.AI_TIMEOUT_MS):number{
 if(!value||!/^[0-9]{1,6}$/.test(value))return DEFAULT_AI_TIMEOUT_MS;
 const parsed=Number(value);
 return Number.isSafeInteger(parsed)&&parsed>=MIN_AI_TIMEOUT_MS&&parsed<=MAX_AI_TIMEOUT_MS?parsed:DEFAULT_AI_TIMEOUT_MS;
}
