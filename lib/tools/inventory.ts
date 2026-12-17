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
 implementation:ImplementationStatus|"prompt-template";
 tested:InventoryTestStatus;mcpReady:boolean;deployment:InventoryDeploymentStatus;
};
export function buildToolInventory(input:{
 ai:readonly {slug:string;titleEn:string;category:string}[];
 instant:readonly {id:string;title:string;group:string;run?:Function;implementation?:ImplementationStatus}[];
 mcpNames:ReadonlySet<string>;
}):ToolInventoryEntry[]{
 const mcpIds=new Set(Array.from(input.mcpNames).map(publicToolStableId).filter((id):id is string=>id!==null));
 const ai=input.ai.map(tool=>({id:tool.slug,title:tool.titleEn,category:tool.category,kind:"ai-prompt" as const,
  implementation:"prompt-template" as const,tested:"catalogue-schema" as const,mcpReady:false,deployment:"not-verified" as const}));
 const instant=input.instant.map(tool=>{
  const implementation=tool.implementation??instantToolImplementation(tool.id,tool.run);
  const tested:InventoryTestStatus=mcpIds.has(tool.id)?"contract-tested":
   browserTestedIds.has(tool.id)?"browser-tested":
   ["general-qr","barcode-generate","qr-scan","barcode-scan"].includes(tool.id)?"browser-tested":"not-verified";
  return {id:tool.id,title:tool.title,category:tool.group,kind:"instant" as const,implementation,tested,
   mcpReady:mcpIds.has(tool.id),deployment:"not-verified" as const};
 });
 return [...ai,...instant];
}
