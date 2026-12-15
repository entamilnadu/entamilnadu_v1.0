import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";

// Run production components on an intercepted secure origin, without credentials or feature switches.
const bundle=await build({
  stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
    import {createRoot} from "react-dom/client";
    import VaultSettings from "./app/my-desktop/VaultSettings";
    import {useDesktopAccount} from "./app/my-desktop/desktop-account";
    import {VaultSession,bindVaultLock} from "./lib/desktop-vault/session";
    import {accountDocumentStorage} from "./lib/tamil-docs/account-storage";
    function Screen(){
      const {ready,account}=useDesktopAccount(true);
      return account?<VaultSettings key={account.id} owner={account.id} language="en"/>:
        <span>{ready?"Guest":"Checking account"}</span>;
    }
    Object.assign(window,{VaultSession,bindVaultLock,accountDocumentStorage,
      mount:()=>createRoot(document.body).render(<Screen/>)});
  `},
  plugins:[{name:"test-auth",setup(builder){
    builder.onResolve({filter:/^@\/lib\/supabase\/client$/},()=>({path:"auth",namespace:"fixture"}));
    builder.onLoad({filter:/.*/,namespace:"fixture"},()=>({contents:`
      export const createClient=()=>({auth:{onAuthStateChange(fn){
        window.authEvent=fn;
        return {data:{subscription:{unsubscribe(){delete window.authEvent}}}};
      }}});
    `}));
  }}],
  jsx:"automatic",bundle:true,write:false,define:{"process.env.NODE_ENV":'"production"'}
});
const browser=await chromium.launch({channel:"chrome"});
const a="123e4567-e89b-42d3-a456-426614174000", b=a.slice(0,-1)+"1";
const password="browser-test-only-1234";
let identity=a;
async function tab(context){
  const page=await context.newPage();
  page.setDefaultTimeout(8000);
  await page.route("**/*",route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==="/api/desktop/session")return route.fulfill({json:{account:{id:identity,email:"user@example.test"}}});
    return route.fulfill({contentType:"text/html",body:"<!doctype html><body></body>"});
  });
  await page.goto("https://desktop.test/");
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.evaluate(args=>Object.assign(window,args),{a,b,password});
  return page;
}
try{
  const context=await browser.newContext();
  const first=await tab(context), second=await tab(context);
  const backup=await first.evaluate(async()=>{
    const session=new VaultSession(a);
    await (await session.prepareInitialization(password,{version:1,note:"private-note"})).commit(true);
    await session.unlock(password);
    const docs=accountDocumentStorage(a,session.documentKey,()=>session.unlocked);
    const doc=await docs.saveDocument({id:b,title:"மறைவு",text:"private-document",updated:0,revision:0},null);
    const archive=await (await session.exportCompleteBackup()).text();
    // Revoke after put was queued, before the transaction commits.
    const put=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(...args){
      const request=put.apply(this,args);
      request.addEventListener("success",()=>session.lock());
      return request;
    };
    try{
      await docs.saveDocument({...doc,text:"late draft"},doc.revision);
      throw Error("Late write accepted");
    }catch(error){
      if(!String(error).includes("vault locked"))throw error;
    }finally{IDBObjectStore.prototype.put=put;}
    await session.unlock(password);
    if((await accountDocumentStorage(a,session.documentKey,()=>session.unlocked).listDocuments())[0].text!==doc.text)
      throw Error("Late write persisted");
    session.lock();
    return archive;
  });
  assert.doesNotMatch(backup,/private-note|private-document|மறைவு/);
  await first.evaluate(()=>{
    window.openDB=indexedDB.open.bind(indexedDB);
    indexedDB.open=()=>{throw new DOMException("Denied","SecurityError")};
    mount();
  });
  await first.getByText("Retry storage check").waitFor();
  assert.equal(await first.locator("input").count(),0);
  await first.evaluate(()=>{indexedDB.open=openDB});
  await first.getByText("Retry storage check").click();
  await first.getByRole("button",{name:"Unlock",exact:true}).waitFor();
  await first.getByLabel("Vault password",{exact:true}).fill(password);
  await first.getByRole("button",{name:"Unlock",exact:true}).click();
  await first.getByText("Request persistent storage").waitFor();
  await second.evaluate(()=>{
    window.remote=new VaultSession(a);
    bindVaultLock(remote,()=>{});
    window.unrelated=new VaultSession(b);
    bindVaultLock(unrelated,()=>{});
  });
  await second.evaluate(()=>unrelated.lock());
  await first.getByText("Request persistent storage").waitFor();
  await second.evaluate(()=>remote.lock());
  await first.getByRole("button",{name:"Unlock",exact:true}).waitFor();
  await first.evaluate(()=>{
    window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true}));
    authEvent("TOKEN_REFRESHED");
  });
  await first.getByText("Checking account").waitFor();
  identity=b;
  await first.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:true})));
  await first.getByText("Prepare vault").waitFor();
  await first.evaluate(()=>authEvent("SIGNED_OUT"));
  await first.getByText("Guest").waitFor();
  const fresh=await tab(await browser.newContext());
  assert.deepEqual(await fresh.evaluate(async archive=>{
    const file=new Blob([archive]);
    const other=new VaultSession(b);
    const rejected=await other.prepareCompleteRestore(file,password,()=>{}).then(()=>false,()=>true);
    const session=new VaultSession(a,500);
    const plan=await session.prepareCompleteRestore(file,password,()=>{});
    const count=await plan.commit(true);
    const {note}=await session.unlock(password);
    const [doc]=await accountDocumentStorage(a,session.documentKey,()=>session.unlocked).listDocuments();
    window.restored=session;
    bindVaultLock(session,()=>{window.expired=true});
    return [rejected,count,note,doc.text];
  },backup),[true,1,"private-note","private-document"]);
  await fresh.waitForFunction(()=>window.expired && !restored.documentKey);
  // Inject a quota error during a real IndexedDB transaction. Never fill the host disk.
  assert.deepEqual(await fresh.evaluate(async()=>{
    const session=new VaultSession(a);
    await session.unlock(password);
    const put=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=()=>{throw new DOMException("Full","QuotaExceededError")};
    try{
      const failure=await session.save({version:1,note:"lost edit"}).then(()=>null,error=>error?.name);
      return [failure,session.unlocked];
    }finally{IDBObjectStore.prototype.put=put;}
  }),["QuotaExceededError",false]);
  assert.equal(await fresh.evaluate(async()=>(await new VaultSession(a).unlock(password)).note),"private-note");
  console.log("Chrome Desktop storage retry, rollback, cross-tab lock, account lifecycle, isolated restore and idle lock passed");
}finally{await browser.close();}
