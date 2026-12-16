/** Tamil orthographic analysis, not a linguistic syllabifier or grammar checker.
 * Normalize canonical vowel-sign equivalents, preserve unrecognized clusters. */
const vowels=Array.from("அஆஇஈஉஊஎஏஐஒஓஔ");
const consonants=Array.from("கஙசஞடணதநபமயரலவழளறனஜஷஸஹஶ");
const signs=["","ா","ி","ீ","ு","ூ","ெ","ே","ை","ொ","ோ","ௌ"];
export type TamilLetterKind="uyir"|"mei"|"uyirmei"|"aytham"|"other";
export function tamilLetterInventory(input:string){
 const counts=new Map<string,{letter:string;kind:TamilLetterKind;count:number}>();
 const segmenter=new Intl.Segmenter("ta",{granularity:"grapheme"});
 for(const {segment:letter} of segmenter.segment(input.normalize("NFC"))){
  let kind:TamilLetterKind="other";
  if(vowels.includes(letter))kind="uyir";
  else if(letter==="ஃ")kind="aytham";
  else if(consonants.some(c=>letter===c+"்"))kind="mei";
  else if(consonants.some(c=>signs.some(s=>letter===c+s)))kind="uyirmei";
  if(kind==="other"&&!/[\u0B80-\u0BFF]/u.test(letter))continue;
  const row=counts.get(letter);
  if(row)row.count++;else counts.set(letter,{letter,kind,count:1});
 }
 return [...counts.values()].sort((a,b)=>b.count-a.count||a.letter.localeCompare(b.letter,"ta"));
}
export function tamilLetterBreakdown(input:string){
 const totals={uyir:0,mei:0,uyirmei:0,aytham:0,other:0};
 for(const row of tamilLetterInventory(input))totals[row.kind]+=row.count;
 return totals;
}
export function tamilLetterComponents(input:string){
 return tamilLetterInventory(input).filter(r=>r.kind==="uyirmei").map(row=>{
  const base=Array.from(row.letter)[0],index=signs.indexOf(row.letter.slice(base.length));
  return {letter:row.letter,mei:base+"்",uyir:vowels[index],count:row.count};
 });
}
