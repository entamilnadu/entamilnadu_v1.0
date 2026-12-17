export type EnvironmentalTool={
 id:string;title:string;labels:string[];labelsTa:string[];unit:string;
 run:(values:number[])=>number;
};

/** Stateless formulas; the UI runs them locally and never fetches weather data. */
export const environmentalApps:EnvironmentalTool[]=[
 {id:"roof-harvest-volume",title:"மழைநீர் கூரை சேகரிப்பு / Roof rainwater yield",labels:["Rainfall (mm)","Roof area (m²)","Collection efficiency (%)"],labelsTa:["மழை (மிமீ)","கூரைப் பரப்பு (மீ²)","சேகரிப்பு திறன் (%)"],unit:"L",run:([rain,area,efficiency])=>rain*area*efficiency/100},
 {id:"storm-runoff-volume",title:"மழைநீர் ஓட்டம் / Storm runoff volume",labels:["Rainfall (mm)","Catchment area (ha)","Runoff coefficient (%)"],labelsTa:["மழை (மிமீ)","நீர்ப்பிடிப்பு பரப்பு (ஹெக்டேர்)","ஓட்டக் குணகம் (%)"],unit:"m³",run:([rain,area,coefficient])=>rain*area*10*coefficient/100},
 {id:"irrigation-water-volume",title:"பாசன நீர் அளவு / Irrigation water volume",labels:["Field area (ha)","Water depth (mm)","Delivery efficiency (%)"],labelsTa:["வயல் பரப்பு (ஹெக்டேர்)","நீர் ஆழம் (மிமீ)","விநியோக திறன் (%)"],unit:"m³",run:([area,depth,efficiency])=>area*depth*10/(efficiency/100)},
 {id:"solar-pv-yield",title:"சூரிய மின்சார உற்பத்தி / Solar PV energy estimate",labels:["PV capacity (kW)","Peak sun hours/day","Performance ratio (%)","Days"],labelsTa:["சூரிய மின்திறன் (கிலோவாட்)","உச்ச சூரிய மணி/நாள்","செயல்திறன் விகிதம் (%)","நாட்கள்"],unit:"kWh",run:([capacity,sunHours,ratio,days])=>capacity*sunHours*ratio/100*days},
 {id:"solar-panel-count",title:"சூரிய தகடு எண்ணிக்கை / Solar panel count",labels:["Target energy (kWh/day)","Panel rating (W)","Peak sun hours/day","Performance ratio (%)"],labelsTa:["தேவையான மின்சாரம் (கிலோவாட் மணி/நாள்)","தகடு திறன் (வாட்)","உச்ச சூரிய மணி/நாள்","செயல்திறன் விகிதம் (%)"],unit:"panels",run:([target,rating,sunHours,ratio])=>Math.ceil(target*1000/(rating*sunHours*ratio/100))},
 {id:"battery-runtime",title:"மின்கலன் இயக்க நேரம் / Battery backup runtime",labels:["Battery capacity (Wh)","Usable capacity (%)","Load (W)"],labelsTa:["மின்கலன் திறன் (வாட் மணி)","பயன்படுத்தக்கூடிய திறன் (%)","மின் சுமை (வாட்)"],unit:"hours",run:([capacity,usable,load])=>capacity*usable/100/load},
 {id:"cooling-degree-days",title:"குளிரூட்டல் தேவை நாட்கள் / Cooling degree-days",labels:["Mean daily temperature (°C)","Base temperature (°C)","Days"],labelsTa:["சராசரி தின வெப்பநிலை (°C)","அடிப்படை வெப்பநிலை (°C)","நாட்கள்"],unit:"°C·days",run:([mean,base,days])=>Math.max(0,mean-base)*days},
 {id:"evaporation-loss",title:"ஆவியாதல் நீர் இழப்பு / Evaporation water loss",labels:["Evaporation depth (mm/day)","Water surface area (m²)","Days"],labelsTa:["ஆவியாதல் ஆழம் (மிமீ/நாள்)","நீர்ப்பரப்பு (மீ²)","நாட்கள்"],unit:"L",run:([depth,area,days])=>depth*area*days},
 {id:"water-heating-energy",title:"நீர் சூடாக்கும் மின்சாரம் / Water heating energy",labels:["Water volume (L)","Temperature rise (°C)","Heater efficiency (%)"],labelsTa:["நீர் அளவு (லிட்டர்)","வெப்பநிலை உயர்வு (°C)","சூடாக்கி திறன் (%)"],unit:"kWh",run:([litres,rise,efficiency])=>litres*rise*4.186/3600/(efficiency/100)},
 {id:"energy-cost-estimate",title:"மின்சாரச் செலவு மதிப்பீடு / Electricity cost estimate",labels:["Energy use (kWh)","Tariff (₹/kWh)","Fixed charge (₹)"],labelsTa:["மின்சார பயன்பாடு (கிலோவாட் மணி)","கட்டணம் (₹/கிலோவாட் மணி)","நிலையான கட்டணம் (₹)"],unit:"₹",run:([energy,tariff,fixed])=>energy*tariff+fixed},
 {id:"carbon-savings-estimate",title:"கார்பன் குறைப்பு மதிப்பீடு / User-factor carbon estimate",labels:["Energy generated (kWh)","Emission factor (kg CO₂/kWh)"],labelsTa:["உற்பத்தி மின்சாரம் (கிலோவாட் மணி)","உமிழ்வு காரணி (கிலோ CO₂/கிலோவாட் மணி)"],unit:"kg CO₂",run:([energy,factor])=>energy*factor}
];
