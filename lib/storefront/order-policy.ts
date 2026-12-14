export const ORDER_STATUS_TRANSITIONS:Record<string,readonly string[]>={received:["accepted","rejected","cancelled"],accepted:["fulfilled","cancelled"],rejected:[],fulfilled:[],cancelled:[]};
export function canTransitionOrderStatus(current:string,next:string):boolean{return ORDER_STATUS_TRANSITIONS[current]?.includes(next)??false;}
export function isStorefrontSlug(value:string):boolean{return value.length>=3&&value.length<=48&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);}
export function isValidStorefrontQuantity(value:unknown):value is number{return typeof value==="number"&&Number.isSafeInteger(value)&&value>=1&&value<=99;}
