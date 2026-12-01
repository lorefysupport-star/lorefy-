const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');
const base=process.env.LOREFY_QA_URL || 'http://127.0.0.1:8796';
const out=process.env.LOREFY_QA_OUT;
const cases=[
  [320,740,'ar','dark','normal'],
  [390,844,'ar','custom-light-51ad79','immersive'],
  [440,956,'en','light','reader'],
  [768,1024,'en','custom-dark-367faa','normal'],
  [844,390,'en','dark','reader']
];

async function verifyGrid(screen,owner,width) {
  const grid=screen.locator('.lf-profile-folder-grid');
  await grid.waitFor();
  assert.equal(await grid.evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),width>=620?3:2);
  const populated=grid.locator('[data-profile-folder="long-list"]');
  assert.equal(await populated.locator('button').count(),0);
  const preview=populated.locator('.lf-profile-folder-previews img');
  await preview.nth(2).waitFor();
  assert.equal(await preview.count(),3);
  assert.deepEqual(await preview.evaluateAll(images=>images.map(img=>new URL(img.src).searchParams.get('v'))),['0','1','2']);
  assert.ok(await preview.evaluateAll(images=>Promise.all(images.map(img=>img.decode())).then(()=>images.every(img=>img.naturalWidth>0))));
  const portraits=grid.locator('[data-profile-folder="characters"] .lf-profile-folder-previews img');
  await portraits.nth(2).waitFor();
  assert.deepEqual(await portraits.evaluateAll(images=>images.map(img=>new URL(img.src).searchParams.get('v'))),['4','5','6']);
  await portraits.evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
  assert.equal(await grid.locator('[data-profile-folder="private-empty"] img').count(),0);
  assert.equal(await grid.locator('[data-profile-folder="one-cover"] .lf-profile-folder-previews [data-profile-list-media]').count(),1);
  for(const selector of ['long-list','characters','one-cover']){
    const geometry=await grid.locator('[data-profile-folder="'+selector+'"] .lf-profile-folder-stage').evaluate(n=>{
      const front=n.querySelector('.lf-profile-folder-front'),r=front.getBoundingClientRect(),tab=n.querySelector('.lf-profile-folder-back');
      const stage=n.getBoundingClientRect(),previews=n.querySelector('.lf-profile-folder-previews');
      const images=[...previews.querySelectorAll('[data-profile-list-media]')].map(el=>el.getBoundingClientRect());
      const rtl=getComputedStyle(front).direction==='rtl';
      const frontHigher=Number(getComputedStyle(front).zIndex)>Number(getComputedStyle(previews).zIndex) && !front.contains(previews);
      const coversFit=images.every(b=>{
        const visible=r.top-b.top, concealed=b.bottom-r.top;
        return b.width>stage.width*.48 && b.left>=stage.left-2 && b.right<=stage.right+2 && b.top>=stage.top &&
          visible>=b.height*.28 && concealed>=7 && b.bottom<r.bottom;
      });
      const center=b=>(b.left+b.right)/2;
      const fanned=images.length<3 || (images[0].top<images[1].top && images[0].top<images[2].top &&
        (rtl ? center(images[1])<center(images[0]) && center(images[2])>center(images[0])
             : center(images[1])>center(images[0]) && center(images[2])<center(images[0])));
      const featured=front.querySelector('.lf-profile-folder-feature img');
      const wordmark=front.querySelector('.lf-profile-folder-wordmark');
      const lead=previews.querySelector('img');
      const hasWordmark=!!wordmark?.textContent && !!featured && featured.src===lead.src &&
        wordmark.getBoundingClientRect().width>30;
      return {frontHigher,coversFit,fanned,hasWordmark,tab:getComputedStyle(tab,'::before').content!=='none'};
    });
    assert.deepEqual(geometry,{frontHigher:true,coversFit:true,fanned:true,hasWordmark:true,tab:true},selector);
  }
  assert.equal(await grid.locator('[data-profile-folder="private-empty"]').count(),owner?1:0);
  assert.equal(await grid.locator('.is-folder-delete').count(),0);
  assert.ok(await grid.evaluate(n=>n.scrollWidth<=n.clientWidth+1 && [...n.querySelectorAll('button')].every(b=>b.offsetWidth>=44 && b.offsetHeight>=44)));
  return populated;
}

async function shot(page,name) {
  if(out){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:path.join(out,name+'.png')});}
}

