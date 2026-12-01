const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const directory = require('../modules/lorefy-user-discovery.js');

function renderHarness(overrides={}) {
  const slots = [], memos = [], refs = [], effects = [], pendingEffects = new Map(), timers = new Map(), listeners = new Map();
  let stateIndex, memoIndex, refIndex, effectIndex, timerId = 0, tree, rankingCalls = 0, matchCalls = 0;
  const work = {id:'manga-one',title:'Naruto',type:'Manga',pop:10,genres:[]};
  const React = {
    Fragment:'fragment',createElement:(type, props, ...children) => ({type,props:props||{},children:children.flat(Infinity)}),
    useState(initial) { const index=stateIndex++;if(!(index in slots))slots[index]=initial;return [slots[index],value=>{slots[index]=typeof value==='function'?value(slots[index]):value;}]; },
    useRef(initial) { const index=refIndex++;return refs[index]||(refs[index]={current:initial}); },
    useMemo(fn,deps) {const index=memoIndex++,old=memos[index];if(!old||deps.some((dep,i)=>dep!==old.deps[i]))memos[index]={deps,value:fn()};return memos[index].value;},
    useEffect(fn,deps){const index=effectIndex++,old=effects[index];if(!old||!deps||deps.some((dep,i)=>dep!==old.deps[i])){effects[index]={deps,cleanup:old&&old.cleanup};pendingEffects.set(index,fn);}},useLayoutEffect(){}
  };
  const root = {React,clearTimeout:id=>timers.delete(id),setTimeout:(fn,delay)=>{timers.set(++timerId,{fn,delay});return timerId;},
    LorefyCatalogData:{matchesCatalogQuery(work,query){matchCalls++;return work.title.toLowerCase().includes(query.toLowerCase());}},
    addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener(){},document:{activeElement:null},
    sessionStorage:{getItem(){return null;}},localStorage:{getItem(){return null;}}};
  const context={window:root,globalThis:root,module:{exports:{}},console,Set,Map};
  vm.runInNewContext(fs.readFileSync('modules/lorefy-explore-studio.js','utf8'),context);
  const props={userKey:'budget-owner',language:'en',allType:'All',types:['All','Manga'],genres:[],preferences:{genres:[]},library:{},favorites:[],categories:[],
    getRanked(){rankingCalls++;return [work];},getCatalog:()=>[work],getWork:()=>work,typeLabel:value=>value,cover:()=>'',fallback:()=>'',onWork(){},...overrides};
  function render(){stateIndex=memoIndex=refIndex=effectIndex=0;tree=root.LorefyExploreStudio.Explore(props);for(const node of nodes(tree)){if(node.props.ref&&String(node.props.className||'').split(' ').includes('lf-explore-dialog'))node.props.ref.current=root.testPanel||null;if(node.props.ref&&node.props.className==='lf-explore-more')node.props.ref.current=root.testSentinel||null;}return tree;}
  function nodes(node,out=[]){if(node&&typeof node==='object'){out.push(node);(node.children||[]).forEach(child=>nodes(child,out));}return out;}
  function find(fn){return nodes(tree).find(fn);}
  function flush(){const pending=[...timers.values()];timers.clear();pending.forEach(timer=>timer.fn());}
  function flushEffects(){const pending=[...pendingEffects];pendingEffects.clear();pending.forEach(([index,fn])=>{if(effects[index].cleanup)effects[index].cleanup();effects[index].cleanup=fn();});}
  function emit(name,detail){assert.ok(listeners.has(name),'listener registered: '+name);listeners.get(name)({detail});}
  return {render,find,flush,flushEffects,emit,slots,props,unmount:()=>effects.forEach(effect=>effect?.cleanup?.()),counts:()=>({rankingCalls,matchCalls}),root};
}

