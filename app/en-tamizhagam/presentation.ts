export function sourceDomain(url:string){return new URL(url).hostname.toLowerCase().replace(/^www\./,"");}
export function isTamizhagamFeedStale(updatedAt:string|null,now=Date.now()){return !!updatedAt&&now-Date.parse(updatedAt)>36*60*60*1000;}
