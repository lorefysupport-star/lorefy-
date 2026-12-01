const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.LOREFY_QA_URL || 'http://127.0.0.1:8796';
const out = process.env.LOREFY_QA_OUT;

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [width,lang,mode] of [[320,'ar','dark'],[390,'ar','custom-light-51ad79'],[440,'en','light']]) {
      const en = lang === 'en';
      const ctx = await browser.newContext({viewport:{width,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
      await ctx.route('**/*', route=>new URL(route.request().url()).origin===base ? route.continue():route.abort());
      const page = await ctx.newPage();
      page.setDefaultTimeout(6500);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const url = base+'/output/library-workbench/qa/tester-app.html?preview=demo&demo=ready&qaTester=qa-tester-02&route=profile&adaptive=1&lang='+lang;
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.locator('.lf-profile-recent').waitFor();
      await page.evaluate(mode=>localStorage.setItem('lorefy.ui.theme.v1',mode),mode);
      await page.reload({waitUntil:'domcontentloaded'});
      await page.locator('.lf-app.'+(mode==='dark'?'is-dark':'is-light')).waitFor();
      const recent = page.locator('.lf-profile-recent');
      const work = recent.locator('.lf-profile-recent-work').first();
      await work.waitFor();
      const title = await work.locator('strong').innerText();
      assert.ok(title.trim());
      const heading = await recent.getByRole('heading').boundingBox();
      assert.ok(heading.x >= 16 && heading.x + heading.width <= width - 16, 'Activity heading keeps profile gutters');
      assert.ok(await work.evaluate(n=>n.getBoundingClientRect().height>=44 && !n.querySelector('button')));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      if (out) {
        fs.mkdirSync(out,{recursive:true});
        await recent.scrollIntoViewIfNeeded();
        await page.screenshot({path:path.join(out,`recent-${lang}-${width}.png`)});
      }
      await work.press('Enter');
      await page.locator('.lf-detail-page').waitFor();
      await page.goto(url,{waitUntil:'domcontentloaded'});
      const emptyGrid=page.locator('.lf-profile-top-characters-grid.is-empty');
      await emptyGrid.waitFor();
      const cta = emptyGrid.getByRole('button',{name:en?'Choose favorite characters':'اختر شخصياتك المفضلة',exact:true});
      await cta.click();
      await page.locator('.lf-profile-top-characters-editor').waitFor();
      await page.keyboard.press('Escape');
      await page.locator('.lf-profile-top-characters-editor').waitFor({state:'hidden'});
      await page.evaluate(()=>{
        if(LorefyBackend.mode!=='demo')throw Error('Browser test requires demo data');
        const profile={...LorefyPreviewReaders.findReader('qa-tester-01'),id:'profile-secondary-reader',follower_count:2};
        LorefyBackend.getPublicProfile=async()=>profile;
        LorefyBackend.listProfileFollowers=async()=>[
          {id:'fixture-a',name:'Reader with a long display name',username:'long_name_very_long_123'},
          {id:'fixture-b',name:'Second reader',username:'reader_two'}
        ];
        window.dispatchEvent(new CustomEvent('lorefy:open-reader-profile',{detail:profile}));
      });
      const followers = page.locator('.lf-reader-full [data-connection="followers"]');
      await followers.click();
      const dialog = page.getByRole('dialog');
      const rows = dialog.locator('.lf-reader-connection-row');
      await rows.nth(1).waitFor();
      assert.equal(await rows.locator('.lf-connection-avatar').count(),2);
      assert.equal(await rows.locator('.lf-profile-connection-copy bdi').count(),2);
      await page.keyboard.press('Escape');
      await dialog.waitFor({state:'hidden'});
      assert.ok(await followers.evaluate(n=>document.activeElement===n));
      assert.deepEqual(errors,[]);
      console.log('PASS',lang,width,mode,'recent, favorite characters and public followers');
      await ctx.close();
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