test('status-only parent updates preserve matching work until actual catalog data changes',()=>{
  const rows=[{id:'one',title:'Naruto',type:'Manga'}],app=renderHarness({getCatalog:()=>rows});
  app.render();app.flushEffects();const input=app.find(n=>n.type==='input');
  input.props.onFocus();input.props.onChange({target:{value:'Naruto'}});app.flush();app.render();app.flushEffects();
  const before=app.counts().matchCalls;
  for(let i=0;i<3;i++){app.props.getCatalog=()=>rows;app.emit('lorefy:catalog-progress');app.render();}
  assert.equal(app.counts().matchCalls,before,'unchanged results must not be rematched for loader status');
  rows.push({id:'two',title:'Naruto Story',type:'Manga'});app.emit('lorefy:catalog-ingested');app.render();
  assert.equal(app.counts().matchCalls,before+2,'in-place ingestion still invalidates the result snapshot');
});

test('Types never calculates personalized rankings and requests categories only while visible',()=>{
  let categories=0;const app=renderHarness({getCategories(){categories++;return [{type:'Manga',rep:{id:'one',title:'One',type:'Manga'}}];}});
  app.render();app.flushEffects();assert.equal(categories,0);
  app.find(n=>n.props.role==='tab'&&n.children.includes('Types')).props.onClick();app.render();
  const before=app.counts().rankingCalls;app.emit('lorefy:catalog-progress');app.render();
  assert.equal(app.counts().rankingCalls,before);assert.ok(categories>0);
  assert.ok(app.find(n=>n.props.className==='lf-explore-category'));
});

test('Explore shelves only rerank for data or policy changes, not loader status',()=>{
  const app=renderHarness();
  app.render();app.flushEffects();
  const before=app.counts().rankingCalls;
  assert.ok(before>0);
  for(let i=0;i<8;i++){app.emit('lorefy:catalog-progress');app.render();}
  assert.equal(app.counts().rankingCalls,before);
  for(const name of ['lorefy:catalog-ingested','lorefy:reader-safety-changed']){
    app.emit(name);app.render();
  }
  assert.equal(app.counts().rankingCalls,before+2);
});

function globalPaginationHarness(){
  const rows=Array.from({length:40},(_,i)=>({id:'work-'+i,title:'Naruto '+i,type:'Manga',pop:40-i}));
  const pending=[],app=renderHarness({getCatalog:()=>rows});
  app.root.LorefyCatalogLoader={state:()=>({ready:true,hasMore:true,searchQuery:'Naruto',searchType:'All'}),loadExplore:async()=>{},loadFormat:async()=>{},loadMore:()=>new Promise((resolve,reject)=>pending.push({resolve,reject}))};
  app.render();app.flushEffects();let input=app.find(n=>n.type==='input');input.props.onFocus();input.props.onChange({target:{value:'Naruto'}});app.flush();app.render();app.flushEffects();
  const more=()=>app.find(n=>n.props.className==='lf-explore-search-more');
  return {app,rows,pending,more};
}
test('global search reveals loaded results then requests the next matching batch',async()=>{
  const f=globalPaginationHarness();f.more().props.onClick();f.app.render();f.app.flushEffects();
  assert.ok(f.more(),'more matching shards must stay reachable after loaded cards are revealed');
  f.more().props.onClick();f.more().props.onClick();await settle();assert.equal(f.pending.length,1);
  f.rows.push({id:'last',title:'Naruto Last',type:'Manga'});f.app.emit('lorefy:catalog-ingested');
  f.pending[0].resolve();await settle();f.app.render();f.app.flushEffects();
  assert.ok(f.app.find(n=>n.props.title==='Naruto Last'));
});
for(const outcome of ['resolve','reject'])test('an old global page '+outcome+' cannot change the next search',async()=>{
  const f=globalPaginationHarness();f.more().props.onClick();f.app.render();f.app.flushEffects();f.more()?.props.onClick();await settle();
  assert.equal(f.pending.length,1);
  const input=f.app.find(n=>n.type==='input');input.props.onChange({target:{value:'Other'}});f.app.flush();f.app.render();f.app.flushEffects();
  const before=JSON.stringify(f.app.slots);f.pending[0][outcome](outcome==='reject'?Error('old offline'):undefined);await settle();
  assert.equal(JSON.stringify(f.app.slots),before);
});

