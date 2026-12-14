import type {InferenceAdapter} from './route-policy';

/** Browser-owned on-device Prompt API. This is NOT a runner for cached external weights. */
export type NativeAvailability='ready'|'downloadable'|'unavailable';
export interface NativePromptSession {
 prompt(text:string,options?:{signal?:AbortSignal}):Promise<string>;
 destroy():void;
}
export interface NativePromptFactory {
 availability():Promise<string>;
 create(options:{signal:AbortSignal;monitor?:(monitor:{addEventListener(name:'downloadprogress',listener:(event:{loaded:number})=>void):void})=>void}):Promise<NativePromptSession>;
}
function browserFactory():NativePromptFactory|null {
 if(typeof window==='undefined')return null;
 const candidate=(window as Window & {LanguageModel?:NativePromptFactory}).LanguageModel;
 return candidate&&typeof candidate.availability==='function'&&typeof candidate.create==='function'?candidate:null;
}
export async function checkNativeAvailability(factory:NativePromptFactory|null=browserFactory()):Promise<NativeAvailability>{
 if(!factory)return 'unavailable';
 try {
  const status=await factory.availability();
  if(status==='available'||status==='readily')return 'ready';
  if(status==='downloadable'||status==='downloading'||status==='after-download')return 'downloadable';
 }catch{}
 return 'unavailable';
}
export interface NativeOfflineSession extends InferenceAdapter<string>{close():void;}
/** No network adapter, cookies or provider credentials are ever passed a prompt. */
export async function prepareNativeOffline(
 signal:AbortSignal,allowDownload:boolean,
 onDownloadProgress?:(progress:number)=>void,
 factory:NativePromptFactory|null=browserFactory()
):Promise<NativeOfflineSession>{
 if(signal.aborted)throw Error('Preparation cancelled');
 const state=await checkNativeAvailability(factory);
 if(state==='unavailable'||!factory)throw Error('On-device browser AI unavailable');
 if(state==='downloadable'&&!allowDownload)throw Error('Model download needs explicit approval');
 if(signal.aborted)throw Error('Preparation cancelled');
 const session=await factory.create({signal,monitor:onDownloadProgress?monitor=>{
  monitor.addEventListener('downloadprogress',event=>{
   if(!signal.aborted&&Number.isFinite(event.loaded))onDownloadProgress(Math.max(0,Math.min(1,event.loaded)));
  });
 }:undefined});
 if(signal.aborted){session.destroy();throw Error('Preparation cancelled');}
 let closed=false;
 const pending=new Set<AbortController>();
 const close=()=>{if(closed)return;closed=true;signal.removeEventListener('abort',close);
  for(const controller of pending)controller.abort();pending.clear();session.destroy();};
 signal.addEventListener('abort',close,{once:true});
 if(signal.aborted){close();throw Error('Preparation cancelled');}
 return {
  async run(text:string,requestSignal:AbortSignal):Promise<string>{
   if(closed||signal.aborted||requestSignal.aborted)throw Error('On-device session closed');
   if(!text.trim()||text.length>4000)throw Error('Prompt must be 1–4000 characters');
   const controller=new AbortController();
   const cancel=()=>controller.abort();
   requestSignal.addEventListener('abort',cancel,{once:true});
   pending.add(controller);
   try{
    if(closed||signal.aborted||requestSignal.aborted)throw Error('On-device session closed');
    const response=await session.prompt(text,{signal:controller.signal});
    if(closed||signal.aborted||requestSignal.aborted||controller.signal.aborted)throw Error('On-device session closed');
    if(typeof response!=='string'||response.length>12000){close();throw Error('Invalid on-device response');}
    return response;
   }finally{pending.delete(controller);requestSignal.removeEventListener('abort',cancel);}
  },
  close
 };
}
