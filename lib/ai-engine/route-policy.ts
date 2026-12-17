/** Single request policy for the Unified AI Engine; adapters are never invoked before consent.
 * Shared remains impossible until W06 signed TNACC runtime approval; Cloud requires its own configured adapter.
 */
export type EngineMode="AUTO"|"Offline"|"Shared"|"Cloud";
export type DataSensitivity="public"|"private";
export type RouteDecision={mode:"Offline"|"Shared"|"Cloud"|null;reason:string};
export type RoutingContext={
 mode:EngineMode; sensitivity:DataSensitivity; offlineReady:boolean;
 sharedApproved:boolean; cloudApproved:boolean; consentNetwork:boolean;
};
export function decideRoute(ctx:RoutingContext):RouteDecision{
 if(!ctx||!["AUTO","Offline","Shared","Cloud"].includes(ctx.mode)||
    !["public","private"].includes(ctx.sensitivity)||
    [ctx.offlineReady,ctx.sharedApproved,ctx.cloudApproved,ctx.consentNetwork].some(value=>typeof value!=="boolean"))
  return {mode:null,reason:"Invalid routing policy"};
 const local=ctx.offlineReady;
 const shared=ctx.sharedApproved&&ctx.consentNetwork&&ctx.sensitivity==="public";
 const cloud=ctx.cloudApproved&&ctx.consentNetwork;
 if(ctx.mode==="Offline")return local?{mode:"Offline",reason:"local"}:{mode:null,reason:"No verified offline model"};
 if(ctx.mode==="Shared")return shared?{mode:"Shared",reason:"approved shared runtime"}:{mode:null,reason:"Shared requires signed approval, public data and consent"};
 if(ctx.mode==="Cloud")return cloud?{mode:"Cloud",reason:"explicit network consent"}:{mode:null,reason:"Cloud requires configured provider and explicit consent"};
 if(local)return {mode:"Offline",reason:"AUTO local-first"};
 if(shared)return {mode:"Shared",reason:"AUTO approved public shared"};
 // AUTO never silently transmits private data off the device, even with a broad consent toggle.
 if(ctx.sensitivity==="private")return {mode:null,reason:"Private AUTO requires local inference or an explicit mode switch"};
 return cloud?{mode:"Cloud",reason:"AUTO consented cloud"}:{mode:null,reason:"No approved runtime"};
}
export interface InferenceAdapter<T,Input=string>{run(input:Input,signal:AbortSignal):Promise<T>;}
export async function executeInference<T,Input=string>(ctx:RoutingContext,input:Input,signal:AbortSignal,
 adapters:Partial<Record<"Offline"|"Shared"|"Cloud",InferenceAdapter<T,Input>>>):Promise<T>{
 const route=decideRoute(ctx);
 if(!route.mode)throw Error(route.reason);
 if(signal.aborted)throw Error("Request cancelled");
 const adapter=adapters[route.mode];
 if(!adapter)throw Error("Approved inference adapter unavailable");
 const result=await adapter.run(input,signal);
 // Never accept a late response after a routing, tab or request cancellation.
 if(signal.aborted)throw Error("Request cancelled");
 return result;
}

/** Published only after the runner is loaded, never for cached weights alone. */
export interface LocalRunner extends InferenceAdapter<string>{label:string;limit:number;byteLimit?:number;}