test('search format is selectable directly without opening the advanced filter dialog',()=>{
  const app=renderHarness();app.render();app.find(n=>n.type==='input').props.onFocus();app.render();
  const select=app.find(n=>n.type==='select'&&n.props['aria-label']==='Format');assert.ok(select);
  select.props.onChange({target:{value:'Manga'}});app.render();
  assert.equal(app.find(n=>n.type==='select'&&n.props['aria-label']==='Format').props.value,'Manga');
  assert.equal(app.find(n=>n.props.role==='dialog'),undefined);
});

function idleFormatHarness() {
  const types=['Manga','Manhwa','Manhua','Comics','Novel','Book','Light Novel','Web Novel'];
  const rows=types.map((type,i)=>({id:'idle-'+i,title:type+' Example',type,pop:100-i,genres:i%2?['Fantasy']:['Action'],st:'completed'}));
  const loads=[],rankTypes=[];
  const app=renderHarness({types:['All',...types],getCatalog:()=>rows,getRanked(type){rankTypes.push(type);return rows;}});
  app.root.LorefyCatalogLoader={state:()=>({ready:true}),loadExplore:async()=>{},loadFormat:async(type,query)=>{loads.push([type,query]);}};
  app.render();app.flushEffects();app.find(n=>n.type==='input').props.onFocus();app.render();app.flushEffects();
  const choose=type=>{app.find(n=>n.props.className==='lf-explore-search-format').props.onChange({target:{value:type}});app.render();app.flushEffects();app.flush();};
  const titles=()=>app.find(n=>n.props.className==='lf-design-search-grid')?.children.map(n=>n.props.key)||[];
  return {app,rows,loads,rankTypes,choose,titles};
}

for(const type of ['Manga','Manhwa','Manhua','Comics','Novel','Book','Light Novel','Web Novel'])test('empty search recommendations obey '+type+' before typing',async()=>{
  const f=idleFormatHarness();f.choose(type);await settle();f.app.render();
  assert.deepEqual(f.titles(),[f.rows.find(row=>row.type===type).id]);
  assert.equal(f.rankTypes.at(-1),type,'personalized recommendations receive the selected format');
  assert.deepEqual(f.loads.at(-1),[type,''],'request the selected format even without a title');
  f.choose('');await settle();f.app.render();assert.equal(f.titles().length,6,'All restores mixed suggestions');
});

test('empty selected format never falls back to unrelated recommendations',async()=>{
  const f=idleFormatHarness();f.choose('Poetry');await settle();f.app.render();
  assert.equal(f.titles().length,0);
  assert.ok(f.app.find(n=>n.type==='h2'&&n.children.includes('No matching results')));
});

test('advanced idle search filters and reset apply to the visible recommendations',async()=>{
  const f=idleFormatHarness();f.app.find(n=>n.props.className==='lf-explore-search-filter').props.onClick();f.app.render();
  f.app.find(n=>n.type==='label'&&n.children.includes('Format')).children.find(n=>n.type==='select').props.onChange({target:{value:'Comics'}});f.app.render();
  f.app.find(n=>n.type==='label'&&n.children.includes('Genre')).children.find(n=>n.type==='select').props.onChange({target:{value:'Action'}});f.app.render();
  f.app.find(n=>n.props.className==='lf-explore-save').props.onClick();f.app.render();f.app.flushEffects();f.app.flush();await settle();f.app.render();
  assert.equal(f.titles().length,0,'a genre mismatch cannot leak other recommendations');
  f.app.find(n=>n.props.className==='lf-explore-search-filter').props.onClick();f.app.render();
  f.app.find(n=>n.props.className==='lf-explore-filter-reset').props.onClick();f.app.render();
  f.app.find(n=>n.props.className==='lf-explore-save').props.onClick();f.app.render();f.app.flushEffects();f.app.flush();await settle();f.app.render();
  assert.equal(f.titles().length,6);assert.equal(f.app.find(n=>n.props.className==='lf-explore-search-format').props.value,'');
});

