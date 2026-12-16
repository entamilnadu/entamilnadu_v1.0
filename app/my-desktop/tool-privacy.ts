// Browser-only W01 privacy policy: only reviewed, transient, local-only tools
// can execute inside the authenticated Desktop. The public Instant Tools page is unchanged.
import {numericApps} from "../../lib/numeric-tools";
import {UNIT_GROUPS} from "../../lib/unit-converter";

const numericIds=new Set(numericApps.map(app=>app.id));
const unitIds=new Set(UNIT_GROUPS.map(group=>"unit-"+group.id));
const ephemeralIds=new Set([
 "calculator","scientific","age","date-difference","discount","bill-split",
 "stopwatch","countdown","world-clock","gst","emi","budget",
 "tamil-letter-breakdown","tamil-letter-frequency","tamil-letter-components"
]);

/** Fail closed: network, camera, geolocation, games and account-data applications
 * stay outside the Desktop until their account isolation/privacy review is complete.
 */
export function desktopToolEligible(id:string):boolean{
 return numericIds.has(id)||unitIds.has(id)||ephemeralIds.has(id);
}
