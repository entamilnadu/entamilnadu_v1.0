import {numericApps} from "../numeric-tools";
import {UNIT_GROUPS} from "../unit-converter";

export type ImplementationStatus="dedicated-ui"|"local-function"|"prompt-fallback";
const dedicatedIds=new Set([
 "tamil-docs","our-shop","game-falling-blocks","game-snake","game-tic-tac-toe","game-memory",
 "game-2048","game-lights-out","game-simon","game-reaction","game-number-guess",
 "game-rock-paper-scissors","tamil-calendar","barcode-generate","qr-scan","barcode-scan",
 "json-csv","general-qr","csv-excel","excel-csv","excel-view","csv-view","csv-json",
 "csv-dedupe","csv-columns","csv-stats","csv-filter","csv-sort","csv-html","csv-merge",
 "csv-transpose","pdf-text","pdf-metadata","pdf-metadata-edit","pdf-delete","pdf-watermark",
 "pdf-number","pdf-rotate","pdf-reorder","pdf-to-image","pdf-split","pdf-extract","pdf-merge",
 "images-to-pdf","image-metadata","image-strip","image-color","image-gray","image-flip",
 "image-resize","image-compress","image-convert","passport-photo","image-crop","image-rotate",
 "upi-qr","invoice-receipt","age","date-difference","discount","bill-split","stopwatch",
 "countdown","world-clock","currency","weather","air-quality","calculator","scientific","gst","emi","budget"
]);
for(const tool of numericApps)dedicatedIds.add(tool.id);
for(const group of UNIT_GROUPS)dedicatedIds.add("unit-"+group.id);

export function instantToolImplementation(id:string,run?:Function):ImplementationStatus{
 if(dedicatedIds.has(id))return "dedicated-ui";
 if(run&&run.toString().replace(/\s/g,"")!=="()=>\"\"")return "local-function";
 return "prompt-fallback";
}

export type InventoryTestStatus="catalogue-schema"|"contract-tested"|"browser-tested"|"not-verified";
export type InventoryDeploymentStatus="not-verified";
const browserTestedIds=new Set(["csv-sort","csv-filter","csv-dedupe","csv-columns","csv-transpose","csv-merge","json-csv","csv-excel","excel-csv","general-qr","barcode-generate","qr-scan","barcode-scan","health-bmi","health-waist-height-ratio","health-max-heart-rate-estimate","health-heart-rate-target","health-running-pace","health-exercise-goal-progress","health-hydration-goal-progress","health-pulse-average","health-weight-change-rate","health-sleep-average"]);
export function publicToolStableId(name:string):string|null{
 if(name.startsWith("numeric."))return name.slice("numeric.".length);
 if(name.startsWith("unit."))return "unit-"+name.slice("unit.".length);
 if(name.startsWith("text."))return name.slice("text.".length);
 return null;
}
export type ToolInventoryEntry={
 id:string;title:string;category:string;kind:"ai-prompt"|"instant";
 implementation:ImplementationStatus|"prompt-template";privacy:Record<string,unknown>;
 tested:InventoryTestStatus;mcpReady:boolean;deployment:InventoryDeploymentStatus;
};
export function buildToolInventory(input:{
 ai:readonly {slug:string;titleEn:string;category:string}[];
 instant:readonly {id:string;title:string;group:string;run?:Function;implementation?:ImplementationStatus}[];
 mcpNames:ReadonlySet<string>;
}):ToolInventoryEntry[]{
 const mcpIds=new Set(Array.from(input.mcpNames).map(publicToolStableId).filter((id):id is string=>id!==null));
 const ai=input.ai.map(tool=>({id:tool.slug,title:tool.titleEn,category:tool.category,kind:"ai-prompt" as const,
  implementation:"prompt-template" as const,privacy:{policy:"ai-engine-mode-policy",processing:"Selected AI mode and approved route",processingTa:"தேர்ந்தெடுத்த AI முறை மற்றும் அங்கீகரித்த வழித்தடம்",consent:"Required before external provider transmission",consentTa:"வெளிப்புற வழங்குநருக்கு அனுப்ப முன் ஒப்புதல் அவசியம்",context:"Only context explicitly selected by the user",contextTa:"பயனர் வெளிப்படையாகத் தேர்ந்தெடுத்த சூழல் மட்டும்"},tested:"catalogue-schema" as const,mcpReady:false,deployment:"not-verified" as const}));
 const instant=input.instant.map(tool=>{
  const implementation=tool.implementation??instantToolImplementation(tool.id,tool.run);
  const tested:InventoryTestStatus=mcpIds.has(tool.id)?"contract-tested":
   browserTestedIds.has(tool.id)?"browser-tested":
   ["general-qr","barcode-generate","qr-scan","barcode-scan"].includes(tool.id)?"browser-tested":"not-verified";
  const provider=tool.id==="weather"||tool.id==="air-quality"?["Open-Meteo","CAMS ENSEMBLE (air quality only)"]:tool.id==="currency"?["Frankfurter"]:[];
  const privateTool=tool.id==="tamil-docs"||tool.id==="our-shop";
  const publicExecution=mcpIds.has(tool.id);
  const privacy={policy:privateTool?"encrypted-account-vault":provider.length?"explicit-provider-proxy":publicExecution?"public-stateless-contract":"device-local",
   processing:provider.length?"First-party API gateway to declared provider":publicExecution?"Local UI or EnTamilNadu stateless public executor":"Browser-local tool UI",
   processingTa:provider.length?"அறிவிக்கப்பட்ட வழங்குநருக்கான முதன்மை API வழித்தடம்":publicExecution?"உள்ளக UI அல்லது சேமிக்காத EnTamilNadu பொது செயலாக்கி":"உலாவியில் உள்ளூர் கருவி செயலாக்கம்",
   storage:privateTool?"Encrypted account vault":"No tool-input persistence",
   storageTa:privateTool?"கணக்கு குறியாக்கக் களஞ்சியம்":"கருவி உள்ளீடு சேமிக்கப்படாது",
   thirdPartyProviders:provider,
   privateWorkspaceAccess:privateTool,
   publicExecution,
   sensitiveInputNoticeEn:provider.length?"Only the search term, approximate coordinates, or selected currency codes are sent; avoid personal details.":publicExecution?"The public endpoint receives the caller's input; avoid secrets and confidential content.":"Processing stays on device unless an explicitly selected AI feature is used.",
   sensitiveInputNoticeTa:provider.length?"தேடல் சொல், தோராய இருப்பிடம் அல்லது நாணயக் குறியீடுகள் மட்டும் அனுப்பப்படும்; தனிப்பட்ட விவரங்களைத் தவிர்க்கவும்.":publicExecution?"பொது API-க்கு உள்ளீடு அனுப்பப்படும்; ரகசியத் தகவலைத் தவிர்க்கவும்.":"வெளிப்படையாகத் தேர்ந்தெடுத்த AI வசதி தவிர, செயலாக்கம் சாதனத்திலேயே இருக்கும்."};
  return {id:tool.id,title:tool.title,category:tool.group,kind:"instant" as const,implementation,privacy,tested,
   mcpReady:publicExecution,deployment:"not-verified" as const};
 });
 return [...ai,...instant];
}
