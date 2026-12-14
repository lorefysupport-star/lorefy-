const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
function shopFor(mode){
  const window={LorefyBackend:{mode},LorefyDecorationStudio:require('../modules/lorefy-decoration-studio.js')};
  vm.runInNewContext(read('modules/lorefy-profile-shop.js'),{window,URLSearchParams});
  return window.LorefyProfileShop;
}
test('the store lists every pack once, newest first, in three families',()=>{
  const api=shopFor('demo'),ids=items=>Array.from(items,p=>p.id);
  assert.deepEqual(ids(api.filterCatalog()),ids(api.bundles));
  assert.equal(api.filterCatalog()[0].id,'crafted-garden');
  const families=['studio','crochet','expressive-elves'].map(collection=>ids(api.filterCatalog({collection})));
  assert.deepEqual(families.map(f=>f.length),[7,4,3]);
  assert.deepEqual(families.flat().sort(),ids(api.bundles).sort());
});
test('catalog search, sorting and saved/owned views are bilingual and never mutate selections or entitlements',()=>{
  const api=shopFor('live'),id='studio-frog-hat',before=JSON.stringify(api.bundles);
  assert.equal(api.filterCatalog({query:'ضفدع'}).map(p=>p.id).join(),id);
  assert.equal(api.filterCatalog({query:'WOOLLY frog'}).map(p=>p.id).join(),id);
  assert.equal(api.filterCatalog({query:'NO SUCH ARTWORK'}).length,0);
  assert.equal(api.filterCatalog({view:'saved',wishlist:[id]}).map(p=>p.id).join(),id);
  assert.equal(api.filterCatalog({view:'owned'}).length,0);
  assert.equal(api.filterCatalog({view:'owned',owned:[id]}).map(p=>p.id).join(),id);
  assert.equal(api.filterCatalog({collection:'studio',query:'frog'}).length,0);
  const prices=sort=>Array.from(api.filterCatalog({sort}),p=>p.inkPrice);
  assert.deepEqual(prices('low'),prices('newest').sort((a,b)=>a-b));
  assert.deepEqual(prices('high'),prices('low').reverse());
  const names=Array.from(api.filterCatalog({sort:'name',lang:'en'}),p=>p.names.en);
  assert.deepEqual(names,[...names].sort((a,b)=>a.localeCompare(b,'en')));
  assert.equal(JSON.stringify(api.bundles),before);
});
test('the store has scoped responsive styling and keeps the purchase guard',()=>{
  const js=read('modules/lorefy-profile-shop.js'),css=read('styles/lorefy-decoration-store.css');
  assert.match(js,/lf-store-v2/);assert.match(js,/type:'search'/);assert.match(js,/catalogState/);
  assert.match(js,/input,select/,'Focus trap includes the new search and sort fields');
  assert.match(css,/\.lf-store-v2/);assert.doesNotMatch(css,/font-size:\s*[^;]*vw|letter-spacing:\s*-/);
  assert.match(js,/LOREFY_DECORATION_PURCHASE_REQUIRED/);
  assert.match(read('index.html'),/styles\/lorefy-decoration-store\.css/);
});
test('preview geometry waits for the selected animation rig and ignores late completion after disposal',async()=>{
  const {packs}=require('../modules/lorefy-decoration-studio.js'),effects=[],nodes=[],values=[];let finish,ready=false,layouts=0;
  const window={LorefyDecorationStudio:{packs,load:()=>new Promise(resolve=>{finish=()=>{ready=true;resolve(true);};}),layout:()=>{assert.ok(ready);layouts++;return {line:90};}},
    React:{useRef:()=>({current:null}),useEffect:fn=>effects.push(fn),createElement:(type,props,...children)=>{const n={type,props:props||{},children};nodes.push(n);return n;}}};
  vm.runInNewContext(read('modules/lorefy-profile-shop.js'),{window,URLSearchParams});
  const pack=window.LorefyProfileShop.bundles[0];
  window.LorefyProfileShop.ProfilePreview({pack,profile:{name:'Reader'}});
  nodes.find(n=>n.type==='section').props.ref.current={clientWidth:320,clientHeight:460,style:{setProperty:(...v)=>values.push(v)}};
  const dispose=effects[0]();assert.equal(layouts,0);finish();await Promise.resolve();await Promise.resolve();
  assert.equal(layouts,1);assert.equal(values.at(-1)[1],'92px');dispose();
  const cancel=effects[0]();cancel();finish();await Promise.resolve();await Promise.resolve();assert.equal(layouts,1);
});
test('failed preview artwork leaves loading state and exposes a working retry command',async()=>{
  const {packs}=require('../modules/lorefy-decoration-studio.js'),effects=[],nodes=[],attrs={};let retries=0;
  const window={LorefyDecorationStudio:{packs,load:()=>Promise.reject(Error('offline')),layout:()=>{throw Error('must not measure missing art');}},
    React:{useRef:()=>({current:null}),useEffect:fn=>effects.push(fn),createElement:(type,props,...children)=>{const n={type,props:props||{},children};nodes.push(n);return n;}}};
  vm.runInNewContext(read('modules/lorefy-profile-shop.js'),{window,URLSearchParams});
  const pack=window.LorefyProfileShop.bundles[0];
  window.LorefyProfileShop.ProfilePreview({pack,profile:{},onRetry:()=>retries++});
  nodes.find(n=>n.type==='section').props.ref.current={clientWidth:320,clientHeight:400,style:{setProperty(){}},setAttribute:(k,v)=>attrs[k]=v};
  effects[0]();await Promise.resolve();await Promise.resolve();await Promise.resolve();
  assert.equal(attrs['data-preview-ready'],'true');assert.equal(attrs['data-preview-failed'],'true');
  nodes.find(n=>n.type==='button'&&n.children.includes('إعادة المحاولة')).props.onClick();assert.equal(retries,1);
});

