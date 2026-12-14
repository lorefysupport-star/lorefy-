const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');
const {server} = require('../tools/lorefy-api-server');

const output = process.env.LOREFY_QA_OUT || 'docs/share-redesign/renders';

async function renderSheets(page, lang) {
  return page.evaluate(async lang => {
    const composer = window.LorefyShareComposer;
    const ar = lang === 'ar';
    const local = (arabic, english) => ar ? arabic : english;
    const example = await window.LorefyShareStudio.loadImage('/assets/home/berserk-home-v1.webp');
    if (!example) throw Error('Local artwork did not load');
    for (const family of ['Lorefy Cairo', 'Lorefy Naskh']) {
      for (const weight of [500, 700]) {
        const matches = await document.fonts.load(weight + ' 64px "' + family + '"', 'Lorefy قراءة');
        if (!matches.length) throw Error('Missing bundled font: ' + family);
      }
    }
    const works = [
      ['بيرسيرك', 'Berserk'], ['ملحمة فينلاند', 'Vinland Saga'], ['وحش', 'Monster'],
      ['أرض الجواهر', 'Land of the Lustrous'], ['بلوتو', 'Pluto'], ['عروس الساحر', 'The Ancient Magus’ Bride'],
      ['مذكرات العطارة', 'The Apothecary Diaries'], ['صوت الصمت', 'A Silent Voice'],
      ['مدينة لا وجود لي فيها', 'Erased'], ['رحلة إلى الغرب', 'Journey to the West']
    ];
    const people = [
      ['غاتس','Guts'], ['كاسكا','Casca'], ['غريفيث','Griffith'], ['فارنيز','Farnese'], ['سيربيكو','Serpico'],
      ['شيريكي','Schierke'], ['باك','Puck'], ['ريكرت','Rickert'], ['إيسيدرو','Isidro'], ['جودو','Judeau']
    ];
    const authors = [
      ['كينتارو ميورا','Kentaro Miura'], ['أورسولا لو غوين','Ursula K. Le Guin'],
      ['أوكتافيا بتلر','Octavia E. Butler'], ['تاكيهيكو إينوي','Takehiko Inoue'], ['ناوكي أوراساوا','Naoki Urasawa']
    ];
    const inks = ['#355a58','#a9402f','#bf8445','#45596d','#596946','#694838','#a06255','#33483c','#776d4a'];
    const editions = new Map([['fixture-0', example]]);
    // Offline edition fixtures exercise tall, wide and square source media alongside the actual local art.
    for (let i = 1; i < 10; i++) {
      const image = document.createElement('canvas');
      image.width = [360,480,600][i%3];
      image.height = [540,480,390][i%3];
      const g = image.getContext('2d'), w = image.width, h = image.height;
      g.fillStyle = inks[i-1];g.fillRect(0, 0, w, h);
      g.fillStyle = '#ecdcb8';
      g.save();g.translate(w*.56,h*.54);g.rotate((i%4-1)*Math.PI/4);
      g.fillRect(-w*.18,-h*.26,w*.36,h*.52);
      g.fillStyle = inks[(i+2)%inks.length];g.fillRect(-w*.11,-h*.19,w*.22,h*.38);
      g.restore();
      g.textAlign = 'center';
      g.direction = ar ? 'rtl' : 'ltr';
      g.font = '700 36px "Lorefy Cairo"';
      g.fillText(works[i][ar?0:1], w/2, h-48, w-34);
      editions.set('fixture-'+i, image);
    }
    const item = (entry, index, detail) => ({
      name:entry[ar?0:1], rank:index+1, detail, image:'fixture-'+index%10
    });
    const coverItems = works.map((w,i)=>item(w,i));
    const personItems = people.map((p,i)=>item(p,i,local('بيرسيرك','Berserk')));
    const profile = {name:local('قارئة لورفاي','Lorefy Reader'),handle:'demo_reader'};
    const long = local('رحلة طويلة عبر المدن التي تبدو مألوفة من بعيد ثم تفاجئنا كلما اقتربنا',
      'A Long Journey Through the Cities That Look Familiar from Afar');
    const notes = local('أحببت أن الحكاية تعطي شخصياتها وقتًا لتتغير. الفصل الأخير جعلني أعود إلى البداية وأقرأها مرة أخرى.',
      'I liked that the story gave its characters time to change. The final chapter sent me back to the beginning.');
    const cases = {
      work:{kind:'work',title:long,subtitle:local('كينتارو ميورا · ١٩٨٩','Kentaro Miura · 1989'),rating:4.5,items:coverItems.slice(0,1)},
      review:{kind:'review',title:local('بيرسيرك','Berserk'),text:notes,rating:0,items:coverItems.slice(0,1)},
      list:{kind:'list',title:local('مكتبة صغيرة للشتاء','A small winter library'),items:coverItems},
      'top-works':{kind:'top',subject:'works',title:local('أفضل ١٠ أعمال قرأتها','My ten favorite reads'),items:coverItems},
      'top-characters':{kind:'top',subject:'characters',title:local('أفضل شخصيات بيرسيرك','My favorite Berserk characters'),items:personItems},
      ranking:{kind:'ranking',title:local('شخصيات بقيت في ذاكرتي','Characters that stayed with me'),items:personItems.slice(0,5)},
      authors:{kind:'top',subject:'authors',title:local('المؤلفون المفضلون','Favorite authors'),items:authors.map((name,i)=>({...item(name,i),image:i===1?'':'fixture-'+(i+1)}))},
      quote:{kind:'quote',title:local('اقتباس من عملي المفضل','From my favorite work'),text:local(
        '«قد تقرأ الصفحة نفسها مرتين، وتجد فيها في المرة الثانية معنى لم تنتبه له من قبل.»',
        '“You can read the same page twice and find a meaning you missed the first time.”'),items:coverItems.slice(0,1)},
      post:{kind:'post',title:local('من مجتمع Lorefy','From the Lorefy community'),text:notes},
      'year-recap':{kind:'recap',subject:'year',title:local('٢٠٢٦','2026'),items:coverItems.slice(0,6),
        stats:[{value:124,label:local('فصول قرأتها','Chapters read')},{value:38,label:local('أعمال في مكتبتك','Works in your library')},
          {value:26,label:local('أيام القراءة','Reading days')},{value:5,label:local('أيام متواصلة','Day streak')}],
        activity:[4,0,9,12,16,8,7,15,20,8,3,22],activityLabel:local('الفصول حسب الشهر','Chapters by month')},
      'month-recap':{kind:'recap',subject:'month',title:local('ديسمبر ٢٠٢٦','December 2026'),
        stats:[{value:38,label:local('فصول قرأتها','Chapters read')},{value:8,label:local('أيام القراءة','Reading days')},
          {value:9,label:local('أكثر فصول في يوم','Most chapters in a day')}],
        activity:[2,0,4,6,0,9,0,0,8,5,4,...Array(20).fill(null)],activityLabel:local('الفصول حسب اليوم','Chapters by day')}
    };
    const dimensions = {story:1920,portrait:1350,square:1080};
    const formats = Object.keys(dimensions);
    const templateNames = composer.templates.map(t=>t.id);
    const card = document.createElement('canvas');
    const sheets = {};
    let matrix = 0, edgeCards = 0;
    const load = async src => editions.get(src) || null;
    async function drawCard(input, template, format, page, expectedText) {
      const model = composer.normalize({...input,profile}), settings = composer.settings({
        template,format,font:input.kind==='quote'?'serif':'app'
      });
      const loaded = await composer.loadPage(model,settings,page,load);
      const layout = loaded.plan;
      card.width = layout.width;
      card.height = layout.height;
      if (card.width!==1080||card.height!==dimensions[format]) throw Error('Incorrect canvas size');
      const ctx = card.getContext('2d');
      const nativeText = ctx.fillText, words = [];
      ctx.fillText = function(value,x,y) {
        const size = Number(ctx.font.match(/(\d+)px/)?.[1]);
        if (size<22) throw Error('Small type: '+value+' at '+size+'px');
        words.push(value);
        return nativeText.call(this,value,x,y);
      };
      try { composer.draw(ctx,model,settings,loaded,composer.palette(settings),lang); }
      finally { ctx.fillText = nativeText; }
      if (!words.includes(composer.kindLabel(model,!ar))||!words.includes('Lorefy')) throw Error('Missing caption');
      if (expectedText&&!words.includes(expectedText)) throw Error('Missing item range: '+words.join('|'));
      const range = /[0-9٠-٩]+–[0-9٠-٩]+ (?:of|من) [0-9٠-٩]+/u;
      if (layout.pages===1&&words.some(word=>range.test(word))) throw Error('Unexpected page range');
      return layout;
    }
    function createSheet(width,height) {
      const sheet = document.createElement('canvas');
      sheet.width=width;sheet.height=height;
      const ctx=sheet.getContext('2d');
      ctx.fillStyle='#dfdbd1';ctx.fillRect(0,0,width,height);
      return {sheet,ctx,label(text,x,y) {
        ctx.font='700 24px Arial';ctx.fillStyle='#24231f';ctx.fillText(text,x,y);
      }};
    }
    for (const [id,input] of Object.entries(cases)) {
      const width = 300, gap = 18;
      const sumHeight = formats.reduce((h, f)=>h+Math.round(dimensions[f]*width/1080)+54,24);
      const sheet = createSheet(templateNames.length*(width+gap)+gap,sumHeight);
      let y=24;
      for (const format of formats) {
        const thumbHeight = Math.round(dimensions[format]*width/1080);
        for (const [i,template] of templateNames.entries()) {
          await drawCard(input,template,format,0);
          const x=gap+i*(width+gap);
          sheet.label(template+' / '+format,x,y+21);
          sheet.ctx.drawImage(card,x,y+32,width,thumbHeight);
          matrix++;
        }
        y+=thumbHeight+54;
      }
      sheets[id]=sheet.sheet.toDataURL('image/png');
    }
    const longList = {...cases.list,title:long,items:Array.from({length:24},(_,i)=>({
      ...coverItems[i%coverItems.length], rank:i+1, image:i%7===0?'':'fixture-'+i%10
    }))};
    const edge = createSheet(1668,848);
    for (const [i, fixture] of [
      {label:'1 item, no cover', input:{...cases.list,items:[{name:long}]},template:'light',format:'story',page:0},
      ...[0,1,2].map(n=>({label:'24 items, page '+(n+1),input:longList,template:'artwork',format:'story',page:n,
        range:local(['١–١٠ من ٢٤','١١–٢٠ من ٢٤','٢١–٢٤ من ٢٤'][n],['1–10 of 24','11–20 of 24','21–24 of 24'][n])}))
    ].entries()) {
      const layout = await drawCard(fixture.input,fixture.template,fixture.format,fixture.page,fixture.range);
      if (fixture.range && layout.pages!==3) throw Error('Twenty-four items require three poster pages');
      const x=18+410*i;
      edge.label(fixture.label,x,34);
      edge.ctx.drawImage(card,x,48,392,Math.round(392*1920/1080));
      edgeCards++;
    }
    let framePages=0;
    const listFrames=window.LorefyShareFrames.forKind('list');
    if (!listFrames.length) throw Error('Missing list frames');
    const model=composer.normalize({...longList,profile});
    for (const {id} of listFrames) {
      for (const format of formats) {
        const settings=composer.settings({template:id,format});
        for (let page=0;page<3;page++) {
          const loaded=await composer.loadPage(model,settings,page,load);
          const layout=loaded.plan;
          if (layout.pages!==3||layout.height!==dimensions[format]||settings.template!==id)
            throw Error('Incorrect frame geometry for '+id+' / '+format);
          card.width=layout.width;
          card.height=layout.height;
          const ctx=card.getContext('2d'), nativeText=ctx.fillText;
          const range=local(['١–١٠ من ٢٤','١١–٢٠ من ٢٤','٢١–٢٤ من ٢٤'][page],
            ['1–10 of 24','11–20 of 24','21–24 of 24'][page]);
          const hits=[];
          ctx.fillText=function(value,x,y,...args) {
            if (value===range) hits.push(new DOMPoint(x,y).matrixTransform(this.getTransform()));
            return nativeText.call(this,value,x,y,...args);
          };
          try { composer.draw(ctx,model,settings,loaded,composer.palette(settings),lang); }
          finally { ctx.fillText=nativeText; }
          if (hits.length!==1||Math.abs(hits[0].x-card.width/2)>1||hits[0].y<card.height-68||hits[0].y>=card.height)
            throw Error('Missing or misplaced range: '+range+' in '+id+' / '+format);
          framePages++;
        }
      }
    }
    const missing = composer.normalize({kind:'work',items:[{name:'Unavailable',image:'/missing-cover.webp'}]});
    try {
      await composer.loadPage(missing,composer.settings(),0,load);
      throw Error('Unavailable cover was accepted as a successful load');
    } catch (error) {
      if (error.code!=='LOREFY_SHARE_MEDIA_UNAVAILABLE') throw error;
    }
    sheets.edges=edge.sheet.toDataURL('image/png');
    return {sheets,matrix,edgeCards,framePages};
  }, lang);
}

