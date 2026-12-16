"use client";
import {useEffect,useRef,useState} from "react";
import OurShopLedger from "./OurShopLedger";
import OurShopPOS from "./OurShopPOS";
import OurShopStorefront from "./OurShopStorefront";
import {appendEntry,type Business} from "../lib/our-shop/business";
import {z} from "zod";
import {invoiceParticularsSchema} from "../lib/our-shop/invoice-particulars";
import {creditNoteDraftSchema,validateCreditNoteDrafts} from "../lib/our-shop/credit-notes";
import {saveAccountVarianceFollowUp} from "../lib/our-shop/account-variance-follow-up";
import {cashVarianceFollowUpSchema,MAX_VARIANCE_FOLLOW_UPS,validateVarianceFollowUps,type CashVarianceFollowUp} from "../lib/our-shop/cash-variance-follow-up";
import {CASH_DENOMINATIONS} from "../lib/our-shop/cash-denominations";
import {saveAccountCashClosure} from "../lib/our-shop/account-cash-close";
import {validateCashClosures,type CashReconciliation} from "../lib/our-shop/cash-reconciliation";
import {createShopKeys,unlockShop,changeShopPassword} from "../lib/our-shop/crypto";
import * as legacyStorage from "../lib/our-shop/storage";
import type {StoredShop} from "../lib/our-shop/storage";
import {accountShopStorage} from "../lib/our-shop/account-storage";
import {exportShopBackup,inspectShopBackup} from "../lib/our-shop/backup";
import {validateStorefrontInventoryMappings} from "../lib/our-shop/storefront-inventory";
import {validateInventoryCounts} from "../lib/our-shop/inventory-reconciliation";
import {inventoryCountFollowUpSchema,MAX_INVENTORY_COUNT_FOLLOW_UPS,validateInventoryCountFollowUps} from "../lib/our-shop/inventory-count-follow-up";
type Shop=Business;
const id=z.string().min(1).max(160),nameSchema=z.string().trim().min(1).max(120),money=z.number().int().nonnegative().safe();
const tenderMovement=z.object({inPaise:money,outPaise:money}).strict();
const inventoryCount=z.object({id:z.string().uuid(),date:z.string(),createdAt:z.string(),lines:z.array(z.object({productId:id,productName:nameSchema,expectedQuantity:money,countedQuantity:money,varianceQuantity:z.number().int().safe()}).strict()).min(1).max(200)}).strict();
const schema=z.object({name:nameSchema,products:z.array(z.object({id,name:nameSchema,price:money,cost:money}).strict()),customers:z.array(z.object({id,name:nameSchema,kind:z.enum(["customer","supplier"])}).strict()),transactions:z.array(z.object({id,date:z.string(),kind:z.enum(["sale","purchase","expense","receipt","payment","return"]),amount:money,paid:money,method:z.enum(["cash","upi","bank"]),partyId:id.optional(),productId:id.optional(),quantity:z.number().int().positive().safe().optional(),returnOf:id.optional(),note:z.string().max(300).optional(),invoice:invoiceParticularsSchema.optional(),invoiceLineIndex:z.number().int().nonnegative().optional(),gst:z.object({taxable:money,rateBasisPoints:money,interState:z.boolean(),cgst:money,sgst:money,igst:money}).strict().optional()}).strict()),creditNoteDrafts:z.array(creditNoteDraftSchema).max(100).optional(),cashClosures:z.array(z.object({id,date:z.string(),createdAt:z.string(),openingPaise:money,cashMovementPaise:z.number().int().safe(),expectedPaise:z.number().int().safe(),countedPaise:money,cashCount:z.array(z.object({denominationPaise:money,quantity:money}).strict()).max(CASH_DENOMINATIONS.length).optional(),variancePaise:z.number().int().safe(),cashTransactionCount:z.number().int().nonnegative().safe(),ledgerTransactionCount:z.number().int().nonnegative().safe(),tenders:z.object({cash:tenderMovement,upi:tenderMovement,bank:tenderMovement}).strict().optional()}).strict()).max(500).optional(),cashVarianceFollowUps:z.array(cashVarianceFollowUpSchema).max(MAX_VARIANCE_FOLLOW_UPS).optional(),storefrontMappings:z.array(z.object({storefrontItemId:z.string().uuid(),productId:id}).strict()).max(200).optional(),inventoryCounts:z.array(inventoryCount).max(500).optional(),inventoryCountFollowUps:z.array(inventoryCountFollowUpSchema).max(MAX_INVENTORY_COUNT_FOLLOW_UPS).optional()}).strict();
function validate(v:unknown):Shop{const s=schema.parse(v);for(const list of [s.products,s.customers,s.transactions])if(new Set(list.map(x=>x.id)).size!==list.length)throw Error("Duplicate ID");validateStorefrontInventoryMappings(s.storefrontMappings);let checked:Business={...s,transactions:[]};for(const e of s.transactions)checked=appendEntry(checked,e);return validateInventoryCountFollowUps(validateInventoryCounts(validateVarianceFollowUps(validateCashClosures(validateCreditNoteDrafts(checked)))));}
type ShopProps={language?:"ta"|"en";accountId?:string;mode?:"ledger"|"pos";storefrontEnabled?:boolean;onPendingChanges?:(pending:boolean)=>void};
export default function OurShop(props:ShopProps){
 return <ShopSession key={props.accountId===undefined?"legacy":"account:"+props.accountId} {...props}/>;
}
function ShopSession({language="ta",accountId,mode="ledger",storefrontEnabled=false,onPendingChanges}:ShopProps){
 const [storage]=useState(()=>accountId===undefined?legacyStorage:accountShopStorage(accountId));
 const scoped=accountId!==undefined;
 const {readShop,createShop,loadShop,saveShop,restoreShop,replaceEnvelope,requestShopPersistence}=storage;

 const t=(ta:string,en:string)=>language==="ta"?ta:en;
 const [stored,setStored]=useState<StoredShop|null>(null),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[name,setName]=useState(""),[password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[recovery,setRecovery]=useState(""),[shop,setShop]=useState<Shop|null>(null);
 const [backupFile,setBackupFile]=useState<File|null>(null),[secret,setSecret]=useState(""),[newPassword,setNewPassword]=useState(""),[newConfirm,setNewConfirm]=useState("");
 const key=useRef<CryptoKey|null>(null),generation=useRef(0),running=useRef(false);
 useEffect(()=>{let live=true;readShop().then(s=>{if(live){setStored(s);setReady(true);}}).catch(()=>{if(live){setError("storage");setReady(false);}});return()=>{live=false;generation.current++;key.current=null;};},[]);
 function lock(){generation.current++;key.current=null;setShop(null);setPassword("");setConfirm("");setRecovery("");setName("");setError("");setSecret("");setNewPassword("");setNewConfirm("");setBackupFile(null);setBusy(false);}
 // Account Shop must not keep decrypted business data in a backgrounded or dismissed tab.
 useEffect(()=>{if(!scoped)return;const visibility=()=>{if(document.visibilityState!=="visible")lock();};
  document.addEventListener("visibilitychange",visibility);
  window.addEventListener("pagehide",lock);
  visibility();
  return()=>{document.removeEventListener("visibilitychange",visibility);window.removeEventListener("pagehide",lock);};
 },[scoped]);
 useEffect(()=>{if(!shop||recovery)return;let timer:ReturnType<typeof setTimeout>;const reset=()=>{clearTimeout(timer);timer=setTimeout(lock,300000);};const events=["pointerdown","keydown","touchstart"];events.forEach(e=>window.addEventListener(e,reset));reset();return()=>{clearTimeout(timer);events.forEach(e=>window.removeEventListener(e,reset));};},[shop,recovery]);
 async function submit(e:React.FormEvent){e.preventDefault();if(running.current||!ready)return;running.current=true;setBusy(true);setError("");const g=generation.current;try{
 const latest=await readShop();if(latest){const k=await unlockShop(latest.envelope,password);const value=validate(await loadShop(latest,k));if(g!==generation.current)return;setStored(latest);key.current=k;setShop(value);}
 else{if(!name.trim()||password.length<12||password!==confirm){setError("input");return;}const keys=await createShopKeys(password);const value:Shop={name:name.trim(),transactions:[],products:[],customers:[]};if(g!==generation.current)return;const snapshot=await (scoped?accountShopStorage(accountId!).createShop(keys.envelope,keys.key,value,()=>g===generation.current):createShop(keys.envelope,keys.key,value));if(g!==generation.current)return;setStored(snapshot);key.current=keys.key;setShop(value);setRecovery(keys.recoveryKey);void requestShopPersistence();}
 }catch{if(g===generation.current)setError("failed");}finally{running.current=false;if(g===generation.current){setBusy(false);setPassword("");setConfirm("");}}}
 async function save(value:Business){if(!stored||!key.current||running.current)throw new Error("Shop locked or busy");running.current=true;const g=generation.current;try{const next=await (scoped?accountShopStorage(accountId!).saveShop(stored,key.current,value,()=>g===generation.current):saveShop(stored,key.current,value));if(g!==generation.current)throw Error("Shop session locked");setStored(next);setShop(value);}finally{running.current=false;}}
 async function saveCashClose(review:CashReconciliation,id:string,createdAt:string){
  const currentKey=key.current;
  if(!accountId||!stored||!currentKey||running.current)throw Error("Shop locked or busy");
  running.current=true;
  const g=generation.current;
  const active=()=>g===generation.current&&key.current===currentKey;
  try{
   const {snapshot,business,...result}=await saveAccountCashClosure({
    storage:accountShopStorage(accountId),key:currentKey,review,active,validate,id,createdAt
   });
   if(!active())throw Error("Shop session locked");
   setStored(snapshot);setShop(business);
   return result;
  }finally{running.current=false;}
 }
 async function saveVarianceFollowUp(input:CashVarianceFollowUp){
  const currentKey=key.current;
  if(!accountId||!stored||!currentKey||running.current)throw Error("Shop locked or busy");
  running.current=true;
  const g=generation.current;
  const active=()=>g===generation.current&&key.current===currentKey;
  try{
   const {snapshot,business}=await saveAccountVarianceFollowUp({
    storage:accountShopStorage(accountId),key:currentKey,input,active,validate
   });
   if(!active())throw Error("Shop session locked");
   setStored(snapshot);setShop(business);
  }finally{running.current=false;}
 }
 async function maintenance(action:"restore"|"change"|"recover"){if(running.current)return;running.current=true;setBusy(true);setError("");const g=generation.current;try{
 if(action==="restore"){if(!backupFile||stored)throw Error();const b=await (scoped?accountShopStorage(accountId!).inspectBackup(backupFile,secret):inspectShopBackup(backupFile,secret));validate(b.value);if(g!==generation.current)return;const next=await (scoped?accountShopStorage(accountId!).restoreShop(b.snapshot,b.key,null,validate,()=>g===generation.current):restoreShop(b.snapshot,b.key,null,validate));if(g===generation.current){setStored(next);lock();}}
 else{if(!stored||newPassword!==newConfirm)throw Error();const envelope=await changeShopPassword(stored.envelope,secret,newPassword,action==="recover");const k=await unlockShop(envelope,newPassword);if(g!==generation.current)return;const next=await (scoped?accountShopStorage(accountId!).replaceEnvelope(stored,envelope,k,()=>g===generation.current):replaceEnvelope(stored,envelope,k));if(g===generation.current){setStored(next);lock();}}
 }catch{if(g===generation.current)setError("failed");}finally{running.current=false;if(g===generation.current){setBusy(false);setSecret("");setNewPassword("");setNewConfirm("");}}}
 function download(){if(!stored)return;try{const url=URL.createObjectURL((scoped?accountShopStorage(accountId!).exportBackup(stored):exportShopBackup(stored)));const a=document.createElement("a");a.href=url;a.download="our-shop-encrypted.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{setError("failed");}}
 const field="w-full rounded-lg border bg-transparent p-3";
 return <section className="space-y-4 p-4"><h2 className="text-xl font-semibold">{t("நம்ம கடை","Our Shop")}</h2>
 {error&&<p role="alert">{error==="input"?t("பெயர், குறைந்தது 12 எழுத்துகள் கொண்ட பொருந்தும் கடவுச்சொற்கள் தேவை.","Enter a name and matching passwords of at least 12 characters."):t("திறக்க அல்லது சேமிக்க முடியவில்லை. மீண்டும் முயலவும்.","Unable to open or save. Please retry.")}</p>}
 {!ready?<p>{error==="storage"?t("சேமிப்பகத்தைத் திறக்க முடியவில்லை. பக்கத்தை மீண்டும் ஏற்றவும்.","Storage unavailable. Reload the page to retry."):t("சேமிப்பகம் திறக்கப்படுகிறது…","Opening storage…")}</p>:shop?<><div className="flex justify-between"><strong>{shop.name}</strong><button onClick={()=>{if(!recovery||window.confirm(t("மீட்புச் சாவியைச் சேமித்துவிட்டீர்களா?","Have you saved the recovery key?")))lock();}}>{t("பூட்டு","Lock")}</button></div>{recovery?<div className="space-y-3"><h3>{t("மீட்புச் சாவி","Recovery key")}</h3><p>{t("இந்தச் சாவியைப் பாதுகாப்பாக எழுதி வைக்கவும். கடவுச்சொல்லும் சாவியும் தொலைந்தால் தரவை மீட்க முடியாது.","Save this key securely. Losing both password and key prevents recovery.")}</p><code className="block break-all select-all">{recovery}</code><button className={field} onClick={()=>setRecovery("")}>{t("சேமித்துவிட்டேன்","I have saved it")}</button></div>:<>{mode==="pos"&&scoped?<><OurShopPOS business={shop} save={save} saveCashClose={saveCashClose} saveVarianceFollowUp={saveVarianceFollowUp} language={language} onPendingChanges={onPendingChanges}/><details className="rounded-lg border p-3"><summary>{t("சரக்கிருப்பு, கொள்முதல், வாடிக்கையாளர்கள் மற்றும் பதிவேடு","Inventory, purchases, customers and shop ledger")}</summary><OurShopLedger business={shop} save={save} language={language}/></details></>:<OurShopLedger business={shop} save={save} language={language}/>} {scoped&&storefrontEnabled&&<OurShopStorefront language={language} business={shop} onSave={save}/>}<button className={field} onClick={download}>{t("மறையாக்கப்பட்ட காப்புநகல்","Download encrypted backup")}</button></>}</>:<form onSubmit={submit} className="space-y-3">
 {!stored&&<label className="block">{t("கடையின் பெயர்","Shop name")}<input className={field} required maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label>}
 <label className="block">{t("கடவுச்சொல்","Password")}<input className={field} type="password" required autoComplete={stored?"current-password":"new-password"} minLength={stored?1:12} value={password} onChange={e=>setPassword(e.target.value)}/></label>
 {!stored&&<label className="block">{t("கடவுச்சொல்லை உறுதிப்படுத்தவும்","Confirm password")}<input className={field} type="password" required minLength={12} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>}
 <p className="text-sm">{t("தரவு இந்தச் சாதனத்தில் மறையாக்கம் செய்து சேமிக்கப்படும். உலாவித் தரவை அழித்தால் பதிவுகள் இழக்கப்படலாம்.","Records are encrypted on this device. Clearing browser data may erase them.")}</p><button className={field} disabled={busy}>{busy?t("காத்திருக்கவும்…","Please wait…"):stored?t("திற","Unlock"):t("கடையை உருவாக்கு","Create shop")}</button></form>}
 
 {ready&&!recovery&&<details className="rounded-lg border p-3 space-y-2"><summary>{t("காப்புநகல் / கடவுச்சொல்","Backup / password")}</summary>{!stored?<><input type="file" accept=".json,application/json" onChange={e=>setBackupFile(e.target.files?.[0]??null)}/><label>{t("காப்புநகல் கடவுச்சொல்","Backup password")}<input className={field} type="password" value={secret} onChange={e=>setSecret(e.target.value)}/></label><button className={field} disabled={busy||!backupFile} onClick={()=>void maintenance("restore")}>{t("மீட்டெடு","Restore")}</button></>:<><label>{shop?t("தற்போதைய கடவுச்சொல்","Current password"):t("மீட்புச் சாவி","Recovery key")}<input className={field} type="password" value={secret} onChange={e=>setSecret(e.target.value)}/></label><label>{t("புதிய கடவுச்சொல்","New password")}<input className={field} type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)}/></label><label>{t("உறுதிப்படுத்தவும்","Confirm password")}<input className={field} type="password" value={newConfirm} onChange={e=>setNewConfirm(e.target.value)}/></label><button className={field} disabled={busy||newPassword.length<12||newPassword!==newConfirm} onClick={()=>void maintenance(shop?"change":"recover")}>{t("கடவுச்சொல்லை மாற்று","Change password")}</button></>}</details>}
 </section>;
}
