export type ConstructionTool={
 id:string;title:string;labels:string[];labelsTa:string[];unit:string;
 run:(values:number[])=>number;
};

/** Geometry estimate only; this does not size or verify a staircase structure. */
export const constructionApps:ConstructionTool[]=[
 {id:"stair-stringer-length",title:"படிக்கட்டு சாய்வு நீளம் / Stair stringer length (geometry)",labels:["Vertical rise (m)","Horizontal run (m)"],labelsTa:["செங்குத்து உயரம் (மீட்டர்)","கிடைமட்ட நீளம் (மீட்டர்)"],unit:"m",run:([rise,run])=>Math.hypot(rise,run)}
];
