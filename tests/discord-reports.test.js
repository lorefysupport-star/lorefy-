const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const Node = require('./helpers/render-dom');
const metadata = require('../modules/lorefy-chapter-metadata');
const growth = fs.readFileSync('modules/lorefy-growth-features.js','utf8');

test('review picker never offers preview characters after missing or failed cast loads, and retries',async()=>{
  let tries=0;
  const scope={el:(...args)=>new Node(...args),top4Get:()=>[],TEMPLATE_CAST:[{name:'Preview'}],
    workContext:({workId})=>({workId}),loadCast:async ctx=>{
      assert.equal(ctx.workId,'missing');
      if(++tries===1) throw Error('offline');
      return tries===2?[]:[{name:'Real'}];
    }};
  vm.runInNewContext(growth.slice(growth.indexOf('  var top4CastCache'),growth.indexOf('  function directChildOf(',growth.indexOf('  function buildTop4Section'))),scope);
  const section=scope.buildTop4Section('missing','en');
  section.querySelector('.lf-top4-slot').click();
  const list=section.querySelector('.lf-top4-list');
  for(const label of ['Try again','Try again','Real']){
    await new Promise(resolve=>setImmediate(resolve));
    assert.doesNotMatch(list.textContent,/Preview/);
    assert.ok(list.textContent.includes(label),list.textContent);
    if(label==='Try again')list.querySelector('button').click();
  }
});

test('ongoing manga have publisher-backed chapter ranges for both identities, without downgrading newer counts',()=>{
  const target={LorefyChapterData:{}};
  metadata.seedCatalog(target);
  for(const [mid,alias,count,host] of [
    ['mal-manga-162479-kagurabachi','anilist-169355',142,'www.viz.com'],
    ['mal-manga-144267-kaoru-hana-wa-rin-to-saku','anilist-140475',209,'kmanga.kodansha.com']
  ]) {
    for(const id of [mid,alias]) {
      const item=target.LorefyChapterData[id];
      assert.equal(item?.chapters,count);
      assert.equal(new URL(item.sourceUrl).hostname,host);
      assert.equal(metadata.canLoadCatalog(id),true);
      target.LorefyChapterData[id]={latestChapter:count+2,sourceUrl:'newer'};
      metadata.seedCatalog(target);
      assert.equal(target.LorefyChapterData[id].sourceUrl,'newer');
      assert.equal(target.LorefyChapterData[id].latestChapter,count+2);
    }
  }
});

test('empty chapter responses can recover on reopening, concurrent requests still share one fetch', async()=>{
  const id='mal-manga-912345-retry';
  let calls=0;
  const fetcher=async()=>({ok:true,json:async()=>({data:{mal_id:912345,chapters:++calls===1?null:7}})});
  const a=metadata.loadCatalog(id,fetcher), b=metadata.loadCatalog(id,fetcher);
  assert.equal((await a).total,0);
  assert.equal((await b).total,0);
  assert.equal((await metadata.loadCatalog(id,fetcher)).total,7);
  assert.equal(calls,2);
});

for(const scene of ['flow','orbit'])test(scene+' computes long uniform rail positions in both directions without measuring every book',()=>{
  const scope={window:{Event}};
  vm.runInNewContext(fs.readFileSync('modules/lorefy-library-view.js','utf8'),scope);
  const {flowTilt}=scope.window.LorefyLibraryView;
  for(const sign of [-1,1]){
    let reads=0;
    const children=Array.from({length:300},(_,i)=>({
      dataset:{},style:{setProperty(){}},querySelector:()=>null,
      getBoundingClientRect(){reads++;return {left:100+sign*(i-181)*74.25,width:100};}
    }));
    const grid={children,dataset:{scene},getBoundingClientRect:()=>({left:0,width:300}),dispatchEvent(){}};
    flowTilt(grid);
    assert.equal(grid.dataset.index,'181');
    assert.ok(reads<=4,'layout reads: '+reads);
  }
});
