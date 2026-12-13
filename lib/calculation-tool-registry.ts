import {z} from "zod";
import {calculate} from "./calculator";
import {UNIT_GROUPS,convertUnit} from "./unit-converter";
const calcArgs=z.object({expression:z.string().min(1).max(256),degrees:z.boolean().optional()}).strict();
const unitArgs=z.object({from:z.string().max(16),to:z.string().max(16),value:z.number().finite().nonnegative()}).strict();
export const calculationToolRegistry=[
 ...["calculator","scientific"].map(name=>({name,title:name==="calculator"?"கணிப்பான் / Calculator":"அறிவியல் கணிப்பான் / Scientific calculator",description:"Evaluate arithmetic using the shared safe parser; angles default to degrees.",inputSchema:{type:"object",properties:{expression:{type:"string",maxLength:256},degrees:{type:"boolean"}},required:["expression"],additionalProperties:false}})),
 ...UNIT_GROUPS.map(g=>({name:"unit-"+g.id,title:g.title,description:"Convert between "+g.units.map(u=>u[0]).join(", "),inputSchema:{type:"object",properties:{from:{type:"string",enum:g.units.map(u=>u[0])},to:{type:"string",enum:g.units.map(u=>u[0])},value:{type:"number",minimum:0}},required:["from","to","value"],additionalProperties:false}}))
];
export function executeCalculationTool(id:string,args:unknown){
 if(id==="calculator"||id==="scientific"){const a=calcArgs.parse(args);return {value:calculate(a.expression,a.degrees??true)};}
 const group=UNIT_GROUPS.find(g=>"unit-"+g.id===id);
 if(!group)throw Error("Unknown tool");
 const a=unitArgs.parse(args);
 return {value:convertUnit(group.id,a.from,a.to,String(a.value)),unit:a.to};
}
