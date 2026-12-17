import {PUBLIC_EXECUTION_TOOLS,runPublicTool,ToolInputError} from "./contracts";
export const MCP_VERSION="2026-07-28";
export const LEGACY_MCP_VERSION="2025-11-25";
export const MCP_SUPPORTED_VERSIONS=[MCP_VERSION] as const;
export const MCP_SERVER_INFO={name:"entamilnadu-public-tools",version:"1.0.0"} as const;
type RpcId=string|number|null;type ParsedRpcId=RpcId|undefined;
export type McpEra="modern"|"legacy";
export type McpOutcome={status:200|202|404;body:unknown|null;stream?:boolean};
const SERVER_META={"io.modelcontextprotocol/serverInfo":MCP_SERVER_INFO};
function result(id:RpcId,value:unknown,modern=false){
 if(modern&&value&&typeof value==="object"&&!Array.isArray(value)){const v=value as Record<string,unknown>;return {jsonrpc:"2.0",id,result:{...v,_meta:{...(v._meta&&typeof v._meta==="object"?v._meta as object:{}),...SERVER_META}}};}
 return {jsonrpc:"2.0",id,result:value};
}
function error(id:RpcId,code:number,message:string,data?:unknown){return {jsonrpc:"2.0",id,error:{code,message,...(data===undefined?{}:{data})}};}
function identifier(raw:Record<string,unknown>):ParsedRpcId{
 if(!Object.prototype.hasOwnProperty.call(raw,"id"))return undefined;
 if(raw.id===null)return null;if(typeof raw.id==="string"&&raw.id.length<=80)return raw.id;
 if(typeof raw.id==="number"&&Number.isFinite(raw.id))return raw.id;return undefined;
}
function object(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==="object"&&!Array.isArray(value);}
function modernParamsValid(params:unknown):boolean{
 if(!object(params)||!object(params._meta))return false;const meta=params._meta;
 return meta["io.modelcontextprotocol/protocolVersion"]===MCP_VERSION&&object(meta["io.modelcontextprotocol/clientCapabilities"]);
}
function serverDiscovery(id:RpcId){return result(id,{
 resultType:"complete",supportedVersions:[...MCP_SUPPORTED_VERSIONS],capabilities:{tools:{}},
 instructions:"This server exposes deterministic public numeric, unit-conversion and selected Tamil/Unicode text tools. Inputs are bounded and validated. It does not access user accounts, private documents, files, location, remote APIs or execute arbitrary commands.",
 ttlMs:3600000,cacheScope:"public",_meta:SERVER_META
},true);}
export function handlePublicMcpMessage(data:unknown,era:McpEra="legacy"):McpOutcome{
 if(!object(data))return {status:200,body:error(null,-32600,"Invalid request")};
 const m=data,id=identifier(m),hasId=Object.prototype.hasOwnProperty.call(m,"id");
 if(!hasId&&m.jsonrpc==="2.0"&&typeof m.method==="string"&&m.method.length<=80)return {status:202,body:null};
 if(m.jsonrpc!=="2.0"||typeof m.method!=="string"||m.method.length>80||m.params!==undefined&&!object(m.params)||hasId&&id===undefined)return {status:200,body:error(id??null,-32600,"Invalid JSON-RPC request")};
 const params=object(m.params)?m.params:{};
 if(era==="modern"&&!modernParamsValid(params))return {status:200,body:error(id??null,-32602,"Modern MCP requests require protocolVersion and clientCapabilities metadata")};
 const responseId:RpcId=id===undefined?null:id;
 if(m.method==="server/discover"){if(era!=="modern")return {status:404,body:error(responseId,-32601,"Method not found")};return {status:200,body:serverDiscovery(responseId)};}
 if(m.method==="initialize"){
  if(era!=="legacy")return {status:404,body:error(responseId,-32601,"Method not found")};
  if(typeof params.protocolVersion!=="string"||!object(params.capabilities)||!object(params.clientInfo))return {status:200,body:error(responseId,-32602,"Invalid legacy initialization parameters")};
  if(params.protocolVersion!==LEGACY_MCP_VERSION)return {status:200,body:error(responseId,-32602,"Unsupported legacy protocol version",{supported:[LEGACY_MCP_VERSION],requested:params.protocolVersion})};
  return {status:200,body:result(responseId,{protocolVersion:LEGACY_MCP_VERSION,capabilities:{tools:{listChanged:false}},serverInfo:MCP_SERVER_INFO,instructions:"Only deterministic public numeric, unit-conversion and selected Tamil/Unicode text tools. No private workspace or network access."})};
 }
 if(m.method==="ping")return {status:200,body:result(responseId,{},era==="modern")};
 if(m.method==="tools/list"){
  const cursor=params.cursor??"0";
  if(typeof cursor!=="string"||!/^(0|[1-9][0-9]{0,5})$/.test(cursor)||Number(cursor)>PUBLIC_EXECUTION_TOOLS.length)return {status:200,body:error(responseId,-32602,"Invalid tools/list cursor")};
  const start=Number(cursor),end=Math.min(start+50,PUBLIC_EXECUTION_TOOLS.length);
  const outputSchema={type:"object",title:"Tool result / கருவி முடிவு","x-title-ta":"கருவி முடிவு","x-title-en":"Tool result",description:"Stateless tool output / சேமிக்கப்படாத கருவி வெளியீடு","x-description-ta":"சேமிக்கப்படாத கருவி முடிவு; எண் அல்லது உரை மதிப்பு.","x-description-en":"Non-persisted tool result with a numeric or text value.",properties:{kind:{type:"string",enum:["number","conversion","text"],"x-description-ta":"முடிவின் வகை","x-description-en":"Result kind"},value:{type:"string","x-description-ta":"கணக்கிடப்பட்ட அல்லது மாற்றப்பட்ட மதிப்பு","x-description-en":"Calculated or transformed value"},unit:{type:"string","x-description-ta":"முடிவின் அலகு; பொருந்தாவிட்டால் காலியாக இருக்கும்","x-description-en":"Result unit, empty when not applicable"}},required:["kind","value","unit"],additionalProperties:false};
  const tools=PUBLIC_EXECUTION_TOOLS.slice(start,end).map(({example,...tool})=>({...tool,annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false},outputSchema}));
  return {status:200,body:result(responseId,{tools,...(end<PUBLIC_EXECUTION_TOOLS.length?{nextCursor:String(end)}:{})},era==="modern")};
 }
 if(m.method==="tools/call"){
  if(typeof params.name!=="string"||!Object.prototype.hasOwnProperty.call(params,"arguments"))return {status:200,body:error(responseId,-32602,"Missing tool name or arguments")};
  try{const output=runPublicTool(params.name,params.arguments);return {status:200,stream:true,body:result(responseId,{content:[{type:"text",text:output.value+(output.unit?" "+output.unit:"")}],structuredContent:output,isError:false},era==="modern")};}
  catch(e){if(e instanceof ToolInputError)return {status:200,body:error(responseId,-32602,e.message)};return {status:200,stream:true,body:result(responseId,{content:[{type:"text",text:"Invalid or out-of-range public tool input"}],isError:true},era==="modern")};}
 }
 return {status:era==="modern"?404:200,body:error(responseId,-32601,"Method not found")};
}
