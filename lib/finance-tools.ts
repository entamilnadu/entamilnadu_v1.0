export type FinanceTool={
 id:string;title:string;labels:string[];labelsTa:string[];unit:string;
 run:(values:number[])=>number;
};

/** Bounded, stateless finance estimates for the shared numeric execution path. */
export const financeApps:FinanceTool[]=[
 {id:"loan-to-value",title:"கடன்-சொத்து விகிதம் / Loan-to-value ratio",labels:["Loan amount (₹)","Property value (₹)"],labelsTa:["கடன் தொகை (₹)","சொத்து மதிப்பு (₹)"],unit:"%",run:([loan,value])=>value>0?100*loan/value:NaN},
 {id:"debt-to-income",title:"கடன்-வருமான விகிதம் / Debt-to-income ratio",labels:["Monthly debt payments (₹)","Gross monthly income (₹)"],labelsTa:["மாதக் கடன் செலுத்துதல் (₹)","மொத்த மாத வருமானம் (₹)"],unit:"%",run:([debt,income])=>income>0?100*debt/income:NaN},
 {id:"savings-rate",title:"சேமிப்பு விகிதம் / Savings rate",labels:["Monthly savings (₹)","Monthly take-home income (₹)"],labelsTa:["மாதச் சேமிப்பு (₹)","மாதக் கைக்கு வரும் வருமானம் (₹)"],unit:"%",run:([savings,income])=>income>0?100*savings/income:NaN},
 {id:"compound-annual-growth",title:"கூட்டு ஆண்டு வளர்ச்சி விகிதம் / Compound annual growth rate",labels:["Starting value (₹)","Ending value (₹)","Years"],labelsTa:["தொடக்க மதிப்பு (₹)","முடிவு மதிப்பு (₹)","ஆண்டுகள்"],unit:"%",run:([start,end,years])=>start>0&&years>0?100*(Math.pow(end/start,1/years)-1):NaN}
];
