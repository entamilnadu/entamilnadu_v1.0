import {handlePublicMcpMessage,MCP_VERSION,LEGACY_MCP_VERSION,type McpEra} from "./mcp";
import {listPublicTools,runPublicTool,ToolInputError} from "./contracts";
export type PublicQuota=()=>Promise<boolean>;export type PublicRoute="api"|"mcp";
const secureHeaders={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Vary":"Origin"};
const mcpCorsHeaders={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Accept, MCP-Protocol-Version, Mcp-Method, Mcp-Name, Mcp-Session-Id","Access-Control-Max-Age":"600"};
function json(data:unknown,status=200,extra:Record<string,string>={}){return Response.json(data,{status,headers:{...secureHeaders,...extra}});}
function originAllowed(req:Request){const origin=req.headers.get("origin");if(req.headers.get("sec-fetch-site")==="cross-site")return false;if(!origin)return true;try{return new URL(origin).origin===new URL(req.url).origin;}catch{return false;}}
async function boundedJson(req:Request):Promise<unknown>{
 if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))throw new ToolInputError("Content-Type must be application/json");
 const declared=Number(req.headers.get("content-length"));if(req.headers.has("content-length")&&(!Number.isFinite(declared)||declared<0||declared>16384))throw new ToolInputError("Request exceeds 16 KiB");
 const reader=req.body?.getReader();if(!reader)throw new ToolInputError("Missing JSON request");let total=0;const blocks:Uint8Array[]=[];
 try{for(;;){const item=await reader.read();if(item.done)break;total+=item.value.byteLength;if(total>16384)throw new ToolInputError("Request exceeds 16 KiB");blocks.push(item.value);}}
 catch(e){void reader.cancel().catch(()=>{});throw e;}
 const bytes=new Uint8Array(total);let offset=0;for(const block of blocks){bytes.set(block,offset);offset+=block.length;}
 try{return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));}catch{throw new ToolInputError("Malformed JSON");}
}
type ProtocolCheck={ok:true;era:McpEra}|{ok:false;status:400|404;body:unknown};
function protocolError(id:unknown,code:number,message:string,data?:unknown){return {jsonrpc:"2.0",id:typeof id==="string"||typeof id==="number"||id===null?id:null,error:{code,message,...(data===undefined?{}:{data})}};}
function decodeMcpName(raw:string):string|null{
 if(raw.length>2048)return null;
 const prefix="=?base64?",suffix="?=";
 if(raw.startsWith(prefix)&&raw.endsWith(suffix)){
  const encoded=raw.slice(prefix.length,-suffix.length);if(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded))return null;
  try{const binary=atob(encoded),bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));if(btoa(String.fromCharCode(...bytes))!==encoded)return null;return new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{return null;}
 }
 if(raw!==raw.trim()||/[\r\n]/.test(raw)||/[^\x20-\x7e\t]/.test(raw))return null;return raw;
}
function checkProtocol(req:Request,data:unknown):ProtocolCheck{
 if(!data||typeof data!=="object"||Array.isArray(data))return {ok:false,status:400,body:protocolError(null,-32600,"Invalid JSON-RPC request")};
 const body=data as Record<string,unknown>,method=body.method;
 const params=body.params&&typeof body.params==="object"&&!Array.isArray(body.params)?body.params as Record<string,unknown>:{};
 const meta=params._meta&&typeof params._meta==="object"&&!Array.isArray(params._meta)?params._meta as Record<string,unknown>:null;
 const version=meta?.["io.modelcontextprotocol/protocolVersion"],headerVersion=req.headers.get("mcp-protocol-version");
 const modernHeadersPresent=headerVersion===MCP_VERSION||req.headers.has("mcp-method")||req.headers.has("mcp-name");
 if(typeof version==="string"){
  if(headerVersion!==version)return {ok:false,status:400,body:protocolError(body.id,-32020,"MCP-Protocol-Version does not match request _meta protocolVersion")};
  if(version!==MCP_VERSION)return {ok:false,status:400,body:protocolError(body.id,-32022,"Unsupported protocol version",{supported:[MCP_VERSION],requested:version})};
  const caps=meta?.["io.modelcontextprotocol/clientCapabilities"],clientInfo=meta?.["io.modelcontextprotocol/clientInfo"];
  if(!caps||typeof caps!=="object"||Array.isArray(caps))return {ok:false,status:400,body:protocolError(body.id,-32602,"Modern requests require clientCapabilities in _meta")};
  if(clientInfo!==undefined&&(!clientInfo||typeof clientInfo!=="object"||Array.isArray(clientInfo)||typeof (clientInfo as Record<string,unknown>).name!=="string"||typeof (clientInfo as Record<string,unknown>).version!=="string"))return {ok:false,status:400,body:protocolError(body.id,-32602,"Invalid clientInfo in _meta")};
  if(req.headers.has("mcp-session-id"))return {ok:false,status:400,body:protocolError(body.id,-32020,"The 2026-07-28 protocol is stateless and does not accept session IDs")};
  const methodHeader=req.headers.get("mcp-method");
  if(typeof method!=="string"||methodHeader!==method||!/^[A-Za-z0-9._/-]{1,80}$/.test(methodHeader??""))return {ok:false,status:400,body:protocolError(body.id,-32020,"Mcp-Method does not match the JSON-RPC method")};
  let expectedName:string|null=null;
  if(method==="tools/call"){if(typeof params.name!=="string")return {ok:false,status:400,body:protocolError(body.id,-32602,"tools/call requires params.name")};expectedName=params.name;}
  if(method==="resources/read"){if(typeof params.uri!=="string")return {ok:false,status:400,body:protocolError(body.id,-32602,"resources/read requires params.uri")};expectedName=params.uri;}
  if(method==="prompts/get"){if(typeof params.name!=="string")return {ok:false,status:400,body:protocolError(body.id,-32602,"prompts/get requires params.name")};expectedName=params.name;}
  if(expectedName!==null){const raw=req.headers.get("mcp-name"),decoded=raw===null?null:decodeMcpName(raw);if(decoded!==expectedName)return {ok:false,status:400,body:protocolError(body.id,-32020,"Mcp-Name does not match request parameters")};}
  else if(req.headers.has("mcp-name"))return {ok:false,status:400,body:protocolError(body.id,-32020,"Mcp-Name is not valid for this method")};
  return {ok:true,era:"modern"};
 }
 if(modernHeadersPresent)return {ok:false,status:400,body:protocolError(body.id,-32020,"Modern MCP headers require per-request _meta protocolVersion")};
 if(headerVersion&&headerVersion!==LEGACY_MCP_VERSION)return {ok:false,status:400,body:protocolError(body.id,-32022,"Unsupported protocol version",{supported:[MCP_VERSION,LEGACY_MCP_VERSION],requested:headerVersion})};
 if(req.headers.has("mcp-session-id"))return {ok:false,status:404,body:protocolError(body.id,-32001,"Session not found")};
 if(method!=="initialize"&&headerVersion!==LEGACY_MCP_VERSION)return {ok:false,status:400,body:protocolError(body.id,-32020,"Legacy requests after initialize require MCP-Protocol-Version")};
 return {ok:true,era:"legacy"};
}
function sse(body:unknown,req:Request):Response{
 const encoder=new TextEncoder();const stream=new ReadableStream<Uint8Array>({start(controller){if(req.signal.aborted){controller.close();return;}controller.enqueue(encoder.encode("data: "+JSON.stringify(body)+"\n\n"));controller.close();}});
 return new Response(stream,{status:200,headers:{...secureHeaders,...mcpCorsHeaders,"Content-Type":"text/event-stream; charset=utf-8","Cache-Control":"no-store","X-Accel-Buffering":"no","Connection":"keep-alive"}});
}
export async function handlePublicToolHttp(req:Request,route:PublicRoute,enabled:boolean,quota:PublicQuota):Promise<Response>{
 if(!enabled)return json({error:"Public tool service disabled"},404,route==="mcp"?mcpCorsHeaders:{});
 if(route==="mcp"&&req.method==="OPTIONS")return new Response(null,{status:204,headers:{...secureHeaders,...mcpCorsHeaders}});
 if(route==="api"&&!originAllowed(req))return json({error:"Forbidden origin"},403);
 if(route==="mcp"&&req.method!=="POST")return new Response(null,{status:405,headers:{...secureHeaders,...mcpCorsHeaders,Allow:"POST, OPTIONS"}});
 if(route==="api"&&req.method!=="POST"&&req.method!=="GET")return new Response(null,{status:405,headers:{...secureHeaders,Allow:"GET, POST"}});
 if(route==="mcp"){const accept=req.headers.get("accept")??"";if(!accept.includes("application/json")||!accept.includes("text/event-stream"))return json({error:"MCP requires Accept: application/json, text/event-stream"},406,mcpCorsHeaders);}
 if(route==="api"&&req.method==="GET"){
  if(!(await quota()))return json({error:"Public tool quota exceeded"},429);const url=new URL(req.url);
  try{const raw=url.searchParams.get("limit")??"100";if(!/^\d{1,3}$/.test(raw))throw new ToolInputError("Invalid limit");const tools=listPublicTools(url.searchParams.get("q")??"",Number(raw));return json({version:1,total:tools.length,tools});}
  catch(e){return json({error:e instanceof ToolInputError?e.message:"Invalid search"},400);}
 }
 let data:unknown;try{data=await boundedJson(req);}catch(e){return json({error:e instanceof ToolInputError?e.message:"Invalid input"},e instanceof ToolInputError&&e.message.includes("exceeds")?413:400,route==="mcp"?mcpCorsHeaders:{});}
 if(route==="mcp"){
  const protocol=checkProtocol(req,data);if(!protocol.ok)return json(protocol.body,protocol.status,mcpCorsHeaders);
  if(!(await quota()))return json({error:"Public tool quota exceeded"},429,mcpCorsHeaders);
  const reply=handlePublicMcpMessage(data,protocol.era);
  if(reply.status===202)return new Response(null,{status:202,headers:{...secureHeaders,...mcpCorsHeaders}});
  if(reply.stream)return sse(reply.body,req);
  return json(reply.body,reply.status,mcpCorsHeaders);
 }
 if(!(await quota()))return json({error:"Public tool quota exceeded"},429);
 try{if(!data||typeof data!=="object"||Array.isArray(data))throw new ToolInputError("Invalid tool call");const record=data as Record<string,unknown>;if(Object.keys(record).length!==2||!Object.prototype.hasOwnProperty.call(record,"name")||!Object.prototype.hasOwnProperty.call(record,"arguments"))throw new ToolInputError("Invalid tool call fields");return json({result:runPublicTool(record.name,record.arguments)});}
 catch(e){return json({error:e instanceof ToolInputError?e.message:"Tool execution rejected"},400);}
}
