const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function backend(rows){
 const storage={getItem:()=>null,setItem(){},removeItem(){}},window={localStorage:storage},calls=[];
 vm.runInNewContext(fs.readFileSync('backend/lorefy-backend.js','utf8'),{window,localStorage:storage,URL,console,setTimeout,clearTimeout});
 const q={then:(a,b)=>Promise.resolve({data:rows,error:null}).then(a,b)};
 for(const key of ['select','order','limit'])q[key]=(...args)=>{calls.push([key,...args]);return q;};
 Object.assign(window.LorefyBackend,{mode:'live',user:{id:'owner'},client:{from:t=>{calls.push(['from',t]);return q;}},_communityEpoch:1});
 return {api:window.LorefyBackend,calls};
}
test('Ink history reads the newest own ledger rows, clamps the size, and stays empty in demo',async()=>{
 const rows=[{reason:'review',amount:5,created_at:'2026-12-04T10:00:00Z'}],h=backend(rows);
 assert.deepEqual(JSON.parse(JSON.stringify(await h.api.getInkHistory(500))),rows);
 assert.deepEqual(JSON.parse(JSON.stringify(h.calls)),[['from','ink_ledger'],['select','reason,amount,created_at'],['order','created_at',{ascending:false}],['limit',50]]);
 h.api.mode='demo';assert.equal(await h.api.getInkHistory(),null);
});
test('the store shows the balance in its header and the Ink tab without ads; only the quest needs ads',()=>{
 const shop=fs.readFileSync('modules/lorefy-profile-shop.js','utf8');
 assert.match(shop,/const inkTabAvailable = \(\) => !!\(root\.LorefyBackend && root\.LorefyBackend\.mode === 'live'/);
 assert.doesNotMatch(shop.slice(shop.indexOf('const inkTabAvailable'),shop.indexOf('const adsReady')),/LorefyAds/);
 assert.match(shop,/ink\.ads_limit != null && adsReady\(\) &&/);
 assert.match(shop,/!pack && inkOn \? h\('button', \{type:'button', className:'lf-store-balance'/);
 assert.match(fs.readFileSync('modules/lorefy-reader-layout.js','utf8'),/root\.LorefyInkMark\?root\.LorefyInkMark\(14\)/);
});

test('Ink activity preserves newest-first order, unknown reasons and missing history',()=>{
 const {inkStatement}=require('../modules/lorefy-profile-shop.js');
 const rows=[{amount:-30},{amount:5,reason:'future'},{amount:0},null,{amount:'bad'},{amount:'15'}];
 assert.equal(inkStatement(null),null);
 assert.deepEqual(inkStatement([]),[]);
 assert.deepEqual(inkStatement(rows),[rows[0],rows[1],rows[5]]);
 assert.deepEqual(inkStatement(rows,'earned'),[rows[1],rows[5]]);
 assert.deepEqual(inkStatement(rows,'spent'),[rows[0]]);
});
test('Ink claims respect shifted week starts and allow the next week',()=>{
 const {challengeClaimed}=require('../modules/lorefy-reader-layout.js');
 const refs=[null,'challenge:review:2026-12-12'];
 assert.ok(challengeClaimed(refs,'review','2026-12-13'));
 assert.ok(challengeClaimed(refs,'review','2026-12-06'));
 assert.equal(challengeClaimed(refs,'review','2026-12-19'),false);
 assert.equal(challengeClaimed(refs,'days3','2026-12-12'),false);
});
