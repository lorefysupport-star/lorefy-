const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.LOREFY_PLAYWRIGHT_MODULE||'playwright');
const {server}=require('../tools/lorefy-api-server');

(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port, out=process.env.LOREFY_QA_OUT;
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.LOREFY_CHROMIUM_PATH});
  const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
  await ctx.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(7000);
  page.on('pageerror',e=>errors.push(e.message));
  const shot=async name=>{if(out){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:path.join(out,name+'.png')});}};
  try{
   await page.goto(base+'/index.html?preview=demo&demo=ready&adaptive=1&route=profile',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.LorefyBackend?.mode==='demo'&&window.LorefyCommunity?.composeImage);
   await page.evaluate(()=>{
    const sets=['characters','works'].map(kind=>({id:'qa-'+kind,kind,name:kind==='works'?'مختارات للقراءة':'أبطال الحكاية',items:['غاتس','كاسكا','غريفيث'].map((name,i)=>({
     id:kind+i,name:kind==='works'?['بيرسيرك','ملحمة فينلاند','بلوتو'][i]:name,image:i?'':location.origin+'/assets/home/berserk-home-v1.webp'
    }))}));
    localStorage.setItem('lorefy.user.profileLists.v1',JSON.stringify(sets));
   });
   const owner=page.locator('.lf-profile-page:not(.lf-public-profile-page)').first();
   await owner.locator('[role=tab]').nth(1).click();
   const ready=async old=>page.waitForFunction(old=>{
    const n=document.querySelector('.lf-export-preview');
    return n?.naturalWidth===1080&&n.src!==old&&!document.querySelector('.lf-export-post').disabled;
   },old||'');
   const src=()=>page.locator('.lf-export-preview').getAttribute('src');
   const change=async act=>{const before=await src();await act();await ready(before);};
   const click=sel=>page.locator(sel).first().click();
   for(const kind of ['works','characters']){
    await click('[data-profile-folder=qa-'+kind+']');
    await click('.lf-profile-list-options > summary');
    await click('.lf-profile-list-options .lf-profile-list-action-popover button:nth-child(2)');
    await ready();
    if(await page.locator('[data-export-template=compare]').getAttribute('aria-pressed')!=='true')await change(()=>click('[data-export-template=compare]'));
    await change(()=>page.locator('.lf-export-pair select').last().selectOption('2'));
    if(await page.locator('[data-export-format=story]').getAttribute('aria-pressed')!=='true')await change(()=>click('[data-export-format=story]'));
    await shot(kind);
    await click('.lf-export-pin');
    await change(()=>click('[data-export-format=square]'));
    await change(()=>click('.lf-export-presets button:nth-child(2)'));
    assert.equal(await page.locator('[data-export-format=story]').getAttribute('aria-pressed'),'true');
    await click('.lf-export-presets button:last-of-type');
    if(kind==='works'){
     await page.keyboard.press('Escape');
     await click('.lf-profile-list-toolbar .is-back');
     continue;
    }
    await click('.lf-export-post');
    await page.locator('.lf-community-compose-sheet .lf-post-zoom img').waitFor();
    await page.locator('.lf-community-compose-text').fill('اختبار محلي');
    await shot('compose');
    assert.equal(await page.evaluate(()=>localStorage.getItem('lorefy.user.communityPosts.v1')),null);
    await click('.lf-post-zoom');
    await page.locator('.lf-post-picture[open]').waitFor();
    await shot('zoom');
    await click('.lf-post-picture button');
    await click('.lf-community-compose-submit');
    await page.waitForFunction(()=>!document.querySelector('.lf-community-compose-sheet'));
    const post=await page.evaluate(()=>JSON.parse(localStorage.getItem('lorefy.user.communityPosts.v1'))[0]);
    assert.equal(post.body,'اختبار محلي');
    assert.equal(post.attachment.kind,'poster');
    assert.ok(Buffer.byteLength(JSON.stringify(post.attachment))<32768);
    assert.match(post.attachment.image,/^data:image\/(webp|jpeg);base64,/);
    await page.keyboard.press('Escape');
   }
   await page.goto(base+'/index.html?preview=demo&demo=ready&adaptive=1&route=home',{waitUntil:'domcontentloaded'});
   await page.locator('.lf-social-header').getByText('المجتمع',{exact:true}).first().click();
   const posted=page.locator('.lf-community-post-card').filter({hasText:'اختبار محلي'}).first();
   await posted.locator('.lf-post-zoom img').waitFor();
   assert.ok(await posted.locator('.lf-post-zoom img').evaluate(async el=>{await el.decode();return el.naturalWidth>0;}));
   await posted.scrollIntoViewIfNeeded();
   await shot('feed');
   await posted.locator('.lf-post-zoom').click();
   await click('.lf-post-picture button');
   await page.evaluate(()=>LorefyShareComposer.open({kind:'review',title:'بيرسيرك',text:'هذه تجربة مستقلة',items:[{name:'بيرسيرك',image:'/assets/home/berserk-home-v1.webp'}]}));
   await ready();
   await click('.lf-export-post');
   await page.locator('.lf-post-remove').waitFor();
   await click('.lf-post-remove');
   assert.ok(await page.locator('.lf-community-compose-submit').isDisabled());
   await click('.lf-community-compose-close');
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('lorefy.user.communityPosts.v1')).length),1);
   await page.keyboard.press('Escape');
   await page.locator('.lf-export-overlay').waitFor({state:'detached'});
   // Captions and spoilers must be checked before posting. Never publish to a live service.
   await page.evaluate(()=>LorefyShareComposer.open({kind:'post',title:'Test',spoiler:true,text:'This is a spoiler.'}));
   await ready();
   await click('.lf-export-post');
   await page.locator('.lf-post-remove').waitFor();
   await click('.lf-community-compose-submit');
   await page.waitForFunction(()=>!document.querySelector('.lf-community-compose-sheet'));
   const privatePost=await page.evaluate(()=>JSON.parse(localStorage.getItem('lorefy.user.communityPosts.v1'))[0]);
   assert.ok(privatePost.attachment.spoilerBody);
   await page.keyboard.press('Escape');
   await page.locator('.lf-export-overlay').waitFor({state:'detached'});
   const protectedCard=page.locator('[data-community-post-id="'+privatePost.id+'"]').first();
   await protectedCard.locator('.lf-post-spoiler-gate').waitFor();
   assert.equal(await protectedCard.locator('.lf-post-zoom img').count(),0);
   await protectedCard.locator('.lf-post-spoiler-gate').click();
   await protectedCard.locator('.lf-post-zoom img').waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS folder comparisons, preset, preview, isolated demo publication and attachment size');
  }catch(error){await shot('failure');console.log(errors);throw error;}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
