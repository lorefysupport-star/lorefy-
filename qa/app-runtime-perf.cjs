const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium} = require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');
const {server} = require('../tools/lorefy-api-server');
const samples = Number(process.env.LOREFY_PERF_RUNS || 3);

function summarize(profile) {
  const nodes = new Map(profile.nodes.map(node=>[node.id,node.callFrame]));
  const sums = new Map();
  profile.samples.forEach((id,i)=>{
    const frame=nodes.get(id);
    if(!frame.url.includes('/'))return;
    const key=(frame.functionName||'(anonymous)')+' '+frame.url.split('/').pop().split('?')[0]+':'+(frame.lineNumber+1);
    sums.set(key,(sums.get(key)||0)+profile.timeDeltas[i]/1000);
  });
  return [...sums].sort((a,b)=>b[1]-a[1]).slice(0,20).map(([name,ms])=>[name,Math.round(ms)]);
}

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  const results=[];
  try {
    browser=await chromium.launch();
    for(let i=0;i<samples;i++){
      const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
      await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
      const page=await context.newPage(),errors=[],nav=[];
      page.setDefaultTimeout(22000);
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(()=>{
        window.__perfTasks=[];
        new PerformanceObserver(list=>window.__perfTasks.push(...list.getEntries().map(e=>Math.round(e.duration))))
          .observe({type:'longtask',buffered:true});
        localStorage.setItem('lorefy.ui.theme.v1','custom-light-df7134');
      });
      const cdp=await context.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
      await cdp.send('Performance.enable');
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.start');
      const start=Date.now();
      const painted=async selector=>{
        await page.locator(selector).first().waitFor();
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      };
      await page.goto(origin+'/index.html?preview=demo&demo=ready&adaptive=1&route=home&postDemo=1',{waitUntil:'commit'});
      await painted('.lf-home-feed-tabs');
      const bootMs=Date.now()-start;
      const dock=page.locator('.lf-bottom-nav .lf-nav-item');
      for(const [index,selector] of [[1,'.lf-explore-tabs'],[2,'.lf-library-page'],[3,'.lf-profile-section-tabs'],[0,'.lf-home-feed-tabs']]){
        const at=Date.now();
        await dock.nth(index).click();
        await painted(selector);
        nav.push(Date.now()-at);
      }
      const frames=await page.evaluate(async()=>{
        const host=document.querySelector('.lf-home-screen');
        const ticks=[];
        let last=await new Promise(resolve=>requestAnimationFrame(resolve));
        for(let i=0;i<45;i++){
          host.scrollTo({top:host.scrollTop+12,behavior:'instant'});
          const now=await new Promise(resolve=>requestAnimationFrame(resolve));
          ticks.push(now-last);last=now;
        }
        return {over34:ticks.filter(ms=>ms>34).length,worst:Math.round(Math.max(...ticks))};
      });
      const {metrics}=await cdp.send('Performance.getMetrics');
      const {profile}=await cdp.send('Profiler.stop');
      const row={bootMs,nav,frames,longTasks:await page.evaluate(()=>window.__perfTasks),
        metrics:Object.fromEntries(metrics.filter(m=>['ScriptDuration','TaskDuration','LayoutCount','RecalcStyleCount'].includes(m.name)).map(m=>[m.name,m.value])),
        hottest:summarize(profile)};
      assert.deepEqual(errors,[]);
      results.push(row);
      console.log(JSON.stringify(row));
      const homeScroller=page.locator('.lf-home-screen');
      const saved=await homeScroller.evaluate(node=>node.scrollTop);
      assert.ok(saved>100,'the Home fixture must scroll before leaving');
      await dock.nth(1).click();
      await painted('.lf-explore-tabs');
      await dock.nth(0).click();
      await painted('.lf-home-feed-tabs');
      await page.waitForFunction(target=>Math.abs(document.querySelector('.lf-home-screen').scrollTop-target)<=2,saved);
      assert.deepEqual(errors,[]);
      await context.close();
    }
    if(process.env.LOREFY_PERF_OUT)fs.writeFileSync(process.env.LOREFY_PERF_OUT,JSON.stringify(results,null,2));
  }finally{
    if(browser)await browser.close();
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
