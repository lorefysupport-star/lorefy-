const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');
const design = require('../modules/lorefy-design-system');
const base = process.env.LOREFY_QA_URL || 'http://127.0.0.1:8796';
const out = process.env.LOREFY_QA_OUT;
const baseline = process.argv.includes('--baseline');
const cases = [
  {lang:'ar',theme:'dark',width:390,height:844},
  {lang:'en',theme:'light',width:375,height:812},
  {lang:'ar',theme:'custom-light-51ad79',width:320,height:740},
  {lang:'en',theme:'custom-dark-387f76',width:844,height:390},
  {lang:'en',theme:'light',width:1024,height:768,largeText:true}
];

function contrast(colorA,colorB) {
  const luma=color=>color.match(/[\d.]+/g).slice(0,3).reduce((total,value,index)=>{
    const channel=Number(value)/255;
    return total+[.2126,.7152,.0722][index]*(channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4);
  },0);
  const a=luma(colorA),b=luma(colorB);
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}

async function assertSegment(track,index,lang,reducedMotion) {
  const geometry=await track.evaluate(async n=>{
    await Promise.all(n.getAnimations({subtree:true}).map(animation=>animation.finished.catch(()=>{})));
    const thumb=getComputedStyle(n,'::before'),bar=getComputedStyle(n);
    const buttons=[...n.querySelectorAll(':scope > button')];
    return {
      content:thumb.content, width:parseFloat(thumb.width), translate:thumb.translate,
      motion:thumb.transitionProperty, pointer:thumb.pointerEvents,
      reflection:bar.backgroundImage, trackShadow:bar.boxShadow,
      widths:buttons.map(b=>b.getBoundingClientRect().width),
      backgrounds:buttons.map(b=>getComputedStyle(b).backgroundColor)
    };
  });
  assert.notEqual(geometry.content,'none');
  assert.equal(geometry.pointer,'none');
  assert.equal(geometry.reflection,'none');
  assert.equal(geometry.trackShadow,'none');
  assert.equal(geometry.motion,reducedMotion==='reduce'?'none':'translate');
  assert.ok(geometry.widths.every(w=>Math.abs(w-geometry.width)<1),JSON.stringify(geometry));
  assert.ok(geometry.backgrounds.every(bg=>bg==='rgba(0, 0, 0, 0)'),JSON.stringify(geometry));
  assert.equal(parseFloat(geometry.translate),index===0?0:index*100*(lang==='ar'?-1:1));
}

