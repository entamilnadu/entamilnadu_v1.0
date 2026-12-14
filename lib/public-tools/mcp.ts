import {PUBLIC_EXECUTION_TOOLS,runPublicTool,ToolInputError} from "./contracts";

/** MCP Streamable HTTP JSON response subset, 2025-11-25. No SSE, sessions or private tools. */
export const MCP_VERSION="2025-11-25";
type RpcId=string|number|null;
function result(id:RpcId,value:unknown){return {jsonrpc:"2.0",id,result:value};}
function error(id:RpcId,code:number,message:string){return {jsonrpc:"2.0",id,error:{code,message}};}
function identifier(raw:Record<string,unknown>):RpcId{
 if(typeof raw.id==="string"&&raw.id.length<=80)return raw.id;
 if(typeof raw.id==="number"&&Number.isSafeInteger(raw.id))return raw.id;
 return null;
}
export type McpOutcome={status:200|202;body:unknown|null};
export function handlePublicMcpMessage(data:unknown):McpOutcome{
 if(!data||typeof data!=="object"||Array.isArray(data))return {status:200,body:error(null,-32600,"Invalid request")};
 const m=data as Record<string,unknown>,id=identifier(m);
 if(m.jsonrpc!=="2.0"||typeof m.method!=="string"||m.method.length>80||Array.isArray(m.params)||Object.prototype.hasOwnProperty.call(m,"id")&&id===null)return {status:200,body:error(id,-32600,"Invalid JSON-RPC request")};
 if(!Object.prototype.hasOwnProperty.call(m,"id")){
  if(m.method==="notifications/initialized")return {status:202,body:null};
  return {status:200,body:error(null,-32600,"Unsupported notification")};
 }
 if(m.method==="initialize"){
  const params=m.params as {protocolVersion?:unknown}|undefined;
  if(params&&typeof params!=="object")return {status:200,body:error(id,-32602,"Invalid initialization")};
  return {status:200,body:result(id,{protocolVersion:MCP_VERSION,capabilities:{tools:{listChanged:false}},serverInfo:{name:"entamilnadu-public-tools",version:"1.0.0"},instructions:"Only deterministic public calculations, Tamil text and unit tools. No private workspace or network access."})};
 }
 if(m.method==="ping")return {status:200,body:result(id,{})};
 if(m.method==="tools/list"){
  const params=m.params;
  if(params!==undefined&&(!params||typeof params!=="object"||Array.isArray(params)))return {status:200,body:error(id,-32602,"Invalid tools/list parameters")};
  const cursor=(params as Record<string,unknown>|undefined)?.cursor??"0";
  if(typeof cursor!=="string"||!/^(0|[1-9][0-9]{0,5})$/.test(cursor)||Number(cursor)>PUBLIC_EXECUTION_TOOLS.length)return {status:200,body:error(id,-32602,"Invalid tools/list cursor")};
  const start=Number(cursor),end=Math.min(start+50,PUBLIC_EXECUTION_TOOLS.length);
  return {status:200,body:result(id,{tools:PUBLIC_EXECUTION_TOOLS.slice(start,end).map(({example,...tool})=>tool),...(end<PUBLIC_EXECUTION_TOOLS.length?{nextCursor:String(end)}:{})})};
 }
 if(m.method==="tools/call"){
  if(!m.params||typeof m.params!=="object")return {status:200,body:error(id,-32602,"Missing tool arguments")};
  const params=m.params as Record<string,unknown>;
  try{
   const output=runPublicTool(params.name,params.arguments);
   return {status:200,body:result(id,{content:[{type:"text",text:output.value+(output.unit?" "+output.unit:"")}],structuredContent:output,isError:false})};
  }catch(e){
   if(e instanceof ToolInputError)return {status:200,body:error(id,-32602,e.message)};
   return {status:200,body:result(id,{content:[{type:"text",text:"Invalid or out-of-range public tool input"}],isError:true})};
  }
 }
 return {status:200,body:error(id,-32601,"Method not found")};
}
