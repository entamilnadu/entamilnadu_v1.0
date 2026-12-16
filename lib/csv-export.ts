const spreadsheetFormula=/^[\s\u0000-\u001f\u007f-\u009f\ufeff]*[=+\-@]/u;

/** Preserve CSV content while ensuring spreadsheet apps treat formula-like cells as text. */
export function sanitizeSpreadsheetCell(value:string){
 return spreadsheetFormula.test(value)?"'"+value:value;
}

/** Serialize a rectangular CSV table with explicit quoting and formula neutralization. */
export function serializeSpreadsheetCsv(rows:readonly (readonly string[])[]):string{
 return rows.map(row=>row.map(value=>{
  const safe=sanitizeSpreadsheetCell(value);
  return '"'+safe.replace(/"/g,'""')+'"';
 }).join(",")).join("\r\n");
}