(async()=>{
  const browser=await chromium.launch();
  try {
    for(const [width,height,lang,theme,layout] of cases) {
      const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'});
      await context.route('**/*',route=>new URL(route.request().url()).origin===base ? route.continue() : route.abort());
      const page=await context.newPage(),errors=[];
      page.setDefaultTimeout(6500);
      page.on('pageerror',error=>errors.push(error.message));
      const url=base+'/index.html?preview=demo&demo=ready&adaptive=1&route=profile&lang='+lang;
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.locator('.lf-profile-section-tabs').waitFor();
      await page.evaluate(async ({theme,layout,lang})=>{
        if(LorefyBackend.mode!=='demo')throw Error('Browser test requires demo data');
        localStorage.setItem('lorefy.ui.lang.v1',JSON.stringify(lang));
        localStorage.setItem('lorefy.ui.theme.v1',theme);
        localStorage.setItem('lorefy.user.profileLayout.v1',JSON.stringify(layout));
        const works=LorefyMangaData.filter(work=>/^(Berserk|Vinland Saga|Death Note|Chainsaw Man)$/.test(work.title)).slice(0,4);
        if(works.length<2)throw Error('Missing fixture catalog titles');
        localStorage.setItem('lorefy.user.library.v2',JSON.stringify(Object.fromEntries(works.map(w=>[w.id,'\u0623\u0642\u0631\u0623 \u062D\u0627\u0644\u064A\u0627\u064B']))));
        localStorage.setItem('lorefy.user.favorites.v2',JSON.stringify(works.map(w=>w.id)));
        const artwork=await fetch('/assets/home/berserk-home-v1.webp').then(res=>res.blob());
        const image=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(artwork);});
        localStorage.setItem('lorefy.user.customCovers.v2',JSON.stringify({[works.find(w=>w.title==='Berserk').id]:image}));
        const en=lang==='en', makeItems=(names,paths,start=0)=>names.map((name,i)=>({
          id:'sample-'+(start+i),name,image:location.origin+paths[i]+'?v='+(start+i)
        }));
        const items=makeItems(['Berserk','Reading Scene','Dusk','Collection Atlas'],
          ['/assets/home/berserk-home-v1.webp','/launch/brand/lorefy-reading-scene.jpg','/launch/decorations/crafted/dusk.webp','/launch/shop/lorefy-collection-atlas.jpg']);
        const characters=makeItems(['Witch','Moon','Ink','Theatre'],
          ['/launch/decorations/crafted/witch.webp','/launch/decorations/crafted/moon.webp','/launch/decorations/crafted/ink.webp','/launch/decorations/crafted/theatre.webp'],4);
        localStorage.setItem(LorefyProfileSections.KEY,JSON.stringify([
          {id:'long-list',name:en?'Books worth coming back to on a rainy weekend':'أعمال أرجع لها كل ما اشتقت لأجوائها',description:en?'Stories that stayed with me.':'قصص ظلت في ذاكرتي.',isPublic:true,items},
          {id:'private-empty',name:en?'Character notes':'ملاحظات الشخصيات',kind:'characters',isPublic:false,items:[]},
          {id:'characters',name:en?'Favorite characters':'الشخصيات المفضلة',kind:'characters',isPublic:true,items:characters},
          {id:'one-cover',name:en?'Reading next':'أقرأها قريبًا',isPublic:true,items:items.slice(0,1)}
        ]));
      },{theme,layout,lang});
      await page.reload({waitUntil:'domcontentloaded'});
      const owner=page.locator('.lf-profile-page:not(.lf-reader-full)[data-profile-layout="'+layout+'"]');
      await owner.waitFor();
      assert.deepEqual(await page.evaluate(()=>[document.documentElement.lang,document.documentElement.dir]),[lang,lang==='ar'?'rtl':'ltr']);
      const tabs=owner.getByRole('tab');
      await tabs.first().waitFor();
      await shot(page,'overview-'+lang+'-'+width);
      const library=owner.locator('.lf-profile-overview-library');
      await library.locator('.lf-profile-reading-statuses button').first().click();
      assert.ok(await library.locator('[data-reading-work-id] strong').count()>=2);
      await library.locator('.lf-profile-reading-statuses button').nth(1).click();
      await library.getByRole('status').waitFor();
      assert.equal(await library.locator('.lf-profile-reading-statuses button').nth(1).getAttribute('aria-pressed'),'true');
      await library.locator('.lf-profile-reading-statuses button').first().click();
      assert.ok(await owner.locator('.lf-profile-community-action strong').evaluateAll(labels=>
        labels.length===3 && labels.every(n=>n.scrollWidth<=n.clientWidth+1 && getComputedStyle(n).textOverflow!=='ellipsis')
      ),'overview shortcut labels must not truncate');
      await library.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}));
      await shot(page,'overview-library-'+lang+'-'+width);
      await owner.evaluate(n=>n.scrollTop=0);
      await tabs.nth(1).click();
      const card=await verifyGrid(owner,true,width);
      await owner.locator('.lf-profile-section-head').evaluate(n=>n.scrollIntoView({block:'start',behavior:'instant'}));
      await shot(page,'folders-'+lang+'-'+width);
      await card.press('Enter');
      const detail=owner.locator('.lf-profile-list-intro');
      await detail.waitFor();
      const arrow=owner.locator('.lf-profile-list-toolbar .is-back svg');
      assert.ok(await arrow.evaluate((n,lang)=>n.classList.contains('lucide-arrow-'+(lang==='en'?'left':'right'))&&getComputedStyle(n).transform==='none',lang));
      assert.equal(await owner.locator('.lf-profile-ranked-list > li').count(),4);
      assert.equal(await detail.locator('.lf-profile-list-cover-stack [data-profile-list-media]').count(),3);
      assert.equal(await owner.locator('.lf-profile-list-contents-head > span').innerText(),'4');
      const cover=owner.locator('.lf-profile-ranked-list img').first();
      await cover.waitFor();
      await cover.evaluate(img=>img.decode());
      await shot(page,'detail-'+lang+'-'+width);
      await owner.locator('.lf-profile-list-toolbar .is-back').click();
      assert.ok(await card.evaluate(n=>document.activeElement===n));
      if(width===390){
        await owner.locator('[data-profile-folder="private-empty"]').click();
        const options=owner.locator('.lf-profile-list-options > summary');
        assert.equal(await owner.locator('.lf-profile-list-toolbar-actions .is-destructive').isVisible(),false);
        await options.press('Enter');
        await owner.locator('.lf-profile-list-toolbar-actions .is-destructive').click();
        const confirm=owner.locator('.lf-profile-list-confirm');
        await confirm.getByRole('button').last().press('Escape');
        assert.equal(await detail.count(),1,'cancel keeps the opened folder');
        assert.ok(await options.evaluate(n=>n===document.activeElement));
      }
      await page.evaluate(lang=>{
        if(LorefyBackend.mode!=='demo')throw Error('Browser test requires demo data');
        LorefyCommunity.readProfilePosts=async profile=>Array.from({length:3},(_,i)=>({
          id:'sample-'+i,user_id:profile.id,profile:{id:profile.id,name:lang==='en'?'Lorefy reader':'قارئ لورفاي',username:'lorefy_demo'},
          kind:'text',body:lang==='en'?['Finally finished this one. That last chapter stayed with me.','I am saving a few recommendations from this month.','Started my next read this morning.'][i]:['خلصته أخيرًا. الفصل الأخير ما راح يطلع من بالي.','جمعت كم توصية من قراءات هذا الشهر.','بدأت قراءة جديدة هذا الصباح.'][i],
          created_at:new Date(2026,10,i<2?30:28,14-i).toISOString(),reactions:{mine:{},like:0,dislike:0},replyCount:0
        }));
      },lang);
      await tabs.nth(2).click();
      const days=owner.locator('.lf-profile-activity-day');
      await days.nth(1).waitFor();
      assert.deepEqual(await days.locator('h3 time').evaluateAll(times=>times.map(time=>time.dateTime)),['2026-11-30','2026-11-28']);
      assert.equal(await days.first().locator('.lf-community-post-card').count(),2);
      assert.ok(await days.first().evaluate(n=>{
        const title=n.querySelector('h3'),b=title.getBoundingClientRect();
        return b.left>=14 && b.right<=document.documentElement.clientWidth-14 && parseFloat(getComputedStyle(title).fontSize)<=14;
      }),'the date separator aligns with the profile gutters');
      await owner.locator('.lf-profile-section-head').evaluate(n=>n.scrollIntoView({block:'start',behavior:'instant'}));
      await shot(page,'activity-'+lang+'-'+width);
      const reviews=owner.locator('[data-activity-filter="review"]');
      await reviews.click();
      assert.equal(await reviews.getAttribute('aria-pressed'),'true');
      assert.equal(await owner.locator('.lf-community-post-card').count(),0);
      await page.evaluate(({layout,theme})=>{
        const reader={...LorefyPreviewReaders.findReader('qa-tester-01'),id:'folder-visitor',
          profile_layout:layout,theme,profile_lists:JSON.parse(localStorage.getItem(LorefyProfileSections.KEY))};
        LorefyBackend.getPublicProfile=async()=>reader;
        dispatchEvent(new CustomEvent('lorefy:open-reader-profile',{detail:reader}));
      },{layout,theme});
      const visitor=page.locator('.lf-reader-full[data-profile-layout="'+layout+'"]');
      await visitor.getByRole('tab').nth(1).click();
      const publicFolder=await verifyGrid(visitor,false,width);
      await publicFolder.click();
      await visitor.locator('.lf-profile-list-intro').waitFor();
      assert.equal(await visitor.locator('.lf-profile-list-toolbar-actions').count(),0);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      assert.deepEqual(errors,[]);
      console.log('PASS',lang,width,theme,layout,'owner and visitor folders, privacy, focus, activity');
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
