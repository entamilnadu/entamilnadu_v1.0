import {executeInference} from "./route-policy";
import {streamAI,tamilSystemPrompt,type AIMessage} from "../orchestrator";

export type ServerAIResult={response:Response;provider:string;model:string};
export type ProviderStream=(messages:AIMessage[],signal?:AbortSignal)=>Promise<ServerAIResult>;

/** The one server-side entry point for AI applications. Chat submissions are
 * explicit user actions; private Model Manager prompts use the separate
 * account-bound, one-time-consent HTTP boundary before reaching this gateway.
 */
export async function runServerInference(messages:AIMessage[],signal:AbortSignal,
 provider:ProviderStream=streamAI):Promise<ServerAIResult>{
 return executeInference({
  mode:"Cloud",sensitivity:"private",offlineReady:false,
  sharedApproved:false,cloudApproved:true,consentNetwork:true
 },messages,signal,{
  Cloud:{run:(input,activeSignal)=>provider(input,activeSignal)}
 });
}

export function chatMessages(prompt:string,register:"pechu"|"senthamizh",toolSlug?:string):AIMessage[]{
 return [
  {role:"system",content:tamilSystemPrompt(register,toolSlug?`செயல்பாட்டு வழிமுறை: ${toolSlug}`:undefined)},
  {role:"user",content:prompt}
 ];
}
