const assert = require('node:assert/strict');
const {chromium} = require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');
const {server} = require('../tools/lorefy-api-server');

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  try{
    browser=await chromium.launch();
    const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(20000);
    const url=origin+'/index.html?preview=demo&demo=ready&adaptive=1';
    await page.goto(url+'&route=profile',{waitUntil:'commit'});
    await page.locator('.lf-profile-primary-edit').waitFor();
    const result=await page.evaluate(async()=>{
      const upload=window.LorefyImageUpload;
      const asset=await (await fetch('/assets/home/berserk-home-v1.webp')).blob();
      const file=new Blob([asset],{type:'image/webp'});
      const decode=async blob=>{
        const uri=URL.createObjectURL(blob),image=new Image();
        try{image.src=uri;await image.decode();return image;}finally{URL.revokeObjectURL(uri);}
      };
      const stats=[];
      for(const kind of ['avatar','banner','cover','character','review','backdrop']){
        const out=await upload.prepare(file,kind),img=await decode(out);
        stats.push({kind,bytes:out.size,limit:upload.limit(kind),edge:Math.max(img.naturalWidth,img.naturalHeight),type:out.type});
      }
      const canvas=document.createElement('canvas');canvas.width=2560;canvas.height=1440;
      const ctx=canvas.getContext('2d'),buffer=ctx.createImageData(canvas.width,canvas.height);
      let seed=1;
      for(let i=0;i<buffer.data.length;i+=4){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        buffer.data[i]=seed>>>24;buffer.data[i+1]=seed>>>16;buffer.data[i+2]=seed>>>8;
        buffer.data[i+3]=i%(canvas.width*4)<384?0:255;
      }
      ctx.putImageData(buffer,0,0);
      const original=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      function alpha(image){const measure=document.createElement('canvas');measure.width=16;measure.height=16;const t=measure.getContext('2d');t.drawImage(image,0,0);return t.getImageData(0,0,1,1).data[3];}
      const compressed=await upload.prepare(original,'cover'),alphaWebp=alpha(await decode(compressed));
      const toBlob=HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob=function(cb,type,q){return toBlob.call(this,cb,type==='image/webp'?'image/png':type,q);};
      let fallback,alphaPng,opaque;
      try{
        fallback=await upload.prepare(original,'character');alphaPng=alpha(await decode(fallback));
        ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);opaque=await upload.encode(canvas,'character');
      }finally{HTMLCanvasElement.prototype.toBlob=toBlob;}
      let malformed,unsupported;
      try{await upload.prepare(new Blob(['broken'],{type:'image/png'}),'cover');}catch(e){malformed=e.code;}
      try{await upload.prepare(new Blob(['not a raster'],{type:'image/svg+xml'}),'cover');}catch(e){unsupported=e.code;}
      return {source:file.size,stats,stress:{source:original.size,compressed:compressed.size,alphaWebp,mime:fallback.type,png:fallback.size,alphaPng,opaque:opaque.type},malformed,unsupported};
    });
    assert.equal(result.stats.length,6);
    const edges={avatar:512,banner:1200,cover:900,character:520,review:960,backdrop:1440};
    for(const row of result.stats){
      assert.ok(row.bytes>0&&row.bytes<=row.limit&&row.bytes<result.source,JSON.stringify(row));
      assert.ok(row.edge<=edges[row.kind]);
      assert.equal(row.type,'image/webp');
    }
    assert.ok(result.stress.source>5e6);
    assert.ok(result.stress.compressed<=102400);
    assert.equal(result.stress.alphaWebp,0);
    assert.equal(result.stress.alphaPng,0);
    assert.equal(result.stress.mime,'image/png');
    assert.ok(result.stress.png<=56*1024);
    assert.equal(result.stress.opaque,'image/jpeg');
    assert.equal(result.malformed,'decode');
    assert.equal(result.unsupported,'type');
    console.log('bytes and format',JSON.stringify(result));

    await page.evaluate(()=>{
      window.preparedPhotos=[];
      const encode=window.LorefyImageUpload.encode;
      window.LorefyImageUpload.encode=async (canvas,slot,opts)=>{
        const blob=await encode(canvas,slot,opts);
        window.preparedPhotos.push({slot,type:blob.type,size:blob.size});
        return blob;
      };
    });
    await page.locator('.lf-profile-primary-edit').click();
    for(const slot of ['avatar','banner']){
      await page.locator('#'+slot+'Up').setInputFiles('assets/home/berserk-home-v1.webp');
      const framer=page.locator('.lf-photo-framer');
      const apply=framer.getByRole('button',{name:'استخدام الإطار',exact:true});
      assert.equal(await apply.evaluate(n=>!!n.closest('[inert]')),false);
      await apply.click();
      await framer.waitFor({state:'hidden'});
    }
    assert.deepEqual((await page.evaluate(()=>window.preparedPhotos)).map(p=>p.slot),['avatar','banner']);
    console.log('profile picker and confirmed framing: avatar/banner compressed');

    const workId='mal-manga-2-berserk';
    await page.goto(url+'&route=detail&novel='+workId,{waitUntil:'commit'});
    const work=page.locator('.lf-detail-page');
    await work.locator('.lf-chapter-more').click();
    await work.getByRole('menuitem',{name:'تغيير الغلاف',exact:true}).click();
    const cover=page.locator('.lf-work-cover-sheet');
    await cover.locator('input[type=file]').setInputFiles('assets/home/berserk-home-v1.webp');
    await cover.waitFor({state:'hidden'});
    const coverData=await page.evaluate(id=>JSON.parse(localStorage.getItem('lorefy.user.customCovers.v2')||'{}')[id],workId);
    assert.match(coverData,/^data:image\/webp;base64,/);
    assert.ok(Buffer.from(coverData.split(',')[1],'base64').length<=100*1024);
    console.log('work cover picker: compressed WebP persisted in demo');

    await page.evaluate(()=>{
      if(LorefyBackend.mode!=='demo')throw Error('Review fixture requires demo mode');
      const Editor=window.LorefyReviewComposer;
      window.LorefyReviewComposer=props=>React.createElement(Editor,{...props,premium:true});
    });
    await work.locator('.lf-chapter-quick-review').click();
    const review=page.locator('.lf-rating-sheet');
    await review.locator('[data-review-more=images] summary').click();
    await review.locator('.lf-rating-attach input').setInputFiles('assets/home/berserk-home-v1.webp');
    const attached=review.locator('.lf-rating-attachment [src^="data:image/webp"]');
    await attached.waitFor();
    const attachedBytes=Buffer.from((await attached.getAttribute('src')).split(',')[1],'base64').length;
    assert.ok(attachedBytes<=112*1024);
    assert.deepEqual(errors,[]);
    console.log('review attachment picker: '+attachedBytes+' bytes in draft');
    await context.close();
  }finally{
    if(browser)await browser.close();
    server.closeAllConnections();server.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
