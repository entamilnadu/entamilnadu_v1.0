type PublicStorefrontProfile={slug:string;display_name:string;description:string|null;city:string|null;public_contact:string|null};
type PublicStorefrontItem={id:string;name:string;description:string|null;item_type:"product"|"service";price_paise:number;currency_code:"INR"};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const text=(value:unknown,max:number)=>typeof value==="string"&&value.length<=max;

/** Explicitly projects public profile fields; never serialize the organization row. */
export function projectPublicStorefrontProfile(value:unknown):PublicStorefrontProfile|null{
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const row=value as Record<string,unknown>;
 if(typeof row.slug!=="string"||! /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug)||row.slug.length>48||typeof row.display_name!=="string"||!text(row.display_name,160)||row.display_name.length<2)return null;
 if(row.description!==null&&!text(row.description,2000)||row.city!==null&&!text(row.city,120)||row.public_contact!==null&&!text(row.public_contact,200))return null;
 return {slug:row.slug,display_name:row.display_name,description:row.description as string|null,city:row.city as string|null,public_contact:row.public_contact as string|null};
}

/** Public catalog fields are an allowlist; private tenant, stock and cost data is discarded. */
export function projectPublicStorefrontItems(value:unknown):PublicStorefrontItem[]{
 if(!Array.isArray(value))return [];
 return value.flatMap((raw):PublicStorefrontItem[]=>{
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return [];
  const row=raw as Record<string,unknown>;
  if(typeof row.id!=="string"||!uuid.test(row.id)||typeof row.name!=="string"||!text(row.name,160)||row.name.length<1||row.description!==null&&!text(row.description,2000)||row.item_type!=="product"&&row.item_type!=="service"||!Number.isSafeInteger(row.price_paise)||Number(row.price_paise)<0||Number(row.price_paise)>90000000000000||row.currency_code!=="INR")return [];
  return [{id:row.id,name:row.name,description:row.description as string|null,item_type:row.item_type,price_paise:Number(row.price_paise),currency_code:"INR"}];
 });
}
