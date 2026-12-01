const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.LOREFY_PLAYWRIGHT_MODULE||'playwright');
const design=require('../modules/lorefy-design-system');
const output=process.env.LOREFY_QA_OUT;
const onlyTheme=process.env.LOREFY_QA_THEME;
const cases=[
  {lang:'ar',theme:'dark',width:390,height:844,motion:'no-preference'},
  {lang:'en',theme:'light',width:375,height:812,motion:'reduce'},
  {lang:'ar',theme:'pink',width:390,height:844,motion:'reduce'},
  {lang:'ar',theme:'custom-light-51ad79',width:320,height:740,motion:'reduce'},
  {lang:'en',theme:'custom-dark-775ac8',width:844,height:390,motion:'reduce'},
  {lang:'en',theme:'custom-light-df7134',width:414,height:896,motion:'reduce'},
  {lang:'ar',theme:'custom-dark-b4b64a',width:390,height:844,motion:'reduce'}
];
const rgb=hex=>'rgb('+hex.slice(1).match(/../g).map(value=>parseInt(value,16)).join(', ')+')';

async function verifySegments(track,index,motion,theme) {
  await track.waitFor();
  const state=await track.evaluate(async el=>{
    await Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{})));
    const thumb=getComputedStyle(el,'::before'), style=getComputedStyle(el);
    const buttons=[...el.querySelectorAll(':scope > button')];
    return {
      axis:style.direction,thumb:thumb.content,offset:parseFloat(thumb.translate),transition:thumb.transitionProperty,
      count:buttons.length,reflect:style.backgroundImage,
      thumbColor:thumb.backgroundColor,selectedColor:getComputedStyle(buttons.find(button=>button.matches('[aria-selected=true],[aria-pressed=true],.is-active'))).color,
      items:buttons.map(b=>[Math.round(b.getBoundingClientRect().width),b.offsetHeight,getComputedStyle(b).backgroundColor,getComputedStyle(b).borderBottomWidth]),
      width:parseFloat(thumb.width)
    };
  });
  assert.notEqual(state.thumb,'none',JSON.stringify(state));
  const p=design.palette(theme);
  assert.equal(state.thumbColor,rgb(p.accentSoft),'selected fill '+theme);
  assert.equal(state.selectedColor,rgb(p.accent),'selected label '+theme);
  assert.equal(state.count>1,true);
  assert.ok(state.reflect.split(',').every(layer=>layer.trim()==='none'),state.reflect);
  assert.equal(state.transition,motion==='reduce'?'none':'translate');
  assert.equal(state.offset,index?index*100*(state.axis==='rtl'?-1:1):0);
  assert.ok(state.items.every(([w,h,bg,border])=>Math.abs(w-state.width)<1.6&&h>=44&&bg==='rgba(0, 0, 0, 0)'&&border==='0px'),JSON.stringify(state));
}

