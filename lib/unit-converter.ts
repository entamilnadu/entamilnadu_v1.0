export const UNIT_GROUPS=[
 {id:"length",title:"நீள அளவுகள்",units:[["mm","மில்லிமீட்டர்",.001],["cm","சென்டிமீட்டர்",.01],["m","மீட்டர்",1],["km","கிலோமீட்டர்",1000],["in","அங்குலம்",.0254],["ft","அடி",.3048],["yd","யார்டு",.9144],["mi","மைல்",1609.344]]},
 {id:"land",title:"நில அளவுகள்",units:[["sqft","சதுர அடி",.09290304],["sqm","சதுர மீட்டர்",1],["cent","சென்ட்",40.468564224],["acre","ஏக்கர்",4046.8564224],["ground","கிரவுண்ட் (2400 சதுர அடி)",222.967296],["ha","ஹெக்டேர்",10000]]},
 {id:"mass",title:"எடை அளவுகள்",units:[["g","கிராம்",1],["kg","கிலோகிராம்",1000],["lb","பவுண்டு",453.59237],["oz","அவுன்ஸ்",28.349523125]]}
] as const;
export function convertUnit(group:string,from:string,to:string,value:string){
 const g=UNIT_GROUPS.find(x=>x.id===group);
 const a=g?.units.find(x=>x[0]===from),b=g?.units.find(x=>x[0]===to);
 const n=Number(value);
 if(!a||!b||!value.trim()||!Number.isFinite(n)||n<0)throw Error("Invalid input");
 const result=n*a[2]/b[2];
 if(!Number.isFinite(result))throw Error("Result out of range");
 return Number(result.toPrecision(12)).toString();
}
