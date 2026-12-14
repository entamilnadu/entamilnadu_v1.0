// Shared feature policy. Until a trusted server-side configuration is wired,
// advanced features must remain disabled. Never use client flags as authorization.
export const FEATURE_DEFAULTS = {
 myDesktop:false, desktopVault:false, myConnect:false, privateMcp:false, modelManager:false, browserNativeInference:false, externalWasmInference:false, cloudInference:false, publicToolApi:false, publicToolMcp:false, guestChat:true, aiTools:true, instantApps:true, ourShop:false, one2Storefront:false, pos:false, tamilDocs:false, tamilDocsDictation:false, tamilDocsReadAloud:false, languageSelector:true, tanglish:true,
 registration:false, login:false, chatHistory:false, personalLibrary:false,
 projects:false, bookmarks:false, documentLibrary:false, artifactWorkspace:false, artifactLibrary:false,
 cloudSync:false, profiles:false, donations:false
} as const;
export type FeatureKey=keyof typeof FEATURE_DEFAULTS;
export type FeatureFlags=Record<FeatureKey,boolean>;
export function resolveFeatureFlags(config:unknown):FeatureFlags {
 const flags:FeatureFlags={...FEATURE_DEFAULTS};
 if(config && typeof config==="object"){
  const source=config as Record<string,unknown>;
  for(const key of Object.keys(flags) as FeatureKey[]){
   if(Object.prototype.hasOwnProperty.call(source,key)&&typeof source[key]==="boolean")flags[key]=source[key] as boolean;
  }
 }
 if(!flags.instantApps){flags.ourShop=false;flags.tamilDocs=false;flags.publicToolApi=false;flags.publicToolMcp=false;}
 if(!flags.ourShop||!flags.instantApps||!flags.myDesktop||!flags.login)flags.pos=false;
 if(!flags.ourShop||!flags.instantApps||!flags.login||!flags.myDesktop)flags.one2Storefront=false;
 if(!flags.tamilDocs){flags.tamilDocsDictation=false;flags.tamilDocsReadAloud=false;}
 if(!flags.myDesktop||!flags.login){flags.desktopVault=false;flags.modelManager=false;}
 if(!flags.myDesktop||!flags.login||!flags.desktopVault)flags.myConnect=false;
 if(!flags.myConnect||!flags.login||!flags.desktopVault)flags.privateMcp=false;
 if(!flags.modelManager){flags.browserNativeInference=false;flags.externalWasmInference=false;flags.cloudInference=false;}
 if(!flags.login){flags.registration=false;flags.cloudSync=false;flags.profiles=false;}
 if(flags.artifactLibrary)flags.artifactWorkspace=true;
 return flags;
}
