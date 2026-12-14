const assert = require('node:assert/strict');
const path = require('node:path');
const { server } = require('../tools/lorefy-api-server.js');
const { chromium } = require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  async function demo(page, route, lang = 'ar') {
    await page.goto(origin + '/output/library-workbench/qa/tester-app.html?qaTester=qa-tester-02&preview=demo&demo=ready&adaptive=1&lang=' + lang + '&route=' + route, { waitUntil: 'domcontentloaded' });
  }
  async function theme(page, value, classes) {
    await page.locator('.lf-app').waitFor();
    await page.evaluate(v => localStorage.setItem('lorefy.ui.theme.v1', v), value);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('.lf-app' + classes).waitFor();
  }
  let browser;
  const failures = [];
  try {
    browser = await chromium.launch();
    for (const [name, fn] of [
      ['thread to profile and back', async page => {
        await demo(page, 'home&view=community&postDemo=1');
        await page.locator('.lf-community-post-replies').first().click();
        const thread = page.getByRole('dialog', { name: 'محادثة المنشور' });
        await thread.getByRole('textbox').fill('مسودة اختبار');
        await thread.locator('.lf-community-thread-replies .lf-community-post-author').first().click();
        await page.locator('.lf-reader-back').click({ timeout: 3000 });
        assert.equal(await thread.getByRole('textbox').inputValue(), 'مسودة اختبار');
        assert.ok(await thread.evaluate(n => n.contains(document.activeElement)));
      }],
      ['reaction names on first render', async page => {
        await page.addInitScript(() => {
          new MutationObserver((_, observer) => {
            const row = document.querySelector('.lf-community-review-post.lf-review-card');
            if (!row) return;
            window.__reviewNamesAtMount = [...row.querySelectorAll('.lf-community-like-button,.lf-community-dislike-button')].map(b => b.getAttribute('aria-label'));
            observer.disconnect();
          }).observe(document, { childList: true, subtree: true });
        });
        await demo(page, 'home&view=community');
        await page.waitForFunction(() => window.__reviewNamesAtMount);
        const names = await page.evaluate(() => window.__reviewNamesAtMount);
        assert.ok(names.length >= 2 && names.every(Boolean), JSON.stringify(names));
      }],
      ['login terms and privacy', async page => {
        await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' });
        await page.locator('a[href="terms.html"]').waitFor();
        await page.locator('a[href="privacy-policy.html"]').waitFor();
        await page.locator('a[href="terms.html"]').click();
        await page.waitForURL('**/terms.html');
        await page.goBack();
        await page.locator('a[href="privacy-policy.html"]').click();
        await page.waitForURL('**/privacy-policy.html');
      }],
      ['library format visible and add search returns', async page => {
        await page.setViewportSize({ width:320, height:700 });
        await demo(page, 'library');
        const select = page.getByRole('combobox', { name: 'نوع العمل' });
        await select.waitFor();
        const option = await select.locator('option:not([value=""])').first().getAttribute('value');
        await select.selectOption(option);
        await page.getByRole('button', { name: 'إضافة عمل', exact: true }).click();
        await page.getByRole('button', { name: 'إلغاء', exact: true }).waitFor();
        await page.getByRole('button', { name: 'إلغاء', exact: true }).click();
        assert.equal(await select.inputValue(), option);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
      }],
      ['work actions appear once', async page => {
        await demo(page, 'detail&novel=mal-manga-26-hunter-x-hunter');
        await page.locator('.lf-chapter-more').click();
        assert.equal(await page.locator('.lf-chapter-quick-actions > :is(.lf-chapter-quick-characters,.lf-chapter-quick-cover)').count(), 0);
        assert.equal(await page.getByRole('menuitem', { name: 'تغيير الغلاف' }).count(), 1);
      }],
      ['cover fallback keeps work open and retries failed covers together', async page => {
        await demo(page, 'library');
        const group = page.getByRole('button', { name: 'إعادة تحميل الأغلفة', exact: true });
        const failed = page.locator('.lf-library-grid [data-cover-state="error"]');
        await failed.nth(1).waitFor();
        assert.ok(await failed.first().locator('.lf-cover-message > span').isHidden());
        assert.ok(await page.locator('.lf-library-grid .lf-cover-open').first().isVisible());
        await group.waitFor();
        await page.evaluate(() => {
          window.__retried = new Set();
          document.addEventListener('click', event => {
            const retry = event.target.closest('.lf-cover-retry');
            if (retry) window.__retried.add(retry);
          }, true);
        });
        await group.click();
        assert.ok(await page.evaluate(() => window.__retried.size >= 2));
      }],
      ['search tap targets at 320px', async page => {
        await page.setViewportSize({ width:320, height:700 });
        await demo(page, 'search');
        for (const name of ['العودة إلى استكشف', 'الأعلى تقييماً', 'الأشهر', 'الأحدث']) {
          const box = await page.getByRole('button', { name, exact:true }).boundingBox();
          assert.ok(box && box.width >= 44 && box.height >= 44, JSON.stringify({name,...box}));
        }
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
      }],
      ['edit favorite cover touch target', async page => {
        await demo(page, 'profile');
        await page.locator('.lf-profile-top-works-head button').click();
        const box = await page.locator('.lf-top-works-editor-cover-action').boundingBox();
        assert.ok(box && box.width >= 44 && box.height >= 44, JSON.stringify(box));
      }],
      ['notification empty copy changes with category', async page => {
        await demo(page, 'home');
        await page.getByRole('button', { name: 'الإشعارات', exact: true }).click();
        await page.getByRole('tab', { name: 'الردود' }).click();
        await page.getByText('لا توجد ردود بعد', { exact: true }).waitFor();
        await page.getByRole('tab', { name: 'الإعجابات' }).click();
        await page.getByText('لا توجد إعجابات بعد', { exact: true }).waitFor();
      }],
      ['English light work menu and reading actions fit at 320px', async page => {
        await page.setViewportSize({width:320,height:700});
        await demo(page, 'detail&novel=mal-manga-26-hunter-x-hunter','en');
        await theme(page,'light','.is-light');
        assert.equal(await page.locator('html').getAttribute('dir'), 'ltr');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
        await page.locator('.lf-chapter-more').click();
        await page.getByRole('menuitem',{name:'Change cover',exact:true}).waitFor();
        await page.getByRole('menuitem',{name:'Rate characters',exact:true}).waitFor();
        await page.keyboard.press('Escape');
        assert.ok(await page.locator('.lf-chapter-more').evaluate(n=>n===document.activeElement));
      }],
      ['custom light library at tablet width', async page => {
        await page.setViewportSize({width:768,height:1024});
        await demo(page, 'library');
        await theme(page,'custom-light-51ad79','.is-light.is-custom');
        const select = page.getByRole('combobox',{name:'نوع العمل'});
        await select.waitFor();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),768);
        await page.getByRole('button',{name:'خيارات العرض',exact:true}).click();
        await page.getByRole('combobox',{name:'ترتيب المكتبة'}).waitFor();
      }]
    ]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
      await ctx.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      const page = await ctx.newPage();
      page.setDefaultTimeout(3600);
      try {
        await fn(page);
        if (process.env.LOREFY_QA_SHOTS) await page.screenshot({path:path.join(process.env.LOREFY_QA_SHOTS, name.replaceAll(' ', '-') + '.png')});
        console.log('PASS', name);
      }
      catch (error) { failures.push(name); console.error('FAIL', name, error.message); }
      await ctx.close();
    }
    assert.deepEqual(failures, []);
  } finally {
    await browser?.close();
    server.closeAllConnections();
    server.close();
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
