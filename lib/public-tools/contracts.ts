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
export type JsonSchema={type:"object";properties:Record<string,unknown>;required:string[];additionalProperties:false;"x-title-ta":string;"x-title-en":string;"x-description-ta":string;"x-description-en":string};
export type PublicToolPrivacy={processing:"EnTamilNadu stateless server";persistentStorage:"none";thirdPartyTransmission:false;privateWorkspaceAccess:false;inputNoticeTa:string;inputNoticeEn:string};
export type PublicTool={name:string;title:string;titleTa:string;titleEn:string;description:string;descriptionTa:string;descriptionEn:string;privacy:PublicToolPrivacy;inputSchema:JsonSchema;example:Record<string,unknown>};
const inputNoticeTa="இந்த உள்ளீடு EnTamilNadu சேவையகத்தில் தற்காலிகமாகச் செயலாக்கப்படும்; கருவி தனிப்பட்ட பணியிடத்தை அணுகாது அல்லது மூன்றாம் தரப்புக்கு அனுப்பாது. ரகசியத் தகவலை அனுப்ப வேண்டாம்.";
const inputNoticeEn="Input is processed transiently on EnTamilNadu servers; the tool cannot access a private workspace or transmit to third parties. Do not send secrets.";
const privacy:PublicToolPrivacy={processing:"EnTamilNadu stateless server",persistentStorage:"none",thirdPartyTransmission:false,privateWorkspaceAccess:false,inputNoticeTa,inputNoticeEn};
const bilingualSchema=(titleTa:string,titleEn:string,descriptionTa:string,descriptionEn:string,properties:Record<string,unknown>,required:string[]):JsonSchema=>({type:"object",properties,required,additionalProperties:false,"x-title-ta":titleTa,"x-title-en":titleEn,"x-description-ta":descriptionTa,"x-description-en":descriptionEn});
const splitTitle=(value:string)=>{const parts=value.split(" / ",2);return parts.length===2?{ta:parts[0],en:parts[1]}:{ta:value,en:value};};
const textTitleTa:Record<string,string>={"tamil-letter-breakdown":"தமிழ் எழுத்துப் பிரிப்பு","tamil-letter-frequency":"தமிழ் எழுத்து நிகழ்வெண்","tamil-letter-components":"தமிழ் எழுத்துக் கூறுகள்",statistics:"உரைப் புள்ளிவிவரம்",graphemes:"எழுத்துக் குழு எண்ணிக்கை",words:"சொல் எண்ணிக்கை",lines:"வரி எண்ணிக்கை",paragraphs:"பத்தி எண்ணிக்கை",trim:"வெளிப்புற இடைவெளி நீக்கம்",spaces:"இடைவெளி சீராக்கம்",reverse:"எழுத்துக் குழு வரிசை மாற்றம்","reverse-words":"சொல் வரிசை மாற்றம்","unique-words":"தனித்த சொற்கள்","sort-words":"சொற்கள் அகரவரிசை","unique-lines":"நகல் வரிகள் நீக்கம்","digits-ta":"தமிழ் எண்களாக மாற்றம்","digits-en":"ஆங்கில எண்களாக மாற்றம்",reading:"வாசிப்பு நேர மதிப்பீடு","tamil-only":"தமிழ் எழுத்துகள் மட்டும்","tamil-count":"தமிழ் எழுத்து எண்ணிக்கை",nfc:"Unicode NFC இயல்பாக்கம்",nfd:"Unicode NFD இயல்பாக்கம்","url-encode":"URL குறியீடாக்கம்","html-escape":"HTML சிறப்புக் குறியீடுகள் மாற்றம்"};
const textTitleEn:Record<string,string>={"tamil-letter-breakdown":"Tamil letter breakdown","tamil-letter-frequency":"Tamil letter frequency","tamil-letter-components":"Tamil letter components",statistics:"Text statistics",graphemes:"Grapheme count",words:"Word count",lines:"Line count",paragraphs:"Paragraph count",trim:"Trim outer whitespace",spaces:"Normalize whitespace",reverse:"Reverse grapheme order","reverse-words":"Reverse word order","unique-words":"Unique words","sort-words":"Sort words","unique-lines":"Unique lines","digits-ta":"Convert digits to Tamil","digits-en":"Convert Tamil digits to English",reading:"Estimated reading time","tamil-only":"Keep Tamil letters","tamil-count":"Tamil letter count",nfc:"Unicode NFC normalization",nfd:"Unicode NFD normalization","url-encode":"URL encoding","html-escape":"HTML escaping"};
const argsSchema=(titleTa:string,titleEn:string,descriptionTa:string,descriptionEn:string,properties:Record<string,unknown>,required:string[]):JsonSchema=>bilingualSchema(titleTa,titleEn,descriptionTa,descriptionEn,properties,required);
export const PUBLIC_EXECUTION_TOOLS:readonly PublicTool[]=[
 ...numericApps.filter(tool=>(tool as typeof tool&{publicMcp?:boolean}).publicMcp!==false).map(tool=>{
  const labelsTa=(tool as typeof tool&{labelsTa?:string[]}).labelsTa;
  const labels=tool.labels.map((label,i)=>labelsTa?.[i]?`${label} / ${labelsTa[i]}`:label);
  const title=splitTitle(tool.title);
  const descriptionTa=`${title.ta}; உள்ளீட்டு எண்களை விளக்கத்தில் உள்ள வரிசையில் வழங்கவும்.`;
  const descriptionEn=`${title.en}; provide the numeric inputs in the order shown in the description.`;
  return {
  name:"numeric."+tool.id,title:tool.title,titleTa:title.ta,titleEn:title.en,description:tool.title+" — "+labels.join(", "),descriptionTa,descriptionEn,privacy,
  inputSchema:argsSchema(title.ta+" உள்ளீடுகள்",title.en+" inputs","தேவையான எண் மதிப்புகளை வரிசைப்படி வழங்கவும்.","Provide the required numeric values in order.",{values:{type:"array",items:{type:"number"},minItems:tool.labels.length,maxItems:tool.labels.length,description:labels.join(", "),"x-description-ta":"தேவையான எண் மதிப்புகள்; வரிசையை கருவி விளக்கத்தில் பார்க்கவும்.","x-description-en":"Required numeric values; see the tool description for their order."}},["values"]),
  example:{values:tool.labels.map(()=>1)}
 }}),
 ...UNIT_GROUPS.map(group=>{
  const en=({length:"Length units",land:"Land area units",mass:"Mass units"} as Record<string,string>)[group.id]??group.id;
  const descriptionTa=`${group.title} அலகுகளை மாற்றவும்.`;
  const descriptionEn=`Convert between ${en.toLocaleLowerCase()}.`;
  return {name:"unit."+group.id,title:group.title,titleTa:group.title,titleEn:en,description:"தமிழ் அளவு மாற்றி / Unit conversion",descriptionTa,descriptionEn,privacy,
  inputSchema:argsSchema(group.title+" மாற்றம்",en+" conversion",descriptionTa,descriptionEn,{value:{type:"string",description:"Non-negative finite number","x-description-ta":"பூஜ்ஜியத்தை விடக் குறையாத எண்","x-description-en":"Non-negative finite number"},from:{type:"string",enum:group.units.map(unit=>unit[0]),"x-description-ta":"மூல அலகு","x-description-en":"Source unit"},to:{type:"string",enum:group.units.map(unit=>unit[0]),"x-description-ta":"இலக்கு அலகு","x-description-en":"Target unit"}},["value","from","to"]),
  example:{value:"1",from:group.units[0][0],to:group.units[1][0]}
 }}),
 ...UTILITIES.filter(tool=>textIds.has(tool.id)).map(tool=>{
  const titleTa=textTitleTa[tool.id],titleEn=textTitleEn[tool.id];
  const descriptionTa=`${tool.hint||titleTa} — தமிழ் அல்லது ஆங்கில உரையை வழங்கவும்.`;
  const descriptionEn=`${titleEn} — provide Tamil or English text.`;
  return {name:"text."+tool.id,title:tool.title,titleTa,titleEn,description:tool.hint||tool.title,descriptionTa,descriptionEn,privacy,
  inputSchema:argsSchema(titleTa+" உள்ளீடு",titleEn+" input",descriptionTa,descriptionEn,{input:{type:"string",maxLength:4096,"x-description-ta":"தமிழ் அல்லது ஆங்கில உரை; அதிகபட்சம் 4096 எழுத்துகள்.","x-description-en":"Tamil or English text; maximum 4096 characters."}},["input"]),
  example:{input:"தமிழ் வணக்கம்"}
 }}),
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
 return PUBLIC_EXECUTION_TOOLS.filter(tool=>!normalized||[tool.name,tool.title,tool.titleTa,tool.titleEn,tool.description,tool.descriptionTa,tool.descriptionEn].some(s=>s.toLocaleLowerCase().includes(normalized))).slice(0,limit);
}
