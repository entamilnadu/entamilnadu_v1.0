// Only non-sensitive launcher preferences; never store credentials or app data here.
export function normalizePins(value:unknown):string[]{
 if(!Array.isArray(value))return [];
 return [...new Set(value.filter((v):v is string=>typeof v==="string"&&/^[a-z0-9:-]{1,100}$/.test(v)))].slice(0,24);
}
export function togglePin(pins:string[],id:string):string[]{
 return pins.includes(id)?pins.filter(p=>p!==id):normalizePins([...pins,id]);
}

export function pinStorageKey(accountId:string|null):string{
 return 'desktop-pins-v2:'+ (accountId===null?'guest':'account:'+encodeURIComponent(accountId));
}
