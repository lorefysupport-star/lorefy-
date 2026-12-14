const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.LOREFY_PLAYWRIGHT_MODULE||'playwright');
const {server}=require('../tools/lorefy-api-server');
const output=process.env.LOREFY_QA_OUT;

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    browser=await chromium.launch();
    for(const [lang,theme,width] of [['ar','dark',390],['en','light',375],['ar','custom-light-df7134',320]]){
      const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
      await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
      const page=await context.newPage(),errors=[];
      page.setDefaultTimeout(18000);
      page.on('pageerror',e=>errors.push(e.message));
      const url=origin+'/index.html?preview=demo&demo=ready&adaptive=1&route=home&view=community';
      const tabs=page.locator('.lf-home-feed-tabs'),scroller=page.locator('.lf-home-screen');
      await page.goto(url,{waitUntil:'commit'});
      await tabs.waitFor();
      await page.evaluate(({lang,theme})=>{
        const now=Date.now(),hour=3600000,work='mal-manga-2-berserk';
        localStorage.setItem('lorefy.ui.lang.v1',JSON.stringify(lang));
        localStorage.setItem('lorefy.ui.theme.v1',theme);
        localStorage.setItem('lorefy.user.favorites.v2',JSON.stringify([work]));
        localStorage.setItem('lorefy.user.library.v2',JSON.stringify({[work]:'أقرأ حالياً'}));
        localStorage.setItem('lorefy.user.progress.v2',JSON.stringify({[work]:{chapter:12}}));
        const post=(id,user,age,body,attachment={})=>({id,user_id:user,kind:'text',created_at:new Date(now-age*hour).toISOString(),body,attachment,
          profile:{id:user,name:user==='followed-reader'?'Rana':'Sami',username:user}});
        const rows=[
          post('recent','other-reader',1,'A new discovery from another reader.'),
          post('from-follow','followed-reader',5,'A chapter that stayed with me.'),
          post('from-library','other-reader',8,'A quote from my library.',{kind:'quote',workId:work,title:'Berserk',quote:'A quiet moment.',anchorType:'chapter',anchorValue:12}),
          post('old','followed-reader',50,'This older discussion should stay below newer posts.'),
          ...Array.from({length:12},(_,i)=>post('older-'+i,'followed-reader',65+i,'Another reading note for scroll restoration.'))
        ];
        localStorage.setItem('lorefy.user.communityPosts.v1',JSON.stringify(rows));
      },{lang,theme});
      await page.reload({waitUntil:'commit'});
      await tabs.waitFor();
      const card=id=>page.locator('[data-community-post-id="'+id+'"]').first();
      await card('recent').waitFor();
      await page.evaluate(()=>window.dispatchEvent(new CustomEvent('lorefy:profile-follow-changed',{detail:{profileId:'followed-reader',following:true}})));
      await page.evaluate(()=>window.LorefyCommunity.enhance());
      const order=id=>card(id).evaluate(n=>Number(n.style.order));
      assert.ok(await order('from-follow')<await order('recent'));
      assert.ok(await order('from-library')<await order('recent'));
      assert.ok(await order('old')>await order('recent'));
      const bar=await tabs.boundingBox(),shield=await page.locator('.lf-feed-shield').boundingBox();
      assert.ok(bar.width+shield.width>width-60);
      assert.ok(bar.x+bar.width<=shield.x+1 || shield.x+shield.width<=bar.x+1);
      assert.ok(await tabs.getByRole('tab').evaluateAll(items=>items.length>=2 && items.every(item=>item.getBoundingClientRect().height>=44)));
      const strip=page.locator('.lf-home-reading-strip');
      await strip.waitFor({state:'hidden'});
      await page.locator('.lf-home-switch [data-view=home]').click();
      await strip.waitFor();
      assert.ok((await strip.boundingBox()).height<=130);
      await page.locator('.lf-home-switch [data-view=community]').click();
      await strip.waitFor({state:'hidden'});
      await tabs.waitFor();
      assert.equal(await page.locator('.lf-cinema-backdrop').count(),0);
      const screenshot=async name=>{
        if(output){fs.mkdirSync(output,{recursive:true});await page.screenshot({path:path.join(output,name+'-'+theme+'.png'),animations:'disabled'});}
      };
      await screenshot('for-you');
      const following=tabs.getByRole('tab',{name:lang==='ar'?'أتابعهم':'Following',exact:true});
      await following.click();
      await card('recent').waitFor({state:'hidden'});
      assert.ok(await card('from-follow').isVisible());
      assert.ok(await order('from-follow')<await order('old'));
      await strip.waitFor({state:'hidden'});
      await screenshot('following');
      const reply=card('older-4').locator('.lf-community-post-replies');
      await reply.scrollIntoViewIfNeeded();
      const beforeClose=await scroller.evaluate(n=>n.scrollTop);
      assert.ok(beforeClose>100,'thread must be opened away from the top');
      await reply.click();
      const thread=page.locator('.lf-community-thread-close');
      await thread.waitFor();
      await thread.click();
      await thread.waitFor({state:'hidden'});
      assert.ok(Math.abs(await scroller.evaluate(n=>n.scrollTop)-beforeClose)<=2);
      await page.evaluate(()=>window.dispatchEvent(new CustomEvent('lorefy:review-feed-state',{detail:{updates:true}})));
      const updates=page.locator('.lf-community-updates');
      await updates.waitFor();
      assert.ok(Math.abs(await scroller.evaluate(n=>n.scrollTop)-beforeClose)<=2);
      await updates.click();
      await page.waitForFunction(()=>document.querySelector('.lf-home-screen').scrollTop<=2);
      assert.equal(await following.getAttribute('aria-selected'),'true');
      assert.deepEqual(errors,[]);
      console.log('PASS',lang,width,theme,'personalized order, Following, compact resume, conversation, safe updates');
      await context.close();
    }
  }finally{
    if(browser)await browser.close();
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
