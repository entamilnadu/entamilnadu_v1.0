import {readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {TOOL_CATALOG} from "../lib/tools/catalog";
import {buildToolInventory,publicToolStableId} from "../lib/tools/inventory";
import {PUBLIC_EXECUTION_TOOLS} from "../lib/public-tools/contracts";
import {desktopToolCatalogue} from "../app/LocalTools";

const output=join(process.cwd(),"docs/TOOL-INVENTORY.json");
const entries=buildToolInventory({ai:TOOL_CATALOG,instant:desktopToolCatalogue,
 mcpNames:new Set(PUBLIC_EXECUTION_TOOLS.map(tool=>tool.name))});
const instantIds=new Set(desktopToolCatalogue.map(tool=>tool.id));
const publicExecution=PUBLIC_EXECUTION_TOOLS.map(tool=>({
 name:tool.name,id:publicToolStableId(tool.name),title:tool.title,
 titleTa:tool.titleTa,titleEn:tool.titleEn,descriptionTa:tool.descriptionTa,descriptionEn:tool.descriptionEn,privacy:tool.privacy,
 surface:instantIds.has(publicToolStableId(tool.name)??"")?"also-instant-tool":"public-execution-only",
 tested:"contract-tested",mcpReady:true,deployment:"not-verified"
}));
const report={version:1,definitions:{
 "prompt-template":"AI catalogue instruction used by Chat; not a standalone deterministic executor",
 "dedicated-ui":"Instant Tool is routed to a specialized DesktopTool component",
 "local-function":"Instant Tool uses an implemented local utility function",
 "catalogue-schema":"Required AI catalogue fields and category/slug integrity are validated",
 "contract-tested":"Public deterministic execution and MCP contract suite covers this stable ID",
 "browser-tested":"A production UI browser workflow covers this stable ID",
 "privacy-contract":"Execution mode, retention, provider egress, vault access and user notice are declared",
 "bilingual-schema":"Tool and input field descriptions have Tamil and English forms",
 "not-verified":"No evidence recorded for this property; do not infer readiness",
 deployment:"No production deployment was initiated in this batch"
},counts:{
 aiPromptTemplates:TOOL_CATALOG.length,aiSchemaValidated:entries.filter(entry=>entry.kind==="ai-prompt"&&entry.tested==="catalogue-schema").length,
 instant:desktopToolCatalogue.length,instantImplemented:entries.filter(entry=>entry.kind==="instant"&&(entry.implementation==="dedicated-ui"||entry.implementation==="local-function")).length,
 instantTested:entries.filter(entry=>entry.kind==="instant"&&entry.tested!=="not-verified").length,
 mcpReady:publicExecution.length,publicExecutionOnly:publicExecution.filter(tool=>tool.surface==="public-execution-only").length,
 deployed:entries.filter(entry=>entry.deployment!=="not-verified").length,
 promptFallbacks:entries.filter(entry=>entry.implementation==="prompt-fallback").length,
 total:entries.length
},entries,publicExecution};
const content=JSON.stringify(report,null,2)+"\n";
if(process.argv.includes("--check")){
 let current="";try{current=readFileSync(output,"utf8");}catch{}
 if(current!==content){console.error("Tool inventory is stale; run npm run generate:tool-inventory.");process.exitCode=1;}
 else console.log(`Tool inventory current: ${entries.length} entries (${report.counts.aiPromptTemplates} AI templates, ${report.counts.instant} Instant).`);
}else{
 writeFileSync(output,content,"utf8");
 console.log(`Wrote ${entries.length} catalogue entries and ${report.counts.mcpReady} public execution contracts (${report.counts.aiPromptTemplates} AI templates, ${report.counts.instant} Instant Tools).`);
}
