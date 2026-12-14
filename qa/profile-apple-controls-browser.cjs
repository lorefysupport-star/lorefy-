const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.LOREFY_QA_URL || 'http://127.0.0.1:8796';
const out = process.env.LOREFY_QA_OUT;
const layouts = ['normal', 'immersive', 'reader'];
const entries = [[320, 700, 'ar', 'dark'], [390, 844, 'ar', 'custom-light-51ad79'], [440, 956, 'en', 'light']];

async function target(locator, width) {
  const box = await locator.boundingBox();
  assert.ok(box && box.width >= 44 && box.height >= 44, JSON.stringify(box));
  assert.ok(box.x >= -1 && box.x + box.width <= width + 1, JSON.stringify(box));
  return box;
}
async function shot(page, name) {
  if (out) {
    fs.mkdirSync(out, { recursive:true });
    await page.screenshot({ path:path.join(out, name + '.png'), animations:'disabled' });
  }
}
(async () => {
  const browser = await chromium.launch();
  try {
    const errors = [];
    for (const [width, height, lang, theme] of entries) {
      const en = lang === 'en';
      const context = await browser.newContext({ viewport:{width,height}, serviceWorkers:'block', reducedMotion:'reduce' });
      await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      page.setDefaultNavigationTimeout(20000);
      page.on('pageerror', e => errors.push(e.message));
      const url = base + '/output/library-workbench/qa/tester-app.html?preview=demo&demo=ready&qaTester=qa-tester-02&adaptive=1&decorationLab=1&route=profile&lang=' + lang;
      await page.goto(url, {waitUntil:'domcontentloaded'});
      await page.locator('.lf-profile-favorites.lf-profile-overview-content').waitFor();
      for (const layout of layouts) {
        await page.evaluate(({layout,theme})=>{
          if (LorefyBackend.mode !== 'demo') throw Error('QA requires an isolated demo');
          localStorage.setItem('lorefy.user.profileLayout.v1', JSON.stringify(layout));
          localStorage.setItem('lorefy.ui.theme.v1', theme);
          localStorage.setItem('lorefy.library.view.v1', 'showcase');
        }, {layout,theme});
        await page.goto(url, {waitUntil:'domcontentloaded'});
        const owner = page.locator('.lf-profile-page:not(.lf-reader-full)[data-profile-layout="' + layout + '"]');
        await owner.waitFor();
        const edit = owner.locator('.lf-profile-primary-edit');
        await edit.waitFor();
        const editBox = await target(edit,width);
        assert.ok(editBox.width <= 146, 'Edit stays compact: '+editBox.width);
        assert.ok(await edit.locator('svg').isVisible(), 'Edit keeps its icon in every layout');
        assert.ok(await edit.evaluate(n=>parseFloat(getComputedStyle(n).borderTopLeftRadius)>=18));
        assert.equal((await edit.innerText()).trim(), en ? 'Edit profile' : 'تعديل الملف');
        await shot(page, 'owner-' + layout + '-' + lang + '-' + width);
        await edit.click();
        await page.getByRole('dialog').getByRole('tab').first().waitFor();
        await page.keyboard.press('Escape');
        await page.getByRole('dialog').waitFor({state:'hidden'});
        assert.equal(await edit.evaluate(n=>n===document.activeElement),true);
        const tabs = owner.locator('.lf-profile-section-tabs');
        const works = owner.locator('.lf-profile-favorites:not(.lf-profile-top-characters-grid)').first();
        if(layout==='immersive' && width===320){
          const dock=await page.locator('.lf-bottom-nav').boundingBox(), bar=await tabs.boundingBox();
          assert.ok(bar.y+bar.height <= dock.y, 'Short header keeps the complete tab bar above the dock');
        }
        const metrics = owner.locator('.lf-profile-metric-action:visible');
        assert.equal(await metrics.count(),4);
        await target(metrics.first(),width);
        const activeStyle = await tabs.locator('[aria-selected="true"]').evaluate(n=>{
          const style=getComputedStyle(n);
          return [style.backgroundColor,style.boxShadow];
        });
        assert.equal(activeStyle[0],'rgba(0, 0, 0, 0)');
        assert.match(activeStyle[1], /0px -2px 0px 0px inset/);
        assert.ok(await tabs.locator('[aria-selected="false"]').evaluateAll(items=>items.every(n=>getComputedStyle(n).boxShadow==='none')));
        await tabs.getByRole('tab').nth(1).click();
        const folder = owner.locator('.lf-profile-folder').first();
        await folder.waitFor();
        await works.waitFor({state:'hidden'});
        const preview = folder.locator('.lf-profile-folder-stage');
        assert.ok((await preview.boundingBox()).height >= 70, 'The folder silhouette is recognizable');
        assert.ok(await preview.locator('.lf-profile-folder-glass').isVisible());
        assert.ok(await folder.locator('.lf-profile-folder-visibility').isVisible());
        await page.waitForFunction(()=>{
          const header=document.querySelector('.lf-profile-section-panel:not([hidden]) .lf-profile-section-head');
          const dock=document.querySelector('.lf-bottom-nav');
          return header && dock && header.getBoundingClientRect().bottom + 46 < dock.getBoundingClientRect().top;
        });
        await shot(page, 'lists-' + layout + '-' + lang + '-' + width);
        await tabs.getByRole('tab').nth(2).click();
        const reviews=owner.locator('[data-activity-filter="review"]');
        await reviews.click();
        await works.waitFor({state:'hidden'});
        assert.equal(await reviews.getAttribute('aria-pressed'),'true');
        assert.ok(await reviews.evaluate(n=>n===document.activeElement));
        await shot(page, 'activity-' + layout + '-' + lang + '-' + width);
        await tabs.getByRole('tab').nth(0).click();
        await works.waitFor();
        await owner.getByRole('button',{name:en?/\d+ Followers$/:/\d+ متابع$/}).click();
        await page.getByRole('dialog').waitFor();
        await page.keyboard.press('Escape');
        await page.getByRole('dialog').waitFor({state:'hidden'});
        await page.evaluate(async ({layout,theme})=>{
          const art = await fetch('/assets/home/berserk-home-v1.webp').then(r=>r.blob()).then(blob=>new Promise(resolve=>{const f=new FileReader();f.onload=()=>resolve(f.result);f.readAsDataURL(blob);}));
          const reader={...LorefyPreviewReaders.findReader('qa-tester-01'),id:'apple-profile-'+layout,username:'reader_test',name:'Reader with a long display name',bio:'Local reading fixture',profile_layout:layout,library_view:'showcase',theme,banner:art,avatar:art,follower_count:9,is_following:false,favorite_work_ids:LorefyMangaData.slice(0,3).map(w=>w.id)};
          reader.custom_work_covers=Object.fromEntries(reader.favorite_work_ids.map(id=>[id,art]));
          LorefyBackend.getPublicProfile=async()=>reader;
          LorefyBackend.toggleProfileFollow=(_, following)=>new Promise((resolve,reject)=>{window.finishProfileFollow=()=>resolve(following);window.failProfileFollow=()=>reject(Error('offline fixture'));});
          window.dispatchEvent(new CustomEvent('lorefy:open-reader-profile',{detail:reader}));
        }, {layout,theme});
        const visitor=page.locator('.lf-reader-full[data-profile-layout="'+layout+'"]');
        const follow=visitor.locator('.lf-reader-follow');
        await follow.waitFor();
        assert.equal(await visitor.locator('.lf-reader-back').count(),1);
        await page.waitForFunction(()=>document.querySelector('.lf-reader-follow')?.getAttribute('aria-pressed') === 'false');
        const before=await target(follow,width);
        const copy=await follow.innerText();
        await follow.focus();
        await page.keyboard.press('Enter');
        assert.equal(await follow.getAttribute('aria-busy'),'true');
        assert.equal(await follow.evaluate(n=>n===document.activeElement),true);
        assert.equal(await follow.innerText(),copy);
        const pending=await target(follow,width);
        assert.equal(pending.width,before.width);
        assert.equal(pending.height,before.height);
        await page.evaluate(()=>window.failProfileFollow());
        await visitor.locator('.lf-reader-follow-error').waitFor();
        assert.equal(await follow.getAttribute('aria-pressed'),'false');
        await follow.click();
        await page.evaluate(()=>window.finishProfileFollow());
        await page.waitForFunction(()=>document.querySelector('.lf-reader-follow')?.getAttribute('aria-pressed')==='true');
        assert.equal(await visitor.locator('[data-connection="followers"] strong').innerText(),'10');
        await follow.hover();
        assert.ok(await follow.evaluate(button=>getComputedStyle(button).backgroundColor!==getComputedStyle(button.querySelector('span:last-child')).color));
        await shot(page, 'visitor-' + layout + '-' + lang + '-' + width);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        await visitor.locator('.lf-reader-back').click();
        await visitor.waitFor({state:'detached'});
      }
      await context.close();
      console.log('PASS',lang,width,theme,layouts.join(','));
    }
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
})().catch(e=>{ console.error(e); process.exitCode=1; });
