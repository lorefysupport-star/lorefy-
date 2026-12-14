// Run from the repo root. Optionally set LOREFY_VISITOR_BASE=<git SHA> for a direct A/B run.
// No network beyond this ephemeral static server. The real profile adapter runs against synthetic data.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const {server} = require('../tools/lorefy-api-server');
const playwright = require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');
const files = ['backend/lorefy-backend.js','modules/lorefy-growth-features.js',
  'modules/lorefy-profile-sections.js','modules/lorefy-public-profile.js','uploads/files/lorefy-app.js'];
const revision = process.env.LOREFY_VISITOR_BASE;
if (revision) assert.match(revision,/^[a-f0-9]{7,40}$/i);

function fixture() {
  const b = window.LorefyBackend;
  if (location.hostname !== '127.0.0.1' || b.mode !== 'demo') throw Error('Local demo required');
  const userId = localStorage.getItem('lorefy.activeUser.v1') || 'visitor-test';
  const delay = ms => new Promise(resolve => setTimeout(resolve,ms));
  const target = '11111111-1111-4111-8111-111111111111';
  const image = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';
  const sample = window.visitorSample = {reads:0, projections:0, reviewReads:0, target};
  const original = b.getPublicProfile;
  Object.assign(b, {
    mode:'live', user:{id:userId}, getSession:async()=>({userId,mode:'live'}),
    getPublicProfile(...args) { sample.reads++; return original.apply(b,args); },
    listReviewCollection:async options=>{
      if (options.userId===target) { sample.reviewReads++; await delay(140); }
      return [];
    },
    listReviews:async()=>[], listProfileFollowers:async()=>[], listProfileFollowing:async()=>[],
    subscribeCommunity:async()=>()=>{}, push:async()=>false, pull:async()=>false,
    _storageMediaUrl:async(bucket,path)=>{
      if (!path) return '';
      await delay(bucket === 'custom-covers' ? 900 : 60);
      return image;
    },
    client:{
      async rpc(name,args){
        if (args?.profile_ref !== target) return {data:null};
        sample.projections++;
        if (name === 'get_public_profile_social') {
          await delay(90);
          return {data:[{id:target,name:'River',username:'river',avatar:'avatar',banner:'banner',follower_count:8}]};
        }
        if (name === 'get_public_profile_appearance') { await delay(100); return {data:{theme:'dark'}}; }
        if (name === 'get_public_profile_artwork') { await delay(80); return {data:{custom_work_covers:{item:'lorefy-artwork:book'}}}; }
        if (name === 'get_public_profile_lists') { await delay(720); sample.listDone=performance.now(); }
        return {data:[]};
      },
      from(table) {
        const query={select(){return this;},eq(){return this;},is(){return this;},
          then(resolve){if(table==='community_posts') sample.projections++;resolve({data:[],count:3});}};
        return query;
      }
    }
  });
}

async function run(browser,origin,base) {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const sources=new Map(files.map(file=>[file,base?execFileSync('git',['show',base+':'+file],{maxBuffer:8*1024*1024}):fs.readFileSync(file)]));
  const index=fs.readFileSync('index.html','utf8').replace('function mountApp(){','function mountApp(){('+fixture.toString()+')();');
  await page.route('**/*',route=>{
    const url=new URL(route.request().url()),file=url.pathname.slice(1);
    if(url.origin!==origin || file.startsWith('api/') || route.request().method()!=='GET') return route.abort();
    if(file==='index.html') return route.fulfill({body:index,contentType:'text/html; charset=utf-8'});
    if(sources.has(file)) return route.fulfill({body:sources.get(file),contentType:'text/javascript; charset=utf-8'});
    return route.continue();
  });
  try {
    await page.goto(origin+'/index.html?preview=demo&demo=ready&route=profile');
    await page.locator('.lf-profile-section-tabs').waitFor();
    await page.waitForFunction(()=>window.__lorefyInboxReviewReady===true && !!window.LorefyGrowth);
    const result=await page.evaluate(async()=>{
      const log=window.visitorSample,start=performance.now();
      dispatchEvent(new CustomEvent('lorefy:open-reader-profile',{detail:{id:log.target,username:'river'}}));
      const ms=()=>Math.round(performance.now()-start);
      while(ms()<6000) {
        await new Promise(resolve=>requestAnimationFrame(resolve));
        const root=document.querySelector('.lf-reader-full');
        if(!root?.getBoundingClientRect().height) continue;
        log.shell??=ms();
        if(root.dataset.visitorReady!=='true' || root.querySelector('.lf-reader-display-name')?.textContent!=='River') continue;
        log.ready??=ms();
        const image=root.querySelector('.lf-reader-avatar img');
        if(image?.naturalWidth) log.avatar??=ms();
        const p=root.__lorefyProfileSnapshot;
        if(log.avatar && p?.post_count===3 && p.custom_work_covers?.item?.startsWith('data:image/')) {
          log.all=ms();log.listDone=Math.round(log.listDone-start);break;
        }
      }
      return log;
    });
    delete result.target;
    console.log(base||'current',JSON.stringify(result));
    assert.deepEqual(errors,[]);
    assert.ok(result.all,'signed images and supplemental data must arrive');
    if(!base){
      assert.equal(result.reads,1);assert.equal(result.projections,6);assert.equal(result.reviewReads,1);
      assert.ok(result.ready<result.listDone && result.avatar<result.listDone,'optional lists must not gate the profile');
    }
  } catch(error) {
    if(errors.length)console.error(errors.slice(0,6));
    throw error;
  } finally { await page.close(); }
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    browser=await playwright[process.env.LOREFY_BROWSER || 'chromium'].launch({headless:true});
    if(revision) await run(browser,origin,revision);
    await run(browser,origin,null);
  } finally { await browser?.close();server.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
