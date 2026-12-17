export type MathTool={
 id:string;title:string;labels:string[];labelsTa:string[];unit:string;
 run:(values:number[])=>number;
};

function gcd(a:number,b:number):number{
 while(b!==0)[a,b]=[b,a%b];
 return a;
}

/** Stateless integer arithmetic; values are bounded by executeNumericTool. */
export const mathApps:MathTool[]=[
 {id:"greatest-common-divisor",title:"மீப்பெரு பொது வகுத்தி / Greatest common divisor",labels:["First positive integer","Second positive integer"],labelsTa:["முதல் நேர்ம முழு எண்","இரண்டாம் நேர்ம முழு எண்"],unit:"integer",run:([a,b])=>gcd(a,b)},
 {id:"least-common-multiple",title:"மீச்சிறு பொது மடங்கு / Least common multiple",labels:["First positive integer","Second positive integer"],labelsTa:["முதல் நேர்ம முழு எண்","இரண்டாம் நேர்ம முழு எண்"],unit:"integer",run:([a,b])=>(a/gcd(a,b))*b}
];
