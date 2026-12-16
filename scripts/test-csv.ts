import assert from "node:assert/strict";
import {parseCsv,inspectCsv} from "../lib/csv-text";
import {sanitizeSpreadsheetCell,serializeSpreadsheetCsv} from "../lib/csv-export";
assert.deepEqual(parseCsv('பெயர்,மதிப்பு\r\n"தமிழ், உரை",42',","),[["பெயர்","மதிப்பு"],["தமிழ், உரை","42"]]);
assert.deepEqual(parseCsv('"a""b","x\ny"',","),[['a"b',"x\ny"]]);
assert.equal(inspectCsv("a;b\n1;2").delimiter,";");
assert.equal(inspectCsv("a\tb\n1\t2").columns,2);
assert.equal(inspectCsv("a,b\n1,2\n3").irregular,1);
assert.throws(()=>parseCsv('"unfinished',","));
assert.throws(()=>parseCsv(Array(101).fill("x").join(","),","));
assert.throws(()=>parseCsv(Array(2001).fill("x").join("\n"),","));
for(const value of ["=1+1"," +=2","\t@SUM(1,2)","\u0000-1","\uFEFF=HYPERLINK(\"https://example.invalid\")"])
 assert.equal(sanitizeSpreadsheetCell(value),"'"+value,"Formula-like CSV values must be imported as text by spreadsheet applications");
for(const value of ["தமிழ், உரை","a\"b","ordinary value"])
 assert.equal(sanitizeSpreadsheetCell(value),value,"Ordinary CSV cells must be preserved");
assert.equal(serializeSpreadsheetCsv([["name","value"],["=1+1","2"],["தமிழ், உரை","a\"b"]]),'"name","value"\r\n"\'=1+1","2"\r\n"தமிழ், உரை","a""b"');
console.log("CSV regression tests passed");
