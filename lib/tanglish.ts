const dictionary:Record<string,string[]>={vanakkam:["வணக்கம்"],nandri:["நன்றி"],epdi:["எப்படி"],eppadi:["எப்படி"],irukinga:["இருக்கீங்க"],ungal:["உங்கள்"],enakku:["எனக்கு"],enna:["என்ன"],tamil:["தமிழ்"],tamizh:["தமிழ்"],amma:["அம்மா"],appa:["அப்பா"],naan:["நான்"],neenga:["நீங்கள்"],saptiya:["சாப்பிட்டீங்களா"],venum:["வேண்டும்"],pannunga:["பண்ணுங்கள்"],sollunga:["சொல்லுங்கள்"],seri:["சரி"],illai:["இல்லை"],aama:["ஆமாம்"],romba:["ரொம்ப"],nalla:["நல்ல"],azhaga:["அழகாக"],thanni:["தண்ணீர்"],sapadu:["சாப்பாடு"],kudunga:["கொடுங்கள்"],eppothu:["எப்போது"],pudhu:["புது"],udavi:["உதவி"],ezhuthu:["எழுது"],kadhai:["கதை"],katturai:["கட்டுரை"],manu:["மனு"],tnpsc:["TNPSC"]};
const vowels:Record<string,string>={aa:"ஆ",ai:"ஐ",au:"ஔ",ee:"ஈ",ii:"ஈ",oo:"ஊ",uu:"ஊ",ei:"ஐ",ou:"ஔ",a:"அ",i:"இ",u:"உ",e:"எ",o:"ஒ"};
const consonants:Record<string,string>={k:"க்",g:"க்",ng:"ங்",c:"ச்",ch:"ச்",s:"ஸ்",j:"ஜ்",ny:"ஞ்",nj:"ஞ்",t:"ட்",d:"ட்",th:"த்",dh:"த்",n:"ந்",nh:"ந்",p:"ப்",b:"ப்",m:"ம்",y:"ய்",r:"ர்",rr:"ற்",l:"ல்",ll:"ள்",v:"வ்",w:"வ்",zh:"ழ்",z:"ழ்",h:"ஹ்",sh:"ஷ்",sha:"ஷ்",kh:"க்",gh:"க்",ph:"ப்",bh:"ப்"};
const vowelSigns:Record<string,string>={அ:"",ஆ:"ா",இ:"ி",ஈ:"ீ",உ:"ு",ஊ:"ூ",எ:"ெ",ஏ:"ே",ஐ:"ை",ஒ:"ொ",ஓ:"ோ",ஔ:"ௌ"};
const tokenOrder=Object.keys(vowels).concat(Object.keys(consonants)).sort((a,b)=>b.length-a.length);
function phoneticConversion(input:string){
 const source=input.toLowerCase();let out="",i=0;
 while(i<source.length){
  const token=tokenOrder.find(value=>source.startsWith(value,i));
  if(!token){out+=source[i++];continue;}
  const vowel=vowels[token],consonant=consonants[token];
  if(vowel){
   if(out.endsWith("்")){out=out.slice(0,-1)+(vowelSigns[vowel]??vowel);}else out+=vowel;
  }else out+=consonant;
  i+=token.length;
 }
 return out;
}
export function phoneticCandidates(input:string){
 const word=input.trim().toLowerCase();if(!word)return [];
 const candidates=[...(dictionary[word]??[]),phoneticConversion(word)];
 return [...new Set(candidates.filter(Boolean))].slice(0,5);
}
export function tanglishSuggestions(input:string){const m=input.match(/([a-zA-Z]+)$/);return m?dictionary[m[1].toLowerCase()]||[]:[];}
export function applyTanglishSuggestion(input:string,suggestion:string){return input.replace(/[a-zA-Z]+$/,"")+suggestion+" ";}
export const TANGLISH_NOTICE="ஒலிப்பியல் தமிழ் தட்டச்சு உலாவியிலேயே இயங்கும்; சொல் பரிந்துரைகள் முழுமையான அகராதி அல்ல.";