test('changing type with an existing title filters immediately and clearing retains that type',async()=>{
  const f=idleFormatHarness();const input=f.app.find(n=>n.type==='input');
  input.props.onChange({target:{value:'Example'}});f.app.flush();f.app.render();f.app.flushEffects();
  for(const type of ['Comics','Novel','Manga']){
    f.choose(type);await settle();f.app.render();
    const grid=f.app.find(n=>n.props.className==='lf-design-search-grid');
    assert.equal(grid.children.length,1);
    assert.ok(f.app.find(n=>n.props.title===type+' Example'));
    assert.deepEqual(f.loads.at(-1),[type,'Example']);
  }
  input.props.onChange({target:{value:''}});f.app.flush();f.app.render();f.app.flushEffects();f.app.flush();await settle();f.app.render();
  assert.deepEqual(f.titles(),['idle-0']);assert.deepEqual(f.loads.at(-1),['Manga','']);
});

test('idle search sort changes order without losing the format boundary',async()=>{
  const f=idleFormatHarness();f.rows.push({id:'new-comic',title:'Newest Comic',type:'Comics',pop:1,yr:2026});
  f.rows.find(row=>row.type==='Comics').yr=1990;
  f.choose('Comics');await settle();f.app.render();assert.deepEqual(f.titles(),['idle-3','new-comic']);
  f.app.find(n=>n.props.className==='lf-explore-search-filter').props.onClick();f.app.render();
  f.app.find(n=>n.type==='label'&&n.children.includes('Sort')).children.find(n=>n.type==='select').props.onChange({target:{value:'newest'}});f.app.render();
  f.app.find(n=>n.props.className==='lf-explore-save').props.onClick();f.app.render();
  assert.deepEqual(f.titles(),['new-comic','idle-3']);
});

test('a single work does not reserve an empty edition toolbar under its cover',()=>{
  const app=renderHarness();app.render();const input=app.find(n=>n.type==='input');
  input.props.onFocus();input.props.onChange({target:{value:'Naruto'}});app.flush();app.render();
  assert.equal(app.find(n=>n.props.className==='lf-search-edition-actions'),undefined);
});

test('search format and advanced filter controls share the current glass theme',()=>{
  const css=fs.readFileSync('styles/lorefy-explore-cinema.css','utf8');
  assert.match(css,/\.lf-explore-search-tools> :is\(\.lf-explore-search-filter,\.lf-explore-search-format\)\{[^}]*background:var\(--ui-glass-fill,var\(--ui-fill\)\)!important/);
  assert.match(css,/\.lf-explore-search-tools> :is\(\.lf-explore-search-filter,\.lf-explore-search-format\)\{[^}]*color:var\(--ui-glass-ink,var\(--ui-ink\)\)!important/);
  assert.match(css,/\.lf-explore-search-cancel\{[^}]*color:var\(--ui-ink\)!important/);
});

test('bounded result grids reserve actual card layout rather than a short offscreen placeholder',()=>{
  const css=fs.readFileSync('styles/lorefy-explore-cinema.css','utf8');
  assert.match(css,/\.lf-explore-cinema :is\(\.lf-explore-format-grid,\.lf-design-search-grid\) \.lf-explore-work\{[^}]*content-visibility:visible!important;[^}]*contain-intrinsic-size:none!important/);
});

function collectionHarness(){
 const doc={activeElement:null,hidden:false,body:{}},opener={isConnected:true,focus(){doc.activeElement=this;}},close={focus(){doc.activeElement=this;}},card={focus(){doc.activeElement=this;}},background={inert:false};
 const wrapper={parentElement:doc.body};doc.body.children=[wrapper,background];
 const panel={parentElement:wrapper,querySelector:()=>close};doc.activeElement=opener;
 const app=renderHarness();app.root.document=doc;app.root.testPanel=panel;
 let resolve,reject,more=true;app.root.LorefyCatalogLoader={state:()=>({ready:true}),loadExplore:async()=>{},createCollectionPager:()=>({hasMore:()=>more,next:()=>new Promise((yes,no)=>{resolve=()=>{more=false;yes();};reject=no;})})};
 app.render();app.flushEffects();
 app.find(n=>n.type==='button'&&n.children.includes('See all')).props.onClick();app.render();app.flushEffects();
 return{app,doc,opener,close,card,background,resolve:()=>resolve(),reject:()=>reject(Error('offline'))};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));

