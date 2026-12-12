import assert from "node:assert/strict";
import {artifactSchema} from "../lib/artifact-validation";
const valid={id:"123e4567-e89b-42d3-a456-426614174000",name:"தமிழ்.md",text:"வணக்கம்",versions:[]};
assert.equal(artifactSchema.safeParse(valid).success,true);
for(const invalid of [{id:"bad"},{name:" "},{name:"x".repeat(121)},{text:"x".repeat(200001)},{versions:Array(11).fill({name:"a",text:"b",at:"now"})},{versions:[{name:"",text:"b",at:"now"}]},{versions:Array(4).fill({name:"a",text:"த".repeat(200000),at:"now"})},{expectedUpdatedAt:"x".repeat(81)}]){
 assert.equal(artifactSchema.safeParse({...valid,...invalid}).success,false);
}
assert.equal(artifactSchema.safeParse({...valid,expectedUpdatedAt:null}).success,true);
assert.equal(artifactSchema.safeParse({...valid,user_id:"other"}).data?.hasOwnProperty("user_id"),false);
console.log("Artifact validation regression checks passed");
