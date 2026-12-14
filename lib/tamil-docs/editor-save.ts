import type {TamilDocument} from "./storage";
/** Preserve edits made while an asynchronous IndexedDB save was in flight.
 * Propagate the persisted revision so the next edit uses the correct CAS token.
 */
export function reconcileDocumentSave(current:TamilDocument|null,saved:TamilDocument,savedId:string,saveVersion:number,currentVersion:number):{document:TamilDocument|null;dirty:boolean}{
 if(current?.id!==savedId)return {document:current,dirty:current!==null};
 if(saveVersion===currentVersion)return {document:saved,dirty:false};
 return {document:{...current,revision:saved.revision,updated:saved.updated},dirty:true};
}
