import {numericApps,executeNumericTool} from "../numeric-tools";
import {UNIT_GROUPS,convertUnit} from "../unit-converter";
import {UTILITIES,textStatistics} from "../local-utilities";

/** The public, stateless and deterministic subset of Instant Tools.
 * No user accounts, location, file system, server commands or remote APIs.
 * All public execution is opt-in via centrally managed feature flags.
 */
export const MAX_TOOL_INPUT_BYTES=8192;
export const MAX_TOOL_OUTPUT_BYTES=16384;
const textIds=new Set(["tamil-letter-breakdown","tamil-letter-frequency","tamil-letter-components","statistics","graphemes","words","lines","paragraphs","trim","spaces","reverse","reverse-words","unique-words","sort-words","unique-lines","digits-ta","digits-en","reading","tamil-only","tamil-count","nfc","nfd","url-encode","html-escape"]);
export type JsonSchema={type:"object";properties:Record<string,unknown>;required:string[];additionalProperties:false};
export type PublicTool={name:string;title:string;description:string;inputSchema:JsonSchema;example:Record<string,unknown>};
const argsSchema=(properties:Record<string,unknown>,required:string[]):JsonSchema=>({type:"object",properties,required,additionalProperties:false});
export const PUBLIC_EXECUTION_TOOLS:readonly PublicTool[]=[
 ...numericApps.filter(tool=>(tool as typeof tool&{publicMcp?:boolean}).publicMcp!==false).map(tool=>{
  const labelsTa=(tool as typeof tool&{labelsTa?:string[]}).labelsTa;
  const labels=tool.labels.map((label,i)=>labelsTa?.[i]?`${label} / ${labelsTa[i]}`:label);
  return {
  name:"numeric."+tool.id,title:tool.title,
  description:tool.title+" — "+labels.join(", "),
  inputSchema:argsSchema({values:{type:"array",items:{type:"number"},minItems:tool.labels.length,maxItems:tool.labels.length,description:labels.join(", ")}},["values"]),
  example:{values:tool.labels.map(()=>1)}
 }}),
 ...UNIT_GROUPS.map(group=>({
  name:"unit."+group.id,title:group.title,description:"தமிழ் அளவு மாற்றி / Unit conversion",
  inputSchema:argsSchema({value:{type:"string",description:"Non-negative finite number"},from:{type:"string",enum:group.units.map(unit=>unit[0])},to:{type:"string",enum:group.units.map(unit=>unit[0])}},["value","from","to"]),
  example:{value:"1",from:group.units[0][0],to:group.units[1][0]}
 })),
 ...UTILITIES.filter(tool=>textIds.has(tool.id)).map(tool=>({
  name:"text."+tool.id,title:tool.title,description:tool.hint||tool.title,
  inputSchema:argsSchema({input:{type:"string",maxLength:4096}},["input"]),
  example:{input:"தமிழ் வணக்கம்"}
 }))
];
const toolsByName=new Map(PUBLIC_EXECUTION_TOOLS.map(tool=>[tool.name,tool]));
if(toolsByName.size!==PUBLIC_EXECUTION_TOOLS.length)throw Error("Duplicate public tool IDs");
export class ToolInputError extends Error{}
function object(value:unknown):Record<string,unknown>{
 if(value===null||typeof value!=="object"||Array.isArray(value))throw new ToolInputError("Expected object arguments");
 const o=value as Record<string,unknown>;
 if(Object.keys(o).some(key=>key==="__proto__"||key==="prototype"||key==="constructor"))throw new ToolInputError("Invalid argument keys");
 return o;
}
function keys(value:unknown,expected:string[]):Record<string,unknown>{
 const o=object(value);
 if(Object.keys(o).length!==expected.length||!expected.every(k=>Object.prototype.hasOwnProperty.call(o,k)))throw new ToolInputError("Invalid tool argument fields");
 return o;
}
function boundedString(value:unknown,max=4096){
 if(typeof value!=="string"||value.length>max||new TextEncoder().encode(value).length>MAX_TOOL_INPUT_BYTES)throw new ToolInputError("Text input exceeds limit");
 return value;
}
export type PublicToolResult={value:string;unit:string;kind:"number"|"conversion"|"text"};
export function runPublicTool(name:unknown,argumentsValue:unknown):PublicToolResult{
 if(typeof name!=="string"||!toolsByName.has(name))throw new ToolInputError("Unknown public tool");
 let output:PublicToolResult;
 if(name.startsWith("numeric.")){
  const o=keys(argumentsValue,["values"]);
  const values=o.values;
  if(!Array.isArray(values)||values.length>4||!values.every(n=>typeof n==="number"&&Number.isFinite(n)&&Math.abs(n)<=1e12))throw new ToolInputError("Invalid numeric values");
  let result:{value:number;unit:string};
  try{result=executeNumericTool(name.slice(8),values);}catch{throw new ToolInputError("Invalid numeric input or result");}
  if(!Number.isFinite(result.value))throw new ToolInputError("Numeric result out of range");
  output={kind:"number",value:String(result.value),unit:result.unit};
 }else if(name.startsWith("unit.")){
  const o=keys(argumentsValue,["value","from","to"]);
  const value=boundedString(o.value,64);
  if(typeof o.from!=="string"||typeof o.to!=="string")throw new ToolInputError("Invalid units");
  const converted=convertUnit(name.slice(5),o.from,o.to,value);
  output={kind:"conversion",value:converted,unit:o.to};
 }else {
  const o=keys(argumentsValue,["input"]);
  const input=boundedString(o.input);
  const utility=UTILITIES.find(t=>t.id===name.slice(5)&&textIds.has(t.id));
  if(!utility)throw new ToolInputError("Unavailable text tool");
  output={kind:"text",value:name==="text.statistics"?JSON.stringify(textStatistics([input])):utility.run(input),unit:""};
 }
 if(new TextEncoder().encode(output.value).byteLength>MAX_TOOL_OUTPUT_BYTES)throw new ToolInputError("Tool output exceeds limit");
 return output;
}
export function listPublicTools(query="",limit=100):PublicTool[]{
 if(typeof query!=="string"||query.length>100||!Number.isSafeInteger(limit)||limit<1||limit>250)throw new ToolInputError("Invalid search");
 const normalized=query.toLocaleLowerCase();
 return PUBLIC_EXECUTION_TOOLS.filter(tool=>!normalized||[tool.name,tool.title,tool.description].some(s=>s.toLocaleLowerCase().includes(normalized))).slice(0,limit);
}
