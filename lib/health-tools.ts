export type HealthTool={
 id:string;title:string;labels:string[];labelsTa:string[];unit:string;
 run:(values:number[])=>number;
 /** Health measurements stay in the local UI and are not exposed to remote MCP/API callers. */
 publicMcp:false;
};

/**
 * Stateless local-only calculations. No ranges, diagnoses or treatment guidance are included.
 * Formula references: CDC BMI https://www.cdc.gov/bmi/about/ ; NHS waist/height
 * https://www.nhs.uk/health-assessment-tools/calculate-your-waist-to-height-ratio ;
 * AHA estimated max heart rate https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/target-heart-rates%2C2020
 */
export const healthApps:HealthTool[]=[
 {id:"health-bmi",title:"உடல் நிறைக் குறியீடு / Body mass index (BMI)",labels:["Weight (kg)","Height (m)"],labelsTa:["எடை (கிலோ)","உயரம் (மீட்டர்)"],unit:"kg/m²",publicMcp:false,run:([weight,height])=>weight/(height*height)},
 {id:"health-waist-height-ratio",title:"இடுப்பு-உயர விகிதம் / Waist-to-height ratio",labels:["Waist (cm)","Height (cm)"],labelsTa:["இடுப்பு அளவு (செ.மீ)","உயரம் (செ.மீ)"],unit:"ratio",publicMcp:false,run:([waist,height])=>waist/height},
 {id:"health-max-heart-rate-estimate",title:"அதிகபட்ச இதயத் துடிப்பு மதிப்பீடு / Age-based max heart-rate estimate",labels:["Age (years)"],labelsTa:["வயது (ஆண்டுகள்)"],unit:"bpm",publicMcp:false,run:([age])=>220-age},
 {id:"health-heart-rate-target",title:"இதயத் துடிப்பு இலக்கு மதிப்பீடு / User-selected heart-rate estimate",labels:["Age (years)","Chosen intensity (%)"],labelsTa:["வயது (ஆண்டுகள்)","தேர்ந்தெடுத்த தீவிரம் (%)"],unit:"bpm",publicMcp:false,run:([age,intensity])=>(220-age)*intensity/100},
 {id:"health-running-pace",title:"ஓட்ட வேகத்தில் பந்தய நேரம் / Race finish-time estimate from pace",labels:["Training pace (min/km)","Race distance (km)"],labelsTa:["பயிற்சி ஓட்ட வேகம் (நிமி/கி.மீ)","பந்தய தூரம் (கி.மீ)"],unit:"minutes",publicMcp:false,run:([pace,distance])=>pace*distance},
 {id:"health-exercise-goal-progress",title:"சுயநிர்ணய உடற்பயிற்சி இலக்கு முன்னேற்றம் / Self-set exercise-goal progress",labels:["Activity minutes logged","Your weekly target (minutes)"],labelsTa:["பதிவு செய்த செயல் நிமிடங்கள்","உங்கள் வார இலக்கு (நிமிடங்கள்)"],unit:"%",publicMcp:false,run:([logged,target])=>100*logged/target},
 {id:"health-hydration-goal-progress",title:"சுயநிர்ணய நீர் இலக்கு முன்னேற்றம் / Self-set hydration-goal progress",labels:["Fluid consumed (mL)","Your target (mL)"],labelsTa:["குடித்த திரவம் (மி.லி)","உங்கள் இலக்கு (மி.லி)"],unit:"%",publicMcp:false,run:([consumed,target])=>100*consumed/target},
 {id:"health-pulse-average",title:"இதயத் துடிப்பு சராசரி / Pulse-reading average",labels:["Reading 1 (bpm)","Reading 2 (bpm)","Reading 3 (bpm)"],labelsTa:["அளவு 1 (bpm)","அளவு 2 (bpm)","அளவு 3 (bpm)"],unit:"bpm",publicMcp:false,run:([a,b,c])=>(a+b+c)/3},
 {id:"health-weight-change-rate",title:"எடை மாற்ற விகிதம் / Weight-change rate",labels:["Starting weight (kg)","Current weight (kg)","Elapsed weeks"],labelsTa:["தொடக்க எடை (கிலோ)","தற்போதைய எடை (கிலோ)","கடந்த வாரங்கள்"],unit:"kg/week",publicMcp:false,run:([start,current,weeks])=>(current-start)/weeks},
 {id:"health-sleep-average",title:"தூக்க நேரச் சராசரி / Average logged sleep",labels:["Total sleep hours","Number of nights"],labelsTa:["மொத்தத் தூக்க நேரம்","இரவுகளின் எண்ணிக்கை"],unit:"hours/night",publicMcp:false,run:([hours,nights])=>hours/nights}
];
