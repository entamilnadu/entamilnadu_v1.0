import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {desktopToolEligible} from "../app/my-desktop/tool-privacy";
import {desktopRegistry,isDesktopToolAppShortcut} from "../app/my-desktop/app-registry";
import {numericApps} from "../lib/numeric-tools";
import {UNIT_GROUPS} from "../lib/unit-converter";

assert.ok(numericApps.length>=50,"numeric tools must remain available");
for(const app of numericApps)assert.equal(desktopToolEligible(app.id),true,app.id);
for(const group of UNIT_GROUPS)assert.equal(desktopToolEligible("unit-"+group.id),true,group.id);
for(const id of ["calculator","scientific","age","date-difference","discount","bill-split","stopwatch","countdown","world-clock","gst","emi","budget"])
 assert.equal(desktopToolEligible(id),true,id);
for(const id of ["tamil-docs","our-shop","chat","shop","weather","air-quality","currency","qr-scan","barcode-scan","game-snake","game-falling-blocks","pdf-merge","tamil-calendar","unit-unknown","unknown"])
 assert.equal(desktopToolEligible(id),false,id);
for(const id of ["tamil-docs","our-shop"])assert.equal(isDesktopToolAppShortcut(id),true,id);
for(const id of ["calculator","unit-length","weather"])assert.equal(isDesktopToolAppShortcut(id),false,id);
assert.equal(desktopRegistry.filter(app=>app.id==="shop").length,1);
assert.equal(desktopRegistry.filter(app=>app.id==="docs").length,1);
const desktop=readFileSync(join(process.cwd(),"app/my-desktop/Desktop.tsx"),"utf8");
const registry=readFileSync(join(process.cwd(),"app/my-desktop/app-registry.ts"),"utf8");
const local=readFileSync(join(process.cwd(),"app/LocalTools.tsx"),"utf8");
assert.match(desktop,/desktopToolCatalogue\.filter\(t=>desktopToolEligible\(t\.id\)&&!isDesktopToolAppShortcut\(t\.id\)\)/);
assert.match(desktop,/const allowed=allApps\.filter\(a=>a\.id!==\"tools\"\)/);
assert.match(desktop,/w\.id===\"shop\".*<OurShop accountId=\{identity\.account\.id\}/);
assert.match(desktop,/const isolatedApps=new Set\(\[\"chat\"\]\)/);
assert.doesNotMatch(desktop,/<iframe\b/i,"Desktop must not embed the chat page in a nested iframe");
assert.match(registry,/id:\"shop\".*enabled:\(f:FeatureFlags\)=>f\.login&&f\.instantApps&&f\.ourShop/);
assert.match(desktop,/<DesktopTool desktopSafeOnly/);
assert.match(local,/if\(desktopSafeOnly&&!desktopToolEligible\(id\)\)/);
console.log("Desktop transient-tool privacy policy checks passed");
