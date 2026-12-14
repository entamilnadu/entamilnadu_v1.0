// Adapted from Retro Mac OS contexts/app-context.tsx: open, activate, minimize, close, recent apps.
import {cascadeWindow,fitWindow,type Bounds,type Geometry} from './window-geometry';
export type DesktopWindow=Geometry & {id:string;z:number;min:boolean;max:boolean};
export type WindowState={windows:DesktopWindow[];recent:string[]};
export const initialWindowState:WindowState={windows:[],recent:[]};
export type WindowAction=
 | {type:'open';id:string;allowed:readonly string[];bounds:Bounds}
 | {type:'activate'|'minimize'|'close'|'maximize';id:string}
 | {type:'cycle'}
 | {type:'geometry';id:string;geometry:Geometry;bounds:Bounds}
 | {type:'reconcile';allowed:readonly string[];bounds:Bounds};
export function activeWindow(s:WindowState){return s.windows.filter(w=>!w.min).reduce<DesktopWindow|undefined>((top,w)=>!top||w.z>top.z?w:top,undefined)?.id;}
export function requiresDiscardConfirmation(id:string,pending:boolean){return (id==='docs'||id==='settings'||id==='chat'||id==='profile'||id==='artifacts')&&pending;}
function raise(windows:DesktopWindow[],id:string){
 const ordered=[...windows].sort((a,b)=>a.z-b.z);
 return ordered.filter(w=>w.id!==id).concat(ordered.filter(w=>w.id===id).map(w=>({...w,min:false}))).map((w,i)=>({...w,z:i+1}));
}
export function windowReducer(s:WindowState,a:WindowAction):WindowState{
 if(a.type==='cycle'){
  const visible=s.windows.filter(w=>!w.min).sort((a,b)=>b.z-a.z);
  return visible.length<2?s:{...s,windows:raise(s.windows,visible[1].id)};
 }
 if(a.type==='reconcile')return {windows:s.windows.filter(w=>a.allowed.includes(w.id)).map(w=>({...w,...fitWindow(w,a.bounds)})),recent:s.recent.filter(id=>a.allowed.includes(id))};
 if(a.type==='open'){
  if(!a.allowed.includes(a.id))return s;
  const windows=s.windows.some(w=>w.id===a.id)?s.windows:[...s.windows,{id:a.id,...cascadeWindow(s.windows.length,a.bounds),z:0,min:false,max:false}];
  return {windows:raise(windows,a.id),recent:[a.id,...s.recent.filter(id=>id!==a.id)].slice(0,5)};
 }
 if(!s.windows.some(w=>w.id===a.id))return s;
 if(a.type==='activate')return {...s,windows:raise(s.windows,a.id)};
 if(a.type==='close')return {...s,windows:s.windows.filter(w=>w.id!==a.id)};
 return {...s,windows:s.windows.map(w=>w.id!==a.id?w:a.type==='minimize'?{...w,min:true}:a.type==='maximize'?{...w,max:!w.max}:a.type==='geometry'?{...w,...fitWindow(a.geometry,a.bounds)}:w)};
}
