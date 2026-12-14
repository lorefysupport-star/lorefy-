const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function harness(fetch,extra={}){
 const store=new Map(),calls=[],window={location:{hostname:'127.0.0.1',search:''},document:{readyState:'loading',addEventListener(){}},
  localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},setTimeout,clearTimeout,AbortController,
  LOREFY_REMOTE_CATALOG:{enabled:true,openSourcesPreview:true,requestTimeoutMs:30,providers:{anilist:false,mangaDex:false,openLibrary:false,googleBooks:false}},
  LorefyOpenCatalog:require('../modules/lorefy-open-catalog.js'),LorefyCatalogIdentity:require('../modules/lorefy-catalog-identity.js'),
  fetch:(...args)=>{calls.push(args);return fetch(...args);},...extra};
 vm.runInNewContext(fs.readFileSync('modules/lorefy-api-catalog.js','utf8'),{window,URLSearchParams,URL,AbortController,setTimeout,clearTimeout});
 return {api:window.LorefyApiCatalog,window,calls,store};
}
test('novel online search includes BookBrainz and Wikidata without relabeling a returned comic',async()=>{
 const h=harness(async url=>new Response(JSON.stringify(url.includes('wbsearchentities')?{search:[]} :{searchResult:[]})));
 const r=await h.api.search('Golden Son','Novel',{force:true});
 assert.ok(r.providers.includes('bookBrainz'));assert.ok(r.providers.includes('wikidata'));
});
test('comics includes GCD and Google no longer excludes collected books with a magazines-only filter',async()=>{
 const h=harness(async()=>new Response('{"items":[]}'));
 h.window.LOREFY_REMOTE_CATALOG.providers.googleBooks=true;
 const r=await h.api.search('Watchmen','Comics',{providers:['googleBooks','gcd'],force:true});
 assert.ok(r.providers.includes('gcd'));assert.equal(new URL(h.calls.find(c=>c[0].includes('googleapis'))[0]).searchParams.get('printType'),'all');
});
test('a source that never settles reaches a bounded failure rather than an endless searching state',async()=>{
 const h=harness(()=>new Promise(()=>{}));
 h.window.LOREFY_REMOTE_CATALOG.providers.openLibrary=true;
 const r=await h.api.search('Dune','Novel',{providers:['openLibrary'],force:true});
 assert.equal(r.providerErrors.length,1);assert.match(r.providerErrors[0].error,/timeout/i);
});
test('late results for an obsolete query do not enter the catalog',async()=>{
 const h=harness(async()=>new Response('{"docs":[{"key":"/works/OL1W","title":"Dune"}]}'));
 h.window.LOREFY_REMOTE_CATALOG.providers.openLibrary=true;
 const r=await h.api.search('Dune','Novel',{providers:['openLibrary'],force:true,isCurrent:()=>false});
 assert.equal((h.window.LorefyMangaData||[]).length,0);assert.equal(r.cancelled,true);
});
test('new community providers are fail-closed in production until an approved gateway is configured',async()=>{
 const h=harness(async()=>new Response('{}'),{location:{hostname:'lorefy.app',search:''}});
 const r=await h.api.search('Dune','Novel',{providers:['bookBrainz','wikidata','gcd'],force:true});
 assert.equal(h.calls.length,0);assert.equal(r.skipped,'no-providers');
});
test('late-loaded search module resumes an already populated opted-in media input',()=>{
 const source=fs.readFileSync('modules/lorefy-api-catalog.js','utf8');
 const code=source.slice(source.indexOf('  function bindSearchInputs()'),source.indexOf('  function hookHistory()'));
 let queued=0;const host={getAttribute:()=> 'All'},input={tagName:'INPUT',value:'Watchmen',isConnected:true,closest:s=>s.includes('search-local')?null:host};
 const global={document:{addEventListener(){},querySelector:()=>input},setTimeout(){queued++;return 1;},clearTimeout(){}};
 vm.runInNewContext(code+';bindSearchInputs();',{global,config:()=>({autoSearch:true}),cancelInputSearch(){},normalizeSpaces:s=>s,notifyInputSearch(){},SEARCH_DEBOUNCE_MS:1,inputEpoch:0,inputController:null});
 assert.equal(queued,1);
});
test('catalog bootstrap warming cannot cancel a populated media search',()=>{
 const source=fs.readFileSync('modules/lorefy-api-catalog.js','utf8');
 const code=source.slice(source.indexOf('  function scheduleRouteLoad()'),source.indexOf('  function applyCached('));
 let cancelled=false;const global={document:{querySelector:()=>({value:'Watchmen',closest:()=>null})}};
 vm.runInNewContext(code+';scheduleRouteLoad();',{global,normalizeSpaces:s=>s,cancelInputSearch(){cancelled=true;},config:()=>({autoWarmCurrentType:false})});
 assert.equal(cancelled,false);
});
test('partial provider success has a short retry cache rather than hiding a failed source for days',async()=>{
 const h=harness(async url=>{if(url.includes('wikidata'))throw Error('unavailable');return new Response('{"docs":[{"key":"/works/OL1W","title":"Dune"}]}');});
 h.window.LOREFY_REMOTE_CATALOG.providers.openLibrary=true;
 await h.api.search('Dune','Novel',{providers:['openLibrary','wikidata'],force:true});
 const cached=JSON.parse(h.store.get(h.api.CACHE_KEY));assert.ok(Object.values(cached.batches).some(batch=>batch.partial===true));
});
test('returning to media clears stale busy state and resumes only a current media input',()=>{
 const source=fs.readFileSync('modules/lorefy-explore-studio.js','utf8');
 const code=source.slice(source.indexOf('    function changeSearchMode('),source.indexOf('    function searchBody('));
 let callback,cleared=false,mode,query,events=0,cancelled=false;
 const input={value:'Dune',isConnected:true,closest:()=>null,dispatchEvent:()=>events++};
 const sandbox={searchRetry:{current:0},inputTimer:{current:1},setSearchQuery:value=>query=value,setRemoteSearch(value){cleared=value===null;},setSearchMode:value=>mode=value,searchInput:{current:input},root:{clearTimeout(){cancelled=true;},setTimeout:fn=>callback=fn,Event:class{}}};
 vm.runInNewContext(code+';changeSearchMode("media");',sandbox);assert.ok(cleared);assert.equal(mode,'media');callback();assert.equal(events,1);
 input.closest=()=>({});callback();assert.equal(events,1,'a subsequent People mode blocks the queued media lookup');
 assert.equal(sandbox.searchRetry.current,1);assert.ok(cancelled);assert.equal(query,'Dune','mode changes commit the current field, not stale debounced text');
});
test('screen changes warm a catalog type once, not on every route',async()=>{
 const source=fs.readFileSync('modules/lorefy-api-catalog.js','utf8');
 const code=source.slice(source.indexOf('  var routeTimer = null'),source.indexOf('  function applyCached('));
 let loads=0;const timers=[];const global={document:{querySelector:()=>null},setTimeout(fn){timers.push(fn);return timers.length;},clearTimeout(){}};
 const ctx={global,Date,normalizeSpaces:s=>s,cancelInputSearch(){},config:()=>({autoWarmCurrentType:true}),readRouteSearch:()=>'',readRouteType:()=>'Manga',search(){},loadType(){loads++;return Promise.resolve();}};
 vm.runInNewContext(code+';this.go=scheduleRouteLoad;',ctx);
 ctx.go();timers.shift()();ctx.go();timers.shift()();
 assert.equal(loads,1);
});
test('a failed expansion uses the configured paginated route and retries the real bundle on the next load',async()=>{
 let offline=true;
 const h=harness(async url=>{
   if(url==='output/api-catalog/manga.json'){
     if(offline)throw Error('connection interrupted');
     return Response.json({works:[{id:'manga-local',title:'Local',type:'مانجا'}]});
   }
   const page=Number(new URL(url,'http://127.0.0.1').searchParams.get('page'));
   return Response.json({works:[{id:'manga-'+page,title:'Work '+page,type:'مانجا'}],hasNext:page===1,total:2});
 },{LorefyDataProxy:{catalogUrl:(_,url)=>url},LorefyMangaData:[]});
 h.window.LOREFY_REMOTE_CATALOG.proxyBaseUrl='api/catalog';
 const fallback=await h.api.loadExpandedType('Manga',{target:2,expandedPageSize:1});
 assert.equal(fallback.coverage,2);
 assert.deepEqual(h.calls.map(([url])=>decodeURIComponent(url)),[
  'output/api-catalog/manga.json','api/catalog/expanded?type=مانجا&page=1&limit=1','api/catalog/expanded?type=مانجا&page=2&limit=1'
 ]);
 offline=false;
 const retried=await h.api.loadExpandedType('مانجا',{target:1,force:true});
 assert.equal(retried.catalogWorks[0].id,'manga-local');
 assert.equal(h.calls.at(-1)[0],'output/api-catalog/manga.json');
});
test('a bundled-only client can recover from an invalid shard without a bogus URL',async()=>{
 let malformed=true;
 const h=harness(async()=>Response.json(malformed?{unexpected:true}:{works:[{id:'book-local',title:'Recovered',type:'كتاب'}]}),{LorefyMangaData:[],Capacitor:{isNativePlatform:()=>true}});
 h.window.LOREFY_REMOTE_CATALOG.proxyBaseUrl='api/catalog';
 const result=await h.api.loadExpandedType('Book',{target:1});
 assert.ok(result.error);
 assert.deepEqual(h.calls.map(([url])=>url),['output/api-catalog/book.json']);
 malformed=false;
 const recovered=await h.api.loadExpandedType('Book',{target:1});
 assert.equal(recovered.catalogWorks[0].id,'book-local');
 assert.deepEqual(h.calls.map(([url])=>url),['output/api-catalog/book.json','output/api-catalog/book.json']);
});
test('only a completed manifest check delays the next weekly refresh', async()=>{
 const source=fs.readFileSync('modules/lorefy-catalog-updater.js','utf8');
 const memory=new Map();
 let requests=0;
 const window={
  localStorage:{getItem:key=>memory.get(key),setItem:(key,value)=>memory.set(key,value)},
  fetch:async()=>++requests===1?new Response('',{status:503}):Response.json({version:'2026-W50'})
 };
 vm.runInNewContext(source,{window,TextDecoder});
 const updater=window.LorefyCatalogUpdater;
 // An interrupted previous page left its status and timestamp in storage.
 memory.set(updater.STATE_KEY,JSON.stringify({status:'checking',checkedAt:new Date().toISOString()}));
 const failure=await updater.maybeCheck();
 assert.match(failure.error,/503/);
 const [first,second]=await Promise.all([updater.maybeCheck(),updater.maybeCheck()]);
 assert.equal(first.version,'2026-W50');
 assert.equal(second.version,first.version);
 assert.equal(requests,2);
 assert.equal(updater.state().error,undefined);
 assert.equal((await updater.maybeCheck()).skipped,'fresh');
 assert.equal(requests,2);
});