async function verifyEntryPoints(page) {
  await page.evaluate(() => {
    if (LorefyBackend.mode!=='demo') throw Error('Requires isolated demo data');
    const now = new Date(), today = [now.getFullYear(), now.getMonth()+1, now.getDate()].join('-');
    localStorage.setItem('lorefy.user.readLog.v1',JSON.stringify({[today]:12}));
    localStorage.setItem('lorefy.user.profileLists.v1',JSON.stringify([{
      id:'qa-authors',kind:'authors',name:'Favorite authors',items:[{id:'author:le-guin',name:'Ursula K. Le Guin'}]
    }]));
    window.imageShares = [];
    LorefyShareStudio.nativeFileShare = async file => {
      const view = new DataView(await file.arrayBuffer());
      window.imageShares.push([file.name,view.getUint32(16),view.getUint32(20)]);
    };
  });
  const owner = page.locator('.lf-profile-page:not(.lf-public-profile-page)').first();
  await owner.locator('[role=tab]').nth(1).click();
  await owner.locator('[data-profile-folder="qa-authors"]').click();
  await owner.locator('.lf-profile-list-options > summary').click();
  await owner.getByRole('button',{name:'Share image',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.lf-export-preview')?.naturalWidth===1080);
  assert.equal(await page.locator('.lf-export-header h2').textContent(),'Share picks');
  await page.locator('.lf-export-tabs [role=tab]').last().click();
  await page.getByRole('switch',{name:'Reader identity',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.lf-export-preview')?.naturalWidth===1080 && !document.querySelector('.lf-export-save').disabled);
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{
    // Watch the text actually drawn into both the recap picker and the full PNGs.
    LorefyShareComposer.currentProfile=()=>({name:'HiddenReader',handle:'hidden_reader'});
    window.recapWords=[];
    const original=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(value,...args){
      if([216,1080].includes(this.canvas.width)) window.recapWords.push(String(value));
      return original.call(this,value,...args);
    };
    LorefyGrowth.openWrapped();
  });
  await page.locator('.lf-wr-styles button').nth(2).click();
  for (const period of ['yearly','monthly']) {
    const edit=page.getByRole('button',{name:'Edit '+period+' recap',exact:true});
    await edit.click();
    await page.waitForFunction(()=>document.querySelector('.lf-export-preview')?.naturalWidth===1080);
    assert.equal(await page.locator('.lf-export-templates [aria-pressed=true]').getAttribute('data-export-template'),'recap-spatial');
    await page.locator('.lf-export-expand').click();
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('.lf-export-controls').isVisible());
    await page.keyboard.press('Escape');
    assert.ok(await edit.isVisible());
  }
  await page.getByRole('button',{name:'Share recap image',exact:true}).click();
  await page.getByRole('button',{name:"Share this month's recap",exact:true}).click();
  await page.waitForFunction(()=>window.imageShares.length===2);
  const words=await page.evaluate(()=>window.recapWords.join(' '));
  assert.match(words,/chapters/i);
  assert.doesNotMatch(words,/HiddenReader|hidden_reader/i);
  assert.deepEqual(await page.evaluate(()=>window.imageShares.map(entry=>entry.slice(1))),[[1080,1920],[1080,1920]]);
  // Returning from an identity edit must replace thumbnails without losing the chosen frame.
  const picker=await page.locator('.lf-wr-styles').elementHandle();
  await page.getByRole('button',{name:'Edit yearly recap',exact:true}).click();
  await page.locator('.lf-export-tabs [role=tab]').last().click();
  await page.getByRole('switch',{name:'Reader identity',exact:true}).click();
  await page.waitForFunction(()=>window.recapWords.some(w=>/HiddenReader/i.test(w)));
  await page.keyboard.press('Escape');
  assert.ok(await picker.evaluate(n=>!n.isConnected));
  assert.equal(await page.locator('.lf-wr-styles button').nth(2).getAttribute('aria-pressed'),'true');
}

(async () => {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.LOREFY_CHROMIUM_PATH});
    fs.mkdirSync(output,{recursive:true});
    for (const lang of ['ar','en']) {
      const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
      await context.addInitScript(lang=>localStorage.setItem('lorefy.ui.lang.v1',JSON.stringify(lang)),lang);
      await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
      const page=await context.newPage(), errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.goto(base+'/index.html?preview=demo&demo=ready&adaptive=1&route=profile',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(lang=>window.LorefyBackend?.mode==='demo'&&window.LorefyShareComposer&&document.documentElement.lang===lang,lang);
      const {matrix,edgeCards,sheets,framePages}=await renderSheets(page,lang);
      assert.equal(matrix,11*4*3); // eleven content fixtures, four print templates, three formats
      assert.equal(edgeCards,4);
      for (const [name,data] of Object.entries(sheets)) {
        fs.writeFileSync(path.join(output,lang+'-'+name+'.png'),Buffer.from(data.split(',')[1],'base64'));
      }
      if (lang==='en') await verifyEntryPoints(page);
      assert.deepEqual(errors,[]);
      console.log(lang+': '+matrix+' combinations, '+edgeCards+' edge cards, '+framePages+' frame pages, '+Object.keys(sheets).length+' contact sheets');
      await context.close();
    }
  } finally {
    await browser?.close();
    server.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
