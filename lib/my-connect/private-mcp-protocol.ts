import type {PrivateMcpConsentSession} from "./private-mcp-consent";
export const PRIVATE_MCP_PROTOCOL_VERSION="2026-07-28";
export const PRIVATE_MCP_LEGACY_VERSION="2025-11-25";
type JsonRpcId=string|number|null;
type JsonRpcResponse={jsonrpc:"2.0";id:JsonRpcId;result?:unknown;error?:{code:number;message:string;data?:unknown}};
function record(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==="object"&&!Array.isArray(value);}
function response(id:JsonRpcId,result:unknown):JsonRpcResponse{return {jsonrpc:"2.0",id,result};}
function failure(id:JsonRpcId,code:number,message:string,data?:unknown):JsonRpcResponse{return {jsonrpc:"2.0",id,error:{code,message,...(data===undefined?{}:{data})}};}
export function createPrivateMcpProtocol(session:PrivateMcpConsentSession){
 let initialized=false,ready=false,protocolVersion:string|null=null;
 async function handle(message:unknown):Promise<JsonRpcResponse|null>{
  if(!record(message)||message.jsonrpc!=="2.0"||typeof message.method!=="string")return failure(null,-32600,"Invalid JSON-RPC request");
  const hasId=Object.prototype.hasOwnProperty.call(message,"id"),id=message.id;
  if(hasId&&id!==null&&typeof id!=="string"&&typeof id!=="number")return failure(null,-32600,"Invalid JSON-RPC id");
  const rpcId=(hasId?id:null) as JsonRpcId;
  const notification=!hasId;
  if(message.method==="notifications/initialized"){if(!notification)return failure(rpcId,-32600,"Initialized notification must not include an id");if(initialized&&session.isActive())ready=true;return null;}
  if(message.method==="initialize"){
   if(notification||id===null)return failure(rpcId,-32600,"initialize requires a request id");
   if(initialized)return failure(rpcId,-32600,"Private MCP session is already initialized");
   if(!session.isActive())return failure(rpcId,-32000,"Private MCP consent is inactive");
   const params=message.params;
   if(!record(params)||typeof params.protocolVersion!=="string"||!record(params.capabilities)||!record(params.clientInfo)||typeof params.clientInfo.name!=="string"||typeof params.clientInfo.version!=="string")return failure(rpcId,-32602,"Invalid initialize parameters");
   const requested=params.protocolVersion;
   if(requested!==PRIVATE_MCP_PROTOCOL_VERSION&&requested!==PRIVATE_MCP_LEGACY_VERSION)return failure(rpcId,-32022,"Unsupported protocol version",{supported:[PRIVATE_MCP_PROTOCOL_VERSION,PRIVATE_MCP_LEGACY_VERSION],requested});
   initialized=true;protocolVersion=requested;
   return response(rpcId,{protocolVersion,capabilities:{tools:{listChanged:false}},serverInfo:{name:"entamilnadu-private-local",version:"1.0.0"}});
  }
  if(notification)return null;
  if(!initialized||!ready||!protocolVersion||!session.isActive())return failure(rpcId,-32000,"Initialize, notifications/initialized and active private MCP consent are required");
  if(message.method==="ping")return response(rpcId,{});
  if(message.method==="tools/list")return response(rpcId,{tools:session.listTools()});
  if(message.method==="tools/call"){
   const params=message.params;
   if(!record(params)||typeof params.name!=="string")return failure(rpcId,-32602,"Invalid tools/call parameters");
   try{
    const result=await session.callTool(params.name,params.arguments??{});
    if(!session.isActive())return failure(rpcId,-32000,"Private MCP consent is inactive");
    return response(rpcId,result);
   }
   catch(error){return response(rpcId,{content:[{type:"text",text:error instanceof Error?error.message:"Private MCP tool failed"}],isError:true});}
  }
  return failure(rpcId,-32601,"Method not found");
 }
 return {handle};
}
