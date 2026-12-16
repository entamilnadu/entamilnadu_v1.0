import {tamilLetterInventory,tamilLetterBreakdown,tamilLetterComponents} from "./tamil-letter-analysis";
export type Utility={id:string;title:string;group:string;hint:string;run:(input:string)=>string};
const tools:Utility[]=[];
function add(id:string,title:string,group:string,hint:string,run:Utility["run"]){tools.push({id,title,group,hint,run});}
const graphemes=(s:string)=>Array.from(new Intl.Segmenter("ta",{granularity:"grapheme"}).segment(s),x=>x.segment);
const words=(s:string)=>s.trim().split(/\s+/u).filter(Boolean);
const lines=(s:string)=>s.split(/\r?\n/);
const tamil=(s:string)=>Array.from(s).filter(c=>/[\u0B80-\u0BFF]/u.test(c)).join("");
/** Measure each document separately to preserve word and line boundaries. */
export function textStatistics(texts:readonly string[]){
 const counts={words:0,graphemes:0,tamilLetters:0,lines:0,utf8Bytes:0,readingSeconds:0};
 const encoder=new TextEncoder(),segmenter=new Intl.Segmenter("ta",{granularity:"grapheme"});
 for(const text of texts){
  counts.utf8Bytes+=encoder.encode(text).length;
  counts.words+=words(text).length;
  counts.lines+=text?text.split(/\r\n?|\n/).length:0;
  for(const {segment} of segmenter.segment(text)){
   counts.graphemes++;
   if(/[\u0b80-\u0bff]/u.test(segment)&&/\p{Letter}/u.test(segment))counts.tamilLetters++;
  }
 }
 counts.readingSeconds=Math.ceil(counts.words*60/200);
 return counts;
}
export type TextStatistics=ReturnType<typeof textStatistics>;
export function formatStatistics(m:TextStatistics,lang:"ta"|"en"|"both"){
 const row=(ta:string,en:string,n:number)=>(lang==="ta"?ta:lang==="en"?en:ta+" / "+en)+" · "+n;
 return [row("சொற்கள்","Words",m.words),row("எழுத்துக் குழுக்கள்","Graphemes",m.graphemes),
  row("தமிழ் எழுத்துகள்","Tamil letters",m.tamilLetters),row("வரிகள்","Lines",m.lines),
  row("UTF-8 பைட்டுகள்","UTF-8 bytes",m.utf8Bytes),row("வாசிப்பு நேரம் (வினாடி)","Reading seconds",m.readingSeconds)].join("\n");
}
add("statistics","உரைப் புள்ளிவிவரம் / Text statistics","தமிழ் / உரை","தமிழ் மற்றும் ஆங்கில உரை / Tamil and English text",
 input=>formatStatistics(textStatistics([input]),"both"));
