const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
function localShop(){
  const window={location:{hostname:'127.0.0.1',search:'?decorationLab=1'},LorefyBackend:{mode:'demo'},LOREFY_RELEASE:{betaProfileDecorations:true},LorefyFrameRestoration:require('../modules/lorefy-frame-restoration.js')};
  vm.runInNewContext(read('modules/lorefy-profile-shop.js'),{window,URLSearchParams});
  const api=window.LorefyProfileShop;
  api.installBetaCollections(JSON.parse(read('launch/decorations/pfpvibes/collections.json')));
  api.installShopCatalog(JSON.parse(read('launch/decorations/originals/catalog.json')));
  api.installAtelierCollections(JSON.parse(read('qa/motion-atelier/collections.json')));
  api.installElvenCollections(JSON.parse(read('qa/elf-motion/collections.json')));
  api.installRestoration(JSON.parse(read('launch/decorations/refined/manifest.json')));
  return api;
}
test('the redesigned store contains both new batches and updated offered originals, without unlocking hidden packs',()=>{
  const api=localShop(),before=JSON.stringify(api.offered);
  assert.equal(api.filterCatalog().length,29);
  assert.equal(api.filterCatalog({collection:'elven'}).length,6);
  assert.equal(api.filterCatalog({collection:'atelier'}).length,6);
  assert.equal(api.filterCatalog({collection:'classic'}).length,17);
  assert.ok(api.filterCatalog({collection:'classic'}).every(p=>p.motionRenderer==='restored'));
  assert.equal(JSON.stringify(api.offered),before);
  assert.equal(api.filterCatalog().some(p=>p.id==='pfpvibes-block-party'),false);
});
test('catalog search, sorting and saved/owned views are bilingual and never mutate selections or entitlements',()=>{
  const api=localShop(),id='original-ribbon-bunny';
  assert.equal(api.filterCatalog({query:'أرنب'}).some(p=>p.id===id),true);
  assert.equal(api.filterCatalog({query:'ribbon bunny'}).some(p=>p.id===id),true);
  assert.equal(api.filterCatalog({query:'NO SUCH ARTWORK'}).length,0);
  assert.equal(api.filterCatalog({view:'saved',wishlist:[id]}).map(p=>p.id).join(),id);
  const paid={...api.offered.find(p=>p.productId),free:false};
  assert.equal(api.filterCatalog({view:'owned',items:[paid],owned:[]}).length,0);
  assert.equal(api.filterCatalog({view:'owned',items:[paid],owned:[paid.productId]}).length,1);
  assert.equal(api.filterCatalog({freeOnly:true,items:[paid]}).length,0);
  assert.equal(api.filterCatalog({collection:'elven',query:'bunny'}).length,0);
  assert.equal(api.filterCatalog()[0].renderer,'elven');
});
test('the store has scoped responsive styling and keeps the existing checkout and local-only artwork guards',()=>{
  const js=read('modules/lorefy-profile-shop.js'),css=read('styles/lorefy-decoration-store.css');
  assert.match(js,/lf-store-v2/);assert.match(js,/type:'search'/);assert.match(js,/catalogState/);
  assert.match(js,/input,select/,'Focus trap includes the new search and sort fields');
  assert.match(css,/\.lf-store-v2/);assert.doesNotMatch(css,/font-size:\s*[^;]*vw|letter-spacing:\s*-/);
  assert.match(js,/isLocalLab\(\).*installCollections/);
  assert.match(js,/LOREFY_DECORATION_PURCHASE_REQUIRED/);
  assert.match(read('index.html'),/styles\/lorefy-decoration-store\.css/);
});
test('preview geometry waits for the selected animation rig and ignores late completion after disposal',async()=>{
  const effects=[],nodes=[],values=[];let finish,ready=false,layouts=0;
  const window={LorefyOriginalRenderers:{elven:{load:()=>new Promise(resolve=>{finish=()=>{ready=true;resolve();};}),layout:()=>{assert.ok(ready);layouts++;return {line:90};}}},
    React:{useRef:()=>({current:null}),useEffect:fn=>effects.push(fn),createElement:(type,props,...children)=>{const n={type,props:props||{},children};nodes.push(n);return n;}}};
  vm.runInNewContext(read('modules/lorefy-profile-shop.js'),{window,URLSearchParams});
  const pack={...window.LorefyProfileShop.bundles[0],renderer:'elven',artId:'emerald-whisper'};
  window.LorefyProfileShop.ProfilePreview({pack,profile:{name:'Reader'}});
  nodes.find(n=>n.type==='section').props.ref.current={clientWidth:320,clientHeight:460,style:{setProperty:(...v)=>values.push(v)}};
  const dispose=effects[0]();assert.equal(layouts,0);finish();await Promise.resolve();await Promise.resolve();
  assert.equal(layouts,1);assert.equal(values.at(-1)[1],'92px');dispose();
  const cancel=effects[0]();cancel();finish();await Promise.resolve();await Promise.resolve();assert.equal(layouts,1);
});
test('failed preview artwork leaves loading state and exposes a working retry command',async()=>{
  const effects=[],nodes=[],attrs={};let retries=0;
  const window={LorefyOriginalRenderers:{elven:{load:()=>Promise.reject(Error('offline')),layout:()=>{throw Error('must not measure missing art');}}},
    React:{useRef:()=>({current:null}),useEffect:fn=>effects.push(fn),createElement:(type,props,...children)=>{const n={type,props:props||{},children};nodes.push(n);return n;}}};
  vm.runInNewContext(read('modules/lorefy-profile-shop.js'),{window,URLSearchParams});
  const pack={...window.LorefyProfileShop.bundles[0],renderer:'elven',artId:'emerald-whisper'};
  window.LorefyProfileShop.ProfilePreview({pack,profile:{},onRetry:()=>retries++});
  nodes.find(n=>n.type==='section').props.ref.current={clientWidth:320,clientHeight:400,style:{setProperty(){}},setAttribute:(k,v)=>attrs[k]=v};
  effects[0]();await Promise.resolve();await Promise.resolve();await Promise.resolve();
  assert.equal(attrs['data-preview-ready'],'true');assert.equal(attrs['data-preview-failed'],'true');
  nodes.find(n=>n.type==='button'&&n.children.includes('إعادة المحاولة')).props.onClick();assert.equal(retries,1);
});