(async()=>{
 const server=process.env.LOREFY_QA_URL?null:require('../tools/lorefy-api-server').server;
 if(server)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin=process.env.LOREFY_QA_URL||'http://127.0.0.1:'+server.address().port;
 let browser;
 try {
  browser=await chromium.launch();
  for(const c of cases.filter(test=>!onlyTheme||test.theme===onlyTheme)){
   const {width,height,lang,theme,motion}=c;
   const context=await browser.newContext({viewport:{width,height},reducedMotion:motion,serviceWorkers:'block'});
   await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   const page=await context.newPage(),errors=[];
   page.setDefaultTimeout(20000);
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(({lang,theme})=>{
    localStorage.setItem('lorefy.ui.lang.v1',JSON.stringify(lang));
    localStorage.setItem('lorefy.ui.theme.v1',theme);
   },{lang,theme});
   const open=route=>page.goto(origin+'/index.html?preview=demo&demo=ready&adaptive=1&postDemo=1&route='+route,{waitUntil:'commit'});
   const shot=async name=>{
    if(output){fs.mkdirSync(output,{recursive:true});await page.screenshot({path:path.join(output,`${name}-${theme}-${lang}-${width}.png`),animations:'disabled'});}
   };
   const noOverflow=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   const verifyMenu=async menu=>{
    await menu.waitFor();
    const style=await menu.evaluate(el=>getComputedStyle(el).backgroundImage);
    assert.equal(style,'none');
    const options=await menu.locator(':scope > button').evaluateAll(items=>items.map(row=>row.offsetHeight));
    assert.ok(options.length>=2&&options.every(h=>h>=46),JSON.stringify(options));
   };
   await open('home');
   const home=page.locator('.lf-home-feed-tabs:visible,.lf-social-timeline > .lf-community-tabs:visible').first();
   await page.locator('.lf-app').waitFor();
   if(await page.locator('html').getAttribute('data-lorefy-theme')!==theme)await page.reload({waitUntil:'commit'});
   await page.locator('html[data-lorefy-theme="'+theme+'"] .lf-app').waitFor();
   assert.equal(await page.locator('html').evaluate(el=>getComputedStyle(el).colorScheme),design.isDark(theme)?'dark':'light');
   await verifySegments(home,0,motion,theme);
   const dock=page.locator('.lf-bottom-nav .lf-nav-item.is-active .lf-nav-icon');
   const dockColors=await dock.evaluate(n=>[getComputedStyle(n).backgroundColor,getComputedStyle(n).color]);
   assert.deepEqual(dockColors,[rgb(design.palette(theme).accentSoft),rgb(design.palette(theme).accent)]);
   assert.ok((await home.boundingBox()).width>=170);
   await shot('home');
   await home.locator(':scope > button').nth(1).click();
   await verifySegments(home,1,motion,theme);
   await noOverflow();
   await open('community');
   await page.locator('.lf-community-compose-fab').first().click();
   await page.locator('.lf-community-compose-text').fill('Local community layout check');
   const publish=page.locator('.lf-community-compose-submit');
   const publishColors=await publish.evaluate(async n=>{
    await Promise.all(n.getAnimations().map(a=>a.finished.catch(()=>{})));
    return [getComputedStyle(n).backgroundColor,getComputedStyle(n).color,n.disabled];
   });
   assert.deepEqual(publishColors,[rgb(design.palette(theme).accent),rgb(design.palette(theme).onAccent),false]);
   await publish.click();
   const actions=page.locator('.lf-community-post-menu').first();
   await actions.locator('summary').click();
   await verifyMenu(actions.locator(':scope > div'));
   await actions.evaluate(el=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const hitTargets=await actions.locator('button').evaluateAll(items=>items.map(option=>{
    const {left,top,width,height}=option.getBoundingClientRect();
    const hit=document.elementFromPoint(left+width/2,top+height/2);
    return {reachable:option.contains(hit),coveredBy:hit?.className??null,top,menu:option.closest('details').className};
   }));
   if(!hitTargets.every(item=>item.reachable)) {
    const layers=await actions.evaluate(el=>{
      const chain=[];
      for(let n=el;n&&n!==document.body;n=n.parentElement){
        const s=getComputedStyle(n);
        chain.push([n.className,s.overflowX,s.overflowY,s.zIndex,s.position,s.transform,s.contain,s.contentVisibility,n.getBoundingClientRect().top]);
      }
      return chain;
    });
    assert.fail(JSON.stringify({hitTargets,layers}));
   }
   for(const option of await actions.locator('button').all()) await option.click({trial:true,timeout:3000});
   await shot('community');
   await open('discover');
   const explore=page.locator('.lf-explore-tabs');
   await verifySegments(explore,0,motion,theme);
   await explore.getByRole('tab').nth(1).click();
   await verifySegments(explore,1,motion,theme);
   await noOverflow();
   await shot('explore');
   await page.locator('.lf-design-inline-search input').focus();
   await verifySegments(page.locator('.lf-design-search-modes:visible'),0,motion,theme);
   await open('library');
   await page.locator('.lf-library-browse-toggle').click();
   const layout=page.locator('.lf-library-view-switch');
   await verifySegments(layout,0,motion,theme);
   await layout.locator('button').nth(1).click();
   await verifySegments(layout,1,motion,theme);
   const filters=page.locator('.lf-library-tabs');
   await filters.locator('button').nth(1).click();
   assert.equal(await filters.locator('button').nth(1).getAttribute('aria-pressed'),'true');
   assert.equal(await filters.locator('.lf-continuity-pill').count(),0);
   await noOverflow();
   await shot('library');
   await open('profile');
   const profile=page.locator('.lf-profile-section-tabs');
   await verifySegments(profile,0,motion,theme);
   await profile.getByRole('tab').nth(1).click();
   await verifySegments(profile,1,motion,theme);
   await page.locator('.lf-profile-section-panel').waitFor();
   await shot('profile');
   await page.getByRole('button',{name:lang==='ar'?'الإعدادات':'Settings',exact:true}).first().click();
   const settings=page.locator('.lf-settings-sheet .lf-settings-cells');
   await settings.first().waitFor();
   const rows=settings.locator('.lf-settings-row:visible');
   await rows.first().waitFor();
   const rowHeights=await rows.evaluateAll(items=>items.map(row=>row.offsetHeight));
   assert.ok(rowHeights.length>1&&rowHeights.every(h=>h>=48),JSON.stringify(rowHeights));
   await shot('settings');
   if(theme==='custom-light-df7134'){
    await page.locator('.lf-settings-sheet').getByRole('button',{name:/Appearance & personalization/}).click();
    const customize=page.locator('.lf-customize-tabs');
    const appearance=customize.getByRole('tab').nth(1);
    await appearance.click();
    await verifySegments(customize,1,motion,theme);
    await page.locator('.lf-interface-themes').getByRole('button',{name:'Light',exact:true}).click();
    await page.locator('html[data-lorefy-theme="light"] .lf-customize-tabs').waitFor();
    await verifySegments(customize,1,motion,'light');
    assert.equal(await page.evaluate(()=>localStorage.getItem('lorefy.ui.theme.v1')),'light');
    await shot('settings-neutral-light');
    await page.locator('.lf-interface-color-swatches').getByRole('button',{name:'Color #775ac8',exact:true}).click();
    await page.locator('[data-custom-apply]').click();
    await page.locator('html[data-lorefy-theme="custom-light-775ac8"] .lf-customize-tabs').waitFor();
    await verifySegments(customize,1,motion,'custom-light-775ac8');
   }
   await open('home');
   await page.getByRole('button',{name:lang==='ar'?'الإشعارات':'Notifications',exact:true}).first().click();
   const filtersInbox=page.locator('.lf-inbox-filters');
   await filtersInbox.getByRole('tab').nth(2).click();
   assert.equal(await filtersInbox.getByRole('tab').nth(2).getAttribute('aria-selected'),'true');
   assert.equal(await filtersInbox.locator('.lf-continuity-pill').count(),0);
   await noOverflow();
   await shot('inbox');
   assert.deepEqual(errors,[]);
   console.log(`PASS ${lang} ${theme} ${width}x${height}: Home, Community, Explore, Search, Library, Profile, Settings, Inbox`);
   await context.close();
  }
 }finally{
  if(browser)await browser.close();
  if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