for(const outcome of ['resolve','reject'])test('collection '+outcome+' keeps current focus instead of restarting the dialog',async()=>{
 const f=collectionHarness();assert.equal(f.doc.activeElement,f.close);assert.equal(f.background.inert,true);
 f.card.focus();f[outcome]();await settle();f.app.render();f.app.flushEffects();
 assert.equal(f.doc.activeElement,f.card);assert.equal(f.background.inert,true);
 const overlay=f.app.find(n=>String(n.props.className||'').split(' ').includes('lf-explore-overlay'));
 let prevented=false,stopped=false;overlay.props.onKeyDown({key:'Escape',preventDefault(){prevented=true;},stopPropagation(){stopped=true;}});
 f.app.render();f.app.flushEffects();assert.equal(prevented,true);assert.equal(stopped,true);assert.equal(f.background.inert,false);assert.equal(f.doc.activeElement,f.opener);
});

test('closing a loading collection restores the opener and ignores its later completion',async()=>{
 const f=collectionHarness();f.app.find(n=>n.type==='button'&&n.props['aria-label']==='Close').props.onClick();f.app.render();f.app.flushEffects();
 assert.equal(f.doc.activeElement,f.opener);assert.equal(f.background.inert,false);
 f.resolve();await settle();f.app.render();f.app.flushEffects();assert.equal(f.app.find(n=>n.props.role==='dialog'),undefined);assert.equal(f.doc.activeElement,f.opener);
 f.app.unmount();assert.equal(f.background.inert,false);
});

function paginationHarness(observe=false){
 const pending=[],observers=[],app=renderHarness({types:['All','Manga','Novel']});
 if(observe){app.root.testSentinel={};app.root.IntersectionObserver=class{constructor(callback){this.callback=callback;observers.push(this);}observe(){}disconnect(){this.disconnected=true;}};}
 app.root.LorefyCatalogLoader={state:()=>({ready:true,hasMore:true}),loadExplore:async()=>{},loadFormat:async()=>{},loadMore:()=>new Promise((resolve,reject)=>pending.push({resolve,reject}))};
 app.render();app.flushEffects();
 function choose(type){app.find(n=>n.props.role==='tab'&&n.children.includes('Types'))?.props.onClick();app.render();app.flushEffects();app.find(n=>n.props.className==='lf-explore-category'&&n.props.key===type).props.onClick();app.render();app.flushEffects();}
 function back(){app.find(n=>n.props['aria-label']==='Back to types').props.onClick();app.render();app.flushEffects();}
 function more(){app.find(n=>n.type==='button'&&n.children.includes('Load more')).props.onClick();}
 choose('Manga');return{app,pending,observers,choose,back,more};
}

for(const outcome of ['resolve','reject'])test('old format pagination '+outcome+' cannot alter the new format page',async()=>{
 const f=paginationHarness();f.more();await settle();f.back();f.choose('Novel');
 f.pending[0][outcome](outcome==='reject'?Error('old failure'):undefined);await settle();f.app.render();f.app.flushEffects();
 assert.equal(f.app.slots[4],60);assert.equal(f.app.find(n=>n.props.className==='lf-explore-catalog-status').children.includes('Could not load results. Try again.'),false);
});

test('changing format releases only its own pagination gate and older completion cannot unlock a newer request',async()=>{
 const f=paginationHarness();f.more();await settle();f.back();f.choose('Novel');f.more();await settle();assert.equal(f.pending.length,2);
 f.pending[0].resolve();await settle();f.more();await settle();assert.equal(f.pending.length,2);
 f.pending[1].resolve();await settle();f.app.render();f.app.flushEffects();assert.equal(f.app.slots[4],120);
});

