export type WindowFocusTarget = {type:"window";id:string}|{type:"launcher"};

/** Resolve focus only when the active window changes, avoiding focus theft inside an app. */
export function resolveWindowFocusTarget(active:string|undefined,previous:string|undefined):WindowFocusTarget|null{
 if(active===previous)return null;
 return active?{type:"window",id:active}:{type:"launcher"};
}
