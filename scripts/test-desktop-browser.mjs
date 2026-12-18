import assert from "node:assert/strict";
import {createServer} from "node:http";
import {build} from "esbuild";
import {chromium} from "playwright";

// Run production components on an intercepted secure origin, without credentials or feature switches.
const bundle=await build({
  stdin:{resolveDir:process.cwd(),loader:"jsx",contents:`
    import {createRoot} from "react-dom/client";
    import VaultSettings from "./app/my-desktop/VaultSettings";
    import PrivateMcpConsentPanel from "./app/my-desktop/PrivateMcpConsentPanel";
    import {useDesktopAccount} from "./app/my-desktop/desktop-account";
    import {readVault} from "./lib/desktop-vault/storage";
    import {VaultSession,bindVaultLock} from "./lib/desktop-vault/session";
    import {accountDocumentStorage} from "./lib/tamil-docs/account-storage";
    function Screen(){
      const {ready,account}=useDesktopAccount(true);
      return account?<><span role="status">{account.id}</span><VaultSettings key={account.id} owner={account.id} language="en"/></>:
        <span>{ready?"Guest":"Checking account"}</span>;
    }
    Object.assign(window,{readVault,VaultSession,bindVaultLock,accountDocumentStorage,
      mountConsent:async()=>{
        const session=new VaultSession(window.a);
        await session.unlock(window.password);
        window.lockPrivate=()=>session.lock();
        createRoot(document.body).render(<PrivateMcpConsentPanel owner={window.a} language="en"
          vaultKey={session.documentKey} epoch={session.accessEpoch} session={session}/>);
      },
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
const browser=await chromium.launch({...(process.env.DESKTOP_CHROMIUM_PATH?{executablePath:process.env.DESKTOP_CHROMIUM_PATH}:{channel:"chrome"}),ignoreDefaultArgs:["--disable-back-forward-cache"]});
const a="123e4567-e89b-42d3-a456-426614174000", b=a.slice(0,-1)+"1";
const password="browser-test-only-1234";
let identity=a;
async function tab(context){
  const page=await context.newPage();
  page.setDefaultTimeout(8000);
  await page.route("**/*",route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==="/api/desktop/session")return route.fulfill({json:{account:{id:identity,email:identity===a?"a@example.test":"b@example.test"}}});
    return route.fulfill({contentType:"text/html",body:"<!doctype html><body></body>"});
  });
  await page.goto("https://desktop.test/");
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.evaluate(args=>Object.assign(window,args),{a,b,password});
  return page;
}
try{
  if(process.env.DESKTOP_BFCACHE==="1"){
    // Routing interception can affect navigation caching. Use two real loopback pages here.
    const server=createServer((req,res)=>{
      res.writeHead(200,{"Content-Type":"text/html"});
      res.end("<!doctype html><body>Desktop test</body>");
    });
    await new Promise((resolve,reject)=>server.once("error",reject).listen(0,"127.0.0.1",resolve));
    try{
      const page=await browser.newPage();
      const base="http://127.0.0.1:"+server.address().port;
      await page.goto(base+"/desktop");
      await page.addScriptTag({content:bundle.outputFiles[0].text});
      await page.evaluate(async({a,password})=>{
        const session=new VaultSession(a);
        await (await session.prepareInitialization(password,{version:1})).commit(true);
        await session.unlock(password);
        bindVaultLock(session,()=>{window.locked=true;});
        addEventListener("pageshow",event=>{
          window.returned={persisted:event.persisted,locked:window.locked,key:!!session.documentKey};
        });
      },{a,password});
      await page.goto(base+"/away");
      await page.evaluate(()=>history.back());
      await page.waitForFunction(()=>!!window.returned,null,{timeout:10000});
      assert.deepEqual(await page.evaluate(()=>window.returned),{persisted:true,locked:true,key:false});
      console.log("Native Chrome bfcache restore returned locked");
      await page.close();
    }finally{server.close();}
  }
  const context=await browser.newContext();
  const first=await tab(context), second=await tab(context);
  const backup=await first.evaluate(async()=>{
    const session=new VaultSession(a);
    const draft=await session.prepareInitialization(password,{version:1,note:"private-note"});
    window.testRecovery=draft.recoveryKey;
    await draft.commit(true);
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
  const local=await tab(context);
  const transmissions=[];
  local.on("request",req=>transmissions.push(req.url()));
  await local.bringToFront();
  await local.evaluate(()=>mountConsent());
  const check=local.getByRole("checkbox",{name:/I consent/});
  const grant=local.getByRole("button",{name:"Grant 5-minute consent"});
  await local.getByLabel("மறைவு").check();
  await check.check();
  await local.getByRole("combobox",{name:"Permission"}).selectOption("read");
  assert.equal(await check.isChecked(),false);
  await local.getByRole("combobox",{name:"Permission"}).selectOption("statistics");
  await check.check();
  await grant.click();
  await local.getByRole("button",{name:"Show counts"}).click();
  await local.getByText(/Words · 1/).waitFor();
  assert.doesNotMatch(await local.locator("body").innerText(),/private-document/);
  // Change the selected record from a separate tab while the broker is active.
  // The stale grant may not read or count a revision the owner did not select.
  const editInOtherTab=async text=>second.evaluate(async text=>{
    const session=new VaultSession(a);
    await session.unlock(password);
    const storage=accountDocumentStorage(a,session.documentKey,()=>session.unlocked);
    const [doc]=await storage.readDocuments([b]);
    const saved=await storage.saveDocument({...doc,text},doc.revision);
    session.lock();
    return saved.revision;
  },text);
  assert.equal(await editInOtherTab("அஃக் private text"),1);
  await local.getByRole("button",{name:"Show counts"}).click();
  await local.getByText(/Consent expired or the document changed/).waitFor();
  await local.getByText(/Revision 1/).waitFor();
  assert.ok(await grant.isDisabled());
  assert.equal(await check.isChecked(),false);
  assert.equal(await local.getByText(/Words · /).count(),0);
  assert.doesNotMatch(await local.locator("body").innerText(),/அஃக் private text/);
  await local.getByLabel("மறைவு").check();
  await check.check();
  await grant.click();
  await local.getByRole("button",{name:"Show counts"}).click();
  await local.getByText(/Words · 3/).waitFor();
  await local.getByRole("button",{name:"Revoke consent"}).click();
  assert.equal(await local.getByText(/Words · 3/).count(),0);
  const permission=local.getByRole("combobox",{name:"Permission"});
  await check.check();
  await permission.selectOption("tamil");
  assert.equal(await check.isChecked(),false);
  await check.check();
  await grant.click();
  await local.getByRole("button",{name:"Show Tamil totals"}).click();
  await local.getByText(/Pure consonants · 1/).waitFor();
  assert.doesNotMatch(await local.locator("body").innerText(),/அஃக்/);
  await local.getByRole("button",{name:"Revoke consent"}).click();
  assert.equal(await local.getByText(/Pure consonants · /).count(),0);
  await permission.selectOption("statistics");
  // Revision changes between selecting and granting also require fresh consent.
  await check.check();
  assert.equal(await editInOtherTab("private-document"),2);
  await grant.click();
  await local.getByRole("button",{name:"Show counts"}).click();
  await local.getByText(/Consent expired or the document changed/).waitFor();
  await local.getByText(/Revision 2/).waitFor();
  assert.ok(await grant.isDisabled());
  await local.getByLabel("மறைவு").check();
  await check.check();
  await local.getByRole("button",{name:"Refresh document list"}).click();
  await local.getByText(/Revision 2/).waitFor();
  assert.ok(await grant.isDisabled());
  assert.equal(await check.isChecked(),false);
  await local.getByLabel("மறைவு").check();
  await check.check();
  await grant.click();
  // A page lifecycle transition must clear both decrypted metadata and capability.
  await local.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true})));
  await local.getByText("No documents available to select.").waitFor();
  assert.equal(await local.getByText("மறைவு",{exact:false}).count(),0);
  await local.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:true})));
  await local.getByText(/Revision 2/).waitFor();
  assert.ok(await grant.isDisabled());
  await local.getByLabel("மறைவு").check();
  await check.check();
  await grant.click();
  await local.evaluate(()=>lockPrivate());
  await local.getByText("No documents available to select.").waitFor();
  assert.equal(await local.getByText("மறைவு").count(),0);
  assert.deepEqual(transmissions,[]);
  await local.close();
  await first.bringToFront();
  await first.evaluate(()=>{
    window.openDB=indexedDB.open.bind(indexedDB);
    indexedDB.open=()=>{throw new DOMException("Denied","SecurityError")};
    mount();
  });
  await first.getByText(a,{exact:true}).waitFor();
  await first.getByText("Retry storage check").waitFor();
  assert.equal(await first.locator("input").count(),0);
  await first.evaluate(()=>{indexedDB.open=openDB});
  await first.getByRole("button",{name:"Retry storage check"}).press("Enter");
  await first.getByRole("button",{name:"Unlock",exact:true}).waitFor();
  await first.getByLabel("Vault password",{exact:true}).fill(password);
  await first.getByRole("button",{name:"Unlock",exact:true}).click();
  await first.getByText("Request persistent storage").waitFor();
  const inspectArchive=async()=>{
    await first.getByLabel("Choose encrypted documents or complete backup").setInputFiles({
      name:"complete.json",mimeType:"application/json",buffer:Buffer.from(backup)
    });
    await first.getByRole("button",{name:"Inspect encrypted document backup"}).click();
    await first.getByText("Selected documents: 0/1").waitFor();
  };
  await inspectArchive();
  const copyConsent=first.getByLabel("Allow separate copies of existing documents");
  const existing=first.getByRole("checkbox",{name:/மறைவு/});
  const restoreSelected=first.getByRole("button",{name:"Confirm encrypted document import"});
  assert.ok(await existing.isDisabled());
  assert.ok(await restoreSelected.isDisabled());
  assert.doesNotMatch(await first.locator("body").innerText(),/private-document/);
  await copyConsent.check();
  await existing.check();
  await copyConsent.uncheck();
  assert.ok(await restoreSelected.isDisabled());
  await copyConsent.check();
  await existing.check();
  await restoreSelected.click();
  await first.getByText(/Encrypted documents restored/).waitFor();
  await inspectArchive();
  await second.evaluate(()=>{
    window.remote=new VaultSession(a);
    bindVaultLock(remote,()=>{});
    window.unrelated=new VaultSession(b);
    bindVaultLock(unrelated,()=>{});
  });
  await second.evaluate(()=>unrelated.lock());
  await first.getByText("Request persistent storage").waitFor();
  await second.evaluate(()=>remote.lock());
  await existing.waitFor({state:"detached"});
  assert.equal(await copyConsent.count(),0);
  await first.getByRole("button",{name:"Unlock",exact:true}).waitFor();
  await first.evaluate(()=>{
    window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true}));
    authEvent("TOKEN_REFRESHED");
  });
  await first.getByText("Checking account").waitFor();
  identity=b;
  await first.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:true})));
  await first.getByText(b,{exact:true}).waitFor();
  await first.getByText("Prepare vault").waitFor();
  identity=a;
  await first.evaluate(()=>authEvent("SIGNED_IN"));
  await first.getByText(a,{exact:true}).waitFor();
  await first.getByRole("button",{name:"Unlock",exact:true}).waitFor();
  await first.evaluate(()=>authEvent("SIGNED_OUT"));
  await first.getByText("Guest").waitFor();
  // Independent contexts below keep the restored profile separate from this storage-event test.
  await first.evaluate(async()=>{
    window.BroadcastChannel=undefined;
    window.receiver=new VaultSession(a);
    await receiver.unlock(password);
    window.releaseReceiver=bindVaultLock(receiver,()=>{window.storageLock=true});
  });
  await second.evaluate(()=>{
    window.BroadcastChannel=undefined;
    const sender=new VaultSession(a);
    const release=bindVaultLock(sender,()=>{});
    sender.lock();
    release();
  });
  await first.waitForFunction(()=>window.storageLock && !receiver.documentKey);
  await first.evaluate(()=>releaseReceiver());
  identity=a;
  await first.evaluate(()=>authEvent("SIGNED_IN"));
  await first.getByRole("button",{name:"Forgot vault password?"}).click();
  await first.getByLabel("Recovery key",{exact:true}).fill(await first.evaluate(()=>testRecovery));
  const replacement="test-replacement-1234";
  await first.getByLabel("New password",{exact:true}).fill(replacement);
  await first.getByLabel("Confirm password",{exact:true}).fill(replacement);
  await first.getByRole("button",{name:"Reset password"}).press("Enter");
  await first.getByText("Password reset. Unlock with your new password.").waitFor();
  assert.deepEqual(await first.evaluate(async next=>{
    const session=new VaultSession(a);
    const rejected=await session.unlock(password).then(()=>false,()=>true);
    const {note}=await session.unlock(next);
    const [doc]=await accountDocumentStorage(a,session.documentKey,()=>session.unlocked).listDocuments();
    session.lock();
    return [rejected,note,doc.text];
  },replacement),[true,"private-note","private-document"]);
  const fresh=await tab(await browser.newContext());
  assert.deepEqual(await fresh.evaluate(async archive=>{
    const file=new Blob([archive]);
    const other=new VaultSession(b);
    const rejected=await other.prepareCompleteRestore(file,password,()=>{}).then(()=>false,()=>true);
    const session=new VaultSession(a,500);
    const plan=await session.prepareCompleteRestore(file,password,()=>{});
    const add=IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add=function(...args){
      if(this.name==="documents")throw new DOMException("Full","QuotaExceededError");
      return add.apply(this,args);
    };
    try{
      const blocked=await plan.commit(true).then(()=>false,e=>e.message.includes("recovery is pending"));
      if(!blocked||session.unlocked)throw Error("Interrupted import exposed an unlocked session");
    }finally{IDBObjectStore.prototype.add=add;}
    const staged=await readVault(a);
    const journal=await staged.pendingDocumentBackup.text();
    if(/private-note|private-document|மறைவு/.test(journal))throw Error("Recovery journal contains plaintext");
    const replacement=new VaultSession(a);
    const replaceBlocked=await replacement.prepareCompleteRestore(file,password,()=>{}).then(()=>false,e=>e.message.includes("pending document recovery"));
    if(!replaceBlocked)throw Error("Pending recovery could be replaced");
    const put=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(value,...args){
      if(this.name==="vault"&&!value.pendingDocumentBackup)throw new DOMException("Full","QuotaExceededError");
      return put.call(this,value,...args);
    };
    try{
      const interrupted=new VaultSession(a);
      const blocked=await interrupted.unlock(password).then(()=>false,e=>e.message.includes("recovery is pending"));
      if(!blocked||interrupted.documentKey)throw Error("Interrupted finalization exposed a key");
    }finally{IDBObjectStore.prototype.put=put;}
    if(!(await readVault(a)).pendingDocumentBackup)throw Error("Recovery journal was cleared early");
    const {note}=await session.unlock(password);
    if((await readVault(a)).pendingDocumentBackup)throw Error("Recovery journal was not cleared");
    const count=(await accountDocumentStorage(a,session.documentKey,()=>session.unlocked).listDocuments()).length;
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
  if(process.env.DESKTOP_FULL_IDLE==="1"){
    await fresh.evaluate(async()=>{
      window.idleSession=new VaultSession(a);
      await idleSession.unlock(password);
      const start=performance.now();
      bindVaultLock(idleSession,()=>{window.elapsed=performance.now()-start});
    });
    await fresh.waitForFunction(()=>window.elapsed!==undefined,null,{timeout:320000});
    const elapsed=await fresh.evaluate(()=>window.elapsed);
    assert.ok(elapsed>=299950 && elapsed<320000);
    console.log("Default idle expiry in ms",elapsed);
  }
  console.log("Chrome Desktop storage retry, rollback, cross-tab lock, account lifecycle, resumable encrypted restore and idle lock passed");
}finally{await browser.close();}