test('a synchronous pagination failure becomes retryable feedback instead of escaping the event handler',async()=>{
 const f=paginationHarness();f.app.root.LorefyCatalogLoader.loadMore=()=>{throw Error('sync offline');};
 assert.doesNotThrow(()=>f.more());await settle();f.app.render();f.app.flushEffects();
 assert.ok(f.app.find(n=>n.props.className==='lf-explore-catalog-status').children.includes('Could not load results. Try again.'));
});

test('a retained pagination callback from an old format cannot start work in the new format',async()=>{
 const f=paginationHarness(),old=f.app.find(n=>n.type==='button'&&n.children.includes('Load more')).props.onClick;
 f.back();f.choose('Novel');old();await settle();assert.equal(f.pending.length,0);
});

test('unmounting Explore prevents a delayed page from changing its state',async()=>{
 const f=paginationHarness();f.more();await settle();f.app.unmount();const before=JSON.stringify(f.app.slots);
 f.pending[0].resolve();await settle();assert.equal(JSON.stringify(f.app.slots),before);
});

test('a new sort rebinds automatic pagination to the new context without reviving the old observer',async()=>{
 const f=paginationHarness(true),old=f.observers[0];assert.equal(f.observers.length,1);
 f.app.find(n=>n.type==='button'&&n.children.includes('New')).props.onClick();f.app.render();f.app.flushEffects();
 assert.equal(old.disconnected,true);assert.equal(f.observers.length,2);
 old.callback([{isIntersecting:true}]);await settle();assert.equal(f.pending.length,0);
 f.observers[1].callback([{isIntersecting:true}]);await settle();assert.equal(f.pending.length,1);
 f.pending[0].resolve();await settle();f.app.unmount();
});

test('active media and people searches do not recalculate hidden personalized recommendations',()=>{
  const app=renderHarness();app.render();
  const input=app.find(node=>node.type==='input');input.props.onFocus();input.props.onChange({target:{value:'Naruto'}});app.flush();app.render();
  const before=app.counts().rankingCalls;
  // Catalog progress updates may change thousands of records while results arrive.
  app.slots[9]++;app.render();
  assert.equal(app.counts().rankingCalls,before);
  app.find(node=>node.props.role==='tab'&&node.children.includes('People')).props.onClick();app.render();
  app.slots[9]++;app.render();assert.equal(app.counts().rankingCalls,before);
});

test('format typing keeps a stable native input and postpones catalog scans until the query settles',()=>{
  const app=renderHarness();app.render();
  app.find(node=>node.props.role==='tab'&&node.children.includes('Types')).props.onClick();app.render();
  app.find(node=>String(node.props.className||'').split(' ').includes('lf-explore-category')).props.onClick();app.render();
  const input=app.find(node=>node.type==='input'),before=app.counts().matchCalls;
  input.props.onChange({target:{value:'N'}});app.render();
  input.props.onChange({target:{value:'Na'}});app.render();
  input.props.onChange({target:{value:'Naruto'}});app.render();
  assert.equal(app.counts().matchCalls,before);
  app.flush();app.render();assert.ok(app.counts().matchCalls>before);
});

test('reader search starts without waiting for unrelated following hydration',async()=>{
  let calls=0;
  const api=directory.createUserDirectory({readers:[],adapter:{getFollowedProfileIds:()=>new Promise(()=>{}),searchPublicProfiles:async()=>{calls++;return [{id:'one',username:'reader'}];}}});
  const pending=api.search('reader',{strict:true});
  await Promise.resolve();await Promise.resolve();
  assert.equal(calls,1);
  assert.equal((await pending)[0].id,'one');
});

test('concurrent identical reader searches share transport and preserve strict caller errors',async()=>{
  let calls=0,resolve;
  const api=directory.createUserDirectory({adapter:{searchPublicProfiles:()=>{calls++;return new Promise(done=>{resolve=done;});}}});
  const first=api.search('@Reader',{strict:true}),second=api.search('reader',{strict:true});
  await Promise.resolve();await Promise.resolve();
  assert.equal(calls,1);resolve([{id:'one',username:'reader'}]);
  assert.deepEqual(await first,await second);
});

