// Run from the repository root with Playwright (or LOREFY_PLAYWRIGHT_MODULE).
// Starts an ephemeral loopback server. Only synthetic data in fresh browser contexts.
'use strict';
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { chromium, webkit } = require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');
const { server } = require('../tools/lorefy-api-server.js');
const { profiles } = require('./tester-data.js');

async function checkScreen(browser, origin, { lang, theme, width, height }) {
  const context = await browser.newContext({
    viewport: { width, height }, hasTouch: true, isMobile: true, serviceWorkers: 'block',
    colorScheme: theme, locale: lang === 'ar' ? 'ar-SA' : 'en-US'
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(10000);
    let offlineMedia = false;
    await context.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin === origin && !url.pathname.startsWith('/api/')) return route.continue();
      if (request.resourceType() === 'image') {
        if (offlineMedia) return route.fulfill({status:502, body:'Unavailable'});
        return route.fulfill({ contentType:'image/svg+xml', body:'<svg xmlns="http://www.w3.org/2000/svg" width="80" height="120"/>' });
      }
      return route.fulfill({
        headers: { 'Access-Control-Allow-Origin':'*' },
        json: { items:[], docs:[], data:[], results:[], numFound:0, totalItems:0 }
      });
    });
    const reader = profiles[0];
    await page.addInitScript(({lang,theme,seed}) => {
      if (!sessionStorage.getItem('audit-started')) {
        sessionStorage.setItem('audit-started', '1');
        localStorage.setItem('lorefy.ui.lang.v1', JSON.stringify(lang));
        localStorage.setItem('lorefy.ui.theme.v1', theme);
      }
      // Seed the first library visit after guest initialization, never a reload.
      if (new URLSearchParams(location.search).get('route') !== 'library' || sessionStorage.getItem('library-seeded')) return;
      sessionStorage.setItem('library-seeded', '1');
      for (const [key, value] of Object.entries(seed)) localStorage.setItem('lorefy.user.' + key + '.v2', JSON.stringify(value));
    }, {lang,theme,seed:{library:reader.library_entries, progress:reader.progress, favorites:reader.favorite_work_ids}});
    const first = selector => page.locator(selector).first();
    const click = selector => first(selector).click();
    const demo = async route => {
      await page.goto(origin + '/index.html?preview=demo&demo=ready&adaptive=1&route=' + route, {waitUntil:'domcontentloaded'});
      await first('.lf-nav-item').waitFor();
      assert.equal(await page.evaluate(() => window.LorefyBackend?.mode), 'demo');
    };
    const stored = key => page.evaluate(key => JSON.parse(localStorage.getItem('lorefy.user.' + key) || '{}'), key);
    const fits = async selector => {
      await first(selector).waitFor();
      await page.waitForFunction(selector => {
        const node = document.querySelector(selector);
        if (!node) return false;
        const box = node.getBoundingClientRect();
        return box.width > 0 && box.left >= -1 && box.right <= innerWidth + 1 && node.scrollWidth <= node.clientWidth + 1;
      }, selector);
    };
    const hit = async selector => {
      await first(selector).waitFor();
      await page.waitForFunction(selector => {
        const node = document.querySelector(selector);
        if (!node) return false;
        const r = node.getBoundingClientRect();
        return r.width >= 40 && r.height >= 40 && node.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      }, selector);
    };
    // Wait for each moving target to settle before tapping on a touch viewport.
    const tapWorkControl = async selector => {
      await first(selector).scrollIntoViewIfNeeded();
      await hit(selector);
      await page.waitForFunction(async selector => {
        const target = document.querySelector(selector);
        if (!target) return false;
        const pos = target.getBoundingClientRect();
        for (let i = 0; i < 4; i++) {
          await new Promise(requestAnimationFrame);
          const rect = target.getBoundingClientRect();
          if (!target.isConnected || rect.x !== pos.x || rect.y !== pos.y) return false;
        }
        return target.contains(document.elementFromPoint(pos.x + pos.width/2, pos.y + pos.height/2));
      }, selector);
      await first(selector).tap();
    };
    // One synthetic shard failure, then real pages served by the local preview.
    const endpoint = '**/api/catalog/expanded?*';
    const shard = '**/output/api-catalog/book.json';
    const calls = [];
    await page.route(endpoint, route => {
      const url = new URL(route.request().url());
      assert.equal(url.origin, origin);
      if (url.searchParams.get('type') === 'كتاب') calls.push(url.searchParams.get('page'));
      return route.continue();
    });
    await page.route(shard, route => {
      calls.push('bundle');
      return calls.length===1 ? route.fulfill({status:503,body:'Offline'}) : route.continue();
    });
    await demo('profile');
    // Complete the real bundled manifest check before navigating away from this document.
    const manifest = await page.evaluate(() => window.LorefyCatalogUpdater.maybeCheck());
    assert.equal(manifest.error, undefined);
    assert.equal(await page.evaluate(() => window.LorefyCatalogUpdater.state().status), 'ready');
    await page.waitForFunction(() => !!window.LorefyApiCatalog?.loadExpandedType);
    const expansion = await page.evaluate(async () => {
      const run = () => LorefyApiCatalog.loadExpandedType('Book', {target:2, expandedPageSize:1, force:true});
      const remote = await run(), local = await run();
      return [remote.coverage,local.coverage];
    });
    assert.deepEqual(expansion,[2,2]);
    assert.deepEqual(calls,['bundle','1','2','bundle']);
    await page.unroute(shard);
    await page.unroute(endpoint);
    console.log(lang,'local catalog fallback and bundle recovery');
    // Simulate a media outage, then reconnect without changing the highlighted work.
    offlineMedia = true;
    await demo('discover');
    for (const [area, poster, art] of [
      ['.lf-explore-feature', '.lf-explore-feature-poster', '.lf-explore-immersive-art'],
      ['.lf-detail-page', '.lf-work-poster', '.lf-work-hero-art']
    ]) {
      const pair = page.locator(area);
      await pair.locator(art+' [data-cover-state="error"]').first().waitFor({state:'attached'});
      const action = pair.locator(poster+' > .lf-cover-retry');
      await action.waitFor();
      assert.equal(await pair.locator(poster+' > .lf-cover-retry:visible, .lf-explore-art-retry:visible, .lf-work-hero-retry:visible').count(),1);
      offlineMedia = false;
      await action.click();
      for (const slot of [poster,art]) {
        await pair.locator(slot+' [data-cover-state="ready"]').first().waitFor({state:'attached'});
      }
      assert.equal(await pair.locator(poster+' > .lf-cover-retry, .lf-explore-art-retry, .lf-work-hero-retry').count(),0);
      if (area === '.lf-explore-feature') {
        offlineMedia = true;
        // Reload offline to avoid reusing the already decoded spotlight image.
        await demo('discover');
        await click('.lf-exp-feature-cta');
      }
    }
    console.log(lang, 'one retry restores cover and artwork on Explore and work details');
    await page.setViewportSize({width:320, height:568});
    await demo('discover');
    await hit('.lf-explore-header .lf-explore-icon');
    await hit('.lf-exp-feature-cta');
    await hit('.lf-explore-feature-controls button');
    const bottomEdge = await first('.lf-explore-feature').evaluate(n => n.getBoundingClientRect().bottom);
    const navTop = await first('.lf-bottom-nav').evaluate(n => n.getBoundingClientRect().top);
    assert.ok(bottomEdge <= navTop, 'Spotlight overlaps the tab bar at 320 × 568');
    await click('.lf-explore-header .lf-explore-icon');
    await first('.lf-exp-sheet-pill').waitFor();
    await page.keyboard.press('Escape');
    await first('.lf-exp-sheet-pill').waitFor({state:'hidden'});
    await click('.lf-design-inline-search input');
    await first('.lf-explore-search-filter').waitFor();
    await page.keyboard.press('Escape');
    await first('.lf-explore-search-filter').waitFor({state:'hidden'});
    await hit('.lf-explore-header .lf-explore-icon');
    await page.setViewportSize({width,height});
    console.log(lang, 'compact spotlight, preferences and search at 320 × 568');
    await demo('home');
    await page.waitForFunction(expected => document.documentElement.lang === expected, lang);
    await click('.lf-social-header .lf-icon-button');
    await click('.lf-inbox-refresh');
    const filters = page.locator('.lf-inbox-filters [role=tab]');
    assert.equal(await filters.count(), 7);
    await filters.nth(1).click();
    assert.equal(await first('.lf-notifications-page').getAttribute('data-inbox-filter'), 'unread');
    await filters.nth(1).press('Home');
    assert.equal(await first('.lf-notifications-page').getAttribute('data-inbox-filter'), 'all');
    await click('.lf-notifications-page .lf-navigation-back');
    await first('.lf-notifications-page').waitFor({state:'hidden'});
    console.log(lang, 'inbox refresh, filters and back');
    await click('.lf-community-compose-fab');
    const body = first('.lf-community-compose-text');
    const message = 'هذه مسودة لتجربة نهاية السطر. A draft with mixed scripts. '.repeat(4);
    await body.fill(message);
    await fits('.lf-community-composer-main');
    await fits('.lf-community-compose-text');
    await click('.lf-compose-thread-add');
    await fits('.lf-composer-editor-body');
    assert.equal(await body.inputValue(), message);
    const part = first('.lf-compose-thread-part textarea');
    await part.fill('Second paragraph');
    await click('.lf-community-compose-poll');
    const options = page.locator('.lf-community-poll-builder-row input');
    await options.first().fill('Option A');
    await click('.lf-community-compose-close');
    await click('.lf-community-compose-fab');
    assert.equal(await body.inputValue(), message);
    assert.equal(await part.inputValue(), 'Second paragraph');
    assert.equal(await options.first().inputValue(), 'Option A');
    assert.equal(await first('.lf-community-compose-submit').isDisabled(), true);
    await click('.lf-community-compose-audience');
    await click('.lf-composer-audience-opt:last-child');
    await demo('home');
    await click('.lf-community-compose-fab');
    await click('.lf-composer-drafts-btn');
    await click('.lf-composer-draft-item-open');
    assert.equal(await part.inputValue(), 'Second paragraph');
    assert.equal(await options.first().inputValue(), 'Option A');
    await options.last().fill('Option B');
    assert.equal(await first('.lf-community-compose-submit').isEnabled(), true);
    console.log(lang, 'composer, thread and incomplete poll draft');

    await demo('library');
    const checkBook = (index, title) => page.waitForFunction(({index,title}) => {
      const grid = document.querySelector('.lf-library-grid');
      const card = grid?.querySelector('[data-center=true]');
      if (!card || Number(grid.dataset.index) !== index) return false;
      const a = grid.getBoundingClientRect(), b = card.getBoundingClientRect();
      return Math.abs((a.x + a.width / 2) - (b.x + b.width / 2)) < 2
        && document.querySelector('.lf-scene-edit')?.getAttribute('aria-label')?.includes(title);
    }, {index,title});
    await hit('.lf-scene-edit');
    await checkBook(0,'Pride and Prejudice');
    await click('.lf-scene-tools button:last-child');
    await checkBook(1,'Nineteen Eighty-Four');
    for (const viewport of [{width:568,height:320},{width,height}]) {
      await page.setViewportSize(viewport);
      await hit('.lf-scene-edit');
      await page.waitForFunction(() => {
        const items = [...document.querySelectorAll('.lf-nav-item')];
        return items.length === 4 && items.every(button => {
          const r = button.getBoundingClientRect();
          return button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        });
      });
      await checkBook(1,'Nineteen Eighty-Four');
    }
    await click('.lf-scene-tools button:first-child');
    await checkBook(0,'Pride and Prejudice');
    console.log(lang, 'landscape and portrait controls preserve selected book');
    await click('.lf-scene-edit');
    await click('.lf-status-choices [data-status-index="0"]');
    const position = first('#lf-place-page');
    await position.fill('2e5');
    assert.equal(await first('.lf-status-studio .lf-studio-primary').isDisabled(), true);
    await position.fill('١٣');
    await click('.lf-place-step:last-child');
    assert.equal(await position.inputValue(), '14');
    await first('#lf-place-volume').fill('۲');
    await click('.lf-status-studio .lf-studio-primary');
    await first('.lf-status-studio').waitFor({state:'hidden'});
    await demo('library');
    const updated = (await stored('progress.v2'))['n-pride-and-prejudice'];
    assert.equal(updated.page, 14);
    assert.equal(updated.volume, 2);
    await click('.lf-library-browse-toggle');
    await fits('.lf-shelf-apply');
    await first('.lf-shelf-apply').evaluate(n => n.scrollIntoView({block:'center'}));
    await tapWorkControl('.lf-shelf-apply');
    await first('.lf-shelf-apply').waitFor({state:'hidden'});
    await tapWorkControl('.lf-library-grid [data-center=true] .lf-cover-open');
    await click('.lf-chapter-more');
    await first('.lf-work-share-card-action').waitFor();
    await page.waitForFunction(() => {
      const box = document.querySelector('.lf-chapter-more-menu')?.getBoundingClientRect();
      return box && box.top >= 0 && box.bottom <= innerHeight + 1;
    });
    await page.keyboard.press('Escape');
    await first('.lf-chapter-more-menu').waitFor({state:'hidden'});
    console.log(lang, 'reading position and menu');

    await demo('discover');
    await first('input[type=search]').fill('Hunter x Hunter');
    await tapWorkControl('.lf-explore-work-open[title="Hunter x Hunter"]');
    await tapWorkControl('#lf-work-tab-chapters');
    await tapWorkControl('.lf-chapter-jump-toggle');
    const jump = first('.lf-chapter-jump input');
    await jump.fill('٤٢١');
    await jump.press('Enter');
    assert.equal(await jump.getAttribute('aria-invalid'), 'true');
    await jump.fill('٣١٧');
    await jump.press('Enter');
    const score = first('.lf-chapter-editor input[type=range]');
    await score.fill('4.25');
    await first('.lf-chapter-note').fill('Private test');
    // Reproduce an immediate save after typing. The editor must not scroll off the pointer.
    const save = first('.lf-chapter-private-save');
    await save.evaluate(button => {
      button.addEventListener('pointerdown', () => {
        const start = button.getBoundingClientRect().top;
        document.addEventListener('pointerup', () => {
          button.dataset.auditDrift = String(Math.abs(button.getBoundingClientRect().top - start));
        }, {once:true, capture:true});
      }, {once:true});
    });
    await save.click();
    const drift = await save.getAttribute('data-audit-drift');
    assert.ok(drift !== null && Number(drift) < 5, 'Save moved under the pointer by '+drift+'px');
    const id = await first('.lf-chapter-section').getAttribute('data-work-id');
    const saved = (await stored('chapterReviews.v1'))[id][317];
    assert.equal(saved.rating, 4.25);
    assert.equal(saved.comment, 'Private test');
    const before = (await stored('progress.v2'))[id];
    await click('.lf-chapter-bulk-read');
    assert.equal((await stored('progress.v2'))[id].chapter, 317);
    await click('[data-reading-action=undo]');
    assert.deepEqual((await stored('progress.v2'))[id], before);
    console.log(lang, 'chapter jump, private rating and undo');

    await demo('profile');
    await click('button[aria-label*="الإعدادات"],button[aria-label*="Settings"]');
    await click('.lf-interface-entry:not(.lf-shop-settings-entry)');
    await first('.lf-theme-grid').waitFor();
    await page.waitForFunction(() => document.querySelector('.lf-nav-item').closest('[inert]'));
    await click('.lf-theme-custom summary');
    const hex = first('.lf-theme-custom input[type=text]');
    await hex.fill('#Q0Z13');
    await hex.blur();
    assert.equal(await hex.getAttribute('aria-invalid'), 'true');
    assert.equal(await first('.lf-interface-color-apply').isDisabled(), true);
    await hex.fill('#6722B5');
    await click('.lf-interface-color-base button:first-child');
    await click('.lf-interface-color-apply');
    await click('.lf-interface-motion [role=switch]');
    await page.waitForFunction(() => document.documentElement.dataset.lorefyMotion === 'reduced');
    await page.keyboard.press('Escape');
    await first('.lf-theme-grid').waitFor({state:'hidden'});
    await page.waitForFunction(() => !document.querySelector('.lf-nav-item').closest('[inert]'));
    await demo('profile');
    assert.equal(await page.evaluate(() => localStorage.getItem('lorefy.ui.theme.v1')), 'custom-light-6722b5');
    assert.equal(await first('html').getAttribute('data-lorefy-motion'), 'reduced');
    console.log(lang, 'custom color and reduced motion persisted');
    await click('.lf-profile-connections button');
    await click('.lf-profile-owner-connection-open');
    await hit('.lf-reader-back');
    await hit('.lf-store-try');
    const visitor=first('.lf-reader-full');
    await first('.lf-reader-pinned-actions').waitFor({state:'attached'});
    await visitor.evaluate(n=>n.scrollTo({top:n.scrollHeight,behavior:'instant'}));
    assert.ok(await visitor.evaluate(n=>n.scrollTop>0));
    await hit('.lf-reader-back');
    await hit('.lf-store-try');
    await click('.lf-store-try');
    await first('.lf-store-profile[data-preview-ready]').waitFor();
    await page.keyboard.press('Escape');
    if(await first('.lf-shop-header').isVisible())await page.keyboard.press('Escape');
    await first('.lf-shop-header').waitFor({state:'hidden'});
    await visitor.evaluate(n=>n.scrollTo({top:0,behavior:'instant'}));
    await click('.lf-pair');
    await first('.lf-pair-sheet').waitFor();
    await page.keyboard.press('Escape');
    await first('.lf-pair-sheet').waitFor({state:'hidden'});
    await click('.lf-reader-back');
    await first('.lf-reader-full').waitFor({state:'hidden'});
    console.log(lang, 'dialog replacement and public profile controls');

    await demo('profile');
    await click('.lf-shop-shortcut');
    const open = first('.lf-store-product-open');
    await open.waitFor();
    assert.equal(await page.locator('.lf-store-product-open').count(), 14);
    await open.click();
    await first('.lf-store-profile[data-preview-ready]').waitFor();
    await page.waitForFunction(() => {
      const effect = document.querySelector('.lf-store-profile .lf-studio-effect');
      const name = document.querySelector('.lf-store-profile .lf-shop-profile-identity h2');
      return effect && name && effect.getBoundingClientRect().bottom <= name.getBoundingClientRect().top;
    });
    assert.deepEqual(errors, []);
    console.log(lang, 'store preview, no uncaught errors');
  } finally {
    await context.close();
  }
}

(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  let browser;
  try {
    browser = process.argv.includes('--webkit')
      ? await webkit.launch()
      : await chromium.launch({channel:process.env.LOREFY_CHROME_CHANNEL || undefined});
    console.log(browser.browserType().name(), browser.version());
    const origin = 'http://127.0.0.1:' + server.address().port;
    for (const viewport of [
      {lang:'ar',theme:'dark',width:360,height:740},
      {lang:'en',theme:'light',width:320,height:640}
    ]) await checkScreen(browser, origin, viewport);
  } finally {
    await browser?.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
