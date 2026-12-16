import type {CashClosure} from "./business";
import type {CashVarianceFollowUp} from "./cash-variance-follow-up";

const dayMs=86400000;
function businessDay(date:string){
 const time=Date.parse(date);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==date)
  throw Error("Invalid business date");
 return time;
}

/** Use the latest appended close per date. Clock timestamps can move backwards. */
export function reviewCashVariance(history:readonly CashClosure[],from:string,to:string){
 const first=businessDay(from),last=businessDay(to);
 if(first>last)throw Error("Start date is after end date");
 const latest=new Map<string,{close:CashClosure;closeCount:number}>();
 for(const close of history){
  if(close.date<from||close.date>to)continue;
  latest.set(close.date,{close,closeCount:(latest.get(close.date)?.closeCount??0)+1});
 }
 const rows=[...latest.values()].sort((a,b)=>b.close.date.localeCompare(a.close.date));
 let shortagePaise=0n,overagePaise=0n,shortageDays=0,overageDays=0;
 for(const {close} of rows){
  const delta=BigInt(close.variancePaise);
  if(delta<0n){shortagePaise-=delta;shortageDays++;}
  if(delta>0n){overagePaise+=delta;overageDays++;}
 }
 return {
  rows,shortagePaise,overagePaise,netPaise:overagePaise-shortagePaise,shortageDays,overageDays,
  balancedDays:rows.length-shortageDays-overageDays,
  missingDays:(last-first)/dayMs+1-rows.length
 };
}

export type CashVarianceReportRow=ReturnType<typeof reviewCashVariance>["rows"][number]&{
 followUpStatus:"balanced"|"unreviewed"|"investigate"|"reviewed";
};

/** Attach only the latest status for each selected immutable close; private note text stays out of reports. */
export function cashVarianceReportRows(rows:ReturnType<typeof reviewCashVariance>["rows"],followUps:readonly CashVarianceFollowUp[]=[]):CashVarianceReportRow[]{
 const latest=new Map<string,CashVarianceFollowUp>();
 for(const row of followUps){
  const previous=latest.get(row.closeId);
  if(!previous||row.createdAt>=previous.createdAt)latest.set(row.closeId,row);
 }
 return rows.map(row=>({
  ...row,
  followUpStatus:row.close.variancePaise===0?"balanced":latest.get(row.close.id)?.status??"unreviewed"
 }));
}

export function firstVarianceDate(today:string){
 return new Date(businessDay(today)-6*dayMs).toISOString().slice(0,10);
}

/** Include only ISO dates and numeric amounts from validated private close records. */
export function cashVarianceCsv(rows:ReturnType<typeof reviewCashVariance>["rows"],followUps:readonly CashVarianceFollowUp[]=[]){
 const reportRows=cashVarianceReportRows(rows,followUps);
 return [
  "business_date,expected_paise,counted_paise,variance_paise,saved_closes,follow_up_status",
  ...reportRows.map(({close,closeCount,followUpStatus})=>[close.date,close.expectedPaise,close.countedPaise,close.variancePaise,closeCount,followUpStatus].join(","))
 ].join("\r\n")+"\r\n";
}

const rupees=new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"});
export function formatCashVariance(paise:bigint){
 const magnitude=paise<0n?-paise:paise;
 const whole=magnitude/100n;
 const signed=paise<0n?(whole===0n?-0:-whole):whole;
 const fraction=String(magnitude%100n).padStart(2,"0");
 return rupees.formatToParts(signed).map(part=>part.type==="fraction"?fraction:part.value).join("");
}
