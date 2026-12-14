const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {chromium} = require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');
const {server} = require('../tools/lorefy-api-server');
const design = require('../modules/lorefy-design-system');
const out = process.env.LOREFY_QA_OUT;
const artwork = path.resolve('assets/home/berserk-home-v1.webp');
const hash = data => crypto.createHash('sha256').update(data).digest('hex');

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.LOREFY_CHROMIUM_PATH});
    for (const [lang, theme, width, height] of [
      ['ar','dark',390,844], ['ar','custom-light-df7134',320,700], ['en','light',375,812], ['en','dark',844,390]
    ]) {
      const context = await browser.newContext({viewport:{width,height},serviceWorkers:'block',acceptDownloads:true,reducedMotion:'reduce'});
      await context.addInitScript(({lang,theme}) => {
        localStorage.setItem('lorefy.ui.lang.v1',JSON.stringify(lang));
        localStorage.setItem('lorefy.ui.theme.v1',theme);
        navigator.canShare = ({files}) => !!files?.length;
        navigator.share = async ({files}) => {
          window.sharedFile = await new Promise(resolve=>{
            const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(files[0]);
          });
        };
      }, {lang,theme});
      await context.route('**/*', route => {
        const url=new URL(route.request().url());
        if (url.origin===base) return route.continue();
        if (url.hostname==='cdn.myanimelist.net' && url.pathname==='/images/manga/1/157897l.jpg') {
          return route.fulfill({path:artwork,contentType:'image/webp'});
        }
        return route.abort();
      });
      const page=await context.newPage(),errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.setDefaultTimeout(24000);
      await page.goto(base+'/index.html?preview=demo&demo=ready&adaptive=1&route=detail&novel=mal-manga-2-berserk',{waitUntil:'commit'});
      await page.locator('.lf-work-identity').waitFor();
      await page.evaluate(theme=>{
        localStorage.setItem('lorefy.ui.theme.v1',theme);
        window.dispatchEvent(new StorageEvent('storage',{key:'lorefy.ui.theme.v1',newValue:theme}));
      },theme);
      await page.waitForFunction(theme=>document.documentElement.getAttribute('data-lorefy-theme')===theme,theme);
      const dialog=page.locator('.lf-export-overlay:not([inert]) .lf-export-sheet'),image=dialog.locator('.lf-export-preview');
      const save=dialog.locator('.lf-export-save'),share=dialog.locator('.lf-export-share'),tabs=dialog.getByRole('tab');
      const waitReady=async (previous='')=>{
        try{
          await page.waitForFunction(previous=>{
            const preview=document.querySelector('.lf-export-preview');
            return preview?.naturalWidth===1080 && preview.src!==previous && !document.querySelector('.lf-export-save').disabled;
          },previous);
        }catch(e){
          throw Error((await dialog.locator('.lf-export-status').textContent())+' '+errors.join('; ')+' '+e.message);
        }
        return image.getAttribute('src');
      };
      if(width===390){
        await page.locator('.lf-detail-page').getByRole('button',{name:'مشاركة العمل',exact:true}).click();
        await waitReady();
        await page.keyboard.press('Escape');
        assert.equal(await dialog.count(),0);
      }
      await page.evaluate(lang=>window.LorefyShareComposer.open({
        kind:'review', title:lang==='ar'?'بيرسيرك: مراجعة قارئ':'Berserk: A reader’s review',
        text:lang==='ar'?'بعض الحكايات تظل معك بعد آخر صفحة. هذه تجربتي، وهذا تقييمي.':'Some stories linger after the final page. These are my notes, and this is my rating.',
        rating:0,profile:{name:lang==='ar'?'قارئ لورفاي':'Lorefy Reader',handle:'lorefy_reader'},
        items:[{name:'Berserk',image:'/assets/home/berserk-home-v1.webp'}]
      }),lang);
      let previous=await waitReady();
      const palette=design.palette(theme);
      const rgb=hex=>'rgb('+hex.slice(1).match(/../g).map(channel=>parseInt(channel,16)).join(', ')+')';
      const surface=await dialog.evaluate(n=>[getComputedStyle(n).backgroundColor,getComputedStyle(n).color]);
      assert.deepEqual(surface,[rgb(palette.bg),rgb(palette.text)]);
      const screenshot=async name=>{
        if(out){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:path.join(out,name+'-'+theme+'-'+width+'.png')});}
      };
      const readPreview=async ()=>Buffer.from((await image.evaluate(async n=>{
        const blob=await (await fetch(n.src)).blob();
        return new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob);});
      })).split(',')[1],'base64');
      const box=async locator=>{const rect=await locator.boundingBox();assert.ok(rect);return rect;};
      const space=await box(dialog),pic=await box(image),bar=await box(dialog.getByRole('tablist')),foot=await box(save);
      assert.ok(pic.width>60 && pic.height>84 && Math.abs(pic.width/pic.height-.8)<.03,JSON.stringify({space,pic,bar,foot}));
      assert.ok(foot.y+foot.height<=space.y+space.height+1&&foot.y+foot.height<=height+1&&bar.x+bar.width<=width+1);
      assert.equal(await dialog.getByRole('tabpanel').count(),1);
      const templateButtons=dialog.locator('[data-export-template]');
      const options=await templateButtons.evaluateAll(nodes=>nodes.map(n=>n.dataset.exportTemplate));
      const initial=await dialog.locator('[data-export-template][aria-pressed=true]').getAttribute('data-export-template');
      assert.equal(new Set(options).size,13);
      assert.deepEqual(options.slice(-4),['artwork','light','dark','color']);
      if(height>=700){
        const boxMetrics=await templateButtons.evaluateAll(buttons=>buttons.map(button=>{
          const r=button.getBoundingClientRect(),pane=button.closest('.lf-export-controls').getBoundingClientRect();
          return {w:r.width,h:r.height,horizontalGap:Math.min(r.left-pane.left,pane.right-r.right)};
        }));
        assert.ok(boxMetrics.every(m=>m.w>=44&&m.h>=44&&m.horizontalGap>=-.5),width+'x'+height+': '+JSON.stringify(boxMetrics));
      }
      await page.waitForFunction(()=>[...document.querySelectorAll('.lf-export-templates img')].every(img=>img.complete&&img.naturalWidth>0));
      await screenshot('studio');
      await page.keyboard.press('Shift+Tab');
      assert.ok(await share.evaluate(n=>n===document.activeElement));
      await page.keyboard.press('Tab');
      assert.ok(await dialog.locator('.lf-export-header button').first().evaluate(n=>n===document.activeElement));
      const expand=dialog.locator('.lf-export-expand');
      await expand.click();
      await page.waitForFunction(()=>document.querySelector('.lf-export-sheet.is-inspecting'));
      const enlarged=await box(image);
      assert.ok(enlarged.height>pic.height,JSON.stringify({width,height,enlarged,pic}));
      assert.equal(await image.getAttribute('src'),previous);
      assert.equal(await tabs.first().isVisible(),false);
      await screenshot('enlarged');
      await page.keyboard.press('Escape');
      assert.ok(await tabs.first().isVisible());
      await image.click();
      assert.ok(await expand.evaluate(n=>n.closest('.lf-export-sheet').classList.contains('is-inspecting')));
      await image.click();
      assert.ok(await tabs.first().isVisible());
      await tabs.nth(0).focus();
      await page.keyboard.press(lang==='ar'?'ArrowLeft':'ArrowRight');
      assert.equal(await tabs.nth(1).getAttribute('aria-selected'),'true');
      for (const [id,h] of [['story',1920],['square',1080],['portrait',1350]]) {
        await dialog.locator('[data-export-format='+id+']').click();
        previous=await waitReady(previous);
        assert.equal((await readPreview()).readUInt32BE(20),h);
        assert.match(await dialog.locator('.lf-export-dimensions').textContent(),new RegExp('1080 × '+h));
      }
      await tabs.nth(0).click();
      const designs=new Set([hash(await readPreview())]);
      for(const id of options.filter(id=>id!==initial)){
        await dialog.locator('[data-export-template='+id+']').click();
        previous=await waitReady(previous);
        const png=await readPreview();
        designs.add(hash(png));
        if(out&&width===390)fs.writeFileSync(path.join(out,id+'.png'),png);
        if(width===390&&[options[1],'light','dark'].includes(id)){
          const pending=page.waitForEvent('download');
          await save.click();
          const exportFile=await pending;
          assert.equal(exportFile.suggestedFilename(),'lorefy-review-'+id+'-1.png');
          assert.equal(hash(fs.readFileSync(await exportFile.path())),hash(png));
          for (const [format,h] of [['story',1920],['square',1080],['portrait',1350]]) {
            await tabs.nth(1).click();
            await dialog.locator('[data-export-format='+format+']').click();
            previous=await waitReady(previous);
            const resized=await readPreview();
            assert.equal(resized.readUInt32BE(16),1080);
            assert.equal(resized.readUInt32BE(20),h);
            if(out&&format!=='portrait')fs.writeFileSync(path.join(out,id+'-'+format+'.png'),resized);
          }
          await tabs.nth(0).click();
        }
      }
      assert.equal(designs.size,options.length);
      await tabs.nth(2).click();
      if(width===390){
        const caption=dialog.locator('textarea');
        const original=await caption.inputValue();
        await caption.fill('مراجعة طويلة جدًا '.repeat(160));
        previous=await waitReady(previous);
        assert.match(await dialog.locator('.lf-export-status').textContent(),/قُسّمت/);
        const page1=hash(await readPreview());
        await dialog.locator('.lf-export-pages button').last().click();
        previous=await waitReady(previous);
        assert.notEqual(hash(await readPreview()),page1);
        assert.match(await dialog.locator('.lf-export-pages bdi').textContent(),/^2 \/ /);
        await screenshot('clipped');
        await caption.fill(original);
        previous=await waitReady(previous);
        assert.equal(await dialog.locator('.lf-export-status').textContent(),'');
      }
      const typography=new Set([hash(await readPreview())]);
      for(const font of ['serif','tajawal','rubik','kufi']){
        await dialog.locator('[data-export-font='+font+']').click();
        previous=await waitReady(previous);
        typography.add(hash(await readPreview()));
      }
      assert.equal(typography.size,5);
      const fonts=await page.evaluate(()=>[...document.fonts].filter(f=>f.status==='loaded' && f.family.includes('Lorefy')).map(f=>f.family));
      for(const family of ['Naskh','Tajawal','Rubik','Kufi'])assert.ok(fonts.some(f=>f.includes(family)),family);
      assert.ok(fonts.length>=12);
      await screenshot('fonts');
      await tabs.nth(1).click();
      const plain=hash(await readPreview());
      await dialog.locator('input[type=file]').setInputFiles(artwork);
      previous=await waitReady(previous);
      assert.notEqual(hash(await readPreview()),plain);
      const remove=dialog.locator('.lf-export-remove');
      await remove.click();
      previous=await waitReady(previous);
      assert.equal(hash(await readPreview()),plain);
      await tabs.nth(2).click();
      await dialog.getByRole('switch',{name:lang==='ar'?'التقييم':'Rating',exact:true}).click();
      previous=await waitReady(previous);
      assert.notEqual(hash(await readPreview()),plain);
      const previewHash=hash(await readPreview());
      const downloadPromise=page.waitForEvent('download');
      await save.click();
      const download=await downloadPromise;
      assert.equal(download.suggestedFilename(),'lorefy-review-color-1.png');
      assert.equal(hash(fs.readFileSync(await download.path())),previewHash);
      await share.click();
      await page.waitForFunction(()=>typeof window.sharedFile==='string');
      assert.equal(hash(Buffer.from((await page.evaluate(()=>window.sharedFile)).split(',')[1],'base64')),previewHash);
      await page.keyboard.press('Escape');
      assert.equal(await dialog.count(),0);
      assert.deepEqual(errors,[]);
      console.log('PASS',lang,theme,width+'x'+height,'templates, ratios, fonts, local photo, download and share file parity');
      await context.close();
    }
  } finally {
    if(browser) await browser.close();
    server.closeAllConnections();
    server.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
