import {tamilLetterBreakdown,tamilLetterInventory,tamilLetterComponents} from "../lib/tamil-letter-analysis";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {PUBLIC_EXECUTION_TOOLS,listPublicTools,runPublicTool,ToolInputError} from "../lib/public-tools/contracts";
import {handlePublicMcpMessage,MCP_VERSION,LEGACY_MCP_VERSION} from "../lib/public-tools/mcp";
import {handlePublicToolHttp} from "../lib/public-tools/http";
import {numericApps,executeNumericTool} from "../lib/numeric-tools";
import {UNIT_GROUPS} from "../lib/unit-converter";
import {UTILITIES} from "../lib/local-utilities";

const meta=(version=MCP_VERSION)=>({
 "io.modelcontextprotocol/protocolVersion":version,
 "io.modelcontextprotocol/clientCapabilities":{},
 "io.modelcontextprotocol/clientInfo":{name:"EnTamilNadu CI client",version:"1.0.0"}
});
const modern=(id:number|string|null,method:string,params:Record<string,unknown>={})=>({
 jsonrpc:"2.0",id,method,params:{...params,_meta:meta()}
});
const legacy=(id:number|string|null,method:string,params:Record<string,unknown>={})=>({jsonrpc:"2.0",id,method,params});
const modernHeaders=(method:string,name?:string)=>({
 "Content-Type":"application/json",
 "Accept":"application/json, text/event-stream",
 "MCP-Protocol-Version":MCP_VERSION,
 "Mcp-Method":method,
 ...(name===undefined?{}:{"Mcp-Name":name})
});
const legacyHeaders={"Content-Type":"application/json","Accept":"application/json, text/event-stream","MCP-Protocol-Version":LEGACY_MCP_VERSION};
const request=(path:string,body:unknown,headers:Record<string,string>,method="POST")=>new Request("https://tools.entamilnadu.test"+path,{method,headers,body:method==="POST"?JSON.stringify(body):undefined});
const publicNumericApps=numericApps.filter(tool=>(tool as typeof tool&{publicMcp?:boolean}).publicMcp!==false);
const localHealthIds=numericApps.filter(tool=>tool.id.startsWith("health-")).map(tool=>tool.id);
async function main(){
 const letters="அ க் க கி கொ ஃ English ௧";
 assert.deepEqual(tamilLetterBreakdown(letters),{uyir:1,mei:1,uyirmei:3,aytham:1,other:1});
 assert.deepEqual(tamilLetterBreakdown(""),{uyir:0,mei:0,uyirmei:0,aytham:0,other:0});
 assert.deepEqual(tamilLetterInventory("கொ கொ"),[{letter:"கொ",kind:"uyirmei",count:2}]);
 assert.equal(tamilLetterComponents("க கா கி").length,3);
 assert.equal(tamilLetterComponents("கி")[0].uyir,"இ");
 assert.equal(tamilLetterComponents("கி")[0].mei,"க்");
 assert.equal(tamilLetterComponents("ஃ க் அ").length,0);
 for(const id of ["tamil-letter-breakdown","tamil-letter-frequency","tamil-letter-components"]){
  const tool=UTILITIES.find(t=>t.id===id)!;
  const args={input:letters};
  const result=runPublicTool("text."+id,args);
  assert.equal(result.value,tool.run(letters));
  const rpc=handlePublicMcpMessage(modern(99,"tools/call",{name:"text."+id,arguments:args}),"modern");
  assert.equal((rpc.body as any).result.structuredContent.value,result.value);
  assert.throws(()=>runPublicTool("text."+id,{input:"அ".repeat(4096)}),ToolInputError);
 }

 assert.ok(PUBLIC_EXECUTION_TOOLS.length>=publicNumericApps.length+UNIT_GROUPS.length+10);
 const names=new Set(PUBLIC_EXECUTION_TOOLS.map(t=>t.name));
 assert.equal(names.size,PUBLIC_EXECUTION_TOOLS.length);
 for(const id of localHealthIds){assert.equal(names.has("numeric."+id),false,`${id} must remain local-only`);assert.throws(()=>runPublicTool("numeric."+id,{values:[1]}),ToolInputError);}
 for(const name of ["numeric.percentage-change","unit.land","text.words","text.graphemes"])assert.ok(names.has(name));
 for(const name of ["weather","remote.exec","pdf-merge","our-shop","tamil-docs","chat","game-snake"])assert.equal(names.has(name),false);
 assert.equal(runPublicTool("numeric.percentage-change",{values:[100,150]}).value,"50");
 const environmentalCases:[string,number[],number][]=[
  ["roof-harvest-volume",[100,80,75],6000],["storm-runoff-volume",[50,2,40],400],
  ["irrigation-water-volume",[1,20,80],250],["solar-pv-yield",[5,5,80,30],600],
  ["solar-panel-count",[5,400,5,80],4],["battery-runtime",[100,12,200,80],4.8],
  ["cooling-degree-days",[30,18,10],120],["evaporation-loss",[5,100,10],5000],
  ["water-heating-energy",[100,30,90],3.875925925925926],
  ["energy-cost-estimate",[120,8,50],1010],["carbon-savings-estimate",[600,0.7],420]
 ];
 for(const [id,values,expected] of environmentalCases){
  assert.ok(Math.abs(Number(runPublicTool("numeric."+id,{values}).value)-expected)<1e-10,id);
  assert.ok(Math.abs(executeNumericTool(id,values).value-expected)<1e-10,id);
  assert.ok(names.has("numeric."+id),`${id} is discoverable`);
 }
 assert.throws(()=>runPublicTool("numeric.roof-harvest-volume",{values:[1,1,101]}),ToolInputError);
 assert.throws(()=>runPublicTool("numeric.irrigation-water-volume",{values:[1,1,0]}),ToolInputError);
 assert.throws(()=>runPublicTool("numeric.battery-runtime",{values:[1,12,0,80]}),ToolInputError);
 assert.equal(runPublicTool("numeric.roof-harvest-volume",{values:[10,10,0]}).value,"0");
 assert.equal(runPublicTool("numeric.storm-runoff-volume",{values:[10,1,0]}).value,"0");
 assert.equal(runPublicTool("numeric.battery-runtime",{values:[1,12,1,0]}).value,"0");
 assert.equal(runPublicTool("numeric.greatest-common-divisor",{values:[84,30]}).value,"6");
 assert.equal(runPublicTool("numeric.least-common-multiple",{values:[84,30]}).value,"420");
 assert.throws(()=>runPublicTool("numeric.greatest-common-divisor",{values:[0,30]}),ToolInputError);
 assert.throws(()=>runPublicTool("numeric.least-common-multiple",{values:[3.5,7]}),ToolInputError);
 assert.throws(()=>runPublicTool("numeric.least-common-multiple",{values:[10000001,1]}),ToolInputError);
 const scienceCases:[string,number[],number][]=[
  ["science-density",[2,0.001],2000],["science-molarity",[0.5,2],0.25],
  ["science-ohms-voltage",[2,10],20],["science-kinetic-energy",[2,3],9],
  ["science-force",[5,9.8],49],["science-work",[10,3],30],["science-pressure",[500,0.25],2000],
  ["science-wave-frequency",[340,0.5],680],["science-heat-energy",[2,4186,10],83720],
  ["science-pendulum-period",[1,9.80665],2*Math.PI*Math.sqrt(1/9.80665)]
 ];
 for(const [id,values,expected] of scienceCases){
  assert.ok(Math.abs(Number(runPublicTool("numeric."+id,{values}).value)-expected)<1e-10,id);
  assert.ok(Math.abs(executeNumericTool(id,values).value-expected)<1e-10,id);
 }
 assert.throws(()=>runPublicTool("numeric.science-density",{values:[2,0]}),ToolInputError);
 assert.throws(()=>runPublicTool("numeric.science-wave-frequency",{values:[340,0]}),ToolInputError);
 assert.throws(()=>runPublicTool("numeric.science-pendulum-period",{values:[1,0]}),ToolInputError);
 const appliedCases:[string,number[],number][]=[
  ["science-electrical-power",[230,5],1150],["science-resistance",[12,2],6],
  ["science-spring-energy",[200,0.1],1],["science-hydrostatic-pressure",[1000,9.80665,10],98066.5],
  ["loan-to-value",[800000,1000000],80],["debt-to-income",[25000,100000],25],
  ["savings-rate",[15000,75000],20],["compound-annual-growth",[10000,13310,3],10]
 ];
 for(const [id,values,expected] of appliedCases){
  assert.ok(Math.abs(Number(runPublicTool("numeric."+id,{values}).value)-expected)<1e-10,id);
  assert.ok(Math.abs(executeNumericTool(id,values).value-expected)<1e-10,id);
 }
 for(const [id,values] of [["science-resistance",[12,0]],["science-hydrostatic-pressure",[1000,9.8,-1]],["loan-to-value",[1,0]],["debt-to-income",[1,0]],["savings-rate",[1,0]],["compound-annual-growth",[1,2,0]] ] as [string,number[]][]){
  assert.throws(()=>runPublicTool("numeric."+id,{values}),ToolInputError,id);
 }
 const householdCases:[string,number[],number][]=[
  ["tip-per-person",[1200,10,4],330],["household-cost-per-person-day",[30000,5,30],200],
  ["recipe-cost-per-serving",[900,6],150],["stair-stringer-length",[3,4],5]
 ];
 for(const [id,values,expected] of householdCases){
  assert.ok(Math.abs(Number(runPublicTool("numeric."+id,{values}).value)-expected)<1e-10,id);
  assert.ok(Math.abs(executeNumericTool(id,values).value-expected)<1e-10,id);
 }
 for(const [id,values] of [["tip-per-person",[100,101,2]],["tip-per-person",[100,10,0]],["household-cost-per-person-day",[100,0,30]],["recipe-cost-per-serving",[100,0]]] as [string,number[]][]){
  assert.throws(()=>runPublicTool("numeric."+id,{values}),ToolInputError,id);
 }
 const healthCases:[string,number[],number][]=[
  ["health-bmi",[80,1.75],80/(1.75*1.75)],["health-waist-height-ratio",[80,170],80/170],
  ["health-max-heart-rate-estimate",[40],180],["health-heart-rate-target",[40,70],126],
  ["health-running-pace",[9,10],90],["health-exercise-goal-progress",[90,150],60],
  ["health-hydration-goal-progress",[500,2000],25],["health-pulse-average",[60,72,78],70],
  ["health-weight-change-rate",[70,68,4],-0.5],["health-sleep-average",[56,7],8]
 ];
 for(const [id,values,expected] of healthCases)assert.ok(Math.abs(executeNumericTool(id,values).value-expected)<1e-10,id);
 for(const [id,values] of [["health-bmi",[80,0]],["health-max-heart-rate-estimate",[19]],["health-heart-rate-target",[40,101]],["health-running-pace",[0,10]],["health-exercise-goal-progress",[20,0]],["health-hydration-goal-progress",[1,0]],["health-pulse-average",[60,300,70]],["health-weight-change-rate",[70,68,0]],["health-sleep-average",[25,1]]] as [string,number[]][]){
  assert.throws(()=>executeNumericTool(id,values),Error,id);
 }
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
 for(const tool of PUBLIC_EXECUTION_TOOLS){
  assert.deepEqual(Object.keys(tool.inputSchema).sort(),["additionalProperties","properties","required","type","x-description-en","x-description-ta","x-title-en","x-title-ta"].sort());
  assert.ok(tool.titleTa.trim()&&tool.titleEn.trim()&&tool.descriptionTa.trim()&&tool.descriptionEn.trim(),`${tool.name} has bilingual metadata`);
  assert.equal(tool.privacy.persistentStorage,"none");
  assert.equal(tool.privacy.thirdPartyTransmission,false);
  assert.equal(tool.privacy.privateWorkspaceAccess,false);
  assert.ok(tool.privacy.inputNoticeTa.trim()&&tool.privacy.inputNoticeEn.trim());
  for(const [field,schema] of Object.entries(tool.inputSchema.properties)){
   assert.ok(schema&&typeof schema==="object"&&"x-description-ta" in schema&&"x-description-en" in schema,`${tool.name}.${field} has bilingual schema descriptions`);
  }
 }
assert.ok(listPublicTools("Length units").some(tool=>tool.name==="unit.length"),"English tool search includes bilingual unit titles");
assert.ok(listPublicTools("நீள அளவுகள்").some(tool=>tool.name==="unit.length"),"Tamil tool search includes bilingual unit titles");

 const legacyRpc=(body:unknown)=>handlePublicMcpMessage(body,"legacy");
 const modernRpc=(body:unknown)=>handlePublicMcpMessage(body,"modern");
 const sample="கி ௧\r\nHi";
 const metrics={words:3,graphemes:6,tamilLetters:1,lines:2,utf8Bytes:14,readingSeconds:1};
 const stats={name:"text.statistics",arguments:{input:sample}};
 const local=UTILITIES.find(tool=>tool.id==="statistics")!;
 assert.match(local.run(sample),/தமிழ் எழுத்துகள் \/ Tamil letters · 1/);
 assert.deepEqual(JSON.parse(runPublicTool(stats.name,{input:""}).value),
  {words:0,graphemes:0,tamilLetters:0,lines:0,utf8Bytes:0,readingSeconds:0});
 assert.deepEqual(JSON.parse(runPublicTool(stats.name,stats.arguments).value),metrics);
 for(const rpc of [modernRpc(modern(41,"tools/call",stats)),legacyRpc(legacy(42,"tools/call",stats))]){
  assert.deepEqual(JSON.parse((rpc.body as any).result.structuredContent.value),metrics);
 }
 assert.equal(names.has("documents.statistics"),false);
 assert.throws(()=>runPublicTool(stats.name,{documentId:"private",input:""}),ToolInputError);
 const init=legacyRpc(legacy(1,"initialize",{protocolVersion:LEGACY_MCP_VERSION,capabilities:{},clientInfo:{name:"legacy-test",version:"1.0"}}));
 assert.equal((init.body as any).result.protocolVersion,LEGACY_MCP_VERSION);
 assert.equal((legacyRpc(legacy(2,"ping")).body as any).result.serverInfo,undefined);
 const discovery=modernRpc(modern(1,"server/discover"));
 assert.equal((discovery.body as any).result.resultType,"complete");
 assert.deepEqual((discovery.body as any).result.supportedVersions,[MCP_VERSION]);
 assert.equal((discovery.body as any).result._meta["io.modelcontextprotocol/serverInfo"].name,"entamilnadu-public-tools");
 assert.deepEqual((discovery.body as any).result.capabilities,{tools:{}});
 assert.equal(modernRpc(modern(2,"initialize",{protocolVersion:LEGACY_MCP_VERSION,capabilities:{},clientInfo:{name:"old",version:"1"}})).status,404);
 const directModernList=modernRpc(modern(3,"tools/list"));
 assert.equal((directModernList.body as any).result._meta["io.modelcontextprotocol/serverInfo"].version,"1.0.0");
 const firstTool=(directModernList.body as any).result.tools[0];
 assert.ok(firstTool.outputSchema);
 assert.equal(firstTool.outputSchema["x-title-ta"],"கருவி முடிவு");
 assert.equal(firstTool.outputSchema["x-title-en"],"Tool result");
 assert.equal(firstTool.outputSchema.properties.value["x-description-ta"],"கணக்கிடப்பட்ட அல்லது மாற்றப்பட்ட மதிப்பு");
 assert.equal(firstTool.annotations.readOnlyHint,true);
 const directModernCall=modernRpc(modern(4,"tools/call",{name:"numeric.percentage-change",arguments:{values:[10,20]}}));
 assert.equal(directModernCall.stream,true);
 assert.equal((directModernCall.body as any).result.structuredContent.value,"100");
 for(const id of localHealthIds){
  assert.equal((modernRpc(modern(90,"tools/call",{name:`numeric.${id}`,arguments:{values:healthCases.find(item=>item[0]===id)?.[1]??[]}})).body as any).error.code,-32602,
   `${id} must not be callable over public MCP`);
  assert.throws(()=>runPublicTool(`numeric.${id}`,{values:healthCases.find(item=>item[0]===id)?.[1]??[]}),ToolInputError,
   `${id} must not be callable through the public execution contract`);
 }
 const directLegacyCall=legacyRpc(legacy(5,"tools/call",{name:"text.words",arguments:{input:"தமிழ் வணக்கம்"}}));
 assert.equal(directLegacyCall.stream,true);
 assert.equal((directLegacyCall.body as any).result.isError,false);
 assert.equal((modernRpc(modern(6,"unknown")).body as any).error.code,-32601);
 assert.equal(modernRpc(modern(7,"unknown")).status,404);
 assert.equal((legacyRpc(legacy(8,"unknown")).body as any).error.code,-32601);
 assert.equal((modernRpc(modern(9,"tools/call",{name:"remote.exec",arguments:{}})).body as any).error.code,-32602);
 assert.equal((modernRpc(modern(10,"tools/call",{name:"numeric.percentage-change",arguments:{values:["1",2]}})).body as any).error.code,-32602);
 assert.equal((modernRpc(modern(null,"ping")).body as any).id,null);
 assert.equal((modernRpc(modern(1.5,"ping")).body as any).id,1.5);
 assert.equal((modernRpc({jsonrpc:"2.0",id:{unsafe:true},method:"ping",params:{_meta:meta()}}).body as any).error.code,-32600);
 assert.equal(modernRpc(modern(11,"tools/list",{cursor:"01"})).body&&((modernRpc(modern(11,"tools/list",{cursor:"01"})).body as any).error.code),-32602);
 assert.equal(legacyRpc({jsonrpc:"2.0",method:"notifications/initialized"}).status,202);
 assert.equal(modernRpc({jsonrpc:"2.0",method:"notifications/cancelled",params:{requestId:999,_meta:meta()}}).status,202);
 assert.equal(legacyRpc({jsonrpc:"2.0",method:"notifications/vendor-extension"}).body,null);
 assert.equal(legacyRpc([{jsonrpc:"2.0",id:1,method:"tools/list"}]).status,200);

 const mcpRoute=readFileSync(join(process.cwd(),"app/api/mcp/route.ts"),"utf8");
assert.match(mcpRoute,/export async function GET/);
assert.match(mcpRoute,/export async function DELETE/);
const legacyMcpRoute=readFileSync(join(process.cwd(),"app/mcp/route.ts"),"utf8");
assert.match(legacyMcpRoute,/new URL\("\/api\/mcp",request\.url\)/,"Legacy /mcp must point to the canonical /api/mcp transport");
assert.match(legacyMcpRoute,/flags\.publicToolMcp/,"The alias must retain the central public MCP feature gate");
assert.match(legacyMcpRoute,/checkRateLimit\("public-mcp-alias:/,"The alias must enforce a quota before redirecting");
assert.doesNotMatch(legacyMcpRoute,/MCP_INSTANT_TOOL_IDS|executeNumericTool|executeTextTool|executeCalculationTool/,"The alias must not retain a parallel tool registry or execution path");
assert.match(legacyMcpRoute,/return Response\.redirect\(new URL\("\/api\/mcp",request\.url\),status\)/,"The alias must redirect directly to the single canonical route");
assert.match(legacyMcpRoute,/GET\(request:Request\)\{return redirect\(request,308\)/,"GET uses a permanent compatibility redirect");
assert.match(legacyMcpRoute,/OPTIONS\(request:Request\)\{return redirect\(request,308\)/,"OPTIONS uses a permanent compatibility redirect");
assert.match(legacyMcpRoute,/POST\(request:Request\)\{return redirect\(request,307\)/,"POST uses a method/body-preserving temporary redirect");
const yes=async()=>true,no=async()=>false;
 const apiHeaders={"Content-Type":"application/json"};
 const statsResponse=await handlePublicToolHttp(request("/api/public-tools",stats,apiHeaders),"api",true,yes);
 assert.equal(statsResponse.status,200);
 assert.deepEqual(JSON.parse((await statsResponse.json()).result.value),metrics);
 const mcpReq=(method:string,params:Record<string,unknown>={},id:number|string|null=1,name?:string)=>request("/api/mcp",modern(id,method,params),modernHeaders(method,name));
 let response=await handlePublicToolHttp(request("/api/public-tools",{name:"numeric.percentage-change",arguments:{values:[20,30]}},apiHeaders),"api",true,yes);
 assert.equal(response.status,200);assert.equal((await response.json() as any).result.value,"50");
 response=await handlePublicToolHttp(new Request("https://tools.entamilnadu.test/api/public-tools?q=word&limit=10"),"api",true,yes);
 assert.equal(response.status,200);assert.ok((await response.json() as any).total>0);
 response=await handlePublicToolHttp(new Request("https://tools.entamilnadu.test/api/public-tools?limit=10000"),"api",true,yes);
 assert.equal(response.status,400);

 response=await handlePublicToolHttp(mcpReq("server/discover"),"mcp",true,yes);
 assert.equal(response.status,200);
 const discoverBody=await response.json() as any;
 assert.deepEqual(discoverBody.result.supportedVersions,[MCP_VERSION]);
 assert.equal(discoverBody.result.cacheScope,"public");
 assert.equal(discoverBody.result._meta["io.modelcontextprotocol/serverInfo"].name,"entamilnadu-public-tools");
 assert.equal(response.headers.get("access-control-allow-origin"),"*");

 const listed:any[]=[];let cursor:string|undefined;
 for(let page=0;page<Math.ceil(PUBLIC_EXECUTION_TOOLS.length/50);page++){
  const params:Record<string,unknown>={};if(cursor!==undefined)params.cursor=cursor;
  response=await handlePublicToolHttp(mcpReq("tools/list",params,200+page),"mcp",true,yes);
  assert.equal(response.status,200);
  assert.match(response.headers.get("content-type")??"",/application\/json/);
  const pageResult=(await response.json() as any).result;
  assert.ok(Array.isArray(pageResult.tools));
  assert.equal(pageResult.tools.length,Math.min(50,PUBLIC_EXECUTION_TOOLS.length-listed.length));
  listed.push(...pageResult.tools);
  if(pageResult.nextCursor===undefined){assert.equal(listed.length,PUBLIC_EXECUTION_TOOLS.length);break;}
  assert.equal(pageResult.nextCursor,String(listed.length));cursor=pageResult.nextCursor;
 }
 assert.equal(listed.length,PUBLIC_EXECUTION_TOOLS.length);
 const listedNames=new Set(listed.map(t=>t.name));assert.equal(listedNames.size,PUBLIC_EXECUTION_TOOLS.length);
 for(const tool of listed){
  assert.ok(tool.titleTa&&tool.titleEn&&tool.descriptionTa&&tool.descriptionEn,`${tool.name} exposes both languages through MCP`);
  assert.equal(tool.privacy.persistentStorage,"none");
  assert.equal(tool.privacy.thirdPartyTransmission,false);
  assert.equal(tool.privacy.privateWorkspaceAccess,false);
  assert.ok(tool.inputSchema["x-description-ta"]&&tool.inputSchema["x-description-en"]);
  for(const schema of Object.values(tool.inputSchema.properties)){
   assert.ok(schema&&typeof schema==="object"&&"x-description-ta" in schema&&"x-description-en" in schema);
  }
 }
 for(const tool of publicNumericApps)assert.ok(listedNames.has("numeric."+tool.id));

 response=await handlePublicToolHttp(mcpReq("tools/call",{name:"numeric.percentage-change",arguments:{values:[10,20]}},301,"numeric.percentage-change"),"mcp",true,yes);
 assert.equal(response.status,200);
 assert.match(response.headers.get("content-type")??"",/text\/event-stream/);
 assert.equal(response.headers.get("mcp-session-id"),null);
 const sseText=await response.text();
 const sseData=sseText.split("\n").find(line=>line.startsWith("data: "));
 assert.ok(sseData);
 assert.equal(JSON.parse(sseData.slice(6)).result.structuredContent.value,"100");
 const statsStream=await handlePublicToolHttp(request("/api/mcp",modern(43,"tools/call",stats),
  modernHeaders("tools/call",stats.name)),"mcp",true,yes);
 assert.equal(statsStream.status,200);
 const event=(await statsStream.text()).split("\n").find(line=>line.startsWith("data: "))!;
 assert.deepEqual(JSON.parse(JSON.parse(event.slice(6)).result.structuredContent.value),metrics);

 response=await handlePublicToolHttp(request("/api/mcp",legacy(400,"initialize",{protocolVersion:LEGACY_MCP_VERSION,capabilities:{},clientInfo:{name:"legacy",version:"1.0"}}),legacyHeaders),"mcp",true,yes);
 assert.equal(response.status,200);
 assert.equal((await response.json() as any).result.protocolVersion,LEGACY_MCP_VERSION);
 response=await handlePublicToolHttp(request("/api/mcp",legacy(401,"tools/list"),legacyHeaders),"mcp",true,yes);
 assert.equal(response.status,200);
 response=await handlePublicToolHttp(request("/api/mcp",legacy(411,"tools/list"),{"Content-Type":"application/json","Accept":"application/json, text/event-stream"}),"mcp",true,yes);
 assert.equal(response.status,400);assert.equal((await response.json() as any).error.code,-32020);
 response=await handlePublicToolHttp(request("/api/mcp",legacy(412,"tools/list"),{...legacyHeaders,"Mcp-Session-Id":"unknown"}),"mcp",true,yes);
 assert.equal(response.status,404);assert.equal((await response.json() as any).error.code,-32001);
 response=await handlePublicToolHttp(request("/api/mcp",legacy(402,"tools/call",{name:"text.words",arguments:{input:"தமிழ் வணக்கம்"}}),legacyHeaders),"mcp",true,yes);
 assert.equal(response.status,200);assert.match(response.headers.get("content-type")??"",/text\/event-stream/);
 const legacySse=(await response.text()).split("\n").find(line=>line.startsWith("data: "));
 assert.equal(JSON.parse(legacySse!.slice(6)).result.structuredContent.value,"2");
 response=await handlePublicToolHttp(request("/api/mcp",{jsonrpc:"2.0",method:"notifications/initialized"},legacyHeaders),"mcp",true,yes);
 assert.equal(response.status,202);

 response=await handlePublicToolHttp(mcpReq("ping"),"mcp",true,yes);
 assert.equal(response.status,200);assert.equal((await response.json() as any).result._meta["io.modelcontextprotocol/serverInfo"].name,"entamilnadu-public-tools");
 const badInfo=modern(313,"tools/list");(badInfo.params._meta as Record<string,unknown>)["io.modelcontextprotocol/clientInfo"]="bad";
 response=await handlePublicToolHttp(request("/api/mcp",badInfo,modernHeaders("tools/list")),"mcp",true,yes);
 assert.equal(response.status,400);assert.equal((await response.json() as any).error.code,-32602);
 response=await handlePublicToolHttp(mcpReq("tools/list"),"mcp",true,yes).then(async r=>r);
 assert.equal(response.status,200);
 response=await handlePublicToolHttp(mcpReq("tools/call",{name:"numeric.percentage-change",arguments:{values:[1,2]}},302),"mcp",true,yes);
 assert.equal(response.status,400);assert.equal((await response.json() as any).error.code,-32020);
 response=await handlePublicToolHttp(mcpReq("tools/call",{name:"numeric.percentage-change",arguments:{values:[1,2]}},303,"unit.length"),"mcp",true,yes);
 assert.equal(response.status,400);assert.equal((await response.json() as any).error.code,-32020);
 const missingName=modern(310,"tools/call",{arguments:{values:[1,2]}});
 response=await handlePublicToolHttp(request("/api/mcp",missingName,modernHeaders("tools/call")),"mcp",true,yes);
 assert.equal(response.status,400);assert.equal((await response.json() as any).error.code,-32602);
 const unsupported=modern(304,"tools/list",{cursor:"0"});unsupported.params._meta["io.modelcontextprotocol/protocolVersion"]="1900-01-01";
 response=await handlePublicToolHttp(request("/api/mcp",unsupported,{"Content-Type":"application/json","Accept":"application/json, text/event-stream","MCP-Protocol-Version":"1900-01-01","Mcp-Method":"tools/list"}),"mcp",true,yes);
 assert.equal(response.status,400);assert.equal((await response.json() as any).error.code,-32022);
 response=await handlePublicToolHttp(request("/api/mcp",modern(305,"tools/list"),{"Content-Type":"application/json","Accept":"application/json, text/event-stream","Mcp-Method":"tools/list"}),"mcp",true,yes);
 assert.equal(response.status,400);assert.equal((await response.json() as any).error.code,-32020);
 response=await handlePublicToolHttp(request("/api/mcp",modern(306,"tools/list"),{"Content-Type":"application/json","Accept":"application/json, text/event-stream","MCP-Protocol-Version":MCP_VERSION,"Mcp-Method":"ping"}),"mcp",true,yes);
 assert.equal(response.status,400);assert.equal((await response.json() as any).error.code,-32020);
 const encodedName="=?base64?"+btoa("numeric.percentage-change")+"?=";
 response=await handlePublicToolHttp(mcpReq("tools/call",{name:"numeric.percentage-change",arguments:{values:[2,4]}},307,encodedName),"mcp",true,yes);
 assert.equal(response.status,200);
 response=await handlePublicToolHttp(request("/api/mcp",modern(308,"tools/list"),{"Content-Type":"application/json","Accept":"application/json"}),"mcp",true,yes);
 assert.equal(response.status,406);

 response=await handlePublicToolHttp(request("/api/mcp",{jsonrpc:"2.0",id:1,method:"tools/list"},apiHeaders),"mcp",false,yes);
 assert.equal(response.status,404);
 response=await handlePublicToolHttp(request("/api/public-tools",{name:"text.words",arguments:{input:"a"}},apiHeaders),"api",true,no);
 assert.equal(response.status,429);
 response=await handlePublicToolHttp(request("/api/public-tools",{name:"text.words",arguments:{input:"a"}},{...apiHeaders,Origin:"https://attacker.example"}),"api",true,yes);
 assert.equal(response.status,403);
 response=await handlePublicToolHttp(request("/api/public-tools",{name:"text.words",arguments:{input:"a"}},{...apiHeaders,"Sec-Fetch-Site":"cross-site"}),"api",true,yes);
 assert.equal(response.status,403);
 response=await handlePublicToolHttp(request("/api/public-tools",{name:"text.words",arguments:{input:"x".repeat(20000)}},apiHeaders),"api",true,yes);
 assert.equal(response.status,413);
 response=await handlePublicToolHttp(new Request("https://tools.entamilnadu.test/api/mcp",{method:"OPTIONS"}),"mcp",true,yes);
 assert.equal(response.status,204);assert.ok(response.headers.get("access-control-allow-headers")?.includes("Mcp-Method"));assert.ok(response.headers.get("access-control-allow-headers")?.includes("Mcp-Session-Id"));
 response=await handlePublicToolHttp(new Request("https://tools.entamilnadu.test/api/mcp",{method:"GET"}),"mcp",true,yes);
 assert.equal(response.status,405);
 response=await handlePublicToolHttp(new Request("https://tools.entamilnadu.test/api/mcp",{method:"DELETE"}),"mcp",true,yes);
 assert.equal(response.status,405);
 const crossSite=request("/api/mcp",modern(309,"tools/list"),{...modernHeaders("tools/list"),Origin:"https://inspector.example","Sec-Fetch-Site":"cross-site"});
 response=await handlePublicToolHttp(crossSite,"mcp",true,yes);
 assert.equal(response.status,200);
 assert.equal(response.headers.get("access-control-allow-origin"),"*");
 console.log("Public tools, dual-era MCP versioning/discovery, headers, SSE, CORS, JSON-RPC and HTTP security passed");
}
main().catch(e=>{console.error(e);process.exitCode=1;});
