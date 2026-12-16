/** Tamil orthographic analysis, not a linguistic syllabifier or grammar checker.
 * Normalize canonical vowel-sign equivalents, preserve unrecognized clusters. */
const vowels=Array.from("அஆஇஈஉஊஎஏஐஒஓஔ");
const consonants=Array.from("கஙசஞடணதநபமயரலவழளறனஜஷஸஹஶ");
const signs=["","ா","ி","ீ","ு","ூ","ெ","ே","ை","ொ","ோ","ௌ"];
export type TamilLetterKind="uyir"|"mei"|"uyirmei"|"aytham"|"other";
const kinds=new Map<string,TamilLetterKind>([["ஃ","aytham"]]);
for(const vowel of vowels)kinds.set(vowel,"uyir");
for(const consonant of consonants){
 kinds.set(consonant+"்","mei");
 for(const sign of signs)kinds.set(consonant+sign,"uyirmei");
}
function visitLetters(input:string,visit:(letter:string,kind:TamilLetterKind)=>void){
 const segmenter=new Intl.Segmenter("ta",{granularity:"grapheme"});
 for(const {segment:letter} of segmenter.segment(input.normalize("NFC"))){
  const kind=kinds.get(letter);
  if(kind)visit(letter,kind);
  else if(/[\u0B80-\u0BFF]/u.test(letter))visit(letter,"other");
 }
}
export function tamilLetterInventory(input:string){
 const counts=new Map<string,{letter:string;kind:TamilLetterKind;count:number}>();
 visitLetters(input,(letter,kind)=>{
  const row=counts.get(letter);
  if(row)row.count++;else counts.set(letter,{letter,kind,count:1});
 });
 return [...counts.values()].sort((a,b)=>b.count-a.count||a.letter.localeCompare(b.letter,"ta"));
}
export function tamilLetterBreakdown(input:string){
 return tamilSelectionTotals([input]);
}
// Keep document boundaries. Combining marks in a second file cannot modify the first.
export function tamilSelectionTotals(texts:readonly string[]){
 const totals={uyir:0,mei:0,uyirmei:0,aytham:0,other:0};
 for(const text of texts)visitLetters(text,(_,kind)=>{totals[kind]++;});
 return totals;
}
export function tamilLetterComponents(input:string){
 return inventoryComponents(tamilLetterInventory(input));
}
export function inventoryComponents(rows:ReturnType<typeof tamilLetterInventory>){
 return rows.filter(r=>r.kind==="uyirmei").map(row=>{
  const base=Array.from(row.letter)[0],index=signs.indexOf(row.letter.slice(base.length));
  return {letter:row.letter,mei:base+"்",uyir:vowels[index],count:row.count};
 });
}

export function formatTamilTotals(totals:ReturnType<typeof tamilSelectionTotals>,language:"ta"|"en"){
 const labels=language==="ta"?["உயிர்","மெய்","உயிர்மெய்","ஆய்தம்","மற்ற தமிழ் குறிக்கூட்டங்கள்"]:
  ["Vowels","Pure consonants","Consonant-vowels","Aytham","Other Tamil clusters"];
 return ([totals.uyir,totals.mei,totals.uyirmei,totals.aytham,totals.other])
  .map((n,i)=>labels[i]+" · "+n).join("\n");
}
