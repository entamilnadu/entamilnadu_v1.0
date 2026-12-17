export type EducationTool={
 id:string;title:string;labels:string[];labelsTa:string[];unit:string;
 run:(values:number[])=>number;
};

/** Deterministic science estimates for the shared local numeric tool engine. */
export const educationApps:EducationTool[]=[
 {id:"science-density",title:"அடர்த்தி / Density",labels:["Mass (kg)","Volume (m³)"],labelsTa:["நிறை (கிலோ)","கனஅளவு (மீ³)"],unit:"kg/m³",run:([mass,volume])=>volume>0?mass/volume:NaN},
 {id:"science-molarity",title:"மோலார் செறிவு / Molarity",labels:["Solute amount (mol)","Solution volume (L)"],labelsTa:["கரைபொருள் அளவு (மோல்)","கரைசல் கனஅளவு (லிட்டர்)"],unit:"mol/L",run:([amount,volume])=>volume>0?amount/volume:NaN},
 {id:"science-ohms-voltage",title:"மின்னழுத்தம் / Ohm's law voltage",labels:["Current (A)","Resistance (Ω)"],labelsTa:["மின்னோட்டம் (A)","மின்தடை (Ω)"],unit:"V",run:([current,resistance])=>current*resistance},
 {id:"science-kinetic-energy",title:"இயக்க ஆற்றல் / Kinetic energy",labels:["Mass (kg)","Speed (m/s)"],labelsTa:["நிறை (கிலோ)","வேகம் (மீ/வினாடி)"],unit:"J",run:([mass,speed])=>0.5*mass*speed*speed},
 {id:"science-force",title:"விசை / Force",labels:["Mass (kg)","Acceleration (m/s²)"],labelsTa:["நிறை (கிலோ)","முடுக்கம் (மீ/வினாடி²)"],unit:"N",run:([mass,acceleration])=>mass*acceleration},
 {id:"science-work",title:"வேலை / Mechanical work",labels:["Force (N)","Distance (m)"],labelsTa:["விசை (N)","தூரம் (மீட்டர்)"],unit:"J",run:([force,distance])=>force*distance},
 {id:"science-pressure",title:"அழுத்தம் / Pressure",labels:["Force (N)","Area (m²)"],labelsTa:["விசை (N)","பரப்பு (மீ²)"],unit:"Pa",run:([force,area])=>area>0?force/area:NaN},
 {id:"science-wave-frequency",title:"அலை அதிர்வெண் / Wave frequency",labels:["Wave speed (m/s)","Wavelength (m)"],labelsTa:["அலை வேகம் (மீ/வினாடி)","அலைநீளம் (மீட்டர்)"],unit:"Hz",run:([speed,wavelength])=>wavelength>0?speed/wavelength:NaN},
 {id:"science-heat-energy",title:"வெப்ப ஆற்றல் / Heat energy",labels:["Mass (kg)","Specific heat (J/kg·°C)","Temperature change (°C)"],labelsTa:["நிறை (கிலோ)","தன்வெப்பம் (J/kg·°C)","வெப்பநிலை மாற்றம் (°C)"],unit:"J",run:([mass,specificHeat,delta])=>mass*specificHeat*delta},
 {id:"science-pendulum-period",title:"ஊசல் காலம் / Simple pendulum period",labels:["Length (m)","Gravity (m/s²)"],labelsTa:["நீளம் (மீட்டர்)","ஈர்ப்பு முடுக்கம் (மீ/வினாடி²)"],unit:"s",run:([length,gravity])=>length>0&&gravity>0?2*Math.PI*Math.sqrt(length/gravity):NaN}
];
