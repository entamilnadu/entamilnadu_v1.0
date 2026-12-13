import {UTILITIES} from "./local-utilities";
const ids=["graphemes","words","lines","trim","spaces","reverse","reverse-words","unique-words","sort-words","sort-lines","unique-lines","number-lines","nonempty-lines","upper","lower","digits-ta","digits-en","frequency","reading","paragraphs","c-f","f-c"];
const tools=UTILITIES.filter(t=>ids.includes(t.id));
export const textToolRegistry=tools.map(t=>({name:t.id,title:t.title,description:t.title+"; process explicitly supplied text or numeric string",inputSchema:{type:"object",properties:{input:{type:"string",maxLength:8192}},required:["input"],additionalProperties:false},outputSchema:{type:"object",properties:{value:{type:"string"}},required:["value"],additionalProperties:false}}));
export function executeTextTool(id:string,args:unknown){
 const tool=tools.find(t=>t.id===id);
 if(!tool||!args||typeof args!=="object"||Array.isArray(args)||Object.keys(args).length!==1||!Object.prototype.hasOwnProperty.call(args,"input"))throw Error("Invalid input");
 const input=(args as {input:unknown}).input;
 if(typeof input!=="string"||input.length>8192)throw Error("Invalid input");
 const value=tool.run(input);
 if(value.length>65536)throw Error("Output too large");
 return {value};
}
