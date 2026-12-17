export type EverydayTool={
 id:string;title:string;labels:string[];labelsTa:string[];unit:string;
 run:(values:number[])=>number;
};

/** Stateless household estimates for the shared local numeric tool engine. */
export const everydayApps:EverydayTool[]=[
 {id:"tip-per-person",title:"உதவித்தொகை பகிர்வு / Tip split per person",labels:["Bill before tip (₹)","Tip (%)","People"],labelsTa:["உதவித்தொகைக்கு முன் பில் (₹)","உதவித்தொகை (%)","நபர்கள்"],unit:"₹/person",run:([bill,tip,people])=>(bill*(1+tip/100))/people},
 {id:"household-cost-per-person-day",title:"ஒருநாள் தனிநபர் வீட்டுச் செலவு / Household cost per person per day",labels:["Monthly household cost (₹)","People","Days in period"],labelsTa:["மாத வீட்டுச் செலவு (₹)","நபர்கள்","கால நாட்கள்"],unit:"₹/person/day",run:([cost,people,days])=>cost/people/days},
 {id:"recipe-cost-per-serving",title:"ஒரு பரிமாறலுக்கான செய்முறைச் செலவு / Recipe cost per serving",labels:["Total ingredient cost (₹)","Servings"],labelsTa:["மொத்தப் பொருள் செலவு (₹)","பரிமாறல்கள்"],unit:"₹/serving",run:([cost,servings])=>cost/servings}
];