test('reader ranking collapses duplicate source IDs before the result limit',async()=>{
  const api=directory.createUserDirectory({readers:[{id:'same',username:'reader',name:'Reader'},{id:'same',username:'reader',name:'Reader'},{id:'another',username:'reader_two'}]});
  assert.deepEqual((await api.search('reader')).map(row=>row.id),['same','another']);
});

test('people-only results avoid fetching follow metadata they never display',async()=>{
  let followingCalls=0;
  const api=directory.createUserDirectory({adapter:{getFollowedProfileIds:async()=>{followingCalls++;return [];},searchPublicProfiles:async()=>[{id:'one',username:'reader'}]}});
  assert.equal((await api.search('reader',{strict:true,includeFollowing:false})).length,1);
  assert.equal(followingCalls,0);
});

test('a timed-out reader lookup releases its shared query and allows a successful retry',async()=>{
  let calls=0;
  const api=directory.createUserDirectory({searchTimeoutMs:20,adapter:{searchPublicProfiles:()=>++calls===1?new Promise(()=>{}):Promise.resolve([{id:'one',username:'reader'}])}});
  await assert.rejects(api.search('reader',{strict:true}),/timed out/);
  assert.equal((await api.search('reader',{strict:true}))[0].id,'one');
  assert.equal(calls,2);
});

test('shared reader failure honors each caller strictness and retries rather than caching failure',async()=>{
  let calls=0,reject;
  const api=directory.createUserDirectory({readers:[{id:'local',username:'reader'}],adapter:{searchPublicProfiles:()=>{calls++;return calls===1?new Promise((_,fail)=>{reject=fail;}):Promise.resolve([]);}}});
  const strict=assert.rejects(api.search('reader',{strict:true}),/offline/),fallback=api.search('reader');
  await Promise.resolve();reject(Error('offline'));await strict;
  assert.equal((await fallback)[0].id,'local');assert.equal(calls,1);
  assert.deepEqual(await api.search('reader',{strict:true}),[]);assert.equal(calls,2);
});

test('late follow hydration cannot overwrite a follow choice made while searching',async()=>{
  let hydrate;
  const api=directory.createUserDirectory({adapter:{getFollowedProfileIds:()=>new Promise(done=>{hydrate=done;}),searchPublicProfiles:async()=>[]}});
  await api.search('reader');api.applyFollowing('reader-one',true);hydrate([]);
  await Promise.resolve();await Promise.resolve();assert.equal(api.isFollowing('reader-one'),true);
});

test('relevance reuses mutation-safe multilingual indexes and still observes edited aliases',()=>{
  const root={},context=vm.createContext({window:root,self:root,globalThis:root,module:{exports:{}},console});
  vm.runInContext(fs.readFileSync('modules/lorefy-catalog-data.js','utf8'),context);
  vm.runInContext(fs.readFileSync('modules/lorefy-explore-studio.js','utf8'),context);
  vm.runInContext('var normalizations=0, originalNormalize=String.prototype.normalize;String.prototype.normalize=function(){normalizations++;return originalNormalize.apply(this,arguments);};',context);
  const rows=[{id:'alias',title:'Another work',auth:'Author',aliases:['أَحْلَام'],pop:1},{id:'prefix',title:'احلام أخرى',pop:100}];
  assert.deepEqual(Array.from(root.LorefyExploreStudio.rankSearchResults(rows,'أحلام'),row=>row.id),['alias','prefix']);
  const before=vm.runInContext('normalizations',context);
  root.LorefyExploreStudio.rankSearchResults(rows,'أحلام');
  assert.equal(vm.runInContext('normalizations',context)-before,1,'only the new query needs Unicode normalization');
  rows[0].aliases[0]='Different alias';
  assert.deepEqual(Array.from(root.LorefyExploreStudio.rankSearchResults(rows,'أحلام'),row=>row.id),['prefix','alias']);
});

