import assert from "node:assert/strict";
import {PUBLIC_EXECUTION_TOOLS,listPublicTools,runPublicTool,ToolInputError} from "../lib/public-tools/contracts";
import {handlePublicMcpMessage,MCP_VERSION} from "../lib/public-tools/mcp";
import {handlePublicToolHttp} from "../lib/public-tools/http";
import {numericApps} from "../lib/numeric-tools";
import {UNIT_GROUPS} from "../lib/unit-converter";
async function main(){
 assert.ok(PUBLIC_EXECUTION_TOOLS.length>=numericApps.length+UNIT_GROUPS.length+10);
 const names=new Set(PUBLIC_EXECUTION_TOOLS.map(t=>t.name));
 assert.equal(names.size,PUBLIC_EXECUTION_TOOLS.length);
 for(const name of ["numeric.percentage-change","unit.land","text.words","text.graphemes"])assert.ok(names.has(name));
 for(const name of ["weather","remote.exec","pdf-merge","our-shop","tamil-docs","chat","game-snake"])assert.equal(names.has(name),false);
 assert.equal(runPublicTool("numeric.percentage-change",{values:[100,150]}).value,"50");
 assert.equal(runPublicTool("unit.length",{value:"1",from:"km",to:"m"}).value,"1000");
 assert.equal(runPublicTool("text.words",{input:"தமிழ் மொழி வளம்"}).value,"3");
 assert.equal(runPublicTool("text.graphemes",{input:"அம்மா"}).kind,"text");
 assert.equal(listPublicTools("percentage-change",1).length,1);
 assert.throws(()=>listPublicTools("",500),ToolInputError);
 assert.throws(()=>runPublicTool("text.url-decode",{input:"foo"}),ToolInputError);
 assert.throws(()=>runPublicTool("unit.land",{value:"Infinity",from:"cent",to:"sqft"}));
 assert.throws(()=>runPublicTool("unit.land",{value:"-2",from:"cent",to:"sqft"}));
 assert.throws(()=>runPublicTool("text.words",{input:"x".repeat(20000)}),ToolInputError);
 assert.throws(()=>runPublicTool("numeric.percentage-change",{values:[1,NaN]}),ToolInputError);
 assert.throws(()=>runPublicTool("numeric.percentage-change",{values:[1,1],extra:"unsafe"}),ToolInputError);
 assert.throws(()=>runPublicTool("numeric.percentage-change",{values:["1",1]}),ToolInputError);
 assert.throws(()=>runPublicTool("numeric.percentage-change",JSON.parse('{"values":[1,2],"__proto__":{}}')),ToolInputError);
 assert.throws(()=>runPublicTool("not-a-tool",{values:[1]}),ToolInputError);
 for(const tool of PUBLIC_EXECUTION_TOOLS)assert.deepEqual(Object.keys(tool.inputSchema).sort(),["additionalProperties","properties","required","type"].sort());
 const rpc=(body:unknown)=>handlePublicMcpMessage(body);
 const init=rpc({jsonrpc:"2.0",id:1,method:"initialize",params:{protocolVersion:MCP_VERSION}});
 assert.equal((init.body as any).result.protocolVersion,MCP_VERSION);
 const listedTools:any[]=[];
 let cursor:string|undefined;
 for(let page=0;page<Math.ceil(PUBLIC_EXECUTION_TOOLS.length/50);page++){
  const payload:any={jsonrpc:"2.0",id:100+page,method:"tools/list"};
  if(cursor!==undefined)payload.params={cursor};
  const pageResponse=rpc(payload);
  assert.equal(pageResponse.status,200);
  const pageResult=(pageResponse.body as any).result;
  assert.ok(Array.isArray(pageResult.tools));
  assert.equal(pageResult.tools.length,Math.min(50,PUBLIC_EXECUTION_TOOLS.length-listedTools.length));
  listedTools.push(...pageResult.tools);
  if(pageResult.nextCursor===undefined){
   assert.equal(listedTools.length,PUBLIC_EXECUTION_TOOLS.length);
   break;
  }
  assert.equal(pageResult.nextCursor,String(listedTools.length));
  cursor=pageResult.nextCursor;
 }
 assert.equal(listedTools.length,PUBLIC_EXECUTION_TOOLS.length);
 const listedNames=new Set(listedTools.map((tool:any)=>tool.name));
 assert.equal(listedNames.size,PUBLIC_EXECUTION_TOOLS.length);
 for(const tool of numericApps)assert.ok(listedNames.has("numeric."+tool.id));
 assert.equal((rpc({jsonrpc:"2.0",id:22,method:"tools/list",params:{cursor:"01"}}).body as any).error.code,-32602);
 assert.equal((rpc({jsonrpc:"2.0",id:23,method:"tools/list",params:{cursor:"999999"}}).body as any).error.code,-32602);
 assert.equal((rpc({jsonrpc:"2.0",id:3,method:"tools/call",params:{name:"numeric.percentage-change",arguments:{values:[10,20]}}}).body as any).result.structuredContent.value,"100");
 assert.equal((rpc({jsonrpc:"2.0",id:4,method:"tools/call",params:{name:"text.words",arguments:{input:"தமிழ் வணக்கம்"}}}).body as any).result.isError,false);
 assert.equal((rpc({jsonrpc:"2.0",id:5,method:"tools/call",params:{name:"numeric.percentage-change",arguments:{values:[0,1]}}}).body as any).result.isError,true);
 assert.equal((rpc({jsonrpc:"2.0",id:6,method:"tools/call",params:{name:"remote.exec",arguments:{}}}).body as any).error.code,-32602);
 assert.equal((rpc({jsonrpc:"2.0",id:7,method:"unknown"}).body as any).error.code,-32601);
 // JSON-RPC permits null and finite numeric request IDs; invalid ID types are rejected.
 assert.equal((rpc({jsonrpc:"2.0",id:null,method:"ping"}).body as any).id,null);
 assert.equal((rpc({jsonrpc:"2.0",id:1.5,method:"ping"}).body as any).id,1.5);
 assert.equal((rpc({jsonrpc:"2.0",id:{unsafe:true},method:"ping"}).body as any).error.code,-32600);
 // Notifications are one-way even when this server does not recognize the method.
 assert.equal(rpc({jsonrpc:"2.0",method:"notifications/initialized"}).status,202);
 assert.equal(rpc({jsonrpc:"2.0",method:"notifications/cancelled",params:{requestId:999}}).status,202);
 assert.equal(rpc({jsonrpc:"2.0",method:"notifications/vendor-extension"}).body,null);
 const missingId=rpc({jsonrpc:"2.0",method:"tools/list"});\n assert.equal(missingId.status,202);\n assert.equal(missingId.body,null);
 assert.equal((rpc([{jsonrpc:"2.0",id:1,method:"tools/list"}]).body as any).error.code,-32600);
 const yes=async()=>true,no=async()=>false;
 const apiHeaders={"Content-Type":"application/json"};
 const mcpHeaders={"Content-Type":"application/json","Accept":"application/json, text/event-stream","Mcp-Protocol-Version":MCP_VERSION};
 const req=(path:string,body:unknown,headers:Record<string,string>=apiHeaders)=>new Request("https://tools.entamilnadu.test"+path,{method:"POST",headers,body:JSON.stringify(body)});
 let response=await handlePublicToolHttp(req("/api/public-tools",{name:"numeric.percentage-change",arguments:{values:[20,30]}}),"api",true,yes);
 assert.equal(response.status,200);assert.equal((await response.json()).result.value,"50");
 response=await handlePublicToolHttp(new Request("https://tools.entamilnadu.test/api/public-tools?q=word&limit=10"),"api",true,yes);
 assert.equal(response.status,200);assert.ok((await response.json()).total>0);
 response=await handlePublicToolHttp(new Request("https://tools.entamilnadu.test/api/public-tools?limit=10000"),"api",true,yes);
 assert.equal(response.status,400);
 const httpListed:any[]=[];
 let httpCursor:string|undefined;
 for(let page=0;page<Math.ceil(PUBLIC_EXECUTION_TOOLS.length/50);page++){
  const payload:any={jsonrpc:"2.0",id:200+page,method:"tools/list"};
  if(httpCursor!==undefined)payload.params={cursor:httpCursor};
  response=await handlePublicToolHttp(req("/api/mcp",payload,mcpHeaders),"mcp",true,yes);
  assert.equal(response.status,200);
  const pageResult=(await response.json() as any).result;
  assert.ok(Array.isArray(pageResult.tools));
  assert.equal(pageResult.tools.length,Math.min(50,PUBLIC_EXECUTION_TOOLS.length-httpListed.length));
  httpListed.push(...pageResult.tools);
  if(pageResult.nextCursor===undefined){
   assert.equal(httpListed.length,PUBLIC_EXECUTION_TOOLS.length);
   break;
  }
  assert.equal(pageResult.nextCursor,String(httpListed.length));
  httpCursor=pageResult.nextCursor;
 }
 assert.equal(httpListed.length,PUBLIC_EXECUTION_TOOLS.length);
 const httpNames=new Set(httpListed.map((tool:any)=>tool.name));
 assert.equal(httpNames.size,PUBLIC_EXECUTION_TOOLS.length);
 for(const tool of numericApps)assert.ok(httpNames.has("numeric."+tool.id));
 response=await handlePublicToolHttp(req("/api/mcp",{jsonrpc:"2.0",method:"notifications/initialized"},mcpHeaders),"mcp",true,yes);
 assert.equal(response.status,202);
 response=await handlePublicToolHttp(req("/api/mcp",{jsonrpc:"2.0",method:"notifications/cancelled",params:{requestId:123}},mcpHeaders),"mcp",true,yes);
 assert.equal(response.status,202);
 response=await handlePublicToolHttp(req("/api/mcp",{jsonrpc:"2.0",id:null,method:"ping"},mcpHeaders),"mcp",true,yes);
 assert.equal(response.status,200);assert.equal((await response.json() as any).id,null);
 response=await handlePublicToolHttp(req("/api/mcp",{jsonrpc:"2.0",id:1,method:"initialize"},apiHeaders),"mcp",true,yes);
 assert.equal(response.status,406);
 response=await handlePublicToolHttp(req("/api/mcp",{jsonrpc:"2.0",id:1,method:"initialize"},{...mcpHeaders,"Mcp-Protocol-Version":"invalid"}),"mcp",true,yes);
 assert.equal(response.status,400);
 response=await handlePublicToolHttp(req("/api/public-tools",{name:"text.words",arguments:{input:"a"}}),"api",false,yes);
 assert.equal(response.status,404);
 response=await handlePublicToolHttp(req("/api/public-tools",{name:"text.words",arguments:{input:"a"}}),"api",true,no);
 assert.equal(response.status,429);
 response=await handlePublicToolHttp(req("/api/public-tools",{name:"text.words",arguments:{input:"a"}},{...apiHeaders,Origin:"https://attacker.example"}),"api",true,yes);
 assert.equal(response.status,403);
 response=await handlePublicToolHttp(req("/api/public-tools",{name:"text.words",arguments:{input:"a"}},{...apiHeaders,"Sec-Fetch-Site":"cross-site"}),"api",true,yes);
 assert.equal(response.status,403);
 response=await handlePublicToolHttp(req("/api/public-tools",{name:"text.words",arguments:{input:"x".repeat(20000)}}),"api",true,yes);
 assert.equal(response.status,413);
 response=await handlePublicToolHttp(new Request("https://tools.entamilnadu.test/api/mcp"),"mcp",true,yes);
 assert.equal(response.status,405);
 console.log("Public Instant Tools, validated REST API, stateless MCP and HTTP security passed");
}
main().catch(e=>{console.error(e);process.exitCode=1;});
