const assert=require('node:assert/strict');
const {chromium}=require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');
const {server}=require('../tools/lorefy-api-server');
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.LOREFY_QA_URL || 'http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch();
  try{
    for(const [lang,width] of [['ar',320],['en',390]]){
      const page=await browser.newPage({viewport:{width,height:780},serviceWorkers:'block'});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/*',route=>{
        const url=new URL(route.request().url());
        return url.origin===base&&!url.pathname.startsWith('/api/')?route.continue():route.abort();
      });
      await page.addInitScript(lang=>localStorage.setItem('lorefy.ui.lang.v1',JSON.stringify(lang)),lang);
      await page.goto(base+'/index.html?preview=demo&demo=ready&route=discover',{waitUntil:'domcontentloaded'});
      await page.locator('#explore-tab-browse').click();
      await page.locator('.lf-explore-category').filter({hasText:lang==='ar'?'مانجا':'Manga'}).first().click();
      const dialog=page.locator('.lf-explore-dialog'),chip=page.locator('.lf-explore-applied button');
      async function backFromWork() {
        const detail=page.locator('[data-screen-label="detail"]');
        const back=detail.locator('.lf-navigation-back.lf-work-hero-control');
        await back.waitFor();
        await detail.evaluate(n=>Promise.all(n.getAnimations().map(a=>a.finished.catch(()=>{}))));
        await back.click();
        await detail.waitFor({state:'hidden'});
      }
      await page.locator('.lf-explore-format-filter').click();
      const completed = dialog.getByRole('button',{name:lang==='ar'?'مكتمل':'Completed',exact:true});
      const rating = dialog.getByRole('button',{name:lang==='ar'?'الأعلى تقييماً':'Top rated',exact:true});
      await completed.click();
      await rating.click();
      await dialog.locator('.lf-explore-save').click();
      const card=page.locator('.lf-explore-format-grid .lf-explore-work-open').nth(10);
      await card.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}));
      // The cover enters from below. Measure its position once the transition settles.
      await card.evaluate(n => Promise.all(n.closest('article').getAnimations().map(a => a.finished.catch(() => {}))));
      const title=await card.getAttribute('title'), before=await card.evaluate(n=>n.getBoundingClientRect().top);
      await card.click();
      await backFromWork();
      await chip.waitFor();
      await card.evaluate(n => Promise.all(n.closest('article').getAnimations().map(a => a.finished.catch(() => {}))));
      assert.equal(await card.getAttribute('title'),title);
      assert.ok(Math.abs(await card.evaluate(n=>n.getBoundingClientRect().top)-before)<12,'format scroll restored');
      await page.locator('.lf-explore-format-filter').click();
      assert.equal(await completed.getAttribute('aria-pressed'),'true');
      assert.equal(await rating.getAttribute('aria-pressed'),'true');
      await dialog.locator('.lf-explore-icon').click();
      await chip.click();
      assert.equal(await chip.count(),0);
      await page.locator('.lf-explore-format-filter').click();
      assert.equal(await completed.getAttribute('aria-pressed'),'false');
      await dialog.locator('.lf-explore-icon').click();
      await page.locator('.lf-explore-header > button').first().click();
      await page.locator('input[type=search]:visible').first().fill('the');
      await page.locator('.lf-explore-search-more').click();
      const extra=page.locator('.lf-design-search-grid .lf-explore-work-open').nth(40);
      await extra.click();
      await backFromWork();
      await extra.waitFor();
      assert.equal(await page.locator('input[type=search]:visible').first().inputValue(),'the');
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('PASS: '+lang+' '+width+'px, format filters, sort, scroll and expanded search');
    }
  }finally{await browser.close();server.close();}
})().catch(error=>{server.close();console.error(error);process.exitCode=1;});
