import assert from "node:assert/strict";
import {TOOL_CATALOG} from "../lib/tools/catalog";
import {PUBLIC_EXECUTION_TOOLS} from "../lib/public-tools/contracts";
import {desktopToolCatalogue} from "../app/LocalTools";
import {buildToolInventory,instantToolImplementation,publicToolStableId} from "../lib/tools/inventory";

const mcpNames=new Set(PUBLIC_EXECUTION_TOOLS.map(tool=>tool.name));
const inventory=buildToolInventory({ai:TOOL_CATALOG,instant:desktopToolCatalogue,mcpNames});
assert.equal(TOOL_CATALOG.length,540);
assert.equal(desktopToolCatalogue.length,241);
assert.equal(inventory.length,781);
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
assert.equal(inventory.filter(entry=>entry.kind==="instant"&&
 (entry.implementation==="dedicated-ui"||entry.implementation==="local-function")).length,241,
 "Every Instant Tool must have a concrete local component or function path");
assert.ok(inventory.some(entry=>entry.kind==="instant"&&entry.id==="unit-length"&&entry.mcpReady));
assert.ok(inventory.some(entry=>entry.kind==="instant"&&entry.id==="tamil-letter-frequency"&&entry.mcpReady));
assert.equal(inventory.filter(entry=>entry.kind==="instant"&&entry.tested==="browser-tested").length,13);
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
assert.equal(new Set(PUBLIC_EXECUTION_TOOLS.map(tool=>tool.name)).size,PUBLIC_EXECUTION_TOOLS.length);
assert.equal(inventory.filter(entry=>entry.deployment!=="not-verified").length,0,
 "No deployment was performed in this batch");
assert.equal(instantToolImplementation("calculator"),"dedicated-ui");
assert.equal(instantToolImplementation("unknown-placeholder",()=>""),"prompt-fallback");
console.log(`Inventory verified: 540 AI templates, 241 implemented Instant Tools, ${PUBLIC_EXECUTION_TOOLS.length} public execution contracts; math, finance, education, everyday and land/construction allocations met; weather 16; deployment unverified.`);
