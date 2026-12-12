export function parseCsv(text:string,delimiter:string):string[][]{
 const rows:string[][]=[];let row:string[]=[],cell="",quoted=false,closed=false;
 const field=()=>{row.push(cell);cell="";closed=false;if(row.length>100)throw new Error("CSV: அதிகபட்சம் 100 columns.");};
 const record=()=>{field();rows.push(row);row=[];if(rows.length>2000)throw new Error("CSV: அதிகபட்சம் 2000 rows.");};
 for(let i=0;i<text.length;i++){const c=text[i];
 if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=c;continue;}
 if(c===delimiter){field();continue;}
 if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;record();continue;}
 if(closed)throw new Error("Invalid CSV quote");
 if(c==='"'){if(cell)throw new Error("Invalid CSV quote");quoted=true;}else cell+=c;
 }
 if(quoted)throw new Error("Unclosed CSV quote");
 if(cell||row.length||closed)record();
 return rows;
}
export function inspectCsv(text:string){
 const candidates=[",",";","\t"].flatMap(delimiter=>{try{const rows=parseCsv(text,delimiter);const width=rows[0]?.length||0;const matching=rows.filter(r=>r.length===width).length;return [{delimiter,rows,width,score:width>1?matching/Math.max(1,rows.length):0}];}catch{return [];}});
 candidates.sort((a,b)=>b.score-a.score||b.width-a.width);
 const best=candidates[0];if(!best||!best.rows.length)throw new Error("CSV வடிவம் செல்லுபடியாகவில்லை.");
 return {delimiter:best.delimiter,rows:best.rows.length,columns:best.width,irregular:best.rows.filter(r=>r.length!==best.width).length,preview:best.rows.slice(0,5)};
}
