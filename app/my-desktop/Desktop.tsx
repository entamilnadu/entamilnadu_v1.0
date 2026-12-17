"use client";
import {useEffect,useRef,useState,useReducer} from "react";
import type {PointerEvent as ReactPointerEvent} from "react";
import {Folder,Wrench,LayoutGrid,Minus,Maximize2,X,Pin} from "lucide-react";
import {DesktopTool,desktopToolCatalogue} from "../LocalTools";
import type {FeatureFlags} from "@/lib/feature-flags";
import {createDesktopFeatureRefresh} from "./feature-refresh";
import {windowReducer,initialWindowState,activeWindow,requiresDiscardConfirmation,type DesktopWindow as Win} from './window-state';
import VaultSettings from "./VaultSettings";
import OurShop from "../OurShop";
import ChatWorkspace from "../ChatWorkspace";
import ModelManager from "./ModelManager";
import MyConnectPanel from "./MyConnectPanel";
import ProfilePanel from "./ProfilePanel";
import ArtifactLibrary from "./ArtifactLibrary";
import TamilDocs from "../TamilDocs";
import {useDesktopAccount} from './desktop-account';
import {normalizePins,togglePin,pinStorageKey} from './launcher-preferences';
import {desktopRegistry,desktopAppEnabled,matchesApp,isDesktopToolAppShortcut} from './app-registry';
import {desktopToolEligible} from './tool-privacy';
import {dragWindow,resizeWindow} from './window-geometry';
import {resolveWindowFocusTarget} from './window-focus';
import type {VaultSession} from "@/lib/desktop-vault/session";
export default function Desktop({initialFlags}:{initialFlags:FeatureFlags}){
 const [flags,setFlags]=useState(initialFlags);
 const identity=useDesktopAccount(flags.login);
 useEffect(()=>{
  const policy=createDesktopFeatureRefresh(setFlags);
  const refresh=()=>{if(document.visibilityState==="visible")void policy.refresh();};
  const visibility=()=>{if(document.visibilityState==="visible")void policy.refresh(true);else policy.suspend();};
  const resume=()=>void policy.refresh(true);
  const timer=window.setInterval(refresh,15000);
  document.addEventListener("visibilitychange",visibility);
  document.addEventListener("freeze",policy.suspend);
  document.addEventListener("resume",resume);
  window.addEventListener("pagehide",policy.suspend);
  window.addEventListener("pageshow",resume);
  visibility();
  return()=>{policy.dispose();window.clearInterval(timer);document.removeEventListener("visibilitychange",visibility);document.removeEventListener("freeze",policy.suspend);document.removeEventListener("resume",resume);window.removeEventListener("pagehide",policy.suspend);window.removeEventListener("pageshow",resume);};
 },[]);
 if(!identity.ready)return <main className="p-8" aria-busy="true">கணக்கு சரிபார்க்கப்படுகிறது / Checking session</main>;
 return <DesktopSession key={identity.account?"account:"+identity.account.id:"guest"} flags={flags} identity={identity}/>;
}
function DesktopSession({flags,identity}:{flags:FeatureFlags;identity:ReturnType<typeof useDesktopAccount>}){
 const [lang,setLang]=useState<"ta"|"en">("ta"),[menu,setMenu]=useState(false),[query,setQuery]=useState(""),[category,setCategory]=useState("");
 const [windowState,dispatch]=useReducer(windowReducer,initialWindowState),wins=windowState.windows;
 const accountKey=identity.ready?(identity.account?.id??'guest'):'loading';
 const storageKey=identity.ready?pinStorageKey(identity.account?.id??null):null;
 const [pinState,setPinState]=useState<{key:string;values:string[]}|null>(null);
 const pins=pinState&&pinState.key===storageKey?pinState.values:[];
 useEffect(()=>{if(!storageKey){setPinState(null);return;}let values=['chat','tools'];try{const raw=localStorage.getItem(storageKey);if(raw!==null)values=normalizePins(JSON.parse(raw));}catch{}setPinState({key:storageKey,values});},[storageKey]);
 function changePin(id:string){if(!storageKey||pinState?.key!==storageKey)return;const values=togglePin(pinState.values,id);setPinState({key:storageKey,values});try{localStorage.setItem(storageKey,JSON.stringify(values));}catch{}}
 const active=activeWindow(windowState);
 const windowElements=useRef(new Map<string,HTMLElement>()),launcherRef=useRef<HTMLButtonElement>(null),previousActive=useRef<string|undefined>(undefined);
 const launcherDialog=useRef<HTMLDialogElement>(null),launcherSearch=useRef<HTMLInputElement>(null);
 const launcherInvoker=useRef<HTMLButtonElement|null>(null),launchTarget=useRef<string|null>(null),launcherWasOpen=useRef(false);
 const [compact,setCompact]=useState(false);
 useEffect(()=>{
  const width=window.matchMedia("(width < 640px)");
  const update=()=>setCompact(width.matches);
  update();width.addEventListener("change",update);
  return()=>width.removeEventListener("change",update);
 },[]);
 const area=useRef<HTMLDivElement>(null),cleanup=useRef<(()=>void)|null>(null);
 useEffect(()=>{
  if(menu)return;
  const target=resolveWindowFocusTarget(active,previousActive.current);
  previousActive.current=active;
  if(target?.type==="window"){
   const panel=windowElements.current.get(target.id);
   if(panel&&!panel.contains(document.activeElement))panel.focus({preventScroll:true});
  }else if(target?.type==="launcher")launcherRef.current?.focus({preventScroll:true});
 },[active,menu]);
 useEffect(()=>{
  const dialog=launcherDialog.current;
  if(menu&&dialog){
   launcherWasOpen.current=true;
   if(!dialog.open)dialog.showModal();
   launcherSearch.current?.focus({preventScroll:true});
  }else if(launcherWasOpen.current){
   launcherWasOpen.current=false;
   const panel=launchTarget.current?windowElements.current.get(launchTarget.current):null;
   const invoker=launcherInvoker.current?.isConnected?launcherInvoker.current:launcherRef.current;
   (panel??invoker)?.focus({preventScroll:true});
   launchTarget.current=null;launcherInvoker.current=null;
  }
  return()=>{if(dialog?.open)dialog.close();};
 },[menu]);
 function openLauncher(invoker:HTMLButtonElement){
  launcherInvoker.current=invoker;launchTarget.current=null;setMenu(true);setCategory("");setQuery("");
 }
 const tr=(ta:string,en:string)=>lang==="ta"?ta:en;
 useEffect(()=>{if(!storageKey)return;let stored:"ta"|"en"="ta";try{if(localStorage.getItem("desktop-language-v2:"+storageKey)==="en")stored="en";}catch{}setLang(stored);},[storageKey]);
 const [documentAccess,setDocumentAccess]=useState<{key:CryptoKey;session:VaultSession;epoch:number}|null>(null);
 const vaultSession=useRef<VaultSession|null>(null);
 const [vaultEpoch,setVaultEpoch]=useState(0);
 const [docsPending,setDocsPending]=useState(false);
 const [posPending,setPosPending]=useState(false);
 const [chatPending,setChatPending]=useState(false);
 const [profilePending,setProfilePending]=useState(false);
 const [artifactPending,setArtifactPending]=useState(false);
 function onVaultKeyChange(key:CryptoKey|null,session?:VaultSession){const epoch=session?.accessEpoch;vaultSession.current=key&&session?session:null;setDocumentAccess(key&&session&&epoch!==null&&epoch!==undefined?{key,session,epoch}:null);if(!key){setVaultEpoch(x=>x+1);setDocsPending(false);dispatch({type:"close",id:"docs"});}} 
 const privatePreview=!!identity.account&&flags.desktopVault&&flags.login&&flags.myDesktop&&process.env.NEXT_PUBLIC_DESKTOP_VAULT_PREVIEW==="true";

 useEffect(()=>{if(!privatePreview){vaultSession.current?.lock();setDocumentAccess(null);}},[privatePreview]);
 const apps=desktopRegistry.filter(a=>desktopAppEnabled(a,flags)).map(a=>({id:a.id as string,name:tr(a.ta,a.en),search:a.ta+" "+a.en,icon:a.icon}));
 const tools=flags.instantApps?desktopToolCatalogue.filter(t=>desktopToolEligible(t.id)&&!isDesktopToolAppShortcut(t.id)).map(t=>({id:"tool:"+t.id,name:t.title,search:t.group,group:t.group,icon:Wrench})):[];const allApps=[...apps,...tools];const categories=[...new Set(tools.map(t=>t.group))];

 const allowed=allApps.filter(a=>a.id!=="tools").map(a=>a.id);
 const allowedKey=JSON.stringify(allowed);
 function bounds(){const r=area.current?.getBoundingClientRect();return {width:r?.width||800,height:r?.height||600};}
 useEffect(()=>{const ids=JSON.parse(allowedKey) as string[];const reconcile=()=>dispatch({type:"reconcile",allowed:flags.myDesktop?ids:[],bounds:bounds()});reconcile();const el=area.current;const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(reconcile):null;if(el)observer?.observe(el);return()=>observer?.disconnect();},[allowedKey,flags.myDesktop]);
 useEffect(()=>()=>cleanup.current?.(),[]);
 function canDismiss(id:string){
  if(id==="pos"&&posPending)return window.confirm(tr("விற்பனைப் பட்டியல் சேமிக்கப்படவில்லை. சாளரத்தை மூடவா?","POS cart has not been recorded. Discard it and close this window?"));
  const pending=id==="chat"?chatPending:id==="profile"?profilePending:id==="artifacts"?artifactPending:docsPending;
  return !requiresDiscardConfirmation(id,pending)||window.confirm(tr(
   "சேமிக்கப்படாத மாற்றங்கள் உள்ளன. சேமிக்காமல் சாளரத்தை மூடவா? ஆவண மாற்றங்கள் இழக்கப்படலாம்.",
   "There are unsaved document changes. Close or minimize without saving? Changes may be lost."
  ));
 }
 function closePrivateWindow(id:string){if(!canDismiss(id))return;if(id==="settings")setDocumentAccess(null);if(id==="docs")setDocsPending(false);if(id==="pos")setPosPending(false);if(id==="chat")setChatPending(false);if(id==="profile")setProfilePending(false);if(id==="artifacts")setArtifactPending(false);dispatch({type:"close",id});}
 function minimizePrivateWindow(id:string){if(!canDismiss(id))return;if(id==="settings")setDocumentAccess(null);if(id==="docs")setDocsPending(false);if(id==="pos")setPosPending(false);if(id==="chat")setChatPending(false);if(id==="profile")setProfilePending(false);if(id==="artifacts")setArtifactPending(false);dispatch({type:"minimize",id});}
 function open(id:string){if(!identity.ready||!allowed.includes(id))return;if(menu)launchTarget.current=id;dispatch({type:"open",id,allowed,bounds:bounds()});setMenu(false);setQuery("");setCategory("");}
 function gesture(e:ReactPointerEvent<HTMLElement>,w:Win,resize:boolean){if(w.max||e.button!==0)return;e.preventDefault();e.stopPropagation();cleanup.current?.();const el=e.currentTarget,pointer=e.pointerId;el.setPointerCapture(pointer);const sx=e.clientX,sy=e.clientY;dispatch({type:"activate",id:w.id});const move=(ev:PointerEvent)=>{if(ev.pointerId!==pointer)return;const b=bounds(),dx=ev.clientX-sx,dy=ev.clientY-sy;dispatch({type:"geometry",id:w.id,geometry:resize?resizeWindow(w,dx,dy,b):dragWindow(w,dx,dy,b),bounds:b});};const end=()=>{el.removeEventListener("pointermove",move);el.removeEventListener("pointerup",end);el.removeEventListener("pointercancel",end);el.removeEventListener("lostpointercapture",end);if(el.hasPointerCapture(pointer))el.releasePointerCapture(pointer);cleanup.current=null;};cleanup.current=end;el.addEventListener("pointermove",move);el.addEventListener("pointerup",end);el.addEventListener("pointercancel",end);el.addEventListener("lostpointercapture",end);}
 if(!flags.myDesktop)return <main className="p-8"><a href="/">{tr("முகப்பு","Home")}</a><p>{tr("டெஸ்க்டாப் கிடைக்கவில்லை","Desktop unavailable")}</p></main>;
 return <main className="flex h-dvh flex-col overflow-hidden bg-paper text-ink" onKeyDown={e=>{if(!menu&&e.altKey&&e.shiftKey&&e.key==="ArrowRight"&&!(e.target instanceof HTMLElement&&e.target.closest("input,textarea,select,[contenteditable]:not([contenteditable=false])"))){e.preventDefault();dispatch({type:"cycle"});}}}><header className="relative z-[10000] flex items-center gap-3 border-b border-line bg-sidebar px-3 py-2"><a href="/" aria-label="Home"><img src="/brand-logo.svg" alt="என்" width={28} height={28}/></a><button ref={launcherRef} aria-haspopup="dialog" aria-expanded={menu} onClick={e=>openLauncher(e.currentTarget)} className="rounded p-2 hover:bg-white"><LayoutGrid className="inline" size={16}/> {tr("செயலிகள்","Applications")}</button><span className="flex-1"/><button onClick={()=>{const next=lang==="ta"?"en":"ta";setLang(next);if(storageKey)try{localStorage.setItem("desktop-language-v2:"+storageKey,next);}catch{}}} className="rounded border border-line px-3 py-1" aria-label="Switch language">{lang==="ta"?"TN":"EN"} / {lang==="ta"?"EN":"TN"}</button>{menu&&<dialog ref={launcherDialog} aria-label={tr("செயலிகள்","Applications")} onCancel={e=>{e.preventDefault();setMenu(false);}}
 className="fixed left-2 top-14 m-0 max-h-[70dvh] w-72 max-w-[95vw] overflow-auto rounded-xl border border-line bg-white p-3 text-ink shadow-lg backdrop:bg-black/20">
 <button type="button" className="mb-2 rounded border px-3 py-1" onClick={()=>setMenu(false)}>{tr("செயலிகளை மூடு","Close applications")}</button>
 <input ref={launcherSearch} value={query} onChange={e=>setQuery(e.target.value)} aria-label={tr("செயலிகளைத் தேடு","Search applications")} placeholder={tr("தேடு","Search applications")} className="mb-2 w-full rounded border p-2"/>{!query.trim()&&!category&&categories.map(g=><button key={g} onClick={()=>setCategory(g)} className="flex w-full items-center gap-3 rounded p-2 text-left hover:bg-sidebar"><Folder size={16}/>{g}</button>)}{!query.trim()&&!category&&windowState.recent.length>0&&<div className="mb-2 border-b border-line pb-2"><p className="text-xs">{tr("சமீபத்தியவை","Recent apps")}</p>{windowState.recent.map(id=>{const a=allApps.find(x=>x.id===id);return a?<button key={id} onClick={()=>open(id)} className="block w-full rounded p-2 text-left hover:bg-sidebar">{a.name}</button>:null;})}</div>}{category&&<button onClick={()=>setCategory("")} className="mb-2 text-sm text-terracotta">{tr("அனைத்து வகைகள்","All categories")} ←</button>}{(query.trim()?allApps:category?tools.filter(t=>t.group===category):apps).filter(a=>matchesApp(a,query)).map(a=><div key={a.id} className="flex items-center"><button onClick={()=>{if(a.id==="tools"){setCategory("");setQuery("");return;}open(a.id);}} className="flex flex-1 items-center gap-3 rounded p-3 text-left hover:bg-sidebar"><a.icon size={18} className="text-terracotta"/>{a.name}</button><button aria-pressed={pins.includes(a.id)} aria-label={pins.includes(a.id)?tr("பின்னை நீக்கு","Unpin")+" "+a.name:tr("பின் செய்","Pin")+" "+a.name} onClick={()=>changePin(a.id)} className="p-2"><Pin size={16} className={pins.includes(a.id)?"text-terracotta":"opacity-40"}/></button></div>)}</dialog>}</header><div ref={area} className="relative flex-1 overflow-hidden"><div className="pointer-events-none absolute inset-0 grid place-items-center"><img src="/brand-logo.svg" alt="" width={96} height={96} className="opacity-10"/></div>{wins.map(w=>{const a=allApps.find(a=>a.id===w.id);if(!a)return null;return <section ref={el=>{if(el)windowElements.current.set(w.id,el);else windowElements.current.delete(w.id);}} key={accountKey+":"+w.id} role="dialog" aria-modal={false} inert={w.min||(compact&&w.id!==active)} tabIndex={-1} aria-labelledby={"desktop-window-title-"+w.id} onFocus={()=>{if(w.id!==active)dispatch({type:"activate",id:w.id});}} onPointerDown={()=>dispatch({type:"activate",id:w.id})} style={{zIndex:w.z,...(w.max?{inset:0}:{left:w.x,top:w.y,width:w.w,height:w.h}),display:w.min?"none":undefined}} className="absolute flex max-h-full max-w-full flex-col overflow-hidden rounded-xl border border-line bg-white shadow-xl max-sm:!inset-0 max-sm:!h-full max-sm:!w-full"><header className="flex items-center gap-2 border-b border-line bg-sidebar p-2"><div id={"desktop-window-title-"+w.id} onPointerDown={e=>gesture(e,w,false)} onDoubleClick={()=>dispatch({type:"maximize",id:w.id})} className="flex flex-1 touch-none cursor-move items-center gap-2"><a.icon size={16} className="text-terracotta"/>{a.name}</div><button aria-label={tr("சுருக்கு","Minimize")} onClick={()=>minimizePrivateWindow(w.id)}><Minus size={18}/></button><button aria-label={tr("பெரிதாக்கு","Maximize or restore")} onClick={()=>dispatch({type:"maximize",id:w.id})}><Maximize2 size={16}/></button><button aria-label={tr("மூடு","Close")} onClick={()=>closePrivateWindow(w.id)}><X size={18}/></button></header><div className={"min-h-0 flex-1 "+(w.id==="chat"?"overflow-hidden":"overflow-auto")}>{w.min&&(w.id==="shop"||w.id==="settings"||w.id==="docs"||w.id==="model-manager"||w.id==="pos"||w.id==="chat"||w.id==="connect"||w.id==="profile"||w.id==="artifacts")?null:w.id==="model-manager"?<div className="p-4">{identity.account&&flags.modelManager&&flags.myDesktop&&flags.login?<ModelManager owner={identity.account.id} language={lang} browserNativeEnabled={flags.browserNativeInference} externalWasmEnabled={flags.externalWasmInference} cloudEnabled={flags.cloudInference} documentAccess={privatePreview&&flags.tamilDocs&&flags.instantApps?documentAccess??undefined:undefined}/>:<p>{tr("மாதிரி மேலாளர் முடக்கப்பட்டுள்ளது.","Model Manager is disabled.")}</p>}</div>:w.id==="pos"?<div className="p-4">{identity.account&&flags.pos&&flags.login&&flags.myDesktop&&flags.instantApps&&flags.ourShop?<OurShop accountId={identity.account.id} mode="pos" language={lang} storefrontEnabled={flags.one2Storefront} onPendingChanges={setPosPending}/>:<p>{tr("விற்பனை முனையம் முடக்கப்பட்டுள்ளது.","POS is disabled.")}</p>}</div>:w.id==="docs"?<div className="p-4">{privatePreview&&documentAccess&&documentAccess.session.isCurrentEpoch(documentAccess.epoch)&&identity.account&&flags.tamilDocs&&flags.instantApps?<TamilDocs key={vaultEpoch} accountId={identity.account.id} dataKey={documentAccess.key} sessionActive={()=>documentAccess.session.isCurrentEpoch(documentAccess.epoch)} subscribeVaultLock={callback=>documentAccess.session.subscribeLock(callback)} onPendingChanges={setDocsPending} language={lang} dictation={flags.tamilDocsDictation} readAloud={flags.tamilDocsReadAloud}/>:<p>{tr("ஆவணங்களைப் பயன்படுத்த அமைப்புகளில் மறையாக்கப் பெட்டகத்தைத் திறக்கவும்.","Unlock the encrypted vault in Settings to use account documents.")}</p>}</div>:w.id==="connect"?<div className="p-4">{privatePreview&&documentAccess&&identity.account&&flags.myConnect&&documentAccess.session.isCurrentEpoch(documentAccess.epoch)?<MyConnectPanel key={`${identity.account.id}:${documentAccess.epoch}`} owner={identity.account.id} vaultKey={documentAccess.key} session={documentAccess.session} epoch={documentAccess.epoch} language={lang} privateMcpEnabled={flags.privateMcp}/>:<p>{tr("My Connect பயன்படுத்த உள்நுழைந்து மறையாக்கப் பெட்டகத்தைத் திறக்கவும்.","Sign in, enable My Connect and unlock the encrypted vault to continue.")}</p>}</div>:w.id==="profile"?<div className="p-4">{identity.account&&flags.login&&flags.profiles?<ProfilePanel accountId={identity.account.id} language={lang} onPendingChanges={setProfilePending}/>:<p>{tr("சுயவிவரம் முடக்கப்பட்டுள்ளது.","Profile is disabled.")}</p>}</div>:w.id==="artifacts"?<div className="p-4">{identity.account&&flags.login&&flags.artifactLibrary&&flags.cloudSync?<ArtifactLibrary accountId={identity.account.id} language={lang} onPendingChanges={setArtifactPending}/>:<p>{tr("Artifacts மற்றும் Cloud Sync முடக்கப்பட்டுள்ளன.","Artifact Library and Cloud Sync are disabled.")}</p>}</div>:w.id==="chat"?<ChatWorkspace embedded language={lang} onPendingChanges={setChatPending}/>:w.id==="shop"?<div className="p-4">{identity.account&&flags.login&&flags.instantApps&&flags.ourShop?<OurShop accountId={identity.account.id} language={lang} storefrontEnabled={flags.one2Storefront}/>:<p>{tr("கடையைப் பயன்படுத்த உள்நுழையவும்.","Sign in to use your account shop.")}</p>}</div>:w.id==="settings"?<div className="space-y-3 p-5"><h2 className="font-semibold">{tr("கணக்கு","Account")}</h2><p>{!identity.ready?tr("சரிபார்க்கப்படுகிறது","Checking session"):identity.account?identity.account.email:tr("விருந்தினர்","Guest")}</p>{flags.login&&<a href="/" className="underline">{tr("கணக்கை நிர்வகி","Manage account on home")}</a>}{privatePreview&&identity.account&&!w.min&&<VaultSettings key={identity.account.id} owner={identity.account.id} language={lang} onDocumentKey={onVaultKeyChange} hasUnsavedDocuments={docsPending}/>}<p>{tr("மறையாக்க சேமிப்பு சோதனையில் உள்ளது; முக்கியத் தகவல்களைச் சேமிக்க வேண்டாம்.","Encrypted desktop storage is experimental; do not store sensitive data.")}</p></div>:<div className="p-4"><DesktopTool desktopSafeOnly id={w.id==="shop"?"our-shop":w.id==="docs"?"tamil-docs":w.id.slice(5)} language={lang} instantEnabled={flags.instantApps} ourShopEnabled={flags.ourShop} tamilDocsEnabled={flags.tamilDocs} tamilDocsDictation={flags.tamilDocsDictation} tamilDocsReadAloud={flags.tamilDocsReadAloud}/></div>}</div>{!w.max&&<div onPointerDown={e=>gesture(e,w,true)} className="absolute bottom-0 right-0 h-5 w-5 touch-none cursor-se-resize border-b-4 border-r-4 border-terracotta/40 max-sm:hidden"/>}</section>;})}</div><footer className="flex justify-start overflow-x-auto gap-2 border-t border-line bg-sidebar p-2"><button onClick={e=>openLauncher(e.currentTarget)} aria-haspopup="dialog" aria-expanded={menu} aria-label={tr("செயலிகள்","Applications")} className="shrink-0 rounded-lg bg-white p-3"><LayoutGrid size={20} className="text-terracotta"/></button>{allApps.filter(a=>pins.includes(a.id)||wins.some(w=>w.id===a.id)).map(a=><button key={a.id} title={a.name} aria-label={a.name} aria-pressed={active===a.id} onClick={e=>{if(a.id==="tools"){openLauncher(e.currentTarget);}else if(active===a.id)minimizePrivateWindow(a.id);else open(a.id);}} className={"rounded-lg p-3 "+(active===a.id?"bg-white ring-2 ring-terracotta":"bg-white")}><a.icon size={20} className="text-terracotta"/></button>)}</footer></main>;
}