test('every pack shows its own Ink price, and history on this device only counts in the demo',()=>{
  const api=shopFor('live'),cheap=api.findBundle('studio-frost-stag'),dear=api.findBundle('studio-space-cat');
  assert.equal(api.priceLabel(cheap,'en'),'300 Ink');assert.equal(api.priceLabel(dear,'ar'),'900 حبر');
  assert.equal(api.filterCatalog({view:'owned',collected:[cheap.id]}).length,0);
  assert.equal(shopFor('demo').filterCatalog({view:'owned',collected:[cheap.id]}).length,1);
  const values={},store={getItem:k=>values[k]||null,setItem:(k,v)=>{values[k]=v;}};
  assert.equal(api.writeCollected(store,'a',[cheap.id,'nope']),true);
  assert.equal(api.readCollected(store,'a').join(),cheap.id);
  assert.equal(api.readCollected(store,'b').length,0);
  assert.ok(Object.keys(values).every(k=>k.startsWith('lorefy.user.')),'cleared on sign-out with other account data');
});
test('the store keeps saved packs in localStorage and badges only the newest eight as new',()=>{
  const js=read('modules/lorefy-profile-shop.js');
  assert.match(js,/readWishlist\(root\.localStorage/);assert.doesNotMatch(js,/sessionStorage/);
  assert.match(js,/newPacks=bundles\.slice\(0,8\)/);assert.match(js,/newPacks\.includes\(pack\)&&/);
});

test('the featured story changes every Monday and skips the family that leads the arrivals',()=>{
  const api=shopFor('demo'),story=day=>api.featuredStory(api.bundles,new Date(2026,11,day),'crochet');
  assert.ok(['studio','expressive-elves'].includes(story(7)));
  assert.equal(story(13),story(7),'one story for the whole week');
  assert.notEqual(story(14),story(7),'a new story each Monday');
  assert.equal(api.featuredStory([],new Date(2026,9,21),null),null);
});

test('component filters combine with search and saved packs',()=>{
  const api=shopFor('live'),pack=api.bundles[3];
  assert.deepEqual(Array.from(api.filterCatalog({component:'nameplate',view:'saved',wishlist:[pack.id],query:pack.names.en}),p=>p.id),[pack.id]);
});
