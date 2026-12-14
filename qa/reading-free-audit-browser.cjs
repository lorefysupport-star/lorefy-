const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'C:/Users/PCD/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const base='http://127.0.0.1:8795/index.html?preview=demo&demo=ready&route=profile';
const out=path.resolve(__dirname,'../output/playwright/reading-free-audit');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true});
 const errors=[],evidence=[];
 try{
  const page=await browser.newPage({viewport:{width:440,height:956}});
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   return url.origin===new URL(base).origin && !url.pathname.startsWith('/api/') ? route.continue() : route.abort();
  });
  page.setDefaultTimeout(9000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(base);
  await page.locator('.lf-profile-section-tabs').waitFor();
  const id=await page.evaluate(()=>{
   const reader=window.LorefyPreviewReaders.findReader('qa-tester-02');
   const id=reader.favorite_work_ids[0];
   localStorage.setItem('lorefy.user.privateReviews.v2','[]');
   localStorage.setItem('lorefy.user.library.v2',JSON.stringify({[id]:'تم القراءة'}));
   localStorage.setItem('lorefy.user.progress.v2',JSON.stringify({[id]:{chapter:23,volume:0,page:0,note:'audit'}}));
   localStorage.setItem('lorefy.user.readLog.v1',JSON.stringify({'2026-10-11':23}));
   return id;
  });
  await page.reload();
  await page.locator('.lf-profile-metrics').waitFor();
  const metricText=()=>page.locator('.lf-profile-metrics').innerText();
  await page.waitForFunction(()=>document.querySelector('.lf-profile-metrics')?.textContent.includes('23'));
  const baseline=await metricText();
  for(let cycle=0;cycle<3;cycle++){
   await page.evaluate(({id,cycle})=>{
    window.LorefyChapterData=window.LorefyChapterData||{};
    window.LorefyChapterData[id]={latestChapter:420+cycle*100};
    window.dispatchEvent(new CustomEvent('lorefy:catalog-ingested'));
   },{id,cycle});
   await page.getByRole('tab',{name:'القوائم',exact:true}).click();
   await page.getByRole('tab',{name:'النشاط',exact:true}).click();
   await page.getByRole('tab',{name:'لمحة',exact:true}).click();
   assert.equal(await metricText(),baseline);
   await page.reload();
   await page.waitForFunction(()=>document.querySelector('.lf-profile-metrics')?.textContent.includes('23'));
   assert.equal(await metricText(),baseline);
   assert.equal(await page.evaluate(id=>JSON.parse(localStorage.getItem('lorefy.user.progress.v2'))[id].chapter,id),23);
  }
  const history=await page.evaluate(()=>JSON.parse(localStorage.getItem('lorefy.user.readLog.v1')));
  assert.deepEqual(history,{'2026-10-11':23});
  await page.evaluate(id=>{
   const saved=JSON.parse(localStorage.getItem('lorefy.user.progress.v2'));
   saved[id].chapter=28;
   localStorage.setItem('lorefy.user.progress.v2',JSON.stringify(saved));
   window.dispatchEvent(new CustomEvent('lorefy:stored-state',{detail:{key:'lorefy.user.progress.v2'}}));
  },id);
  await page.waitForFunction(()=>document.querySelector('.lf-profile-metrics')?.textContent.includes('28'));
  await page.screenshot({path:path.join(out,'stable-metrics-ar.png')});
  evidence.push('saved chapters/hours stay fixed through catalog events, tabs and three reloads; explicit progress update changes totals; history remains intact');
  // Only demo mode grants local access to every Studio bundle.
  const packs=await page.evaluate(()=>window.LorefyProfileShop.bundles.map(({id,parts,inkPrice})=>({id,parts,inkPrice})));
  assert.equal(packs.length,14);
  assert.ok(packs.every(pack=>pack.inkPrice>0 && pack.parts.length>0));
  for(const lang of ['ar','en']){
   await page.evaluate(lang=>localStorage.setItem('lorefy.ui.lang.v1',JSON.stringify(lang)),lang);
   await page.reload();
   await page.locator('.lf-profile-section-tabs').waitFor();
   await page.evaluate(()=>{
    if(window.LorefyBackend.mode!=='demo')throw Error('Demo required');
    window.__auditBillingCalls=[];
    window.LorefyBackend.spendInk=()=>{window.__auditBillingCalls.push('spendInk');throw Error('Demo must not spend Ink');};
   });
   await page.locator('.lf-shop-shortcut').click();
   await page.locator('.lf-store-product-open').first().waitFor();
   assert.equal(await page.locator('.lf-store-product-open').count(),packs.length);
   for(const pack of packs){
    await page.locator('[data-store-open="'+pack.id+'"]').click();
    const preview=page.locator('.lf-store-profile[data-preview-ready=true]');
    await preview.waitFor();
    assert.equal(await preview.getAttribute('data-preview-failed'),null,pack.id);
    assert.ok(await preview.evaluate(n=>n.scrollWidth<=n.clientWidth+1 && [...n.querySelectorAll('.lf-studio-effect')].every(effect=>
     effect.getBoundingClientRect().bottom<=n.querySelector('.lf-shop-profile-identity h2').getBoundingClientRect().top+1)));
    const apply=page.locator('.lf-shop-apply');
    if(await apply.isEnabled())await apply.click();
    await page.waitForFunction(({id,parts})=>{
     const record=JSON.parse(localStorage.getItem('lorefy.user.profileDecoration.v1'));
     return parts.every(key=>record?.[key]===id);
    },pack);
    await page.locator('.lf-shop-remove').click();
    await page.waitForFunction(id=>!Object.values(JSON.parse(localStorage.getItem('lorefy.user.profileDecoration.v1'))).includes(id),pack.id);
    await page.locator('.lf-shop-header button').first().click();
   }
   assert.deepEqual(await page.evaluate(()=>window.__auditBillingCalls),[]);
   evidence.push(lang+' 14 priced bundles previewed, applied and removed in demo without spending Ink');
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({evidence,pageErrors:errors},null,2));
  console.log(JSON.stringify({evidence,pageErrors:errors},null,2));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
