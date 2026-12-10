const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const load=prefs=>{
 const window={localStorage:{getItem:()=>prefs===undefined?null:JSON.stringify(prefs)}};
 vm.runInNewContext(fs.readFileSync('modules/lorefy-taste-mix.js','utf8'),{window});
 return window.LorefyTasteMix;
};

test('nine in ten suggestions match the reading types picked at sign-up',()=>{
 const mix=load();
 const items=[...Array(300)].map((_,i)=>({id:i,type:i%2===0?'رواية':'مانجا'}));
 const out=mix.mix(items,w=>w.type,['روايات'],100);
 assert.equal(out.length,100);
 const novels=out.filter(w=>w.type==='رواية').length;
 assert.ok(novels>=89&&novels<=91,`novels ${novels}`);
 assert.ok(out.slice(0,10).some(w=>w.type==='مانجا'),'some variety stays near the top');
});

test('no picked types, or none available, keeps the ranking as it is',()=>{
 const mix=load();
 const items=[{type:'مانجا'},{type:'مانهوا'}];
 assert.deepEqual(mix.mix(items,w=>w.type,[],10),items);
 assert.deepEqual(mix.mix(items,w=>w.type,['كتاب'],10),items);
});

test('sign-up keys map to catalog type names',()=>{
 const mix=load({formats:['مانهوا صيني','روايات']});
 assert.deepEqual([...mix.saved()].sort(),['رواية','مانها'].sort());
});

test('home rails ask again each hour and include the picked types in AniList and Open Library queries',()=>{
 const rails=fs.readFileSync('modules/lorefy-home-rails.js','utf8'),api=fs.readFileSync('modules/lorefy-api-catalog.js','utf8');
 assert.match(rails,/Date\.now\(\) - last\.at < 3600000/);
 assert.match(api,/countryOfOrigin:\$country,format_in:\$formats/);
 assert.match(api,/mixer\.saved\(\)/);
 assert.ok(api.includes('params.set("sort", "trending")'));
});

test('too few picked works are topped up with others instead of a short list',()=>{
 const mix=load();
 const items=[...Array(50)].map((_,i)=>({type:i<5?'رواية':'مانجا'}));
 const out=mix.mix(items,w=>w.type,['رواية'],20);
 assert.equal(out.length,20);
 assert.equal(out.filter(w=>w.type==='رواية').length,5);
});

test('inside the app, book and novel lookups use the public gateway, not the dev-only local route',()=>{
 const window={location:{href:'https://localhost/',hostname:'localhost',origin:'https://localhost',protocol:'https:'},Capacitor:{isNativePlatform:()=>true},
  LOREFY_REMOTE_CATALOG:{openSourcesPreview:true,proxyBaseUrl:'api/catalog'},LOREFY_SUPABASE:{url:'https://example.supabase.co'}};
 window.window=window;
 vm.runInNewContext(fs.readFileSync('modules/lorefy-data-proxy.js','utf8'),{window,URL,URLSearchParams});
 const url=window.LorefyDataProxy.catalogUrl('openlibrary','https://openlibrary.org/search.json?q=subject%3Afiction&sort=trending');
 assert.ok(url.startsWith('https://example.supabase.co/functions/v1/lorefy-public/catalog-openlibrary?'),url);
});
