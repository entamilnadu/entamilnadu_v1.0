const USER_ID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Local chat history is persistent only for a verified Supabase account. Guests get no shared browser key. */
export function localChatThreadStorageKey(userId:string|null):string|null{
 if(typeof userId!=="string"||!USER_ID.test(userId))return null;
 return "entamilnadu-threads:account:"+userId.toLowerCase();
}

/** Prevent a response started under one account epoch from updating another account's UI. */
export function isCurrentChatAccountEpoch(requestEpoch:number,currentEpoch:number):boolean{
 return Number.isSafeInteger(requestEpoch)&&Number.isSafeInteger(currentEpoch)&&requestEpoch===currentEpoch;
}

/** A tab-scoped guest token preserves guest history for reloads without a browser-wide shared guest account. */
export function guestChatThreadStorageKey(sessionId:string|null):string|null{
 if(typeof sessionId!=="string"||!USER_ID.test(sessionId))return null;
 return "entamilnadu-threads:guest:"+sessionId.toLowerCase();
}
