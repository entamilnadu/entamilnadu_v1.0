import {calculationToolRegistry,executeCalculationTool} from "@/lib/calculation-tool-registry";
import {textToolRegistry,executeTextTool} from "@/lib/text-tool-registry";
import {tamilCalendar} from "@/lib/tamil-calendar";
import {numericToolRegistry,executeNumericTool} from "@/lib/numeric-tools";
import {calculateGst} from "@/lib/our-shop/gst";
import {getFeatureFlags} from "@/lib/server-feature-flags";
import {z} from "zod";
const gstArgs=z.object({interState:z.boolean(),lines:z.array(z.object({quantity:z.number().int().positive().safe(),unitPrice:z.number().int().nonnegative().safe(),rateBasisPoints:z.number().int().min(0).max(10000)}).strict()).min(1).max(100)}).strict();
const shopGst={name:"our-shop-gst",title:"நம்ம கடை வரிக் கணக்கீடு / Our Shop GST calculation",description:"Calculate illustrative GST on explicitly supplied tax-exclusive amounts in integer paise. No shop records or statutory tax advice.",inputSchema:{type:"object",properties:{interState:{type:"boolean"},lines:{type:"array",minItems:1,maxItems:100,items:{type:"object",properties:{quantity:{type:"integer",minimum:1},unitPrice:{type:"integer",minimum:0},rateBasisPoints:{type:"integer",minimum:0,maximum:10000}},required:["quantity","unitPrice","rateBasisPoints"],additionalProperties:false}}},required:["interState","lines"],additionalProperties:false}};
export const runtime="nodejs";
export const dynamic="force-dynamic";
const versions=["2025-11-25","2025-06-18","2025-03-26"];
const headers={"Cache-Control":"no-store"};
export function GET(){return new Response(null,{status:405,headers:{...headers,Allow:"POST"}});}
export async function POST(req:Request){
 if(process.env.MCP_ENABLED!=="true")return new Response(null,{status:404,headers});
 const secret=process.env.MCP_ACCESS_TOKEN;
 if(!secret||req.headers.get("authorization")!=="Bearer "+secret)return new Response(null,{status:401,headers});
 const origin=req.headers.get("origin");if(origin&&origin!==process.env.MCP_ALLOWED_ORIGIN)return new Response(null,{status:403,headers});
 const version=req.headers.get("mcp-protocol-version");if(version&&!versions.includes(version))return new Response(null,{status:400,headers});
 const reader=req.body?.getReader();if(!reader)return new Response(null,{status:400,headers});
 let size=0;const decoder=new TextDecoder();let raw="";
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>32768){await reader.cancel();return new Response(null,{status:413,headers});}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}catch{return new Response(null,{status:400,headers});}
 const reply=(id:unknown,result:unknown,error=false)=>Response.json({jsonrpc:"2.0",id,...(error?{error:result}:{result})},{headers});
 let m;try{m=JSON.parse(raw);}catch{return reply(null,{code:-32700,message:"Parse error"},true);}
 if(!m||Array.isArray(m)||m.jsonrpc!=="2.0"||typeof m.method!=="string")return reply(null,{code:-32600,message:"Invalid request"},true);
 if(!Object.prototype.hasOwnProperty.call(m,"id"))return new Response(null,{status:202,headers});
 const id=m.id;if(typeof id!=="string"&&typeof id!=="number")return reply(null,{code:-32600,message:"Invalid id"},true);
 const p=m.params??{};
 const enabled=new Set((process.env.MCP_INSTANT_TOOL_IDS??"").split(",").map(s=>s.trim()).filter(Boolean));
 const calendar={name:"tamil-calendar",title:"தமிழ் நாள்காட்டி / Tamil Calendar",description:"Location-specific sunrise, sunset, moonrise, moonset and traditional Kaalam in India",inputSchema:{type:"object",properties:{date:{type:"string",format:"date"},latitude:{type:"number"},longitude:{type:"number"}},required:["date","latitude","longitude"],additionalProperties:false}};const shopEnabled=enabled.has(shopGst.name)&&(await getFeatureFlags()).ourShop;const registry=[...numericToolRegistry,...textToolRegistry,...calculationToolRegistry,calendar,...(shopEnabled?[shopGst]:[])].filter(t=>enabled.has(t.name));
 switch(m.method){
 case "initialize":return reply(id,{protocolVersion:versions.includes(p.protocolVersion)?p.protocolVersion:versions[0],capabilities:{tools:{}},serverInfo:{name:"entamilnadu",version:"0.1.0"},instructions:"Instant Tools — உடனடி கருவிகள்"});
 case "ping":return reply(id,{});
 case "tools/list":{const cursor=p.cursor??"0";if(typeof cursor!=="string"||!/^\\d{1,6}$/.test(cursor)||Number(cursor)>registry.length)return reply(id,{code:-32602,message:"Invalid cursor"},true);const start=Number(cursor),end=start+50;return reply(id,{tools:registry.slice(start,end),...(end<registry.length?{nextCursor:String(end)}:{})});}
 case "tools/call":{if(!registry.some(t=>t.name===p.name))return reply(id,{code:-32602,message:"Unknown or disabled tool"},true);try{if(calculationToolRegistry.some(t=>t.name===p.name)){const result=executeCalculationTool(p.name,p.arguments);return reply(id,{content:[{type:"text",text:JSON.stringify(result)}],structuredContent:result});}if(textToolRegistry.some(t=>t.name===p.name)){const result=executeTextTool(p.name,p.arguments);return reply(id,{content:[{type:"text",text:JSON.stringify(result)}],structuredContent:result});}if(p.name===shopGst.name){const a=gstArgs.parse(p.arguments);const result=calculateGst(a.lines,a.interState);return reply(id,{content:[{type:"text",text:JSON.stringify(result)}],structuredContent:result});}if(p.name==="tamil-calendar"){const a=p.arguments;if(!a||typeof a.date!=="string"||typeof a.latitude!=="number"||typeof a.longitude!=="number"||Object.keys(a).some(k=>!["date","latitude","longitude"].includes(k)))throw Error("Invalid arguments");const result=tamilCalendar(a.date,a.latitude,a.longitude);return reply(id,{content:[{type:"text",text:JSON.stringify(result)}],structuredContent:result});}if(!p.arguments||Object.keys(p.arguments).some(k=>k!=="values"))throw Error("Invalid arguments");const result=executeNumericTool(p.name,p.arguments.values);return reply(id,{content:[{type:"text",text:JSON.stringify(result)}],structuredContent:result});}catch{return reply(id,{isError:true,content:[{type:"text",text:"Invalid inputs or calculation result"}]});}}
 default:return reply(id,{code:-32601,message:"Method not found"},true);
 }
}
