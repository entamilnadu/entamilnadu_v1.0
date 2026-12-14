import {MessageCircle,Wrench,Settings,Store,FileText,Cpu,ShoppingCart,Phone,UserRound,FileStack} from "lucide-react";
import type {FeatureFlags} from "@/lib/feature-flags";
export const desktopRegistry = [
 {id:"chat",ta:"AI உரையாடல்",en:"AI Chat",icon:MessageCircle,enabled:(f:FeatureFlags)=>f.guestChat||f.aiTools},
 {id:"tools",ta:"உடனடி கருவிகள்",en:"Instant Tools",icon:Wrench,enabled:(f:FeatureFlags)=>f.instantApps},
 {id:"shop",ta:"ஒரு கடை",en:"Oru Shop",icon:Store,enabled:(f:FeatureFlags)=>f.login&&f.instantApps&&f.ourShop},
 {id:"docs",ta:"தமிழ் ஆவணங்கள்",en:"Tamil Documents",icon:FileText,enabled:(f:FeatureFlags)=>f.instantApps&&f.tamilDocs},
 {id:"settings",ta:"அமைப்புகள்",en:"Settings",icon:Settings,enabled:(_f:FeatureFlags)=>true},
 {id:"model-manager",ta:"AI மாதிரி மேலாளர்",en:"AI Model Manager",icon:Cpu,enabled:(f:FeatureFlags)=>f.modelManager&&f.myDesktop&&f.login},
 {id:"pos",ta:"விற்பனை முனையம்",en:"POS",icon:ShoppingCart,enabled:(f:FeatureFlags)=>f.pos&&f.login&&f.myDesktop&&f.instantApps&&f.ourShop},
 {id:"connect",ta:"என் தொடர்பு",en:"My Connect",icon:Phone,enabled:(f:FeatureFlags)=>f.myConnect&&f.myDesktop&&f.login&&f.desktopVault},
 {id:"profile",ta:"சுயவிவரம்",en:"Profile",icon:UserRound,enabled:(f:FeatureFlags)=>f.login&&f.profiles},
 {id:"artifacts",ta:"என் படைப்புகள்",en:"My Artifacts",icon:FileStack,enabled:(f:FeatureFlags)=>f.login&&f.artifactLibrary&&f.cloudSync},
] as const;
export function matchesApp(app:{id:string;name:string;search?:string},query:string){
 return (app.name+" "+app.id+" "+(app.search??"")).normalize("NFC").toLowerCase().includes(query.trim().normalize("NFC").toLowerCase());
}

const desktopToolAppIds=new Set(["tamil-docs","our-shop"]);
/** These native account apps already have one registry launcher; do not duplicate them as tools. */
export function isDesktopToolAppShortcut(id:string):boolean{
 return desktopToolAppIds.has(id);
}
