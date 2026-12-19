import assert from "node:assert/strict";
import {GAME_TOOL_IDS,isPrimaryToolVisible} from "../lib/tool-curation";
import {numericApps} from "../lib/numeric-tools";
import {UTILITIES} from "../lib/local-utilities";

assert.equal(GAME_TOOL_IDS.length,10,"all ten games are available in their own destination");
for(const id of GAME_TOOL_IDS)assert.equal(isPrimaryToolVisible(id),false,`${id} is hidden from primary tool search`);
for(const id of ["csv-dedupe","csv-html","csv-transpose"])assert.equal(isPrimaryToolVisible(id),false,`${id} is removed from tool search`);
for(const id of ["floor-space-index","brick-quantity","cement-bags","tile-quantity","paint-area","roof-sheets","water-tank","stair-riser","plot-coverage","plot-subdivision","quadrilateral-area","rainwater-volume","drip-runtime","seed-quantity","fertilizer-quantity","plant-population","pump-duration","farm-labour","farm-equipment-cost","germination","ev-charge-time","ev-charge-cost","solar-energy","solar-panel-count","appliance-energy","solar-pv-yield"]) {
 const tool=numericApps.find(item=>item.id===id);
 assert.ok(tool,`niche calculator ${id} exists`);
 assert.equal(isPrimaryToolVisible(id),true,`niche calculator ${id} remains discoverable`);
 const labelsTa=(tool as typeof tool&{labelsTa?:string[]}).labelsTa;
 if(labelsTa)assert.equal(labelsTa.length,tool.labels.length,`${id} Tamil input labels match its inputs`);
}
for(const id of ["tamil-letter-breakdown","tamil-letter-components","tamil-letter-frequency","digits-ta"]) {
 assert.ok(UTILITIES.some(tool=>tool.id===id),`Tamil language tool ${id} exists`);
 assert.equal(isPrimaryToolVisible(id),true,`Tamil language tool ${id} remains discoverable`);
}
for(const id of ["rectangle-area","triangle-area","circle-area","percentage-change","speed","science-ohms-voltage","science-molarity","science-spring-energy","science-hydrostatic-pressure","c-f","f-c","calculator","scientific","stopwatch","roof-harvest-volume","image-gray","image-flip","image-rotate","image-crop","image-resize"])assert.equal(isPrimaryToolVisible(id),false,`${id} is excluded from primary discovery`);
console.log("Tool curation passed: 10 games remain on /games, 3 CSV tools are removed from primary search, niche construction/agriculture/solar/EV/Tamil tools stay discoverable, and filler/overlap is hidden.");