test('relevance computes numeric popularity and stable ID keys once per candidate',()=>{
  const core=require('../modules/lorefy-explore-studio.js');let conversions=0,ids=0;
  const rows=Array.from({length:100},(_,index)=>({id:{toString(){ids++;return String(index);}},title:'Story '+index,pop:{valueOf(){conversions++;return index%13;}}}));
  assert.equal(core.rankSearchResults(rows,'Story').length,100);
  assert.equal(conversions,200,'count validates and converts one popularity per candidate');
  assert.equal(ids,100);
});

test('partial remote failures retain visible results and retry rejects an obsolete input before ingest',async()=>{
  const app=renderHarness();app.render();
  const input=app.find(node=>node.type==='input');input.props.onFocus();input.props.onChange({target:{value:'Naruto'}});app.flush();app.render();
  app.slots[21]={query:'Naruto',type:'All',status:'partial'};app.render();
  const retry=app.find(node=>node.props.className==='lf-explore-search-retry');assert.ok(retry);
  let options;app.root.LorefyApiCatalog={search:async(query,type,value)=>{options=value;return {providers:['one'],providerErrors:[]};}};
  retry.props.onClick();await Promise.resolve();
  assert.equal(options.isCurrent(),true);
  input.props.onChange({target:{value:'Berserk'}});assert.equal(options.isCurrent(),false);
});

for(const status of ['partial','error','searching'])test('English remote '+status+' matches the Arabic All contract used by the app',async()=>{
  const app=renderHarness({allType:'الكل',types:['الكل','Manga']});app.render();app.flushEffects();
  const input=app.find(node=>node.type==='input');input.props.onFocus();input.props.onChange({target:{value:'Naruto'}});app.flush();app.render();app.flushEffects();app.flush();
  for(let index=0;index<6;index++)await Promise.resolve();app.render();
  app.emit('lorefy:catalog-remote-search',{query:'Naruto',type:'All',status});app.render();
  const message=app.find(node=>node.props.className==='lf-design-search-status');
  assert.equal(message.children[0],status==='searching'?'Updating results…':'Some sources are unavailable; showing available results');
  assert.equal(!!app.find(node=>node.props.className==='lf-explore-search-retry'),status!=='searching');
  assert.ok(app.find(node=>node.props.className==='lf-design-search-grid').children.length,'verified results remain visible');
});

test('an All-provider error without local hits stays retryable rather than appearing empty',async()=>{
  const app=renderHarness({allType:'الكل',types:['الكل','Manga'],getCatalog:()=>[]});app.render();app.flushEffects();
  const input=app.find(node=>node.type==='input');input.props.onFocus();input.props.onChange({target:{value:'Missing'}});app.flush();app.render();app.flushEffects();app.flush();
  for(let index=0;index<6;index++)await Promise.resolve();app.render();
  app.emit('lorefy:catalog-remote-search',{query:'Missing',type:'All',status:'error'});app.render();
  assert.ok(app.find(node=>node.type==='h2'&&node.children.includes('Could not connect')));
  assert.ok(app.find(node=>node.props.className==='lf-explore-search-retry'));
  assert.equal(app.find(node=>node.type==='h2'&&node.children.includes('No matching results')),undefined);
});

test('All canonicalization preserves every concrete bilingual format boundary',()=>{
  const core=require('../modules/lorefy-explore-studio.js');
  assert.equal(core.formatKey(' All '),core.formatKey('الكل'));
  for(const [english,arabic]of [['Manga','مانجا'],['Manhwa','مانهوا'],['Manhua','مانهوا صيني'],['Comics','كوميكس'],['Novel','رواية'],['Book','كتاب'],['Light Novel','لايت نوفل'],['Web Novel','ويب نوفل']]){
    assert.equal(core.formatKey(english),core.formatKey(arabic));assert.notEqual(core.formatKey(english),core.formatKey('All'));
  }
});
