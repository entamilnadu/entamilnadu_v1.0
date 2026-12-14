import {handlePublicMcpMessage,MCP_VERSION} from "./mcp";
import {listPublicTools,runPublicTool,ToolInputError} from "./contracts";
export type PublicQuota=()=>Promise<boolean>;
export type PublicRoute="api"|"mcp";
const secureHeaders={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Vary":"Origin"};
function json(data:unknown,status=200){return Response.json(data,{status,headers:secureHeaders});}
function originAllowed(req:Request){
 const origin=req.headers.get("origin");
 if(req.headers.get("sec-fetch-site")==="cross-site")return false;
 if(!origin)return true; // non-browser MCP and CLI clients have no Origin
 try{return new URL(origin).origin===new URL(req.url).origin;}catch{return false;}
}
async function boundedJson(req:Request):Promise<unknown>{
 if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))throw new ToolInputError("Content-Type must be application/json");
 const declared=Number(req.headers.get("content-length"));
 if(req.headers.has("content-length")&&(!Number.isFinite(declared)||declared<0||declared>16384))throw new ToolInputError("Request exceeds 16 KiB");
 const reader=req.body?.getReader();
 if(!reader)throw new ToolInputError("Missing JSON request");
 let total=0;const blocks:Uint8Array[]=[];
 try{
  for(;;){
   const item=await reader.read();
   if(item.done)break;
   total+=item.value.byteLength;
   if(total>16384)throw new ToolInputError("Request exceeds 16 KiB");
   blocks.push(item.value);
  }
 }catch(e){void reader.cancel().catch(()=>{});throw e;}
 const bytes=new Uint8Array(total);let offset=0;
 for(const block of blocks){bytes.set(block,offset);offset+=block.length;}
 try{return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));}catch{throw new ToolInputError("Malformed JSON");}
}
/** Framework-independent HTTP transport, exercised by the real CI test runner. */
export async function handlePublicToolHttp(req:Request,route:PublicRoute,enabled:boolean,quota:PublicQuota):Promise<Response>{
 if(!enabled)return json({error:"Public tool service disabled"},404);
 if(!originAllowed(req))return json({error:"Forbidden origin"},403);
 if(route==="mcp"&&req.method!=="POST")return new Response(null,{status:405,headers:{...secureHeaders,Allow:"POST"}});
 if(route==="api"&&req.method!=="POST"&&req.method!=="GET")return new Response(null,{status:405,headers:{...secureHeaders,Allow:"GET, POST"}});
 if(route==="mcp"){
  const protocol=req.headers.get("mcp-protocol-version");
  if(protocol&&protocol!==MCP_VERSION)return json({error:"Unsupported MCP protocol version"},400);
  const accept=req.headers.get("accept")??"";
  if(!accept.includes("application/json")||!accept.includes("text/event-stream"))return json({error:"MCP requires Accept: application/json, text/event-stream"},406);
 }
 if(!(await quota()))return json({error:"Public tool quota exceeded"},429);
 if(route==="api"&&req.method==="GET"){
  const url=new URL(req.url);
  try{
   const raw=url.searchParams.get("limit")??"100";
   if(!/^\d{1,3}$/.test(raw))throw new ToolInputError("Invalid limit");
   const tools=listPublicTools(url.searchParams.get("q")??"",Number(raw));
   return json({version:1,total:tools.length,tools});
  }catch(e){return json({error:e instanceof ToolInputError?e.message:"Invalid search"},400);}
 }
 let data:unknown;
 try{data=await boundedJson(req);}
 catch(e){return json({error:e instanceof ToolInputError?e.message:"Invalid input"},e instanceof ToolInputError&&e.message.includes("exceeds")?413:400);}
 if(route==="mcp"){
  const reply=handlePublicMcpMessage(data);
  if(reply.status===202)return new Response(null,{status:202,headers:secureHeaders});
  return json(reply.body);
 }
 try{
  if(!data||typeof data!=="object"||Array.isArray(data))throw new ToolInputError("Invalid tool call");
  const record=data as Record<string,unknown>;
  if(Object.keys(record).length!==2||!Object.prototype.hasOwnProperty.call(record,"name")||!Object.prototype.hasOwnProperty.call(record,"arguments"))throw new ToolInputError("Invalid tool call fields");
  return json({result:runPublicTool(record.name,record.arguments)});
 }catch(e){
  return json({error:e instanceof ToolInputError?e.message:"Tool execution rejected"},400);
 }
}
