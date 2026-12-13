export type GstLine={quantity:number;unitPrice:number;rateBasisPoints:number};
export function calculateGst(lines:GstLine[],interState:boolean){
 if(!lines.length||lines.length>100)throw Error("Invalid invoice lines");
 const items=lines.map(l=>{
 if(!Number.isSafeInteger(l.quantity)||l.quantity<=0||!Number.isSafeInteger(l.unitPrice)||l.unitPrice<0||!Number.isSafeInteger(l.rateBasisPoints)||l.rateBasisPoints<0||l.rateBasisPoints>10000)throw Error("Invalid GST line");
 const taxable=l.quantity*l.unitPrice;if(!Number.isSafeInteger(taxable))throw Error("Amount too large");
 const rounded=(denominator:bigint)=>Number((BigInt(taxable)*BigInt(l.rateBasisPoints)+denominator/2n)/denominator);
 const cgst=interState?0:rounded(20000n),sgst=cgst,igst=interState?rounded(10000n):0,total=taxable+cgst+sgst+igst;
 if(!Number.isSafeInteger(total))throw Error("Amount too large");
 return {...l,taxable,cgst,sgst,igst,total};
 });
 const totals=items.reduce((a,l)=>({taxable:a.taxable+l.taxable,cgst:a.cgst+l.cgst,sgst:a.sgst+l.sgst,igst:a.igst+l.igst,total:a.total+l.total}),{taxable:0,cgst:0,sgst:0,igst:0,total:0});
 if(!Object.values(totals).every(Number.isSafeInteger))throw Error("Invoice too large");
 return {items,...totals};
}
