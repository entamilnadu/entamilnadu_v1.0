"use client";
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from "react";
type Position={latitude:number;longitude:number;accuracy:number;timestamp:number};
type LocationState={enabled:boolean;position:Position|null;status:string;enable:()=>void;disable:()=>void};
const Context=createContext<LocationState>({enabled:false,position:null,status:"off",enable:()=>{},disable:()=>{}});
export const usePlatformLocation=()=>useContext(Context);
export default function LocationProvider({children}:{children:ReactNode}){
 const [enabled,setEnabled]=useState(false),[position,setPosition]=useState<Position|null>(null),[status,setStatus]=useState("off");
 const generation=useRef(0);
 const disable=()=>{generation.current++;setEnabled(false);setPosition(null);setStatus("off");};
 const enable=()=>{const token=++generation.current;setEnabled(true);setPosition(null);setStatus("requesting");if(!navigator.geolocation){setEnabled(false);setStatus("unavailable");return;}navigator.geolocation.getCurrentPosition(p=>{if(token!==generation.current)return;setPosition({latitude:p.coords.latitude,longitude:p.coords.longitude,accuracy:p.coords.accuracy,timestamp:p.timestamp});setStatus("ready");},()=>{if(token!==generation.current)return;setEnabled(false);setPosition(null);setStatus("unavailable");},{enableHighAccuracy:false,timeout:15000,maximumAge:300000});};
 useEffect(()=>()=>{generation.current++;},[]);
 return <Context.Provider value={{enabled,position,status,enable,disable}}>{children}<aside aria-label="Location settings" className="fixed bottom-3 right-3 z-50 rounded-xl border bg-white p-2 text-xs shadow-sm"><button type="button" role="switch" aria-checked={enabled} onClick={enabled?disable:enable} className="rounded-lg px-2 py-1">📍 இருப்பிடம் / Location: {enabled?"ON":"OFF"}</button>{status==="requesting"&&<span role="status"> அனுமதி / Requesting…</span>}{status==="unavailable"&&<span role="status"> கிடைக்கவில்லை / Unavailable</span>}</aside></Context.Provider>;
}
