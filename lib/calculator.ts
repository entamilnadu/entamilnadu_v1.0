export function calculate(expression:string,degrees=true):number {
 if(expression.length>256)throw Error("Expression too long");
 const tokens=expression.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[a-z]+|[()+\-*/^%]/g)||[];
 if(tokens.join("")!==expression.replace(/\s/g,""))throw Error("Invalid expression");
 let i=0;
 const angle=(x:number)=>degrees?x*Math.PI/180:x;
 const functions:Record<string,(x:number)=>number>={sin:x=>Math.sin(angle(x)),cos:x=>Math.cos(angle(x)),tan:x=>Math.tan(angle(x)),log:Math.log10,ln:Math.log,sqrt:Math.sqrt,abs:Math.abs,exp:Math.exp};
 function primary():number {
  const t=tokens[i++];
  if(t==="("){const v=sum();if(tokens[i++]!==")")throw Error("Missing parenthesis");return v;}
  if(t==="pi")return Math.PI;if(t==="e")return Math.E;
  if(t&&Object.prototype.hasOwnProperty.call(functions,t)){if(tokens[i++]!=="(")throw Error("Missing parenthesis");const v=sum();if(tokens[i++]!==")")throw Error("Missing parenthesis");return functions[t](v);}
  if(t&&/^(?:\d|\.)/.test(t))return Number(t);
  throw Error("Invalid expression");
 }
 function power():number{let v=primary();while(tokens[i]==="%"){i++;v/=100;}if(tokens[i]==="^"){i++;v=Math.pow(v,unary());}return v;}
 function unary():number{if(tokens[i]==="+"){i++;return unary();}if(tokens[i]==="-"){i++;return -unary();}return power();}
 function product():number{let v=unary();while(tokens[i]==="*"||tokens[i]==="/"){const op=tokens[i++],b=unary();v=op==="*"?v*b:v/b;}return v;}
 function sum():number{let v=product();while(tokens[i]==="+"||tokens[i]==="-"){const op=tokens[i++],b=product();v=op==="+"?v+b:v-b;}return v;}
 const result=sum();if(i!==tokens.length||!Number.isFinite(result))throw Error("Invalid result");return result;
}
