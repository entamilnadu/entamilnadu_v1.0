import assert from "node:assert/strict";
import {TOOL_CATALOG} from "../lib/tools/catalog";
import {PUBLIC_EXECUTION_TOOLS} from "../lib/public-tools/contracts";
import {desktopToolCatalogue} from "../app/LocalTools";
import {numericApps} from "../lib/numeric-tools";
import {buildToolInventory,instantToolImplementation,publicToolStableId} from "../lib/tools/inventory";

const mcpNames=new Set(PUBLIC_EXECUTION_TOOLS.map(tool=>tool.name));
const inventory=buildToolInventory({ai:TOOL_CATALOG,instant:desktopToolCatalogue,mcpNames});
assert.equal(TOOL_CATALOG.length,540);
assert.equal(desktopToolCatalogue.length,251);
assert.equal(inventory.length,791);
assert.equal(new Set(desktopToolCatalogue.map(entry=>entry.id)).size,desktopToolCatalogue.length,
 "Instant Tool IDs are unique");
const normalizedTitles=desktopToolCatalogue.map(entry=>entry.title.trim().normalize("NFC").toLocaleLowerCase());
assert.equal(new Set(normalizedTitles).size,normalizedTitles.length,"Instant Tool display titles are unique");
assert.equal(new Set(inventory.map(entry=>`${entry.kind}:${entry.id}`)).size,inventory.length);
assert.ok(inventory.filter(entry=>entry.kind==="ai-prompt").every(entry=>
 entry.implementation==="prompt-template"&&entry.tested==="catalogue-schema"&&!entry.mcpReady&&entry.deployment==="not-verified"));
for(const tool of PUBLIC_EXECUTION_TOOLS){
 const id=publicToolStableId(tool.name);
 assert.ok(id,`MCP tool ${tool.name} must expose a stable ID`);
 const entry=inventory.find(item=>item.kind==="instant"&&item.id===id);
 if(entry){assert.equal(entry.mcpReady,true);assert.equal(entry.tested,"contract-tested");}
}
for(const entry of inventory.filter(item=>item.mcpReady))assert.equal(entry.tested,"contract-tested");
for(const entry of inventory){
 assert.ok(entry.privacy&&typeof entry.privacy==="object",`${entry.id} has a privacy declaration`);
 if(entry.kind==="ai-prompt")assert.equal(entry.privacy.policy,"ai-engine-mode-policy");
 if(entry.kind==="instant"&&entry.mcpReady){
  assert.equal(entry.privacy.publicExecution,true);
  assert.equal(entry.privacy.storage,"No tool-input persistence");
  assert.equal(entry.privacy.privateWorkspaceAccess,false);
 }
 if(entry.kind==="instant"&&["weather","air-quality","currency"].includes(entry.id))assert.ok(Array.isArray(entry.privacy.thirdPartyProviders));
}
assert.equal(inventory.filter(entry=>entry.kind==="instant"&&
 (entry.implementation==="dedicated-ui"||entry.implementation==="local-function")).length,251,
 "Every Instant Tool must have a concrete local component or function path");
assert.equal(inventory.filter(entry=>entry.kind==="instant"&&entry.implementation==="prompt-fallback").length,0,
 "No Instant Tool may silently fall back to an AI prompt placeholder");
const formulaFamilies=new Map<string,string[]>();
for(const tool of numericApps){
 const source=tool.run.toString().replace(/\s+/g,"");
 const signature=`${"unit" in tool?tool.unit:""}|${source.slice(source.indexOf("=>")+2)}`;
 formulaFamilies.set(signature,[...(formulaFamilies.get(signature)??[]),tool.id]);
}
const repeatedNumericFormulaFamilies=[...formulaFamilies.values()].filter(ids=>ids.length>1).map(ids=>ids.sort()).sort((a,b)=>a[0].localeCompare(b[0]));
assert.deepEqual(repeatedNumericFormulaFamilies,[
 ["attendance","germination","plot-coverage"],
 ["crop-revenue","print-cost"],
 ["grain-moisture","harvest-loss"],
 ["pump-duration","speech-duration"]
].sort((a,b)=>a[0].localeCompare(b[0])),
 "Repeated formulas with the same output unit must stay within the reviewed domain-specific families");
assert.ok(inventory.some(entry=>entry.kind==="instant"&&entry.id==="unit-length"&&entry.mcpReady));
assert.ok(inventory.some(entry=>entry.kind==="instant"&&entry.id==="tamil-letter-frequency"&&entry.mcpReady));
assert.equal(inventory.filter(entry=>entry.kind==="instant"&&entry.tested==="browser-tested").length,23);
assert.equal(PUBLIC_EXECUTION_TOOLS.length,167);
assert.ok(desktopToolCatalogue.filter(entry=>entry.group==="வானிலை").length>=15,
 "Weather tools meet their B02.03 category allocation target");
assert.equal(desktopToolCatalogue.filter(entry=>entry.group==="கணக்குகள்").length,20,
 "Mathematics tools meet their B02.03 category allocation target");
assert.equal(desktopToolCatalogue.filter(entry=>entry.group==="கல்வி").length,20,
 "Education/science tools meet their B02.03 category allocation target");
assert.equal(desktopToolCatalogue.filter(entry=>entry.group==="நிதி").length,20,
 "Finance tools meet their B02.03 category allocation target");
assert.equal(desktopToolCatalogue.filter(entry=>entry.group==="அன்றாடம்").length,20,
 "Everyday tools meet their B02.03 category allocation target");
assert.equal(desktopToolCatalogue.filter(entry=>entry.group==="நில அளவுகள்"||entry.group==="கட்டுமானம்").length,20,
 "Land and construction tools meet their combined B02.03 category allocation target");
for(const [group,target] of [["வானிலை",15],["விவசாயம்",15],["ஆவணங்கள்",15],["ஊடகம்",15],["தமிழ் / உரை",10],["பயணம்",10],["உடல்நலம்",10],["வணிகம்",10]] as [string,number][]){
 assert.ok(desktopToolCatalogue.filter(entry=>entry.group===group).length>=target,`${group} meets its B02.03 allocation`);
}
for(const entry of desktopToolCatalogue.filter(item=>item.group==="உடல்நலம்")){
 assert.equal(mcpNames.has("numeric."+entry.id),false,"Personal health measurements must remain local-only and absent from public MCP");
 const item=inventory.find(row=>row.kind==="instant"&&row.id===entry.id);
 assert.equal(item?.tested,"browser-tested","All local health tools must have a browser workflow");
}
assert.equal(new Set(PUBLIC_EXECUTION_TOOLS.map(tool=>tool.name)).size,PUBLIC_EXECUTION_TOOLS.length);
assert.equal(inventory.filter(entry=>entry.deployment!=="not-verified").length,0,
 "No deployment was performed in this batch");
assert.equal(instantToolImplementation("calculator"),"dedicated-ui");
assert.equal(instantToolImplementation("unknown-placeholder",()=>""),"prompt-fallback");
console.log(`Inventory verified: 540 AI templates, 251 implemented Instant Tools, ${PUBLIC_EXECUTION_TOOLS.length} public contracts; unique IDs/titles, no prompt fallbacks or unreviewed same-unit formula families; all B02.03 allocations met; 10 local-only health tools; deployment unverified.`);