function webShop(){
  const window={location:{hostname:'app.lorefy',search:''},LorefyBackend:{mode:'live'}};
  vm.runInNewContext(read('modules/lorefy-profile-shop.js'),{window,URLSearchParams});
  return window.LorefyProfileShop;
}
test('without beta packs the paid catalog still installs, skipping only the missing free IDs',()=>{
  const api=webShop(),catalog=JSON.parse(read('launch/decorations/originals/catalog.json'));
  assert.equal(api.installShopCatalog(catalog),true);
  assert.equal(api.offered.length,12);
  assert.ok(api.offered.every(p=>p.productId));
  assert.equal(api.installShopCatalog({...catalog,freeIds:[1,2,3,4,5]}),false);
});
test('My collection lists purchased or collected packs, not every free pack, and prices are never hardcoded',()=>{
  const api=localShop(),free=api.offered.find(p=>p.free),paid={...api.offered.find(p=>p.productId),free:false};
  assert.equal(api.filterCatalog({view:'owned'}).length,0);
  assert.equal(api.filterCatalog({view:'owned',collected:[free.id]}).map(p=>p.id).join(),free.id);
  // A refunded paid pack that was once applied must not stay in My collection.
  assert.equal(api.filterCatalog({items:[paid],view:'owned',collected:[paid.id]}).length,0);
  assert.equal(api.filterCatalog({items:[paid],view:'owned',owned:[paid.productId]}).length,1);
  assert.equal(api.priceLabel(paid,'ar'),'مدفوعة');
  assert.equal(api.priceLabel(paid,'en',{[paid.productId]:'SAR 12.99'}),'SAR 12.99');
  assert.equal(api.priceLabel(free,'en'),'Free');
  assert.doesNotMatch(read('modules/lorefy-profile-shop.js'),/13 ر\.س|SAR 13/);
  const values={},store={getItem:k=>values[k]||null,setItem:(k,v)=>{values[k]=v;}};
  assert.equal(api.writeCollected(store,'a',[free.id,'nope']),true);
  assert.equal(api.readCollected(store,'a').join(),free.id);
  assert.equal(api.readCollected(store,'b').length,0);
  assert.ok(Object.keys(values).every(k=>k.startsWith('lorefy.user.')),'cleared on sign-out with other account data');
});
test('the store keeps saved packs in localStorage and badges only the newest family as new',()=>{
  const js=read('modules/lorefy-profile-shop.js');
  assert.match(js,/readWishlist\(root\.localStorage/);assert.doesNotMatch(js,/sessionStorage/);
  assert.match(js,/pack\.renderer===newest\?\['جديد','New'\]/);
});

test('the featured story is the running season, otherwise a weekly rotation that skips the arrivals collection',()=>{
  const api=localShop(),items=api.offered,keys=[...new Set(items.map(api.collectionKey))];
  const seasonal=[{renderer:'halloween'},{renderer:'elven'}];
  const season=api.featuredStory(seasonal,new Date(2026,9,21),'halloween');
  assert.equal(season.key,'halloween');assert.equal(season.season,true);assert.equal(season.ends.getMonth(),9);assert.equal(season.ends.getDate(),31);
  assert.equal(api.featuredStory(seasonal,new Date(2026,10,1),'halloween').key,'elven','the season ends with October');
  const monday=api.featuredStory(items,new Date(2026,11,7),'elven'),sunday=api.featuredStory(items,new Date(2026,11,13),'elven'),next=api.featuredStory(items,new Date(2026,11,14),'elven');
  assert.equal(monday.season,false);assert.notEqual(monday.key,'elven');assert.ok(keys.includes(monday.key));
  assert.equal(sunday.key,monday.key,'one story for the whole week');
  if(keys.length>2)assert.notEqual(next.key,monday.key,'a new story each Monday');
  assert.equal(api.featuredStory([],new Date(2026,9,21),null),null);
});

test('component filters combine with search and saved packs, and demo collection history never grants live Ink ownership',()=>{
  const demo=localShop(), live=webShop();
  const studio=require('../modules/lorefy-decoration-studio.js');
  for(const api of [demo,live]){
    api.installStudioCollections(studio);
    const pack=studio.packs[0];
    const options={component:'nameplate',view:'saved',wishlist:[pack.id],query:pack.names.en};
    assert.deepEqual(Array.from(api.filterCatalog(options),p=>p.id),[pack.id]);
    assert.equal(api.filterCatalog({...options,freeOnly:true}).length,0);
    const history={view:'owned',collected:[pack.id]};
    assert.equal(api.filterCatalog(history).length,api===demo?1:0);
    assert.equal(api.filterCatalog({...history,owned:[pack.id]}).length,1);
  }
});
