import {MessageCircle,Wrench,Settings,Store,FileText,Cpu,ShoppingCart,Phone,UserRound,FileStack} from "lucide-react";
import type {FeatureFlags} from "@/lib/feature-flags";
export type DesktopFeature=keyof FeatureFlags;
export type DesktopAppCategory="AI"|"Productivity"|"Commerce"|"Workspace"|"System";
export type DesktopAuth="guest"|"account"|"account+vault"|"mixed";
export type DesktopExecution="chat-workspace"|"instant-tool-catalogue"|"account-panel"|"encrypted-shop"|"encrypted-documents"|"approved-model-runtime"|"private-connect"|"account-profile"|"cloud-artifacts";
export type DesktopMcpScope="none"|"public-tools-only"|"explicit-private-consent";
type DesktopAppDefinition={
 id:string;ta:string;en:string;icon:typeof MessageCircle;category:DesktopAppCategory;auth:DesktopAuth;entrypoint:string;source:string;
 execution:DesktopExecution;mcpScope:DesktopMcpScope;allOf:readonly DesktopFeature[];anyOf?:readonly DesktopFeature[];
};
export const desktopRegistry:readonly DesktopAppDefinition[] = [
 {id:"chat",ta:"AI உரையாடல்",en:"AI Chat",icon:MessageCircle,category:"AI",auth:"mixed",entrypoint:"/my-desktop",source:"app/ChatWorkspace.tsx",execution:"chat-workspace",mcpScope:"none",allOf:[],anyOf:["guestChat","aiTools"]},
 {id:"tools",ta:"உடனடி கருவிகள்",en:"Instant Tools",icon:Wrench,category:"Productivity",auth:"guest",entrypoint:"/my-desktop",source:"app/LocalTools.tsx",execution:"instant-tool-catalogue",mcpScope:"public-tools-only",allOf:["instantApps"]},
 {id:"shop",ta:"ஒரு கடை",en:"Oru Shop",icon:Store,category:"Commerce",auth:"account",entrypoint:"/my-desktop",source:"app/OurShop.tsx",execution:"encrypted-shop",mcpScope:"none",allOf:["login","instantApps","ourShop"]},
 {id:"docs",ta:"தமிழ் ஆவணங்கள்",en:"Tamil Documents",icon:FileText,category:"Productivity",auth:"account+vault",entrypoint:"/my-desktop",source:"app/TamilDocs.tsx",execution:"encrypted-documents",mcpScope:"explicit-private-consent",allOf:["instantApps","tamilDocs"]},
 {id:"settings",ta:"அமைப்புகள்",en:"Settings",icon:Settings,category:"System",auth:"mixed",entrypoint:"/my-desktop",source:"app/my-desktop/VaultSettings.tsx",execution:"account-panel",mcpScope:"none",allOf:[]},
 {id:"model-manager",ta:"AI மாதிரி மேலாளர்",en:"AI Model Manager",icon:Cpu,category:"AI",auth:"account",entrypoint:"/my-desktop",source:"app/my-desktop/ModelManager.tsx",execution:"approved-model-runtime",mcpScope:"none",allOf:["modelManager","myDesktop","login"]},
 {id:"pos",ta:"விற்பனை முனையம்",en:"POS",icon:ShoppingCart,category:"Commerce",auth:"account",entrypoint:"/my-desktop",source:"app/OurShop.tsx",execution:"encrypted-shop",mcpScope:"none",allOf:["pos","login","myDesktop","instantApps","ourShop"]},
 {id:"connect",ta:"என் தொடர்பு",en:"My Connect",icon:Phone,category:"Workspace",auth:"account+vault",entrypoint:"/my-desktop",source:"app/my-desktop/MyConnectPanel.tsx",execution:"private-connect",mcpScope:"explicit-private-consent",allOf:["myConnect","myDesktop","login","desktopVault"]},
 {id:"profile",ta:"சுயவிவரம்",en:"Profile",icon:UserRound,category:"System",auth:"account",entrypoint:"/my-desktop",source:"app/my-desktop/ProfilePanel.tsx",execution:"account-profile",mcpScope:"none",allOf:["login","profiles"]},
 {id:"artifacts",ta:"என் படைப்புகள்",en:"My Artifacts",icon:FileStack,category:"Productivity",auth:"account",entrypoint:"/my-desktop",source:"app/my-desktop/ArtifactLibrary.tsx",execution:"cloud-artifacts",mcpScope:"none",allOf:["login","artifactLibrary","cloudSync"]},
];
export function desktopAppEnabled(app:typeof desktopRegistry[number],flags:FeatureFlags):boolean{
 return app.allOf.every(name=>flags[name])&&(!app.anyOf||app.anyOf.some(name=>flags[name]));
}
export function matchesApp(app:{id:string;name:string;search?:string},query:string){
 return (app.name+" "+app.id+" "+(app.search??"")).normalize("NFC").toLowerCase().includes(query.trim().normalize("NFC").toLowerCase());
}

const desktopToolAppIds=new Set(["tamil-docs","our-shop"]);
/** These native account apps already have one registry launcher; do not duplicate them as tools. */
export function isDesktopToolAppShortcut(id:string):boolean{
 return desktopToolAppIds.has(id);
}