const textOps:[string,string,(s:string)=>string][]=[
["graphemes","எழுத்து எண்ணிக்கை",s=>String(graphemes(s).length)],["words","சொல் எண்ணிக்கை",s=>String(words(s).length)],["lines","வரி எண்ணிக்கை",s=>String(lines(s).length)],["bytes","UTF-8 bytes",s=>String(new TextEncoder().encode(s).length)],["codepoints","Unicode code points",s=>Array.from(s,c=>"U+"+c.codePointAt(0)!.toString(16).toUpperCase()).join(" ")],["tamil-only","தமிழ் எழுத்துகள் மட்டும்",tamil],["tamil-count","தமிழ் Unicode எண்ணிக்கை",s=>String(Array.from(tamil(s)).length)],["nfc","Unicode NFC",s=>s.normalize("NFC")],["nfd","Unicode NFD",s=>s.normalize("NFD")],["trim","இடைவெளி நீக்கு",s=>s.trim()],["spaces","இடைவெளி சீராக்கு",s=>s.replace(/\s+/gu," ").trim()],["reverse","எழுத்து வரிசை மாற்று",s=>graphemes(s).reverse().join("")],["reverse-words","சொல் வரிசை மாற்று",s=>words(s).reverse().join(" ")],["unique-words","தனித்த சொற்கள்",s=>[...new Set(words(s))].join(" ")],["sort-words","சொற்கள் அகரவரிசை",s=>words(s).sort((a,b)=>a.localeCompare(b,"ta")).join("\n")],["sort-lines","வரிகள் அகரவரிசை",s=>lines(s).sort((a,b)=>a.localeCompare(b,"ta")).join("\n")],["unique-lines","நகல் வரிகள் நீக்கு",s=>[...new Set(lines(s))].join("\n")],["number-lines","வரி எண்கள்",s=>lines(s).map((v,i)=>(i+1)+". "+v).join("\n")],["nonempty-lines","வெற்று வரிகள் நீக்கு",s=>lines(s).filter(v=>v.trim()).join("\n")],["upper","Uppercase",s=>s.toUpperCase()],["lower","Lowercase",s=>s.toLowerCase()],["digits-ta","தமிழ் எண்கள்",s=>s.replace(/[0-9]/g,c=>String.fromCharCode(0xBE6+Number(c)))],["digits-en","தமிழ் எண் மாற்றி",s=>s.replace(/[௦-௯]/g,c=>String(c.charCodeAt(0)-0xBE6))],["frequency","சொல் நிகழ்வெண்",s=>{const m=new Map<string,number>();for(const w of words(s))m.set(w,(m.get(w)||0)+1);return [...m].sort((a,b)=>b[1]-a[1]).map(([w,n])=>w+": "+n).join("\n");}],["reading","வாசிப்பு நேரம் (200 சொல்/நிமிடம்)",s=>(words(s).length/200).toFixed(2)+" min"],["url-encode","URL encode",encodeURIComponent],["url-decode","URL decode",decodeURIComponent],["json-format","JSON format",s=>JSON.stringify(JSON.parse(s),null,2)],["json-minify","JSON minify",s=>JSON.stringify(JSON.parse(s))],["base64-encode","Base64 encode",s=>btoa(Array.from(new TextEncoder().encode(s),b=>String.fromCharCode(b)).join(""))],["base64-decode","Base64 decode",s=>new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)))],["html-escape","HTML escape",s=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c))],["paragraphs","பத்தி எண்ணிக்கை",s=>String(s.trim().split(/\n\s*\n/).filter(Boolean).length)]];
for(const [id,title,run] of textOps)add(id,title,"தமிழ் / உரை","உரை / Text",run);
const number=(s:string)=>{if(!s.trim())throw Error("Enter a number");const n=Number(s);if(!Number.isFinite(n))throw Error("Invalid number");return n;};
const fmt=(n:number)=>{if(!Number.isFinite(n))throw Error("Result out of range");return String(Number(n.toPrecision(12)));};
const units:[string,string,number][]=[["mm","மில்லிமீட்டர்",0.001],["cm","சென்டிமீட்டர்",0.01],["m","மீட்டர்",1],["km","கிலோமீட்டர்",1000],["in","அங்குலம்",0.0254],["ft","அடி",0.3048],["yd","யார்டு",0.9144],["mi","மைல்",1609.344]];
for(const [a,an,af] of units)for(const [b,bn,bf] of units)if(a!==b)add(a+"-"+b,an+" → "+bn,"அளவுகள்",an,s=>fmt(number(s)*af/bf)+" "+b);
const area:[string,string,number][]=[["sqft","சதுர அடி",0.09290304],["sqm","சதுர மீட்டர்",1],["cent","சென்ட்",40.468564224],["acre","ஏக்கர்",4046.8564224],["ha","ஹெக்டேர்",10000]];
for(const [a,an,af] of area)for(const [b,bn,bf] of area)if(a!==b)add(a+"-"+b,an+" → "+bn,"நில அளவுகள்",an,s=>fmt(number(s)*af/bf)+" "+bn);
const mass:[string,string,number][]=[["g","கிராம்",1],["kg","கிலோகிராம்",1000],["lb","பவுண்டு",453.59237],["oz","அவுன்ஸ்",28.349523125]];
for(const [a,an,af] of mass)for(const [b,bn,bf] of mass)if(a!==b)add(a+"-"+b,an+" → "+bn,"அளவுகள்",an,s=>fmt(number(s)*af/bf)+" "+bn);
for(const rate of [5,12,18,28])add("gst-"+rate,"GST "+rate+"% (கூட்டல்)","கணக்குகள்","வரி முன் தொகை",s=>{const n=number(s);if(n<0)throw Error("Non-negative amount required");return "GST ₹"+fmt(n*rate/100)+"\nTotal ₹"+fmt(n*(1+rate/100));});
add("c-f","Celsius → Fahrenheit","அளவுகள்","°C",s=>fmt(number(s)*9/5+32)+" °F");
add("f-c","Fahrenheit → Celsius","அளவுகள்","°F",s=>fmt((number(s)-32)*5/9)+" °C");
add("inr-format","இந்திய எண் வடிவம்","கணக்குகள்","தொகை",s=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(number(s)));
add("square","வர்க்கம்","கணக்குகள்","எண்",s=>fmt(number(s)**2));
add("sqrt","வர்க்கமூலம்","கணக்குகள்","எண்",s=>fmt(Math.sqrt(number(s))));
add("districts","தமிழ்நாடு 38 மாவட்டங்கள்","தமிழகம்","தேடல் (விருப்பம்)",s=>["அரியலூர்","செங்கல்பட்டு","சென்னை","கோயம்புத்தூர்","கடலூர்","தர்மபுரி","திண்டுக்கல்","ஈரோடு","கள்ளக்குறிச்சி","காஞ்சிபுரம்","கன்னியாகுமரி","கரூர்","கிருஷ்ணகிரி","மதுரை","மயிலாடுதுறை","நாகப்பட்டினம்","நாமக்கல்","நீலகிரி","பெரம்பலூர்","புதுக்கோட்டை","ராமநாதபுரம்","ராணிப்பேட்டை","சேலம்","சிவகங்கை","தென்காசி","தஞ்சாவூர்","தேனி","தூத்துக்குடி","திருச்சிராப்பள்ளி","திருநெல்வேலி","திருப்பத்தூர்","திருப்பூர்","திருவள்ளூர்","திருவண்ணாமலை","திருவாரூர்","வேலூர்","விழுப்புரம்","விருதுநகர்"].filter(d=>d.includes(s.trim())).join("\n"));
add("uyir","உயிரெழுத்துகள்","தமிழ் / உரை","உள்ளீடு தேவையில்லை",()=> "அ ஆ இ ஈ உ ஊ எ ஏ ஐ ஒ ஓ ஔ");
add("mei","மெய்யெழுத்துகள்","தமிழ் / உரை","உள்ளீடு தேவையில்லை",()=> "க் ங் ச் ஞ் ட் ண் த் ந் ப் ம் ய் ர் ல் வ் ழ் ள் ற் ன்");
add("months","தமிழ் மாதங்கள்","தமிழகம்","உள்ளீடு தேவையில்லை",()=> "சித்திரை வைகாசி ஆனி ஆடி ஆவணி புரட்டாசி ஐப்பசி கார்த்திகை மார்கழி தை மாசி பங்குனி");
const letterHint="தமிழ் உரை / Tamil text";
add("tamil-letter-breakdown","உயிர் மெய் வகைப்பாடு / Tamil letter breakdown","தமிழ் / உரை",letterHint,input=>{
 const t=tamilLetterBreakdown(input);
 return [["உயிர் / Vowels",t.uyir],["மெய் / Pure consonants",t.mei],["உயிர்மெய் / Consonant-vowels",t.uyirmei],["ஆய்தம் / Aytham",t.aytham],["மற்றவை / Other Tamil clusters",t.other]].map(([label,n])=>label+": "+n).join("\n");
});
add("tamil-letter-frequency","தமிழ் எழுத்து நிகழ்வெண் / Tamil letter frequency","தமிழ் / உரை",letterHint,input=>tamilLetterInventory(input).map(r=>r.letter+": "+r.count).join("\n"));
add("tamil-letter-components","உயிர்மெய் பிரிப்பு / Tamil letter components","தமிழ் / உரை",letterHint,input=>tamilLetterComponents(input).map(r=>r.letter+" = "+r.mei+" + "+r.uyir+" ("+r.count+")").join("\n"));
export const UTILITIES=tools;
