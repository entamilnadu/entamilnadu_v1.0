export type TamilKeyboardMode="phonetic"|"tamil99"|"inscript";
export type TamilKeyboardKey={label:string;key:string;value:string};
const row=(labels:string[],keys:string[])=>labels.map((label,i)=>({label,key:keys[i],value:label}));
const mapped=(items:[string,string][])=>items.map(([value,key])=>({label:value,key,value}));
const latinRows=["qwertyuiop","asdfghjkl","zxcvbnm"];
const physicalRows=["qwertyuiop","asdfghjkl","zxcvbnm"];
const tamil99Normal=[
 mapped([["ஆ","q"],["ஈ","w"],["ஊ","e"],["ஏ","r"],["ஐ","t"],["ள","y"],["ற","u"],["ன","i"],["ட","o"],["ண","p"]]),
 mapped([["அ","a"],["இ","s"],["உ","d"],["எ","f"],["ஒ","g"],["க","h"],["ப","j"],["ம","k"],["த","l"]]),
 mapped([["ஓ","z"],["ஔ","x"],["வ","c"],["ங","v"],["ல","b"],["ர","n"],["ய","m"]]),
];
const tamil99Shift=[
 mapped([["ா","q"],["ீ","w"],["ூ","e"],["ே","r"],["ை","t"],["ழ","y"],["ஶ","u"],["ஸ","i"],["ஷ","o"],["ஹ","p"]]),
 mapped([["்","a"],["ி","s"],["ு","d"],["ெ","f"],["ொ","g"],["ஜ","h"],["ஃ","j"],["ஞ","k"],["ந","l"]]),
 mapped([["ோ","z"],["ௌ","x"],["க்ஷ","c"],["ஸ்ரீ","v"],["௹","b"],["௺","n"],[",","m"]]),
];
const inscriptNormal=[
 mapped([["ௌ","q"],["ை","w"],["ா","e"],["ீ","r"],["ூ","t"],["ப","y"],["ஹ","u"],["க","i"],["த","o"],["ஜ","p"]]),
 mapped([["ோ","a"],["ே","s"],["்","d"],["ி","f"],["ு","g"],["ல","h"],["ர","j"],["க","k"],["ம","l"]]),
 mapped([["ஃ","z"],["ந","x"],["வ","c"],["ப","v"],["ச","b"],["ன","n"],["ய","m"]]),
];
const inscriptShift=[
 mapped([["ஔ","q"],["ஐ","w"],["ஆ","e"],["ஈ","r"],["ஊ","t"],["ப","y"],["ட","u"],["க","i"],["த","o"],["ஷ","p"]]),
 mapped([["ஓ","a"],["ஏ","s"],["அ","d"],["இ","f"],["உ","g"],["ள","h"],["ற","j"],["ங","k"],["ண","l"]]),
 mapped([["ழ","z"],["ஞ","x"],["ஸ","c"],["க்ஷ","v"],["ஸ்ரீ","b"],["௹","n"],["௺","m"]]),
];
export function tamilKeyboardRows(mode:TamilKeyboardMode,shift=false):TamilKeyboardKey[][]{
 if(mode==="tamil99")return shift?tamil99Shift:tamil99Normal;
 if(mode==="inscript")return shift?inscriptShift:inscriptNormal;
 return latinRows.map(chars=>row([...chars.toUpperCase()],physicalRows[latinRows.indexOf(chars)].split("")));
}
export const TAMIL_VOWEL_SIGNS=[
 {label:"க்",sign:"்"},{label:"க",sign:""},{label:"கா",sign:"ா"},{label:"கி",sign:"ி"},{label:"கீ",sign:"ீ"},
 {label:"கு",sign:"ு"},{label:"கூ",sign:"ூ"},{label:"கெ",sign:"ெ"},{label:"கே",sign:"ே"},
 {label:"கை",sign:"ை"},{label:"கொ",sign:"ொ"},{label:"கோ",sign:"ோ"},{label:"கௌ",sign:"ௌ"},
];
export const TAMIL_GRANTHA_KEYS=["ஜ","ஷ","ஸ","ஹ","க்ஷ","ஸ்ரீ","ஶ","ஃ","௹","௺"];

export function physicalTamilKey(mode:TamilKeyboardMode,key:string,shift=false):string|null{
 if(mode==="phonetic")return null;
 const rows=mode==="tamil99"?(shift?tamil99Shift:tamil99Normal):(shift?inscriptShift:inscriptNormal);
 return rows.flat().find(item=>item.key===key.toLowerCase())?.value??null;
}
