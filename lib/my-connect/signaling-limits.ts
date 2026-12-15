export const MAX_PENDING_PEER_SIGNALS_PER_RECIPIENT=50;

/** Fail closed on invalid counts; the API uses this for a best-effort inbox admission ceiling. */
export function isPeerInboxAtCapacity(pendingCount:number):boolean{
 return !Number.isSafeInteger(pendingCount)||pendingCount<0||pendingCount>=MAX_PENDING_PEER_SIGNALS_PER_RECIPIENT;
}

export function isPeerInboxCapacityError(error:unknown):boolean{if(!error||typeof error!=="object")return false;const v=error as Record<string,unknown>;return v.code==="P0001"&&typeof v.message==="string"&&v.message.includes("recipient inbox capacity reached");}
