const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');

test('rating colour tiers follow the 0-5 feather scale',()=>{
 const window={document:{readyState:'loading',addEventListener(){},documentElement:{lang:'ar'}}};
 vm.runInNewContext(fs.readFileSync('modules/lorefy-home-rails.js','utf8'),{window});
 const tier=window.LorefyHomeRails.tier;
 assert.deepEqual([5,4.25,4,3.5,3.25,2.5,2.25,0].map(tier),['top','top','high','high','mid','mid','low','low']);
});

test('trending badges compare with the list as it was before it last changed',()=>{
 const store={};
 const window={document:{readyState:'loading',addEventListener(){},documentElement:{lang:'ar'}},
  localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=v;}}};
 vm.runInNewContext(fs.readFileSync('modules/lorefy-home-rails.js','utf8'),{window});
 const rows=ids=>ids.map(id=>({work:{id}})),moves=window.LorefyHomeRails.rankMoves;
 assert.deepEqual({...moves(rows([1,2,3]))},{}); // first visit: nothing to compare
 assert.deepEqual({...moves(rows([3,1,4]))},{3:2,1:-1,4:'new'});
 assert.deepEqual({...moves(rows([3,1,4]))},{3:2,1:-1,4:'new'}); // same list again keeps the same badges
});

test('home rails query AniList without the null date filter it rejects, and drop old series',()=>{
 const src=fs.readFileSync('modules/lorefy-api-catalog.js','utf8'),start=src.indexOf('function homeRail('),body=src.slice(start,src.indexOf('global.LorefyApiCatalog',start));
 assert.doesNotMatch(body,/since:\s*null/);
 assert.match(body,/< variables\.since\) return null/);
});

test('view-hiding rules share the home-cinema layer so its layered !important cannot override them',()=>{
 const css=fs.readFileSync('styles/lorefy-home-rails.css','utf8');
 const layer=css.slice(css.indexOf('@layer lorefy-home-cinema'));
 assert.match(layer,/data-home-view="home"\] > \.lf-community-page > :not\(\.lf-friend-activity\)/);
 assert.match(fs.readFileSync('index.html','utf8'),/modules\/lorefy-home-rails\.js\?v=[^"]+"[\s\S]*styles\/lorefy-home-rails\.css/);
});
