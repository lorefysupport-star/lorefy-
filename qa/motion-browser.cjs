// Local demo only. Run via node qa/motion-browser.cjs with the same Playwright setup as interface-audit-browser.
'use strict';
const {chromium} = require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const {once} = require('node:events');
const {server} = require('../tools/lorefy-api-server.js');
const {profiles} = require('./tester-data.js');

async function run(browser, origin, lang, width) {
  const page=await browser.newPage({
    viewport:{width,height:844},hasTouch:true,isMobile:true,locale:lang==='ar'?'ar-SA':'en-US',
    reducedMotion:'no-preference',serviceWorkers:'block'
  });
  const errors=[];
  page.setDefaultTimeout(5500);
  page.on('pageerror', e=>errors.push(e.message));
  await page.route('**/*', r=>{
    const url=new URL(r.request().url());
    if(url.origin===origin && !url.pathname.startsWith('/api/')) return r.continue();
    if(r.request().resourceType()==='image' && page.url().includes('route=library')) return r.fulfill({status:502,body:'Offline'});
    if(r.request().resourceType()==='image') return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="80" height="120"/>'});
    return r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{items:[],data:[],results:[],docs:[],numFound:0}});
  });
  await page.addInitScript(({lang,reader})=>{
    localStorage.setItem('lorefy.ui.lang.v1',JSON.stringify(lang));
    localStorage.setItem('lorefy.ui.theme.v1',lang==='ar'?'dark':'light');
    if(location.search.includes('route=library')) {
      const entries={library:reader.library_entries,progress:reader.progress,favorites:reader.favorite_work_ids};
      for(const [k,v] of Object.entries(entries))localStorage.setItem('lorefy.user.'+k+'.v2',JSON.stringify(v));
    }
    const play=Element.prototype.animate;
    window.effects=[];
    Element.prototype.animate=function(frames,options) {
      const a=play.call(this,frames,options);
      window.effects.push({name:this.getAttribute('class')||this.tagName,frames,options});
      return a;
    };
    window.ink=[];
    new MutationObserver(changes=>{
      for(const c of changes) if(c.target.hasAttribute('data-lf-ink'))window.ink.push(c.target.getAttribute('d'));
    }).observe(document,{attributes:true,subtree:true,attributeFilter:['d']});
  },{lang,reader:profiles[0]});
  const first=s=>page.locator(s).first();
  const tap=async s=>first(s).tap();
  const demo=async route=>{
    await page.goto(origin+'/index.html?preview=demo&demo=ready&adaptive=1&route='+route,{waitUntil:'domcontentloaded'});
    await first('.lf-nav-item').waitFor();
    await page.waitForFunction(()=>window.LorefyAlive?.runtime && window.LorefyContinuity?.runtime && window.LorefyBackend?.mode==='demo');
    await page.waitForTimeout(760);
    assert.equal(await page.evaluate(()=>document.documentElement.lang.slice(0,2)),lang);
    await page.evaluate(()=>{window.effects.length=0;});
  };
  const settled=async ()=>{
    await page.waitForFunction(()=>!window.LorefyContinuity.runtime.active() && !document.querySelector('[data-lf-morphing],[data-lf-swapping],.lf-continuity-pill,.lf-continuity-exit,.lf-continuity-cover'));
    assert.equal(await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='paused'&&!a.animationName&&!a.transitionProperty).length),0);
    assert.deepEqual(errors,[]);
  };
  try {
    await demo('home');
    const rail=first('.lf-hr-track');
    await rail.waitFor();
    const press=await rail.evaluate(async el=>{
      const b=el.querySelector('button');
      if(!b || b.parentElement!==el) return null;
      const prev=el.style.scrollSnapType;
      el.style.scrollSnapType='x mandatory';
      const send=(type,id,x=20)=>b.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:id,pointerType:'touch',isPrimary:true,clientX:x,clientY:12}));
      send('pointerdown',1); send('pointerup',1);
      send('pointerdown',2);
      await new Promise(r=>setTimeout(r,85));
      send('pointerup',11);
      const held=el.style.scrollSnapType;
      send('pointermove',2,45);
      const restored=el.style.scrollSnapType;
      send('pointercancel',2);
      el.style.scrollSnapType=prev;
      return [held,restored];
    });
    assert.deepEqual(press,['none','x mandatory']);
    await tap('.lf-home-switch [data-view=community]');
    await first('.lf-community-post-like').waitFor();
    await page.waitForFunction(()=>window.effects.some(e=>e.name.includes('lf-home-community-heading') && /^-?12px 0$/.test(e.frames[0]?.translate)));
    const travel=await page.evaluate(()=>window.effects.find(e=>e.name.includes('lf-home-community-heading') && /^-?12px 0$/.test(e.frames[0]?.translate)).frames[0].translate);
    assert.equal(travel,lang==='ar'?'-12px 0':'12px 0');
    await settled();
    for(const selector of ['.lf-community-post-like','.lf-community-post-actions button:has(.lucide-bookmark)']) {
      await page.evaluate(()=>window.ink.length=0);
      await tap(selector);
      await page.waitForFunction(()=>new Set(window.ink).size>1);
      assert.equal(await first(selector).getAttribute('aria-pressed'),'true');
      await settled();
      assert.equal(await first(selector+' svg path').evaluate(n=>getComputedStyle(n).visibility),'visible');
    }
    console.log(lang,'touch interruption, mirrored tabs, like and save morphs');
    await tap('.lf-nav-item[data-lorefy-tab="profile"]');
    await first('.lf-profile-section-tabs').waitFor();
    await page.waitForFunction(()=>effects.some(e=>e.name==='nc-screen'&&e.frames[0]?.translate));
    await page.evaluate(()=>{
      const tabs=document.querySelectorAll('.lf-profile-section-tabs button');
      for(const n of [1,0,2,1,0]) tabs[n].click();
    });
    await settled();
    assert.equal(await first('.lf-profile-section-tabs button').getAttribute('aria-selected'),'true');
    await tap('button:has([data-icon="Settings"])');
    await first('.lf-settings-sheet').waitFor();
    await tap('.lf-interface-entry:not(.lf-shop-settings-entry)');
    await first('.lf-theme-grid').waitFor();
    await tap('.lf-interface-motion [role=switch]');
    await page.waitForFunction(()=>document.documentElement.dataset.lorefyMotion==='reduced');
    await settled();
    await tap('.lf-interface-motion [role=switch]');
    await page.waitForFunction(()=>document.documentElement.dataset.lorefyMotion!=='reduced');
    await demo('library');
    await first('.lf-library-grid [data-center=true]').waitFor();
    await first('.lf-library-card[data-center=true] > .lf-cover-retry').waitFor();
    const retries=await page.locator('.lf-library-grid .lf-cover-retry:visible').evaluateAll(nodes=>nodes.map(n=>{
      const card=n.closest('.lf-library-card');
      return card.dataset.center==='true' && n.getBoundingClientRect().bottom<=card.querySelector('.lf-library-copy').getBoundingClientRect().top;
    }));
    assert.deepEqual(retries,[true]);
    await first('.lf-scene-picker select').selectOption('deck');
    await page.waitForFunction(()=>effects.some(e=>e.name.includes('lf-library-cover') && e.frames[0]?.translate));
    await page.evaluate(()=>{
      const s=document.querySelector('.lf-scene-picker select');
      for(const mode of ['fan','deck','flow']) {s.value=mode;s.dispatchEvent(new Event('change',{bubbles:true}));}
    });
    await page.waitForFunction(()=>document.querySelector('.lf-library-grid').dataset.scene==='flow');
    await settled();
    console.log(lang,'profile, settings, rapid shelf changes');
    await demo('discover');
    await first('input[type=search]').fill('Hunter x Hunter');
    await tap('.lf-explore-work-open[title="Hunter x Hunter"]');
    await tap('#lf-work-tab-chapters');
    await tap('.lf-chapter-row');
    await first('.lf-chapter-editor').waitFor();
    await page.waitForFunction(()=>effects.some(e=>e.name==='lf-chapter-editor'&&e.frames[0]?.translate==='0 -8px'));
    await settled();
    await demo('profile');
    await page.evaluate(()=>window.LorefyShareComposer.open({
      kind:'review',title:'Berserk',text:'A reader review',rating:4,profile:{name:'Lorefy',handle:'reader'},
      items:[{name:'Berserk',image:'/assets/home/berserk-home-v1.webp'}]
    }));
    await page.waitForFunction(()=>effects.some(e=>e.name==='lf-export-preview'&&e.frames[0]?.scale));
    await tap('.lf-export-tabs button:nth-child(2)');
    await page.waitForFunction(()=>document.querySelector('.lf-export-tabs button:nth-child(2)').getAttribute('aria-selected')==='true');
    await settled();
    console.log(lang,'work, chapter editor, export preview and panel');
    await demo('home');
    await tap('.lf-home-switch [data-view=community]');
    await first('.lf-community-post-like').waitFor();
    await settled();
    const like=first('.lf-community-post-like');
    if(await like.getAttribute('aria-pressed')==='true') {
      await like.tap();
      await page.waitForFunction(()=>document.querySelector('.lf-community-post-like').getAttribute('aria-pressed')==='false');
    }
    await like.tap();
    await page.waitForFunction(()=>!!document.querySelector('[data-lf-ink]'));
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(()=>!document.querySelector('[data-lf-ink]') && window.LorefyContinuity.reduced(window));
    await page.evaluate(()=>{window.effects.length=window.ink.length=0;});
    await tap('.lf-community-post-actions button:has(.lucide-bookmark)');
    await tap('.lf-nav-item[data-lorefy-tab="profile"]');
    await first('.lf-profile-section-tabs').waitFor();
    await settled();
    assert.deepEqual(await page.evaluate(()=>window.ink),[]);
    assert.deepEqual(await page.evaluate(()=>window.effects.filter(e=>JSON.stringify(e.frames).match(/translate|rotate|scale|clipPath/)).map(e=>e.name)),[]);
    assert.equal(await page.evaluate(()=>window.LorefyAlive.runtime.waiting()),0);
    console.log(lang,'live Reduce Motion, cleanup and fallback');
  } finally {await page.context().close();}
}

(async()=>{
  server.listen(0,'127.0.0.1');await once(server,'listening');
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.LOREFY_CHROMIUM_PATH||undefined});
    for(const [lang,width] of [['ar',390],['en',360]])await run(browser,'http://127.0.0.1:'+server.address().port,lang,width);
  } finally {await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});