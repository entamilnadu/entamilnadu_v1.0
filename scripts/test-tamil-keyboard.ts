import assert from "node:assert/strict";
import {phoneticCandidates} from "../lib/tanglish";
import {physicalTamilKey,tamilKeyboardRows,TAMIL_GRANTHA_KEYS,TAMIL_VOWEL_SIGNS} from "../lib/tamil-keyboard";

assert.equal(phoneticCandidates("vanakkam")[0],"வணக்கம்");
assert.equal(phoneticCandidates("tamil")[0],"தமிழ்");
assert.equal(phoneticCandidates("nandri")[0],"நன்றி");
assert.equal(phoneticCandidates("ka")[0],"க");
assert.equal(phoneticCandidates("kaa")[0],"கா");
for(const mode of ["phonetic","tamil99","inscript"] as const){
 const rows=tamilKeyboardRows(mode);
 assert.equal(rows.length,3,`${mode} has three rendered key rows`);
 assert.ok(rows.every(row=>row.length>0),`${mode} rows have keys`);
}
assert.equal(physicalTamilKey("tamil99","q"),"ஆ");
assert.equal(physicalTamilKey("tamil99","q",true),"ா");
assert.equal(physicalTamilKey("tamil99","h"),"க");
assert.equal(physicalTamilKey("inscript","q"),"ௌ");
assert.equal(physicalTamilKey("inscript","q",true),"ஔ");
assert.equal(physicalTamilKey("phonetic","q"),null);
assert.equal(TAMIL_VOWEL_SIGNS.length,13);
assert.ok(TAMIL_GRANTHA_KEYS.includes("ஸ்ரீ")&&TAMIL_GRANTHA_KEYS.includes("க்ஷ"));
console.log("Tamil keyboard passed: Tanglish conversion/candidates, Tamil 99 and InScript layouts, shift mapping, vowel signs and Grantha key inventory.");