async function assertRows(container,role,expected,iconAtEnd) {
  const items=container.getByRole(role);
  assert.equal(await items.count(),expected);
  const rows=await items.evaluateAll(nodes=>nodes.map(n=>{
    const rect=n.getBoundingClientRect(),s=getComputedStyle(n),label=n.querySelector('span:last-of-type');
    const icon=n.querySelector('svg');
    return {
      x:rect.x, y:rect.y, width:rect.width,height:rect.height,
      bg:s.backgroundColor, border:parseFloat(s.borderTopWidth),
      direction:s.direction, iconX:icon?.getBoundingClientRect().x, labelX:label?.getBoundingClientRect().x
    };
  }));
  assert.ok(rows.every((r,i)=>Math.abs(r.x-rows[0].x)<1&&Math.abs(r.width-rows[0].width)<1&&r.height>=44&&
    (i===0||r.y>=rows[i-1].y+rows[i-1].height-1)),JSON.stringify(rows));
  assert.ok(rows.some(r=>r.border===0&&r.bg==='rgba(0, 0, 0, 0)'),JSON.stringify(rows));
  if(iconAtEnd) assert.ok(rows.every(r=>r.direction==='rtl'?r.iconX<r.labelX:r.iconX>r.labelX),JSON.stringify(rows));
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const {lang,theme,width,height,largeText} of baseline ? cases.slice(0,1) : cases) {
      const reducedMotion=width===390?'no-preference':'reduce';
      const context = await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion});
      await context.route('**/*',route => {
        const url = new URL(route.request().url());
        if (url.hostname==='cdn.myanimelist.net' && url.pathname==='/images/manga/1/157897l.jpg') {
          return route.fulfill({path:path.join(__dirname,'../assets/home/berserk-home-v1.webp'),contentType:'image/webp'});
        }
        return url.origin === base ? route.continue() : route.abort();
      });
      const page = await context.newPage(), errors = [];
      page.on('pageerror',e => errors.push(e.message));
      page.setDefaultTimeout(8000);
      const url = base + '/index.html?preview=demo&demo=ready&route=detail&novel=mal-manga-2-berserk&adaptive=1';
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.evaluate(({lang,theme}) => {
        localStorage.setItem('lorefy.ui.lang.v1',JSON.stringify(lang));
        localStorage.setItem('lorefy.ui.theme.v1',theme);
      },{lang,theme});
      await page.reload({waitUntil:'domcontentloaded'});
      const work = page.locator('.lf-detail-page');
      await work.locator('.lf-work-identity').waitFor();
      const palette=design.palette(theme);
      const rgb=hex=>'rgb('+hex.slice(1).match(/../g).map(channel=>parseInt(channel,16)).join(', ')+')';
      const primaryColors=async button=> {
        const colors=await button.evaluate(async n=>{
          await Promise.all(n.getAnimations().map(a=>a.finished.catch(()=>{})));
          const s=getComputedStyle(n);return [s.backgroundColor,s.color];
        });
        assert.deepEqual(colors,[rgb(palette.accent),rgb(palette.onAccent)]);
      };
      assert.equal(await page.locator('html').getAttribute('data-lorefy-theme'),theme);
      await work.locator('.lf-work-hero-art img').evaluate(img=>img.decode());
      const shot = async label => {
        if (!out) return;
        fs.mkdirSync(out,{recursive:true});
        await page.screenshot({path:path.join(out,`${label}-${lang}-${width}.png`)});
      };
      if (baseline) { await shot('before'); await context.close(); continue; }
      if (largeText) await page.addStyleTag({content:'html{font-size:125%}'});
      const tabs = work.getByRole('tablist').getByRole('tab');
      await tabs.nth(3).waitFor();
      assert.deepEqual(await tabs.evaluateAll(nodes => nodes.map(node=>node.dataset.workTab)),['story','chapters','reviews','related']);
      const body = await work.evaluate(el=>({
        bg:getComputedStyle(el).backgroundColor, w:el.clientWidth, scroll:el.scrollWidth,
        ink:getComputedStyle(el.querySelector('.lf-work-title-line h1')).color,
        secondary:getComputedStyle(el.querySelector('.lf-work-facts')).color,
        artwork:el.querySelector('.lf-work-hero-art img')?.naturalWidth,
        buttons:[...el.querySelectorAll('.lf-detail-hero button:not([hidden]),.lf-chapter-quick-actions>button,[role=tab]')]
          .filter(b=>b.getClientRects().length).map(b=>{
            const box=b.getBoundingClientRect(); return [box.width,box.height,box.left,box.right];
          })
      }));
      assert.ok(body.scroll<=body.w+1,JSON.stringify(body));
      assert.ok(body.artwork>150 && body.buttons.length>=10,JSON.stringify(body));
      assert.ok(body.buttons.every(([w,h,left,right])=>w>=44&&h>=44&&left>=0&&right<=width+1),JSON.stringify(body));
      assert.notEqual(body.bg,'rgb(8, 9, 11)');
      assert.equal(body.bg,rgb(palette.bg));
      assert.ok(contrast(body.ink,body.bg)>=4.5 && contrast(body.secondary,body.bg)>=4.5,JSON.stringify(body));
      const sectionTrack=work.locator('.lf-work-section-nav');
      await assertSegment(sectionTrack,0,lang,reducedMotion);
      const controls=await work.locator('.lf-chapter-quick-actions').evaluate(bar=>{
        const [primary,review,more]=bar.children;
        return [primary,review,more].map(b=>{
          const s=getComputedStyle(b);
          return [s.backgroundColor, s.borderTopLeftRadius,b.offsetHeight];
        });
      });
      await primaryColors(work.locator('.lf-chapter-quick-add'));
      assert.ok(parseFloat(controls[0][1])>=controls[0][2]/2 && controls[1][0]==='rgba(0, 0, 0, 0)',JSON.stringify(controls));
      await shot('overview');
      if(width===390){
        await work.getByRole('button',{name:'مشاركة العمل',exact:true}).click();
        const share=page.getByRole('dialog',{name:'مشاركة كصورة',exact:true});
        await share.waitFor();
        await share.getByRole('button',{name:'إغلاق',exact:true}).click();
        await share.waitFor({state:'hidden'});
      }
      await work.locator('.lf-work-reader-tabs>button').nth(1).click();
      await assertSegment(work.locator('.lf-work-reader-tabs'),1,lang,reducedMotion);
      await tabs.first().focus();
      await page.keyboard.press(lang==='ar'?'ArrowLeft':'ArrowRight');
      await work.locator('.lf-chapter-section').waitFor();
      assert.equal(await tabs.nth(1).getAttribute('aria-selected'),'true');
      await assertSegment(sectionTrack,1,lang,reducedMotion);
      assert.equal(await work.locator('.lf-work-story-panel').isVisible(),false);
      const geography=await work.evaluate(el=>({
        tabs:el.querySelector('.lf-work-section-nav').getBoundingClientRect().bottom,
        heading:el.querySelector('.lf-chapter-heading').getBoundingClientRect().top
      }));
      assert.ok(geography.heading>=geography.tabs && geography.heading<height-92,JSON.stringify(geography));
      const chapter = work.locator('.lf-chapter-row').first();
      await chapter.waitFor();
      await shot('chapters');
      await chapter.click();
      await work.locator('.lf-chapter-editor').waitFor();
      assert.equal(await chapter.getAttribute('aria-expanded'),'true');
      await chapter.click();
      await work.locator('.lf-chapter-editor').waitFor({state:'hidden'});
      assert.ok(await chapter.evaluate(el=>document.activeElement===el));
      await tabs.nth(2).click();
      await work.locator('.lf-work-reviews-panel').waitFor();
      assert.equal(await work.locator('.lf-work-reader-tabs').isVisible(),false);
      assert.equal(await work.locator('.lf-chapter-section').isVisible(),false);
      assert.equal(await work.locator('.lf-product-detail-tools').isVisible(),false);
      await shot('reviews');
      await tabs.nth(3).click();
      await work.locator('.lf-work-related-panel').waitFor();
      assert.equal(await work.locator('.lf-work-reviews-panel').isVisible(),false);
      assert.equal(await work.locator('.lf-chapter-section').isVisible(),false);
      await tabs.first().click();
      await work.locator('.lf-work-reader-tabs').waitFor();
      assert.equal(await work.locator('.lf-work-reader-tabs>button').nth(1).getAttribute('aria-pressed'),'true');
      const more = work.locator('.lf-chapter-more');
      await more.click();
      const workMenu=work.getByRole('menu');
      await workMenu.waitFor();
      await assertRows(workMenu,'menuitem',3,true);
      assert.equal(await workMenu.evaluate(n=>getComputedStyle(n).backgroundImage),'none');
      await shot('work-menu');
      await page.keyboard.press('ArrowDown');
      assert.ok(await workMenu.getByRole('menuitem').nth(1).evaluate(n=>document.activeElement===n));
      await page.keyboard.press('Escape');
      assert.equal(await more.getAttribute('aria-expanded'),'false');
      assert.ok(await more.evaluate(el=>document.activeElement===el));
      await work.locator('.lf-chapter-quick-add').click();
      const status = page.locator('.lf-work-status-sheet');
      await status.waitFor();
      await primaryColors(status.locator('.lf-studio-primary'));
      const statusGroup=status.getByRole('radiogroup'),radios=statusGroup.getByRole('radio');
      await assertRows(statusGroup,'radio',5,false);
      const previousChoice=await radios.evaluateAll(nodes=>nodes.findIndex(n=>n.getAttribute('aria-checked')==='true'));
      assert.ok(previousChoice>=0);
      await radios.nth(previousChoice).focus();
      await page.keyboard.press('ArrowDown');
      const newChoice=radios.nth((previousChoice+1)%5);
      assert.equal(await newChoice.getAttribute('aria-checked'),'true');
      assert.ok(await newChoice.evaluate(n=>document.activeElement===n));
      await shot('library');
      await page.keyboard.press('Escape');
      await status.waitFor({state:'hidden'});
      await work.locator('.lf-chapter-quick-add').click();
      await status.waitFor();
      assert.equal(await radios.nth(previousChoice).getAttribute('aria-checked'),'true');
      await page.keyboard.press('Escape');
      await status.waitFor({state:'hidden'});
      await more.click();
      await work.getByRole('menuitem',{name:lang==='ar'?'تغيير الغلاف':'Change cover',exact:true}).click();
      const cover=page.locator('.lf-work-cover-sheet');
      await cover.waitFor();
      await page.keyboard.press('Escape');
      await cover.waitFor({state:'hidden'});
      await work.locator('.lf-chapter-quick-review').click();
      const rating = page.locator('.lf-rating-sheet');
      await rating.waitFor();
      const ratingTrack=rating.getByRole('tablist');
      await assertSegment(ratingTrack,0,lang,reducedMotion);
      await ratingTrack.getByRole('tab').nth(2).click();
      await assertSegment(ratingTrack,2,lang,reducedMotion);
      await ratingTrack.getByRole('tab').first().click();
      await rating.locator('[data-review-dislike]').click();
      assert.equal(await rating.locator('[data-review-dislike]').getAttribute('aria-pressed'),'true');
      assert.ok(await rating.locator('.lf-rating-footer>button').evaluate(n=>parseFloat(getComputedStyle(n).borderTopLeftRadius)>=n.offsetHeight/2));
      await shot('review-editor');
      await page.keyboard.press('Escape');
      await rating.waitFor({state:'hidden'});
      if(width===390){
        const library=work.locator('.lf-chapter-quick-add');
        await library.click();
        await status.waitFor();
        const reading=radios.first(), label=await reading.innerText();
        await reading.click();
        await status.locator('.lf-studio-primary').click();
        await status.waitFor({state:'hidden'});
        await page.waitForFunction(label=>document.querySelector('.lf-chapter-quick-add')?.textContent.trim()===label.trim(),label);
        await library.click();
        await status.waitFor();
        assert.equal(await reading.getAttribute('aria-checked'),'true');
        await page.keyboard.press('Escape');
        await status.waitFor({state:'hidden'});
      }
      assert.deepEqual(errors,[]);
      console.log(`PASS ${lang} ${theme} ${width}x${height}: overview, chapters, reviews, related, menu, library, dislike`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
