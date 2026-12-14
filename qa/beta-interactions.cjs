// Isolated mobile lab sample, not a real-device FPS benchmark.
'use strict';
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { server } = require('../tools/lorefy-api-server');
const pw = require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');
const { profiles } = require('./tester-data');
const engine = process.env.LOREFY_BROWSER || 'chromium';
const median = list => Math.round([...list].sort((a,b)=>a-b)[Math.floor(list.length/2)]);
async function run(browser, origin, lang) {
  const page=await browser.newPage({hasTouch:true, isMobile:true, viewport:{width:390,height:844},
    serviceWorkers:'block', locale:lang==='ar'?'ar-SA':'en-US'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(9000);
  await page.route('**/*', r=>{
    const url=new URL(r.request().url());
    if (url.origin===origin && !url.pathname.startsWith('/api/')) return r.continue();
    if (r.request().resourceType()==='image') return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="80" height="120"/>'});
    return r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{items:[],data:[],results:[],docs:[],numFound:0}});
  });
  await page.addInitScript(({lang,reader})=>{
    localStorage.setItem('lorefy.ui.lang.v1',JSON.stringify(lang));
    const entries={library:reader.library_entries,progress:reader.progress,favorites:reader.favorite_work_ids};
    for (const [k,v] of Object.entries(entries)) localStorage.setItem('lorefy.user.'+k+'.v2',JSON.stringify(v));
    const lab=window.lab={inputs:[],slow:[]};
    if (PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')) {
      new PerformanceObserver(list=>{
        for (const f of list.getEntries()) lab.slow.push({ms:Math.round(f.duration), render:Math.round(f.styleAndLayoutStart?f.startTime+f.duration-f.styleAndLayoutStart:0),
          js:[...f.scripts].sort((a,b)=>b.duration-a.duration).slice(0,3).map(t=>[t.sourceURL.split('/').pop().split('?')[0],t.sourceFunctionName,Math.round(t.duration),t.sourceCharPosition])});
      }).observe({type:'long-animation-frame'});
    }
    document.addEventListener('click',e=>{
      const tab=e.target.closest('[data-lorefy-tab]')?.dataset.lorefyTab;
      if (!tab) return;
      const start=performance.now();
      function selected(){
        if (document.querySelector('.lf-nav-item.is-active')?.dataset.lorefyTab===tab)
          requestAnimationFrame(()=>lab.inputs.push({tab,ms:Math.round(performance.now()-start)}));
        else if(performance.now()-start<5000) requestAnimationFrame(selected);
      }
      requestAnimationFrame(selected);
    },true);
  },{lang,reader:profiles[0]});
  try {
    await page.goto(origin+'/index.html?preview=demo&demo=ready&adaptive=1&route=home',{waitUntil:'domcontentloaded'});
    await page.locator('.lf-nav-item').first().waitFor();
    const boot=await page.evaluate(()=>({ms:Math.round(performance.now()),tabs:[...document.querySelectorAll('.lf-nav-item')].map(t=>t.dataset.lorefyTab),demo:window.LorefyBackend.mode}));
    console.log(engine,lang,boot);
    assert.equal(boot.demo,'demo');
    const tabs=['profile','library','discover','home'];
    await page.waitForFunction(()=>window.LorefyContinuity?.runtime);
    const devtools=process.env.LOREFY_TRACE && engine==='chromium' ? await page.context().newCDPSession(page) : null;
    if(devtools) { await devtools.send('Profiler.enable');await devtools.send('Profiler.start'); }
    let count=0;
    for(let cycle=0;cycle<3;cycle++)for (const name of tabs) {
      await page.locator('.lf-nav-item[data-lorefy-tab="'+name+'"]').tap();
      await page.waitForFunction(i=>window.lab.inputs.length>=i,++count);
      await page.waitForFunction(()=>!window.LorefyContinuity.runtime.active());
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    }
    if (devtools) {
      const { profile }=await devtools.send('Profiler.stop');
      require('node:fs').writeFileSync(process.env.LOREFY_TRACE+'-'+lang+'.cpuprofile', JSON.stringify(profile));
    }
    const report=await page.evaluate(()=>window.lab);
    const ms=report.inputs.map(v=>v.ms);
    console.log(JSON.stringify({lang,ms,median:median(ms),max:Math.max(...ms),slowFrames:report.slow.length,slowest:report.slow.sort((a,b)=>b.ms-a.ms).slice(0,5),errors:errors.slice(0,3)}));
    assert.deepEqual(errors,[]);
  } finally {await page.context().close();}
}
(async()=>{
  server.listen(0,'127.0.0.1');await once(server,'listening');
  let browser;
  try{
    browser=await pw[engine].launch();
    for(const lang of ['ar','en'])await run(browser,'http://127.0.0.1:'+server.address().port,lang);
  } finally {await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
