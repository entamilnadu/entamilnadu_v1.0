import {z} from "zod";
const text=z.string().trim().min(1).max(250);
const gstin=z.string().trim().toUpperCase().regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/);
export const invoiceParticularsSchema=z.object({
 number:z.string().trim().regex(/^[A-Za-z0-9/-]{1,16}$/),
 sellerName:text,sellerAddress:text,sellerGstin:gstin,
 buyerName:text,buyerAddress:text,buyerGstin:gstin.optional(),
 placeOfSupply:z.string().regex(/^\d{2}$/),
 reverseCharge:z.boolean(),
 lines:z.array(z.object({description:text,hsn:z.string().regex(/^\d{4,8}$/),unit:text}).strict()).min(1).max(100)
}).strict();
export type InvoiceParticulars=z.infer<typeof invoiceParticularsSchema>;
export function validateInvoiceParticulars(value:unknown,lineCount:number,interState:boolean){
 const p=invoiceParticularsSchema.parse(value);
 if(p.lines.length!==lineCount)throw Error("Missing line particulars");
 if((p.sellerGstin.slice(0,2)!==p.placeOfSupply)!==interState)throw Error("Tax mode does not match place of supply");
 return p;
}
