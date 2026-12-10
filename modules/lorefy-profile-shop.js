/* Owner-selected decorations. Previews never replace profile media. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.LorefyProfileShop = api;
  if (root.document && root.ReactDOM) api.start();
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  let bundles = Object.freeze([
    {id:'observatory', names:{ar:'مرصد القمر', en:'Observatory'}, icon:'Moon', accent:'#9fe4ed', second:'#e5c889', row:'0%', collection:{ar:'بين السطور والنجوم', en:'Between pages and stars'}},
    {id:'blossom', names:{ar:'رسائل الربيع', en:'Spring Letters'}, icon:'Flower2', accent:'#ef99b6', second:'#f7d8ab', row:'50%', collection:{ar:'حكاية تزهر', en:'A story in bloom'}},
    {id:'manuscript', names:{ar:'المخطوطة', en:'Manuscript'}, icon:'Feather', accent:'#dabb78', second:'#79b5a0', row:'100%', collection:{ar:'من مكتبة الحكايات', en:'From the story archive'}}
  ].map(pack => Object.freeze({...pack, motion:Object.freeze({motif:{observatory:'spark',blossom:'flower',manuscript:'rune'}[pack.id],color:pack.accent,second:pack.second,speed:.5,count:6}), names:Object.freeze(pack.names), collection:Object.freeze(pack.collection), parts:Object.freeze(['frame','page','effect']), price:null, free:true})));
  function isLocalLab() {
    try {return ['localhost','127.0.0.1'].includes(root.location.hostname) && new URLSearchParams(root.location.search).get('decorationLab')==='1' && root.LorefyBackend.mode==='demo';}
    catch (_) {return false;}
  }
  function installLocalCollections(items) {
    return isLocalLab() && installCollections(items,false);
  }
  function betaCollectionsEnabled() {return !!(root.LOREFY_RELEASE && root.LOREFY_RELEASE.betaProfileDecorations === true);}
  function installBetaCollections(items) {
    return betaCollectionsEnabled() && installCollections(items,true);
  }
  function installCollections(items,beta) {
    if(!Array.isArray(items) || !items.length || items.length>24)return false;
    const overlayPath=beta ? /^launch\/decorations\/pfpvibes\/[a-z-]+\.png$/ : /^qa\/frame-lab\/[a-z-]+\.png$/;
    const ids=new Set();
    if(items.some(item=>!item || !/^pfpvibes-[a-z-]+$/.test(item.id) || ids.has(item.id) || !ids.add(item.id) ||
      !overlayPath.test(item.overlay) || !item.names || typeof item.names.ar!=='string' || typeof item.names.en!=='string' ||
      !/^#[\da-f]{6}$/i.test(item.accent) || !/^#[\da-f]{6}$/i.test(item.second) || item.releaseAllowed!==false ||
      (item.geometry && !validGeometry(item.geometry))))return false;
    const extra=items.map(item=>Object.freeze({id:item.id,names:Object.freeze({...item.names}),overlay:item.overlay,accent:item.accent,second:item.second,
      row:'0%',icon:'Sparkles',geometry:item.geometry?Object.freeze({...item.geometry}):null,releaseAllowed:false,betaCollection:beta,
      collection:Object.freeze(beta ? {ar:'PFP Vibes',en:'PFP Vibes'} : {ar:'PFP Vibes · تجربة محلية',en:'PFP Vibes · Local prototype'}),
      motion:Object.freeze({...item.motion,color:item.accent,second:item.second}),parts:Object.freeze(['frame','page','effect']),free:true,price:null}));
    bundles=Object.freeze([...bundles.filter(pack=>!pack.overlay),...extra]);return true;
  }
  let offerIds=null;
  const offeredBundles=()=>offerIds ? offerIds.map(findBundle).filter(Boolean) : bundles;
  const storePurchasesEnabled=()=>root.Capacitor?.getPlatform?.()!=='android';
  const visibleOffer=(pack,owned)=>storePurchasesEnabled()||pack.free||pack.inkPrice||!pack.productId||owned.includes(pack.productId);
  // Only App Store packs need the purchase machinery; Studio packs are bought with Ink.
  const hasPaidOffers=()=>offeredBundles().some(pack=>!pack.free&&pack.productId);
  const collectionKey=pack=>pack.renderer==='studio'?'studio':pack.renderer==='crafted'?pack.family:pack.renderer==='halloween'?'halloween':pack.renderer==='elven'?'elven':pack.renderer==='atelier'?'atelier':'classic';
  // The latest released batch is one renderer (crafted spans three families).
  const newestKey=items=>items.some(p=>p.renderer==='studio')?'studio':items.some(p=>p.renderer==='crafted')?'crafted':'elven';
  function badge(pack,newest){
    const key=collectionKey(pack);
    return pack.motionRenderer==='restored'?['مُحدّث','Updated']:pack.renderer===newest?['جديد','New']:key==='halloween'?['موسمي','Seasonal']:key==='classic'?['كلاسيكي','Classic']:null;
  }
  // One featured collection: the season's own collection while it runs, otherwise a weekly rotation.
  // Seasons name only collections that already ship, so nothing is announced before it exists.
  const SEASONS=[{key:'halloween',month:9}];
  const STORIES={
    studio:['تنين وعنقاء وأسطرلاب وبلّور: زينة بطبقات، تأثير للبروفايل، لوحة اسم وثيم كامل.','A dragon, a phoenix, an astrolabe and crystal: layered frames, a profile effect, a nameplate and a full theme.'],
    crochet:['حدائق مطرّزة ورقع محبوكة بالخيط حول صورتك.','Stitched gardens and patchwork thread around your photo.'],
    'expressive-elves':['رحّالة الفجر وحارس الشفق، إلفٌ يتحرك مع صورتك.','A dawn wayfarer and an aurora sentinel that move with your photo.'],
    objects:['قبعة ساحرة وبوابة قمر ومخطوطة حيّة ومسرح مخملي.',"A witch's hat, a lunar gate, a living manuscript and a velvet stage."],
    halloween:['حصاد متوهّج وأشباح وأقنعة لموسم القصص المخيفة.','Glowing harvests, ghosts and masks for the season of scary stories.'],
    elven:['زخارف الغابة الإلفية بخطوط رفيعة.','Fine elven ornaments from the forest.'],
    atelier:['حبر وأطلس نجوم وريح ساكورا من طاولة المشغل.','Ink, star atlases and sakura wind from the atelier.'],
    classic:['إطارات Lorefy الأولى، هادئة وبسيطة.',"Lorefy's first frames, calm and simple."]};
  function featuredStory(items,now,exclude){
    const keys=[...new Set(items.map(collectionKey))].filter(key=>STORIES[key]);
    const season=SEASONS.find(entry=>entry.month===now.getMonth()&&keys.includes(entry.key));
    if(season)return {key:season.key,season:true,ends:new Date(now.getFullYear(),season.month+1,0)};
    const pool=keys.filter(key=>key!==exclude);
    if(!pool.length)return null;
    // Whole weeks since 1970-01-05, a Monday, so the story turns over on Monday.
    const week=Math.floor((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/864e5-4)/7);
    return {key:pool[week%pool.length],season:false};
  }
  const searchKey=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f]/g,'').replace(/[أإآ]/g,'ا').toLowerCase().trim();
  function filterCatalog(options={}){
    const {items=offeredBundles(),collection='all',query='',view='collections',wishlist=[],owned=[],collected=[],freeOnly=false,sort='newest',lang='ar'}=options;
    const terms=searchKey(query).split(/\s+/).filter(Boolean),rank={studio:-5,crochet:-4,'expressive-elves':-3,objects:-2,halloween:-1,elven:0,atelier:1,classic:2};
    return items.filter(p=>visibleOffer(p,owned)&&(collection==='all'||collectionKey(p)===collection)&&(!freeOnly||p.free)&&
      (view!=='saved'||wishlist.includes(p.id))&&(view!=='owned'||owned.includes(p.productId)||owned.includes(p.id)||(p.free&&collected.includes(p.id)))&&
      terms.every(term=>searchKey([p.names.ar,p.names.en,p.collection.ar,p.collection.en].join(' ')).includes(term)))
      .sort((a,b)=>sort==='name'?a.names[lang].localeCompare(b.names[lang],lang):rank[collectionKey(a)]-rank[collectionKey(b)]);
  }
  function installAtelierCollections(items) {
    if(!isLocalLab()||!Array.isArray(items)||items.length!==6)return false;
    const allowed=new Set(['inkstorm','star-atlas','sakura-wind','tidal-glass','signal-zero','paper-flight']),ids=new Set();
    if(items.some(p=>!p||!allowed.has(p.artId)||p.id!=='atelier-'+p.artId||ids.has(p.id)||!ids.add(p.id)||
      p.overlay!=='qa/motion-atelier/'+p.artId+'/avatar.png'||p.pageOverlay!=='qa/motion-atelier/'+p.artId+'/page.png'||
      p.releaseAllowed!==false||!p.names||typeof p.names.ar!=='string'||typeof p.names.en!=='string'||
      !/^#[\da-f]{6}$/i.test(p.accent)||!/^#[\da-f]{6}$/i.test(p.second)||!p.geometry||!validGeometry(p.geometry,.4)))return false;
    const extra=items.map(p=>Object.freeze({id:p.id,artId:p.artId,renderer:'atelier',overlay:p.overlay,pageOverlay:p.pageOverlay,
      names:Object.freeze({...p.names}),accent:p.accent,second:p.second,geometry:Object.freeze({...p.geometry}),releaseAllowed:false,
      parts:Object.freeze(['frame','page']),free:true,price:null,row:'0%',icon:'Sparkles',
      collection:Object.freeze({ar:'مشغل لورفاي',en:'Lorefy Atelier'}),motion:Object.freeze({color:p.accent,second:p.second})}));
    bundles=Object.freeze([...bundles.filter(p=>p.renderer!=='atelier'),...extra]);
    offerIds=Object.freeze([...extra.map(p=>p.id),...(offerIds||[]).filter(id=>!ids.has(id))]);return true;
  }
  function installElvenCollections(items) {
    if(!isLocalLab()||!Array.isArray(items)||items.length!==6)return false;
    const allowed=new Set(['emerald-whisper','duskborn','opal-silk','living-grove','elven-ranger','autumn-court']),ids=new Set();
    if(items.some(p=>!p||!allowed.has(p.artId)||p.id!=='elven-'+p.artId||ids.has(p.id)||!ids.add(p.id)||
      p.overlay!=='qa/elf-motion/'+p.artId+'/avatar.png'||p.pageOverlay!=='qa/elf-motion/'+p.artId+'/page.png'||
      p.releaseAllowed!==false||!p.names||typeof p.names.ar!=='string'||typeof p.names.en!=='string'||
      !/^#[\da-f]{6}$/i.test(p.accent)||!/^#[\da-f]{6}$/i.test(p.second)||!p.geometry||!validGeometry(p.geometry,.35)||
      !Array.isArray(p.portraitClip)||p.portraitClip.length!==72||p.portraitClip.some(q=>!Array.isArray(q)||q.length!==2||q.some(v=>!Number.isFinite(v)||v<0||v>1))))return false;
    const extra=items.map(p=>Object.freeze({id:p.id,artId:p.artId,renderer:'elven',overlay:p.overlay,pageOverlay:p.pageOverlay,
      names:Object.freeze({...p.names}),accent:p.accent,second:p.second,geometry:Object.freeze({...p.geometry}),portraitClip:Object.freeze(p.portraitClip.map(q=>Object.freeze([...q]))),releaseAllowed:false,
      parts:Object.freeze(['frame','page']),free:true,price:null,row:'0%',icon:'Sparkles',
      collection:Object.freeze({ar:'إلف لورفاي',en:'Lorefy Elven Atelier'}),motion:Object.freeze({color:p.accent,second:p.second})}));
    bundles=Object.freeze([...bundles.filter(p=>p.renderer!=='elven'),...extra]);
    offerIds=Object.freeze([...extra.map(p=>p.id),...(offerIds||[]).filter(id=>!ids.has(id))]);return true;
  }
  function installHalloweenCollections(items){
    const allowed={'ember-harvest':'H1','ghost-parade':'H2','crimson-masquerade':'H3','poison-conservatory':'W2','velvet-familiar':'W3','silk-widow':'G2'},ids=new Set();
    if(!Array.isArray(items)||items.length!==6||items.some(p=>!p||!Object.hasOwn(allowed,p.artId)||p.code!==allowed[p.artId]||p.id!=='halloween-'+p.artId||ids.has(p.id)||!ids.add(p.id)||
      p.atlas!=='launch/decorations/halloween/'+p.code+'.png'||!p.names||!['ar','en'].every(lang=>typeof p.names[lang]==='string'&&p.names[lang].length>0&&p.names[lang].length<=100)||
      !/^#[\da-f]{6}$/i.test(p.accent)||!/^#[\da-f]{6}$/i.test(p.second)||!p.geometry||!validGeometry(p.geometry)))return false;
    const extra=items.map(p=>Object.freeze({id:p.id,artId:p.artId,code:p.code,atlas:p.atlas,renderer:'halloween',names:Object.freeze({...p.names}),accent:p.accent,second:p.second,
      geometry:Object.freeze({...p.geometry}),releaseAllowed:true,free:true,price:null,row:'0%',icon:'Sparkles',parts:Object.freeze(['frame','page']),
      collection:Object.freeze({ar:'ليالي الهالوين',en:'Halloween Nights'}),motion:Object.freeze({color:p.accent,second:p.second})}));
    bundles=Object.freeze([...bundles.filter(p=>p.renderer!=='halloween'),...extra]);
    offerIds=Object.freeze([...extra.map(p=>p.id),...(offerIds||[]).filter(id=>!ids.has(id))]);return true;
  }
  function installCraftedCollections(items){
    const groups={witch:'objects',moon:'objects',ink:'objects',theatre:'objects',dawn:'expressive-elves',dusk:'expressive-elves',garden:'crochet',patchwork:'crochet'},ids=new Set();
    if(!Array.isArray(items)||items.length!==8||items.some(p=>{
      if(!p||!Object.hasOwn(groups,p.artId)||p.id!=='crafted-'+p.artId||p.family!==groups[p.artId]||ids.has(p.id)||!ids.add(p.id)||
        p.atlas!=='launch/decorations/crafted/'+p.artId+'.webp'||!p.names||!['ar','en'].every(k=>typeof p.names[k]==='string'&&p.names[k].length>0&&p.names[k].length<=100)||
        !/^#[\da-f]{6}$/i.test(p.accent)||!/^#[\da-f]{6}$/i.test(p.second)||!p.geometry||!validGeometry(p.geometry,.4))return true;
      const object=p.family==='objects',radii={witch:159,moon:133,ink:152,theatre:147,dawn:179,dusk:162,garden:143,patchwork:138},g={cx:.5,cy:object?300/520:330/620,size:radii[p.artId]*2/(object?520:620)};
      return ['cx','cy','size'].some(k=>p.geometry[k]!==g[k]);
    }))return false;
    const titles={objects:{ar:'حكايات متحركة',en:'Objects in Motion'},'expressive-elves':{ar:'إلف حيّ',en:'Expressive Elves'},crochet:{ar:'حكايات الكروشيه',en:'Crochet Stories'}};
    const extra=items.map(p=>Object.freeze({id:p.id,artId:p.artId,family:p.family,atlas:p.atlas,renderer:'crafted',names:Object.freeze({...p.names}),accent:p.accent,second:p.second,
      geometry:Object.freeze({...p.geometry}),releaseAllowed:true,free:true,price:null,row:'0%',icon:'Sparkles',parts:Object.freeze(['frame','page']),
      collection:Object.freeze(titles[p.family]),motion:Object.freeze({color:p.accent,second:p.second})}));
    bundles=Object.freeze([...bundles.filter(p=>p.renderer!=='crafted'),...extra]);
    offerIds=Object.freeze([...extra.map(p=>p.id),...(offerIds||[]).filter(id=>!ids.has(id))]);return true;
  }
  function installStudioCollections(studio){
    if(!studio||!Array.isArray(studio.packs)||!studio.packs.length)return false;
    bundles=Object.freeze([...bundles.filter(p=>p.renderer!=='studio'),...studio.packs]);
    offerIds=Object.freeze([...studio.packs.map(p=>p.id),...(offerIds||[]).filter(id=>!id.startsWith('studio-'))]);return true;
  }
  function installRestoration(items){
    if(!Array.isArray(items)||items.length!==39||new Set(items.map(p=>p&&p.id)).size!==39)return false;
    if(items.some(p=>!p||(!findBundle(p.id)&&!(root.LorefyFrameRestoration&&root.LorefyFrameRestoration.valid(p)))||!(['observatory','blossom','manuscript'].includes(p.id)||/^(pfpvibes|original)-[a-z-]+$/.test(p.id))||
      p.avatar!=='launch/decorations/refined/'+p.id+'.png'||!validGeometry(p.geometry,.35)||!p.aperture||!Number.isFinite(p.aperture.size)||p.aperture.size<=0||p.aperture.size>=p.geometry.size||
      !Array.isArray(p.portraitClip)||p.portraitClip.length!==72||p.portraitClip.some(q=>!Array.isArray(q)||q.length!==2||q.some(v=>!Number.isFinite(v)||v<0||v>1))||
      root.LorefyFrameRestoration&&!root.LorefyFrameRestoration.valid(p)))return false;
    const byId=new Map(items.map(p=>[p.id,p]));
    bundles=Object.freeze(bundles.map(pack=>{const p=byId.get(pack.id);return p?Object.freeze({...pack,motionRenderer:'restored',motionOverlay:p.avatar,
      geometry:Object.freeze({...p.geometry}),portraitClip:Object.freeze(p.portraitClip.map(q=>Object.freeze([...q])))}):pack;}));return true;
  }
  function articulated(pack){return !!pack&&(pack.renderer==='studio'||pack.renderer==='crafted'||pack.renderer==='halloween'||pack.renderer==='atelier'||pack.renderer==='elven'||pack.motionRenderer==='restored');}
  function motionOriginal(pack){const renderer=pack.motionRenderer||pack.renderer;return renderer?{original:{id:pack.motionRenderer?pack.id:pack.artId,renderer}}:{};}
  function installShopCatalog(catalog) {
    if(!catalog || catalog.version!==1 || !Array.isArray(catalog.freeIds) || catalog.freeIds.length!==5 || !Array.isArray(catalog.paid) || catalog.paid.length!==12)return false;
    const ids=new Set(),products=new Set();
    if(catalog.freeIds.some(id=>typeof id!=='string'))return false;
    // Free IDs come from optional beta packs; a missing one is skipped, not a reason to drop the paid catalog.
    const freeIds=catalog.freeIds.filter(id=>findBundle(id)&&findBundle(id).free);
    if(catalog.paid.some(p=>!p || !/^original-[a-z-]+$/.test(p.id) || ids.has(p.id) || !ids.add(p.id) ||
      p.productId!=='com.lorefy.app.decorations.'+p.artId.replaceAll('-','_') || products.has(p.productId) || !products.add(p.productId) ||
      !/^[a-z-]+$/.test(p.artId) || !['original','autumn','illustrated'].includes(p.renderer) ||
      p.overlay!=='launch/decorations/originals/'+p.artId+'/avatar-still.png' || p.pageOverlay!=='launch/decorations/originals/'+p.artId+'/page-still.png' ||
      !p.names || typeof p.names.ar!=='string' || typeof p.names.en!=='string' || !p.geometry || !['cx','cy','size'].every(k=>Number.isFinite(p.geometry[k])) ||
      p.geometry.size<.4 || p.geometry.size>.85 || !p.price || p.price.amount!==1300 || p.price.currency!=='SAR' || !/^#[\da-f]{6}$/i.test(p.accent) || !/^#[\da-f]{6}$/i.test(p.second)))return false;
    const freeForNow=catalog.freeForNow===true;
    const extra=catalog.paid.map(p=>Object.freeze({...p,free:freeForNow,price:freeForNow?null:Object.freeze({...p.price}),names:Object.freeze({...p.names}),parts:Object.freeze(['frame','page']),geometry:Object.freeze({...p.geometry}),motion:Object.freeze({...p.motion}),row:'0%',icon:'Sparkles'}));
    bundles=Object.freeze([...bundles.filter(p=>!p.productId),...extra]);
    offerIds=Object.freeze([...extra.map(p=>p.id),...freeIds]);return true;
  }
  const findBundle = id => bundles.find(pack => pack.id === id) || null;
  const isAvailable = backend => !!backend && ['demo','live'].includes(backend.mode);
  const DECORATION_KEY = isLocalLab() ? 'lorefy.user.localDecorationLab.v1' : 'lorefy.user.profileDecoration.v1';
  const PARTS = ['frame','page','effect','nameplate','theme'];
  const normalizeDecoration = value => Object.fromEntries(PARTS.map(key => [key,findBundle(value && value[key]) ? value[key] : null]));
  function previewParts(id, part) {
    const pack = findBundle(id);
    return Object.fromEntries(PARTS.map(key => [key, pack && pack.parts.includes(key) && (part === 'all' || part === key) ? id : null]));
  }
  function readDecoration(storage, owner) {
    try {const record = JSON.parse(storage.getItem(DECORATION_KEY) || 'null'); return normalizeDecoration(owner && record && record.ownerId === owner ? record : null);}
    catch (_) {return normalizeDecoration(null);}
  }
  async function applyDecoration(id, part, owner) {
    if (!owner || owner !== ownerId() || !isAvailable(root.LorefyBackend)) throw new Error('LOREFY_DECORATION_ACCOUNT_CHANGED');
    if (id !== null && !findBundle(id) || !['all',...PARTS].includes(part)) throw new Error('LOREFY_DECORATION_INVALID');
    if(id && ((offerIds&&!offerIds.includes(id)) || (part!=='all'&&!findBundle(id).parts.includes(part))))throw new Error('LOREFY_DECORATION_INVALID');
    if(id && findBundle(id).releaseAllowed===false && !isLocalLab() && !(betaCollectionsEnabled() && findBundle(id).betaCollection))throw new Error('LOREFY_DECORATION_LOCAL_ONLY');
    if(id && findBundle(id).inkPrice && !await inkOwns(id))throw new Error('LOREFY_DECORATION_PURCHASE_REQUIRED');
    if(id && !findBundle(id).free && !findBundle(id).inkPrice && (!root.LorefyDecorationBilling || !await root.LorefyDecorationBilling.has(findBundle(id),owner)))throw new Error('LOREFY_DECORATION_PURCHASE_REQUIRED');
    if(owner!==ownerId())throw new Error('LOREFY_DECORATION_ACCOUNT_CHANGED');
    const next = id === null ? normalizeDecoration(null) : part === 'all' ? previewParts(id,'all') : {...readDecoration(root.localStorage,owner),[part]:id};
    root.localStorage.setItem(DECORATION_KEY,JSON.stringify({ownerId:owner,...next}));
    root.dispatchEvent(new root.CustomEvent('lorefy:decoration-change',{detail:{owner}}));
    let synced = root.LorefyBackend.mode === 'demo';
    if (!synced) {try {synced = await root.LorefyBackend.push() === true;} catch (_) {synced = false;}}
    return {local:true,synced,current:owner === ownerId(),decoration:next};
  }
  // Studio packs: the reader's own Ink ledger says what they bought. The local demo has no ledger, so everything is open there.
  async function inkDecorations(){
    const backend=root.LorefyBackend;
    if(!backend||backend.mode!=='live'||typeof backend.getInkDecorations!=='function')return [];
    return backend.getInkDecorations();
  }
  async function inkOwns(id){return (root.LorefyBackend&&root.LorefyBackend.mode==='demo')||(await inkDecorations()).includes(id);}
  function frameGeometry(id) {
    if(findBundle(id) && findBundle(id).geometry)return findBundle(id).geometry;
    if(findBundle(id) && findBundle(id).overlay)return {cx:.5,cy:.5,size:.78};
    // Calibrated against each sprite's transparent portrait aperture, not its outer artwork.
    return {observatory:{cx:.493,cy:.463,size:.66},blossom:{cx:.523,cy:.483,size:.66},manuscript:{cx:.511,cy:.432,size:.66}}[id] || {cx:.5,cy:.5,size:.66};
  }
  function avatarSize(id,width=440) {
    const g=frameGeometry(id);return Math.min(96,(width<380?136:160)*g.size);
  }
  function connectionInset(frameBottom,connectionsTop){return [frameBottom,connectionsTop].every(Number.isFinite)?Math.max(0,Math.ceil(frameBottom+12-connectionsTop)):0;}
  function validGeometry(g,min=.5){return ['cx','cy','size'].every(key=>Number.isFinite(g[key])) && g.size>=min && g.size<=.85 &&
    g.cx-g.size/2>=.02 && g.cx+g.size/2<=.98 && g.cy-g.size/2>=.02 && g.cy+g.size/2<=.98;}
  function avatarMotion(pack){return {...pack.motion,portrait:frameGeometry(pack.id)};}
  const wishlistKey = owner => 'lorefy.user.storeWishlist.v1:' + encodeURIComponent(owner);
  const collectedKey = owner => 'lorefy.user.storeCollected.v1:' + encodeURIComponent(owner);
  function readIds(storage, key, owner) {
    if (!owner) return [];
    try {
      const saved = JSON.parse(storage.getItem(key(owner)) || '[]');
      return Array.isArray(saved) ? [...new Set(saved.filter(id => findBundle(id)))] : [];
    } catch (_) { return []; }
  }
  function writeIds(storage, key, owner, items) {
    if (!owner) return false;
    try { storage.setItem(key(owner), JSON.stringify([...new Set(items.filter(id => findBundle(id)))])); return true; }
    catch (_) { return false; }
  }
  const readWishlist = (storage, owner) => readIds(storage, wishlistKey, owner);
  const writeWishlist = (storage, owner, items) => writeIds(storage, wishlistKey, owner, items);
  const readCollected = (storage, owner) => readIds(storage, collectedKey, owner);
  const writeCollected = (storage, owner, items) => writeIds(storage, collectedKey, owner, items);
  const h = (...args) => root.React.createElement(...args);
  const text = (lang, ar, en) => lang === 'en' ? en : ar;
  const icon = (name, size = 20) => root.NenIcons && root.NenIcons[name] ? h(root.NenIcons[name], {size, 'aria-hidden':true}) : null;
  const safeImage = value => /^(https?:\/\/|data:image\/(png|jpeg|webp);base64,|data:image\/svg\+xml;charset=utf-8,)/i.test(String(value || '')) ? value : '';
  const packStyle = pack => {
    const geometry = frameGeometry(pack.id);
    return {'--shop-accent':pack.accent,'--shop-second':pack.second,'--shop-row':pack.row,'--shop-frame-x':pack.row,
      '--shop-portrait-x':geometry.cx * 100 + '%','--shop-portrait-y':geometry.cy * 100 + '%','--shop-portrait-size':geometry.size * 100 + '%',
      '--shop-ring-scale':100 / geometry.size + '%','--shop-portrait-clip':pack.portraitClip?'polygon('+pack.portraitClip.map(q=>q.map(v=>(v*100).toFixed(3)+'%').join(' ')).join(',')+')':'circle(50%)',
      '--shop-portrait-radius':pack.portraitClip?'0':'50%','--shop-page-art':['halloween','crafted','studio'].includes(pack.renderer)||pack.overlay ? 'none' : 'url("../launch/shop/lorefy-page-' + pack.id + '.png")',
      '--shop-frame-image':['halloween','crafted','studio'].includes(pack.renderer)?'none':pack.motionOverlay||pack.overlay ? 'url("../' + (pack.motionOverlay||pack.overlay) + '")' : 'url("../launch/shop/lorefy-avatar-frames.png")',
      '--shop-frame-size':pack.motionOverlay||pack.overlay ? '100% 100%' : '300% 100%'};
  };
  let lastProfile = {}, pendingRequest = null, controllerReady = false;
  function profileSnapshot() {
    const page = root.document.querySelector('.lf-profile-page:not(.lf-public-profile-page)');
    if (!page) return {...lastProfile};
    const content = selector => (page.querySelector(selector) || {}).textContent || '';
    const src = selector => { const img = page.querySelector(selector); return img ? safeImage(img.getAttribute('src')) : ''; };
    lastProfile = {
      name:content('.lf-profile-name').trim(), handle:content('.lf-profile-handle').trim(), bio:content('.lf-profile-bio').trim(),
      avatar:src('.lf-profile-avatar img'), banner:src('.lf-profile-banner > img'), layout:page.getAttribute('data-profile-layout') || 'normal'
    };
    return {...lastProfile};
  }
  function ownerId() {
    try { return root.LorefyBackend.user && root.LorefyBackend.user.id || JSON.parse(root.localStorage.getItem('lorefy.session.v1') || '{}').userId || ''; }
    catch (_) { return ''; }
  }
  function open(options) {
    if (!isAvailable(root.LorefyBackend) || !ownerId()) return false;
    // open() is also a click listener, so only a string id of an offered pack may preselect a product.
    const select = options && typeof options.select === 'string' && offeredBundles().some(p => p.id === options.select) ? options.select : null;
    const detail = {profile:profileSnapshot(), owner:ownerId(), select};
    if (controllerReady) root.dispatchEvent(new root.CustomEvent('lorefy:profile-shop-open', {detail}));
    else pendingRequest = detail;
    return true;
  }
  function Art({pack, className = '', banner}) {
    return h('div', {className:'lf-shop-art ' + className, style:banner !== undefined ? {backgroundImage:banner ? 'url(' + JSON.stringify(banner) + ')' : 'none', backgroundSize:'cover', backgroundPosition:'center'} : packStyle(pack), 'aria-hidden':true});
  }
  function Avatar({profile, pack, decorated = true, animated = true}) {
    return h('div', {className:'lf-shop-avatar', 'data-frame':decorated ? pack.id : 'none', style:packStyle(pack)},
      h('span', {className:'lf-shop-avatar-image'}, profile.avatar ? h('img', {src:profile.avatar, alt:'', decoding:'async', onError:event => {event.currentTarget.hidden = true;}}) : null,
        h('span', {className:'lf-shop-avatar-letter', 'aria-hidden':true}, (profile.name || 'Lorefy').slice(0,1))),
      decorated && h(FrameArt, {pack,kind:'avatar',className:'lf-shop-frame lf-shop-frame-art',animated}));
  }
  // Small avatars across the app wear a ring in the colours of the reader's frame; the full art is too large under 48px.
  // Your own frame comes from this device; other readers' frames arrive in batches from get_profile_frames.
  // An id is asked for once per account; if the server lacks the function, avatars simply stay plain.
  let frames = new Map(), framesViewer = '', framesOff = false, framesWanted = new Set(), framesTimer = 0;
  function requestFrames() {
    framesTimer = 0;
    const backend = root.LorefyBackend, viewer = framesViewer, ids = [...framesWanted].slice(0,50);
    ids.forEach(id => {framesWanted.delete(id);frames.set(id,null);});
    if (framesWanted.size) framesTimer = root.setTimeout(requestFrames,0);
    backend.getProfileFrames(ids).then(found => {
      if (framesViewer !== viewer) return;
      Object.entries(found || {}).forEach(([id,frame]) => {if (frames.has(id) && typeof frame === 'string') frames.set(id,frame);});
      root.dispatchEvent(new root.CustomEvent('lorefy:profile-frames'));
    }).catch(() => {framesOff = true;});
  }
  function avatarFrame(uid) {
    const me = ownerId();
    if (!uid || !me) return null;
    if (uid === 'me' || uid === me) return findBundle(readDecoration(root.localStorage,me).frame) || null;
    if (framesViewer !== me) {frames = new Map();framesWanted = new Set();framesViewer = me;framesOff = false;}
    if (frames.has(uid)) return findBundle(frames.get(uid)) || null;
    const backend = root.LorefyBackend;
    if (!framesOff && backend && backend.mode === 'live' && typeof backend.getProfileFrames === 'function') {
      framesWanted.add(uid);
      if (!framesTimer) framesTimer = root.setTimeout(requestFrames,0);
    }
    return null;
  }
  function FrameArt({pack,kind,className,animated=true}) {
    const ref=root.React.useRef(null);
    root.React.useEffect(()=>(animated||['halloween','crafted','studio'].includes(pack.renderer))&&root.LorefyFrameMotion ? root.LorefyFrameMotion.mount(ref.current,{...(kind==='avatar'?avatarMotion(pack):pack.motion),...motionOriginal(pack),still:!animated},kind) : undefined,[pack.id,kind,animated]);
    return h(kind==='avatar'?'span':'div',{ref,className,style:{...packStyle(pack),...(kind==='avatar'&&pack.overlay?{backgroundImage:'none'}:{})},
      'data-motion-page':kind==='page'&&(['halloween','crafted','studio'].includes(pack.renderer)||pack.overlay||pack.motionRenderer)?'true':undefined,'aria-hidden':true},
      kind==='avatar'&&(pack.motionOverlay||pack.overlay)&&h('img',{className:'lf-frame-overlay',src:pack.motionOverlay||pack.overlay,alt:'',loading:'lazy',decoding:'async'}));
  }
  // A plate behind the name text, sized to the text itself so it hugs short and long names alike.
  function nameplate(heading,pack){
    let plate=heading.querySelector(':scope > .lf-studio-nameplate');
    if(!pack){if(plate)plate.remove();heading.classList.remove('has-studio-nameplate');heading.removeAttribute('data-studio-nameplate');
      const text=heading.querySelector(':scope > [data-plate-base]');if(text){text.style.setProperty('font-size',text.dataset.plateInline);delete text.dataset.plateBase;delete text.dataset.plateInline;}
      return;}
    if(!plate){plate=root.document.createElement('span');plate.className='lf-studio-nameplate';plate.setAttribute('aria-hidden','true');heading.prepend(plate);}
    heading.classList.add('has-studio-nameplate');if(heading.getAttribute('data-studio-nameplate')!==pack.artId)heading.setAttribute('data-studio-nameplate',pack.artId);
    // One line inside the plate: a name wider than its column shrinks (down to 14px) instead of wrapping into a tall oval.
    const text=heading.querySelector(':scope > :not(.lf-studio-nameplate)');
    if(text){
      if(text.dataset.plateBase==null){text.dataset.plateBase=root.getComputedStyle(text).fontSize;text.dataset.plateInline=text.style.fontSize;}
      text.style.setProperty('font-size',text.dataset.plateBase,'important');
      const over=text.clientWidth?text.scrollWidth/text.clientWidth:1;
      if(over>1)text.style.setProperty('font-size',Math.max(14,Math.floor(parseFloat(text.dataset.plateBase)/over))+'px','important');
    }
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for(const node of heading.childNodes){
      if(node===plate)continue;const range=root.document.createRange();range.selectNode(node);
      // An element's own box is clipped to the column; a range would include its overflowing (ellipsised) text.
      for(const r of node.nodeType===1?[node.getBoundingClientRect()]:range.getClientRects()){if(!r.width)continue;left=Math.min(left,r.left);top=Math.min(top,r.top);right=Math.max(right,r.right);bottom=Math.max(bottom,r.bottom);}
    }
    if(!Number.isFinite(left))return;
    // Rects are screen pixels; a scaled ancestor (the phone preview) needs them back in CSS pixels.
    const box=heading.getBoundingClientRect(),k=heading.offsetWidth?box.width/heading.offsetWidth:1;
    const style={left:Math.round((left-box.left)/k-16)+'px',top:Math.round((top-box.top)/k-2)+'px',width:Math.round((right-left)/k+32)+'px',height:Math.round((bottom-top)/k+4)+'px'};
    Object.entries(style).forEach(([key,value])=>{if(plate.style[key]!==value)plate.style[key]=value;});
  }
  function Effect({pack, replay}) {
    const ref=root.React.useRef(null),studio=pack.renderer==='studio';
    root.React.useEffect(()=>studio&&root.LorefyFrameMotion?root.LorefyFrameMotion.mount(ref.current,{...pack.motion,...motionOriginal(pack)},'effect'):undefined,[pack.id,replay]);
    if(studio)return h('div',{ref,className:'lf-shop-effect lf-studio-effect','data-effect':pack.id,'aria-hidden':true});
    return h('div', {className:'lf-shop-effect', key:replay, 'data-effect':pack.id, 'aria-hidden':true},
      [0,1,2,3,4,5].map(index => h('span', {key:index, style:{'--i':index}}, icon(index % 2 ? pack.icon : 'Sparkles', index % 2 ? 22 : 14))));
  }
  function ProfilePreview({pack, profile, part = 'all', replay = 0, compact = false,onRetry}) {
    const parts = previewParts(pack.id, part);
    const ref=root.React.useRef(null);
    root.React.useEffect(()=>{
      const node=ref.current;if(!node)return;
      const renderer=root.LorefyOriginalRenderers?.[pack.motionRenderer||pack.renderer],id=pack.motionRenderer?pack.id:pack.artId;let alive=true,ready=!renderer?.load,failed=false;
      const update=()=>{if(!alive||!ready)return;const layout=failed?null:renderer?.layout?.(id,node.clientWidth,node.clientHeight);node.style.setProperty('--store-preview-top',((layout?.line||64)+2)+'px');node.setAttribute?.('data-preview-ready','true');if(failed)node.setAttribute?.('data-preview-failed','true');};
      update();if(renderer?.load)renderer.load(id).then(()=>{ready=true;update();}).catch(()=>{ready=true;failed=true;update();});
      const observer=root.ResizeObserver?new root.ResizeObserver(update):null;observer?.observe(node);return ()=>{alive=false;observer?.disconnect();};
    },[pack.id]);
    const plateRef=root.React.useRef(null),plate=parts.nameplate&&pack;
    root.React.useEffect(()=>{if(plateRef.current)nameplate(plateRef.current,plate||null);},[pack.id,!!plate]);
    return h('section', {ref,className:'lf-shop-profile lf-store-profile' + (compact ? ' is-compact' : ''), style:packStyle(pack), 'data-preview-part':part,'data-studio-theme':parts.theme?pack.artId:undefined,
      'aria-label':text(root.document && root.document.documentElement.lang, 'معاينة البروفايل', 'Profile preview')},
      h('div',{className:'lf-store-preview-loading',role:'status'},icon('LoaderCircle',22),text(root.document?.documentElement.lang,'جاري تحميل المعاينة','Loading preview')),
      h('div',{className:'lf-store-preview-error',role:'status'},h('span',null,text(root.document?.documentElement.lang,'تعذّر تحميل الحركة','Animation unavailable')),h('button',{type:'button',onClick:onRetry,disabled:!onRetry},text(root.document?.documentElement.lang,'إعادة المحاولة','Retry'))),
      h('div',{className:'lf-store-preview-toolbar','aria-hidden':true},icon('ChevronLeft',18),h('span',null,text(root.document?.documentElement.lang,'البروفايل','Profile')),icon('MoreHorizontal',18)),
      h(Art, {pack, className:'lf-shop-profile-banner', banner:profile.banner || ''}),
      parts.page && h(FrameArt,{pack,kind:'page',className:'lf-decoration-page-border is-preview'}),
      parts.effect && h(Effect, {pack, replay}),
      h('div', {className:'lf-shop-profile-identity'}, h(Avatar, {profile, pack, decorated:!!parts.frame}),
        h('h2', {dir:'auto',ref:plateRef}, profile.name || 'Lorefy'), h('p', {dir:'ltr'}, profile.handle || '@lorefy'),
        !compact && profile.bio && h('p', {className:'lf-shop-profile-bio', dir:'auto'}, profile.bio)));
  }
  // Ink (حبر) is the reader's currency. Its mark: a drop of ink with a highlight and the brand's four-point
  // sparkle. currentColor paints it, so it takes the colour of wherever it sits; the reading journey reuses it.
  const inkMark = (size = 16) => h('svg', {className:'lf-ink-mark', width:size, height:size, viewBox:'0 0 24 24', 'aria-hidden':true, focusable:'false'},
    h('path', {d:'M11 3.2C14.3 7.1 17.2 10.6 17.2 14.3a6.2 6.2 0 0 1-12.4 0C4.8 10.6 7.7 7.1 11 3.2Z', fill:'currentColor'}),
    h('path', {d:'M7.9 14.6a3.1 3.1 0 0 0 2.6 3', fill:'none', stroke:'var(--ink-mark-shine,rgba(255,255,255,.72))', strokeWidth:1.7, strokeLinecap:'round'}),
    h('path', {d:'M19.5 2.4l.62 1.58 1.58.62-1.58.62-.62 1.58-.62-1.58-1.58-.62 1.58-.62Z', fill:'currentColor'}));
  if (root) root.LorefyInkMark = inkMark;
  const inkNumber = (lang, value) => new Intl.NumberFormat(lang === 'en' ? 'en' : 'ar-u-nu-latn').format(value);
  // A signed-in reader on the live service has a balance; ads only add the daily quest.
  const inkTabAvailable = () => !!(root.LorefyBackend && root.LorefyBackend.mode === 'live' && typeof root.LorefyBackend.getInk === 'function' && ownerId());
  const adsReady = () => !!(root.LorefyAds && root.LorefyAds.available());
  const INK_EVENTS = {reading:['BookOpen','قراءة فصل','Read a chapter'], review:['PenLine','مراجعة عمل','Work review'], challenge:['Trophy','تحدي الأسبوع','Weekly challenge'],
    ad:['Play','إعلان شاهدته','Watched an ad'], freeze:['Snowflake','تجميد يوم','Froze a day'], decoration:['Sparkles','زينة من الاستوديو','Studio decoration'], grant:['Gift','هدية من Lorefy','Gift from Lorefy']};
  // The balance counts up when it first shows or changes (skipped with reduced motion).
  function InkCount({value, lang}) {
    const R = root.React, [shown, setShown] = R.useState(0), from = R.useRef(0);
    R.useEffect(() => {
      const start = from.current; from.current = value;
      if (start === value || root.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setShown(value); return; }
      let frame, begin;
      const step = time => { begin ??= time; const k = Math.min(1, (time - begin) / 700); setShown(Math.round(start + (value - start) * (1 - Math.pow(1 - k, 3)))); if (k < 1) frame = root.requestAnimationFrame(step); };
      frame = root.requestAnimationFrame(step);
      return () => root.cancelAnimationFrame(frame);
    }, [value]);
    return h('bdi', {'aria-hidden':true}, inkNumber(lang, shown));
  }
  // The store's Ink tab: a wallet card, today's ad quest (plays only on a tap; Google confirms the reward to the
  // server, which pays the Ink), the ways to earn and spend, and the reader's latest Ink movements.
  function InkPage({lang, ink, reload}) {
    const R = root.React, ads = root.LorefyAds;
    const [busy, setBusy] = R.useState(false), [note, setNote] = R.useState(''), live = R.useRef(true);
    R.useEffect(() => () => {live.current = false;}, []);
    const n = value => inkNumber(lang, value), en = lang === 'en';
    if (!ink || ink.failed) return h('div', {className:'lf-store-ink', role:'status'},
      h('p', {className:'lf-store-ink-wait'}, ink ? text(lang,'تعذّر الاتصال، حاول بعد قليل','Could not connect. Try again shortly.') : text(lang,'جارٍ التحميل…','Loading…')));
    const balance = Math.max(0, Number(ink.balance) || 0), limit = Number(ink.ads_limit) || 0, today = Math.min(limit, Number(ink.ads_today) || 0), left = limit - today;
    const history = Array.isArray(ink.history) ? ink.history.filter(row => row && INK_EVENTS[row.reason] && Number(row.amount)) : null;
    const day = new Date().toDateString(), earnedToday = (history || []).filter(row => row.amount > 0 && new Date(row.created_at).toDateString() === day).reduce((sum, row) => sum + Number(row.amount), 0);
    const freezes = Math.floor(balance / 30);
    const days = k => en ? (k === 1 ? '1 day' : n(k) + ' days') : k === 1 ? 'يوم واحد' : k === 2 ? 'يومين' : k <= 10 ? n(k) + ' أيام' : n(k) + ' يومًا';
    const ago = iso => {
      const s = (Date.parse(iso) - Date.now()) / 1000, a = Math.abs(s);
      if (!Number.isFinite(s)) return '';
      const f = new Intl.RelativeTimeFormat(en ? 'en' : 'ar-u-nu-latn', {numeric:'auto'});
      return a < 3600 ? f.format(Math.round(s / 60), 'minute') : a < 86400 ? f.format(Math.round(s / 3600), 'hour') : f.format(Math.round(s / 86400), 'day');
    };
    const watch = () => {
      if (busy) return; setBusy(true); setNote('');
      ads.watch().then(() => {
        if (live.current) setNote(text(lang,'يصلك الحبر خلال لحظات','Your Ink arrives in a moment'));
        // Google confirms the reward to the server a few seconds after the ad closes.
        [4000,10000].forEach(ms => root.setTimeout(reload, ms));
      }).catch(() => {if (live.current) setNote(text(lang,'لا يوجد إعلان الآن، جرّب بعد قليل','No ad right now. Try again shortly.'));})
        .finally(() => {if (live.current) setBusy(false);});
    };
    const amount = (value, spend) => h('bdi', {dir:'ltr', className:'lf-store-ink-reward' + (spend ? ' is-spend' : '')}, value, inkMark(13));
    const row = (name, title, detail, reward, spend) => h('li', {key:name}, h('span', {className:'lf-store-ink-icon'}, icon(name,18)),
      h('span', null, h('strong', null, title), h('small', null, detail)), reward && amount(reward, spend));
    return h('div', {className:'lf-store-ink'},
      h('section', {className:'lf-ink-wallet', 'aria-label':text(lang,'رصيد الحبر','Ink balance')},
        h('span', {className:'lf-ink-wallet-art'}, inkMark(150)),
        h('div', {className:'lf-ink-wallet-head'}, h('span', null, inkMark(16), text(lang,'رصيد الحبر','Ink balance')),
          earnedToday > 0 && h('span', {className:'lf-ink-wallet-today'}, h('bdi', {dir:'ltr'}, '+' + n(earnedToday)), text(lang,' اليوم',' today'))),
        h('strong', {className:'lf-ink-wallet-balance', role:'text', 'aria-label':n(balance) + text(lang,' حبر',' Ink')}, h(InkCount, {value:balance, lang}), h('span', {'aria-hidden':true}, text(lang,'حبر','Ink'))),
        h('p', null, freezes > 0 ? text(lang,'يكفي لتجميد ' + days(freezes) + ' من سلسلتك','Enough to freeze ' + days(freezes) + ' of your streak')
          : text(lang,'باقي ' + n(30 - balance) + ' حبر لتجمّد يومًا يفوتك', n(30 - balance) + ' more Ink to freeze a missed day'))),
      ink.ads_limit != null && adsReady() && h('section', {'aria-labelledby':'lf-store-ink-quest'},
        h('h2', {id:'lf-store-ink-quest'}, text(lang,'مهمة اليوم','Today’s quest')),
        h('div', {className:'lf-store-ink-card'},
          h('div', {className:'lf-store-ink-card-head'}, h('span', {className:'lf-store-ink-icon'}, icon('Play',18)),
            h('span', null, h('strong', null, text(lang,'شاهد إعلانًا قصيرًا','Watch a short ad')), h('small', null, text(lang,'باختيارك فقط، لا يظهر إلا إذا ضغطت «شاهد»','Your choice: it only plays when you tap Watch'))),
            amount('+5')),
          h('div', {className:'lf-store-ink-progress'}, h('progress', {value:today, max:limit || 1, 'aria-label':text(lang,'إعلانات اليوم','Ads today')}), h('small', null, h('bdi', null, n(today) + ' / ' + n(limit)))),
          left > 0 ? h('button', {type:'button', disabled:busy, onClick:watch}, icon('Play',16), text(lang,'شاهد واكسب 5 حبر','Watch and earn 5 Ink'))
            : h('p', {className:'lf-store-ink-done'}, icon('Check',16), text(lang,'أكملت مهمة اليوم، تتجدد غدًا','Done for today. It resets tomorrow.')),
          note && h('p', {className:'lf-store-ink-note', role:'status'}, note))),
      h('section', {'aria-labelledby':'lf-store-ink-earn'}, h('h2', {id:'lf-store-ink-earn'}, text(lang,'اكسب الحبر','Earn Ink')),
        h('ul', {className:'lf-store-ink-list'},
          row('PenLine', text(lang,'اكتب مراجعة لعمل','Review a work'), ink.reviews_limit != null ? text(lang,'مراجعة واحدة لكل عمل · اليوم ','One per work · today ') + n(Math.min(Number(ink.reviews_today) || 0, Number(ink.reviews_limit))) + ' / ' + n(ink.reviews_limit) : text(lang,'مراجعة واحدة لكل عمل، حتى 3 في اليوم','One per work, up to 3 a day'), '+5'),
          row('Trophy', text(lang,'تحديات الأسبوع','Weekly challenges'), text(lang,'ثلاثة كل أسبوع، في رحلة القراءة بملفك','Three each week, in the reading journey on your profile'), '+50'))),
      h('section', {'aria-labelledby':'lf-store-ink-spend'}, h('h2', {id:'lf-store-ink-spend'}, text(lang,'استخدم حبرك','Spend your Ink')),
        h('ul', {className:'lf-store-ink-list'},
          row('Snowflake', text(lang,'جمّد يومًا فاتك','Freeze a missed day'), text(lang,'لتبقى سلسلة قراءتك','To keep your reading streak'), '30', true),
          root.LorefyDecorationStudio&&row('Sparkles', text(lang,'حزمة من الاستوديو','A Studio collection'), text(lang,'إطار وتأثير ولوحة اسم وثيم، تبقى لك','Frame, effect, nameplate and theme, yours to keep'), inkNumber(lang,root.LorefyDecorationStudio.INK_PRICE), true))),
      history && h('section', {'aria-labelledby':'lf-store-ink-history'}, h('h2', {id:'lf-store-ink-history'}, text(lang,'آخر الحركات','Recent activity')),
        history.length ? h('ul', {className:'lf-store-ink-list lf-ink-history'}, history.slice(0, 8).map((entry, index) => {
          const [glyph, ar, english] = INK_EVENTS[entry.reason], value = Number(entry.amount);
          return h('li', {key:index}, h('span', {className:'lf-store-ink-icon'}, icon(glyph,18)), h('span', null, h('strong', null, text(lang,ar,english)), h('small', null, ago(entry.created_at))),
            amount((value > 0 ? '+' : '−') + n(Math.abs(value)), value < 0));
        })) : h('p', {className:'lf-store-ink-empty'}, text(lang,'هنا تظهر كل حبرة تكسبها أو تستخدمها.','Every bit of Ink you earn or spend shows up here.'))));
  }
  function Catalog({lang, profile, wishlist, onSelect, onWishlist, onlyWishlist=false,view='collections',owned=[],collected=[],prices={},equipped={},catalogState,onCatalogState,onBrowse}) {
    const [local,setLocal]=root.React.useState({collection:'all',query:'',sort:'newest',freeOnly:false});
    const filters=catalogState||local,set=patch=>(onCatalogState||setLocal)({...filters,...patch});
    const currentView=onlyWishlist?'saved':view,offers=offeredBundles().filter(pack=>visibleOffer(pack,owned));
    const shown=filterCatalog({...filters,view:currentView,wishlist,owned,collected,lang}),newest=newestKey(offers);
    const families=[['all','الكل','All'],['studio','الاستوديو','Studio'],['crochet','الكروشيه','Crochet'],['expressive-elves','إلف حيّ','Expressive Elves'],['objects','حكايات متحركة','Objects'],['halloween','الهالوين','Halloween'],['elven','الإلف','Elven'],['atelier','المشغل','Atelier'],['classic','الكلاسيكيات','Classics']].filter(([key])=>key==='all'||offers.some(p=>collectionKey(p)===key));
    const latest=offers.filter(p=>p.renderer==='studio').length?offers.filter(p=>p.renderer==='studio'):offers.filter(p=>p.renderer==='crafted'),newPacks=(latest.length?latest:offers.filter(p=>p.renderer==='elven')).slice(0,6),equippedIds=[...new Set(Object.values(equipped).filter(Boolean))];
    const story=featuredStory(offers,new Date(),newPacks.length?collectionKey(newPacks[0]):null),storyPack=story&&offers.find(p=>collectionKey(p)===story.key);
    const canReset=!!(filters.query||filters.collection!=='all'||filters.freeOnly)&&!(currentView==='saved'&&!offers.some(p=>wishlist.includes(p.id)));
    const isOn=id=>Object.values(equipped).includes(id),title=text(lang,currentView==='saved'?'المحفوظات':currentView==='owned'?'مجموعتي':'كل الحزم',currentView==='saved'?'Saved':currentView==='owned'?'My collection':'All collections');
    return h('div',{className:'lf-shop-catalog'},
      h('div',{className:'lf-store-search'},icon('Search',18),h('input',{type:'search',value:filters.query,'aria-label':text(lang,'ابحث عن حزمة','Search collections'),placeholder:text(lang,'ابحث عن حزمة','Search collections'),onChange:e=>set({query:e.target.value})}),
        filters.query&&h('button',{type:'button',onClick:()=>set({query:''}),'aria-label':text(lang,'مسح البحث','Clear search'),title:text(lang,'مسح البحث','Clear search')},icon('X',16))),
      h('div',{className:'lf-store-families',role:'group','aria-label':text(lang,'مجموعات الزينة','Decoration collections')},families.map(([key,ar,en])=>h('button',{key,type:'button','aria-pressed':filters.collection===key,onClick:()=>set({collection:key})},text(lang,ar,en))),
        // Every pack is free for now; the filter only earns its place once prices return.
        storePurchasesEnabled()&&hasPaidOffers()&&h('button',{type:'button',className:'lf-store-free-filter','aria-pressed':filters.freeOnly,onClick:()=>set({freeOnly:!filters.freeOnly})},text(lang,'المجانية فقط','Free only'))),
      currentView==='owned'&&equippedIds.length>0&&h('section',{className:'lf-store-equipped'},h('h2',null,text(lang,'مظهرك الحالي','Currently equipped')),h('div',null,equippedIds.map(id=>{const p=findBundle(id);return p&&h('button',{key:id,type:'button',onClick:()=>onSelect(id)},h(Avatar,{profile,pack:p,animated:false}),h('span',null,h('strong',null,p.names[lang]),h('small',null,p.collection[lang])),icon('Check',18));}))),
      currentView==='collections'&&!filters.query&&filters.collection==='all'&&storyPack&&h('section',{className:'lf-store-story'+(story.season?' is-season':''),style:packStyle(storyPack)},
        h('button',{type:'button',className:'lf-store-story-art',onClick:()=>onSelect(storyPack.id),'aria-label':text(lang,'معاينة ','Preview ')+storyPack.names[lang]},h(Avatar,{profile,pack:storyPack,animated:false})),
        h('div',{className:'lf-store-story-copy'},
          h('span',null,story.season?text(lang,'الموسم الآن · حتى ','In season · until ')+new Intl.DateTimeFormat(lang,{day:'numeric',month:'long'}).format(story.ends):text(lang,'حكاية الأسبوع','Story of the week')),
          h('h2',null,storyPack.collection[lang]),h('p',null,text(lang,...STORIES[story.key])),
          h('button',{type:'button',onClick:()=>set({collection:story.key})},text(lang,'استكشف المجموعة','Explore collection'),icon(lang==='en'?'ChevronRight':'ChevronLeft',16)))),
      currentView==='collections'&&!filters.query&&filters.collection==='all'&&newPacks.length>0&&h('section',{className:'lf-store-arrivals'},
        h('header',null,h('div',null,h('h2',null,text(lang,'وصل حديثًا','New arrivals')),h('span',null,newPacks[0].collection[lang])),h('button',{type:'button',onClick:()=>set({collection:collectionKey(newPacks[0])})},text(lang,'عرض الكل','See all'),icon(lang==='en'?'ChevronRight':'ChevronLeft',16))),
        h('div',{className:'lf-store-arrival-art'},newPacks.map(p=>h('button',{key:p.id,type:'button',style:packStyle(p),onClick:()=>onSelect(p.id),'aria-label':text(lang,'معاينة ','Preview ')+p.names[lang]},h('span',{className:'lf-store-arrival-tile'},h(Avatar,{profile,pack:p,animated:false})),h('strong',null,p.names[lang]),h('small',null,isOn(p.id)?text(lang,'مستخدمة','Equipped'):priceLabel(p,lang,prices)))))),
      h('header',{className:'lf-store-results'},h('div',null,h('h2',null,title),h('span',{role:'status'},new Intl.NumberFormat(lang).format(shown.length),' ',text(lang,'حزمة','collections'))),
        h('label',{className:'lf-store-sort'},icon('ArrowUpDown',15),h('select',{value:filters.sort,'aria-label':text(lang,'ترتيب الحزم','Sort collections'),onChange:e=>set({sort:e.target.value})},h('option',{value:'newest'},text(lang,'الأحدث','Newest')),h('option',{value:'name'},text(lang,'الاسم','Name'))))),
      h('div',{className:'lf-shop-products'},shown.map(pack=>{const tag=badge(pack,newest);return h('article',{className:'lf-shop-product',key:pack.id,style:packStyle(pack),'data-store-pack':pack.id},
        h('button',{className:'lf-store-product-open',type:'button','data-store-open':pack.id,'aria-label':text(lang,'معاينة ','Preview ')+pack.names[lang],onClick:()=>onSelect(pack.id)},
          h('span',{className:'lf-shop-product-preview'},h(Avatar,{profile,pack,animated:false}),tag&&h('span',{className:'lf-store-product-badge'},text(lang,...tag))),
          h('span',{className:'lf-shop-product-copy'},h('strong',null,pack.names[lang]),h('span',{className:'lf-store-product-family'},pack.collection[lang]),
            h('span',{className:'lf-store-product-meta'+(isOn(pack.id)?' is-equipped':'')},isOn(pack.id)?[icon('Check',14),text(lang,'مستخدمة','Equipped')]:priceLabel(pack,lang,prices)))),
        h('button',{type:'button',className:'lf-shop-wishlist','aria-pressed':wishlist.includes(pack.id),'aria-label':text(lang,'حفظ في المفضلة: ','Wishlist: ')+pack.names[lang],title:text(lang,'المحفوظات','Saved'),onClick:()=>onWishlist(pack.id)},icon('Bookmark',16)));})),
      !shown.length&&h('div',{className:'lf-shop-empty',role:'status'},h('span',{className:'lf-store-empty-icon'},icon(currentView==='saved'?'Bookmark':currentView==='owned'?'Package':'Search',26)),h('h3',null,text(lang,currentView==='saved'?'لا توجد محفوظات هنا':currentView==='owned'?'لم تجمع أي حزمة بعد':'لا توجد نتائج',currentView==='saved'?'No saved collections here':currentView==='owned'?'Nothing collected yet':'No results')),
        h('p',null,text(lang,currentView==='saved'?'احفظ الحزم التي تعجبك لتجدها هنا.':currentView==='owned'?'ما تطبّقه أو تشتريه يظهر هنا.':'جرّب كلمة أخرى أو مجموعة مختلفة.',currentView==='saved'?'Save collections you like to find them here.':currentView==='owned'?'What you apply or buy appears here.':'Try another word or collection.')),
        h('button',{type:'button',onClick:()=>canReset?set({collection:'all',query:'',freeOnly:false}):onBrowse?.()},text(lang,canReset?'إعادة ضبط الفلاتر':'استكشاف الحزم',canReset?'Reset filters':'Explore collections'))));
  }
  function priceLabel(pack,lang,prices={}){
    if(pack.free)return text(lang,'مجانية','Free');
    if(pack.inkPrice)return inkNumber(lang,pack.inkPrice)+text(lang,' حبر',' Ink');
    if(!storePurchasesEnabled())return text(lang,'تملكها','Owned');
    return prices[pack.productId]||text(lang,'مدفوعة','Paid');
  }
  function Entry({language}) {
    if (!isAvailable(root.LorefyBackend)) return null;
    return h('button', {className:'lf-interface-entry lf-shop-settings-entry', type:'button', onClick:open, 'aria-haspopup':'dialog'},
      icon('ShoppingBasket',20), h('span',null,h('strong',null,text(language,'زينة البروفايل','Profile decorations')),h('small',null,text(language,'حزم مجانية وحصرية','Free & exclusive collections'))),
      icon(language === 'en' ? 'ChevronRight' : 'ChevronLeft',18));
  }
  function Shop() {
    const R = root.React;
    const [request, setRequest] = R.useState(null);
    const [,refreshCatalog] = R.useState(0);
    const [selection, setSelection] = R.useState(null);
    const [part, setPart] = R.useState('all');
    const [tab, setTab] = R.useState('collections');
    const [wishlist, setWishlist] = R.useState([]);
    const [replay, setReplay] = R.useState(0);
    const [error, setError] = R.useState('');
    const [saving,setSaving] = R.useState(false);
    const [status,setStatus] = R.useState('');
    const [equipped,setEquipped] = R.useState(normalizeDecoration(null));
    const [owned,setOwned]=R.useState([]),[storePrices,setStorePrices]=R.useState({});
    const [catalogState,setCatalogState]=R.useState({collection:'all',query:'',sort:'newest',freeOnly:false});
    const [collected, setCollected] = R.useState([]);
    const [ink, setInk] = R.useState(null);
    const [inkOwned, setInkOwned] = R.useState([]), [confirmInk, setConfirmInk] = R.useState(false);
    const lastProduct=R.useRef(null);
    const browseScroll=R.useRef(0);
    const host = R.useRef(null), closeButton = R.useRef(null), previous = R.useRef(null), body = R.useRef(null);
    const lang = root.document.documentElement.lang === 'en' ? 'en' : 'ar';
    R.useEffect(() => {
      let active = true;
      const show = event => {
        if (!isAvailable(root.LorefyBackend) || event.detail.owner !== ownerId()) return;
        previous.current = root.document.activeElement;
        setRequest(event.detail); setSelection(event.detail.select || null); setPart('all'); setReplay(value => value + 1); setTab('collections'); setError('');
        setCatalogState({collection:'all',query:'',sort:'newest',freeOnly:false});lastProduct.current=null;browseScroll.current=0;
        setWishlist(readWishlist(root.localStorage, event.detail.owner));
        setCollected(readCollected(root.localStorage, event.detail.owner));
        setEquipped(readDecoration(root.localStorage,event.detail.owner));setSaving(false);setStatus('');
        setOwned([]);setStorePrices({});setInkOwned([]);setConfirmInk(false);
        inkDecorations().then(rows=>{if(active&&ownerId()===event.detail.owner)setInkOwned(rows);}).catch(()=>{});
        if(hasPaidOffers() && root.LorefyDecorationBilling && root.LorefyBackend.mode==='live'){
          root.LorefyDecorationBilling.owned(event.detail.owner).then(rows=>{if(active&&ownerId()===event.detail.owner)setOwned(rows);}).catch(()=>{});
          if(storePurchasesEnabled())root.LorefyDecorationBilling.availability(event.detail.owner).then(rows=>{if(active&&ownerId()===event.detail.owner)setStorePrices(Object.fromEntries(rows.map(r=>[r.id,r.displayPrice])));}).catch(()=>{});
        }
      };
      root.addEventListener('lorefy:profile-shop-open', show);
      const catalogChanged = () => refreshCatalog(n => n + 1);
      root.addEventListener('lorefy:profile-shop-catalog-ready', catalogChanged);
      if (root.LorefyBackend && root.LorefyBackend.onAuth) root.LorefyBackend.onAuth(() => {
        if (active) setRequest(current => current && (current.owner !== ownerId() || !isAvailable(root.LorefyBackend)) ? null : current);
      });
      controllerReady = true;
      if (pendingRequest) {const detail = pendingRequest; pendingRequest = null; show({detail});}
      return () => {active = false; controllerReady = false; root.removeEventListener('lorefy:profile-shop-open', show); root.removeEventListener('lorefy:profile-shop-catalog-ready', catalogChanged);};
    }, []);
    R.useEffect(() => {
      if (!request || !host.current) return;
      const overlay = host.current.parentElement;
      const background = Array.from(overlay.parentElement.children).filter(node => node !== overlay).map(node => {
        const saved = {node, inert:node.inert}; node.inert = true; return saved;
      });
      closeButton.current.focus();
      function keyboard(event) {
        if (event.key === 'Escape') { event.preventDefault(); setRequest(null); }
        if (event.key !== 'Tab') return;
        const controls = Array.from(host.current.querySelectorAll('button,a,input,select,[tabindex="0"]')).filter(node => !node.disabled && node.getClientRects().length);
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && root.document.activeElement === first) {event.preventDefault(); last.focus();}
        else if (!event.shiftKey && root.document.activeElement === last) {event.preventDefault(); first.focus();}
      }
      root.document.addEventListener('keydown', keyboard);
      return () => {
        root.document.removeEventListener('keydown', keyboard);
        background.forEach(saved => {saved.node.inert = saved.inert;});
        const previous = previousFocus(); if (previous && previous.isConnected) previous.focus();
      };
      function previousFocus() { return previous.current; }
    }, [request]);
    R.useEffect(() => {
      if (body.current) body.current.scrollTop = selection?0:browseScroll.current||0;
    }, [request, selection, tab]);
    R.useEffect(()=>{
      if(!request)return;
      if(selection)closeButton.current?.focus();
      else if(lastProduct.current)host.current?.querySelector('[data-store-open="'+lastProduct.current+'"]')?.focus({preventScroll:true});
    },[selection]);
    R.useEffect(() => {
      if (!request || !hasPaidOffers() || !root.LorefyDecorationBilling || !root.LorefyDecorationBilling.watch || root.LorefyBackend.mode!=='live') return;
      return root.LorefyDecorationBilling.watch(request.owner, rows => {if(ownerId()===request.owner)setOwned(rows);});
    }, [request]);
    // One Ink state for the header balance and the Ink tab; a refresh that fails keeps the last good numbers.
    const loadInk = () => {
      if (!inkTabAvailable()) return Promise.resolve();
      const owner = ownerId(), backend = root.LorefyBackend;
      return Promise.all([backend.getInk(), typeof backend.getInkHistory === 'function' ? backend.getInkHistory(20).catch(() => null) : null]).then(([state, history]) => {
        if (ownerId() === owner && state && typeof state === 'object') setInk({...state, history:Array.isArray(history) ? history : null});
      }).catch(() => setInk(current => current && !current.failed ? current : {failed:true}));
    };
    R.useEffect(() => {setInk(null); if (request) loadInk();}, [request]);
    if (!request) return null;
    const inkOn = inkTabAvailable(), balance = ink && !ink.failed ? Math.max(0, Number(ink.balance) || 0) : null;
    const selectedPack = findBundle(selection);
    const pack = selectedPack && visibleOffer(selectedPack,owned) ? selectedPack : null;
    const selected = id => {browseScroll.current=body.current?.scrollTop||0;lastProduct.current=id;setSelection(id); setPart('all');setConfirmInk(false); setReplay(value => value + 1); setError('');setStatus('');};
    const purchased=pack && (pack.free || owned.includes(pack.productId) || !!pack.inkPrice && (root.LorefyBackend.mode==='demo' || inkOwned.includes(pack.id)));
    const inkShort=pack&&pack.inkPrice&&balance!=null?Math.max(0,pack.inkPrice-balance):0;
    // Ink spends need a second tap: the first shows the price on the button, the second confirms.
    async function buyWithInk(){
      if(saving)return;
      if(!inkTabAvailable())return setError(text(lang,'سجّل الدخول لتشتري بالحبر.','Sign in to buy with Ink.'));
      if(inkShort>0)return setError(text(lang,'تحتاج '+inkNumber(lang,inkShort)+' حبر إضافي. اكسبه من القراءة والتحديات.','You need '+inkNumber(lang,inkShort)+' more Ink. Earn it by reading and challenges.'));
      if(!confirmInk){setConfirmInk(true);setError('');setStatus('');return;}
      setSaving(true);setError('');setStatus('');
      try{
        await root.LorefyBackend.spendInk('decoration',pack.id);
        const rows=await inkDecorations();if(ownerId()!==request.owner){setRequest(null);return;}
        setInkOwned(rows);loadInk();setStatus(text(lang,'صارت الحزمة لك. طبّقها على بروفايلك.','The collection is yours. Apply it to your profile.'));
      }catch(e){const short=/not enough ink/i.test(String(e&&e.message));setError(text(lang,short?'رصيدك من الحبر لا يكفي.':'تعذّر إتمام الشراء، حاول مجددًا.',short?'Not enough Ink.':'Could not complete the purchase. Try again.'));}
      finally{setSaving(false);setConfirmInk(false);}
    }
    async function purchase(restore=false){
      if(!restore&&pack&&pack.inkPrice)return buyWithInk();
      if(!storePurchasesEnabled())return;
      if(saving)return;setSaving(true);setError('');setStatus('');
      try{
        if(!root.LorefyDecorationBilling || root.LorefyBackend.mode!=='live')throw Object.assign(new Error('demo'),{code:'LOREFY_PURCHASE_IOS_REQUIRED'});
        const rows=await (restore?root.LorefyDecorationBilling.restore(request.owner):root.LorefyDecorationBilling.buy(pack,request.owner));
        if(ownerId()!==request.owner){setRequest(null);return;}setOwned(rows);
        setStatus(text(lang,restore?'تم التحقق من مشترياتك':'تم الشراء. يمكنك الآن تطبيق الإطارين.',restore?'Purchases checked':'Purchased. You can now apply both frames.'));
      }catch(e){
        const messages={LOREFY_PURCHASE_CANCELLED:['أُلغيت عملية الشراء','Purchase cancelled'],LOREFY_PURCHASE_PENDING:['الشراء ينتظر الموافقة. تظهر الحزمة بعد اكتمال التحقق.','Purchase awaiting approval. Restore after approval.'],LOREFY_PURCHASE_IOS_REQUIRED:['الشراء متاح داخل تطبيق iOS؛ يمكنك معاينة الحزمة هنا.','Purchase in the iOS app. Preview this collection here.'],LOREFY_PURCHASE_SETUP_REQUIRED:['الشراء غير متاح بعد. حاول لاحقًا.','Purchases are not available yet. Please try later.'],LOREFY_PURCHASE_PRODUCT_UNAVAILABLE:['هذه الحزمة غير متاحة للشراء حاليًا.','This collection is not available for purchase yet.']};
        const m=messages[e.code]||['تعذر تأكيد الشراء. جرّب استعادة المشتريات أو حاول لاحقًا.','Could not verify purchase. Try restoring purchases or try later.'];setError(text(lang,...m));
      }finally{setSaving(false);}
    }
    async function apply(id, component) {
      if (saving) return;
      setSaving(true);setError('');setStatus('');
      try {
        const result = await applyDecoration(id,component,request.owner);
        if (!result.current) {setRequest(null);return;}
        setEquipped(result.decoration);
        if (id) {const next=[...new Set([...readCollected(root.localStorage,request.owner),id])];if(writeCollected(root.localStorage,request.owner,next))setCollected(next);}
        setStatus(result.synced ? text(lang,id ? 'تم تطبيق الزينة' : 'تمت إزالة الزينة',id ? 'Decorations applied' : 'Decorations removed') :
          text(lang,'حُفظت على هذا الجهاز؛ لم تكتمل المزامنة بعد.','Saved on this device; cloud sync is pending.'));
      } catch (_) {setError(text(lang,'تعذر حفظ الزينة. تأكد من حسابك وحاول مجددًا.','Could not save decorations. Check your account and try again.'));}
      finally {setSaving(false);}
    }
    const isEquipped = pack && (part === 'all' ? pack.parts.every(key => equipped[key] === pack.id) : equipped[part] === pack.id);
    function toggleWishlist(id) {
      const next = wishlist.includes(id) ? wishlist.filter(value => value !== id) : wishlist.concat(id);
      if (!writeWishlist(root.localStorage, request.owner, next)) return setError(text(lang,'تعذر حفظ المفضلة.','Could not save the wishlist.'));
      setWishlist(next); setError('');
    }
    const detailTag = pack && badge(pack,newestKey(offeredBundles()));
    const applyLabel = pack && (saving ? text(lang,'جارٍ التأكيد','Confirming') : !purchased ? (confirmInk ? text(lang,'تأكيد الشراء · ','Confirm · ') : text(lang,'شراء · ','Buy · '))+priceLabel(pack,lang,storePrices) : isEquipped ? text(lang,'مطبّقة','Applied') : text(lang,part === 'all' ? 'تطبيق الحزمة' : 'تطبيق هذا الجزء',part === 'all' ? 'Apply collection' : 'Apply this part'));
    const content = h('div', {className:'lf-shop-overlay', 'data-no-translate':'1', dir:lang === 'en' ? 'ltr' : 'rtl'},
      h('section', {className:'lf-shop-dialog lf-store-v2', role:'dialog', 'aria-modal':true, 'aria-labelledby':'lf-shop-title', ref:host,'data-store-screen':pack?'detail':'catalog'},
        h('header', {className:'lf-shop-header'},
          h('button', {type:'button', className:'lf-shop-icon-button', ref:closeButton, onClick:() => pack ? setSelection(null) : setRequest(null),
            'aria-label':text(lang,pack ? 'رجوع إلى الحزم' : 'إغلاق المتجر',pack ? 'Back to collections' : 'Close shop'), title:text(lang,pack?'رجوع':'إغلاق',pack?'Back':'Close')}, icon(pack?(lang === 'en' ? 'ChevronLeft' : 'ChevronRight'):'X',20)),
          h('h1', {id:'lf-shop-title'},pack?pack.collection[lang]:text(lang,'متجر الزينة','Decoration Store')),
          !pack && inkOn ? h('button', {type:'button', className:'lf-store-balance', onClick:() => {browseScroll.current=0;setTab('ink');},
            'aria-label':balance == null ? text(lang,'رصيد الحبر','Ink balance') : text(lang,'رصيدك ','Your balance: ')+inkNumber(lang,balance)+text(lang,' حبر',' Ink')},
            inkMark(18), h('bdi', null, balance == null ? '—' : inkNumber(lang,balance))) :
          h('button', {type:'button', className:'lf-shop-icon-button', onClick:() => pack?toggleWishlist(pack.id):setTab('saved'), 'aria-pressed':pack?wishlist.includes(pack.id):undefined,
            'aria-label':pack?text(lang,'حفظ في المفضلة: ','Wishlist: ')+pack.names[lang]:text(lang,'المحفوظات','Saved collections'), title:text(lang,pack?'حفظ':'المحفوظات',pack?'Save':'Saved collections')}, icon('Bookmark',19))),
        h('div', {className:'lf-shop-body', ref:body}, pack ? h(R.Fragment,null,
          h('div',{className:'lf-shop-preview-stage',style:packStyle(pack)},
            h(ProfilePreview, {key:pack.id+':'+replay,pack, profile:request.profile, part, replay,onRetry:()=>setReplay(value=>value+1)})),
          h('div', {className:'lf-shop-detail'},
            h('div', {className:'lf-shop-detail-title'}, h('h2',null,pack.names[lang]),
              detailTag&&h('span',{className:'lf-store-product-badge'},text(lang,...detailTag))),
            h('div', {className:'lf-shop-parts',role:'group','aria-label':text(lang,'أجزاء الحزمة','Bundle components')},
              [['all','الحزمة','Bundle'],['frame','إطار الصورة','Avatar frame'],['page','إطار الصفحة','Profile frame'],['effect','التأثير','Effect'],['nameplate','لوحة الاسم','Nameplate'],['theme','الثيم','Theme']].filter(([value])=>value==='all'||pack.parts.includes(value)).map(([value,ar,en]) =>
                h('button',{key:value,type:'button','aria-pressed':part === value,onClick:() => {setPart(value); setReplay(count => count + 1);setStatus('');setError('');setConfirmInk(false);}},h('span',null,text(lang,ar,en))))),
            h('ul', {className:'lf-shop-includes'},
              h('li',null,icon('CircleUserRound',17),text(lang,'إطار متحرك لصورتك الشخصية','Animated avatar frame')),
              pack.parts.includes('page')&&h('li',null,icon('PanelTop',17),text(lang,'إطار يحيط بصفحة بروفايلك','A frame around your profile page')),
              pack.parts.includes('effect')&&pack.renderer==='studio'&&h('li',null,icon('Sparkles',17),text(lang,'تأثير يملأ البروفايل عند فتحه','An effect that fills your profile as it opens')),
              pack.parts.includes('nameplate')&&h('li',null,icon('Type',17),text(lang,'لوحة متحركة خلف اسمك','An animated plate behind your name')),
              pack.parts.includes('theme')&&h('li',null,icon('Palette',17),text(lang,'ثيم يلوّن صفحتك بألوان الحزمة','A theme that tints your page in its colours')),
              h('li',null,icon('Eye',17),text(lang,'يراه زوار بروفايلك','Visible to profile visitors'))),
            pack.parts.includes('effect')&&h('button',{className:'lf-shop-replay',type:'button',onClick:() => setReplay(value => value + 1)},icon('RotateCcw',16),text(lang,'إعادة المعاينة','Replay preview')))) :
          h(R.Fragment,null,
            h('div', {className:'lf-shop-tabs',role:'group','aria-label':text(lang,'عرض المتجر','Shop view')},
              [['collections','المتجر','Store'],['owned','مجموعتي','My collection'],['saved','المحفوظات','Saved'],...(inkTabAvailable()?[['ink','الحبر','Ink']]:[])].map(([value,ar,en]) => h('button',{key:value,type:'button','aria-pressed':tab === value,onClick:() => {browseScroll.current=0;setTab(value);}},value==='ink'&&inkMark(15),text(lang,ar,en),value === 'saved' && wishlist.length>0 && h('span',null,wishlist.length)))),
            tab==='ink'&&inkTabAvailable()?h(InkPage,{lang,ink,reload:loadInk}):h(Catalog, {lang, profile:request.profile, wishlist, onSelect:selected, onWishlist:toggleWishlist,view:tab==='ink'?'collections':tab,owned:[...owned,...inkOwned],collected:[...new Set([...collected,...Object.values(equipped).filter(Boolean)])],prices:storePrices,equipped,catalogState,onCatalogState:setCatalogState,onBrowse:()=>{browseScroll.current=0;setCatalogState({collection:'all',query:'',sort:'newest',freeOnly:false});setTab('collections');}})),
          !pack && tab!=='ink' && storePurchasesEnabled() && hasPaidOffers() && h('button',{type:'button',className:'lf-shop-replay lf-store-restore',disabled:saving,onClick:()=>purchase(true)},icon('RotateCcw',16),text(lang,'استعادة المشتريات','Restore purchases')),
          error && h('p',{className:'lf-shop-error',role:'alert'},error),status && h('p',{className:'lf-shop-status',role:'status'},status)),
        pack && h('footer', {className:'lf-shop-footer'},
          h('div',{className:'lf-shop-order-summary'},
            h('div',null,h('strong',null,priceLabel(pack,lang,storePrices)),
              h('small',null,text(lang,part==='all'?'الحزمة الكاملة':'القطعة المختارة',part==='all'?'Complete collection':'Selected part'),' · ',pack.free?text(lang,'مجانية حاليًا','Free for now'):pack.inkPrice?text(lang,'بالحبر · مرة واحدة','With Ink · once'):storePurchasesEnabled()?text(lang,'شراء مرة واحدة','One-time purchase'):text(lang,'من مجموعتك','In your collection'))),
            h('button',{type:'button',className:'lf-shop-apply',disabled:saving || (purchased&&isEquipped),onClick:() => purchased?apply(pack.id,part):purchase()},
              icon(isEquipped&&purchased ? 'Check' : purchased?'Sparkles':'ShoppingBag',17),applyLabel)),
          Object.values(equipped).some(Boolean) && h('button',{type:'button',className:'lf-shop-remove',disabled:saving,onClick:() => apply(null,'all')},text(lang,'إزالة الزينة من بروفايلي','Remove decorations from my profile')))));
    return root.ReactDOM.createPortal(content, root.document.querySelector('.lf-app'));
  }
  function start() {
    const boot = async () => {
      offerIds=Object.freeze([]);
      // Opening the page must not depend on either catalog request settling.
      const host = root.document.createElement('div'); host.className = 'lf-shop-controller'; root.document.body.appendChild(host);
      root.ReactDOM.createRoot(host).render(h(Shop));
      if((isLocalLab() || betaCollectionsEnabled()) && root.fetch) {
        try {
          const beta=betaCollectionsEnabled();
          const response=await root.fetch(beta ? 'launch/decorations/pfpvibes/collections.json' : 'qa/frame-lab/collections.json');
          if(response.ok)(beta ? installBetaCollections : installLocalCollections)(await response.json());
        } catch (_) { /* Original collections remain available if the manifest is missing. */ }
      }
      if(root.fetch){try{const r=await root.fetch('launch/decorations/originals/catalog.json');if(r.ok)installShopCatalog(await r.json());}catch(_) { /* Purchase catalog fails closed; existing appearance remains. */ }}
      if(isLocalLab()&&root.fetch){try{const r=await root.fetch('qa/motion-atelier/collections.json');if(r.ok)installAtelierCollections(await r.json());}catch(_) { /* Local artwork never changes the live catalog. */ }}
      if(isLocalLab()&&root.fetch){try{const r=await root.fetch('qa/elf-motion/collections.json');if(r.ok)installElvenCollections(await r.json());}catch(_) { /* Elf artwork is confined to the local demo. */ }}
      if(root.fetch){try{const r=await root.fetch('launch/decorations/refined/manifest.json');if(r.ok)installRestoration(await r.json());}catch(_){ /* Original rendering remains available if calibration cannot load. */ }}
      if(root.fetch){try{const r=await root.fetch('launch/decorations/halloween/collections.json');if(r.ok)installHalloweenCollections(await r.json());}catch(_){ /* Existing collections remain available offline. */ }}
      if(root.fetch){try{const r=await root.fetch('launch/decorations/crafted/collections.json');if(r.ok)installCraftedCollections(await r.json());}catch(_){ /* Keep the existing catalog if the new manifest is unavailable. */ }}
      installStudioCollections(root.LorefyDecorationStudio);
      root.dispatchEvent(new root.CustomEvent('lorefy:profile-shop-catalog-ready'));
      let scheduled = false;
      function styleNode(node,pack) {Object.entries(packStyle(pack)).forEach(([key,value]) => node.style.setProperty(key,value));}
      function decorate(page,value) {
        const choice = normalizeDecoration(value), signature = JSON.stringify(choice);
        const avatar = page.querySelector('.lf-profile-avatar,.lf-reader-avatar');
        if (avatar) {
          const pack = findBundle(choice.frame);
          page.classList.toggle('has-atelier-avatar',articulated(pack));
          let ring = avatar.querySelector('.lf-decoration-avatar-frame');
          if (pack) {
            if (!ring) {ring = root.document.createElement('span');ring.className = 'lf-decoration-avatar-frame lf-shop-frame-art';ring.setAttribute('aria-hidden','true');avatar.appendChild(ring);}
            styleNode(ring,pack);avatar.classList.add('has-decoration');
            const geometry=frameGeometry(pack.id);
            avatar.classList.toggle('has-elven-portrait',pack.renderer==='elven');
            avatar.classList.toggle('has-refined-portrait',pack.motionRenderer==='restored');
            avatar.classList.add('has-calibrated-portrait');
            avatar.style.setProperty('--elven-portrait-clip',packStyle(pack)['--shop-portrait-clip']);
            avatar.style.setProperty('--profile-decoration-avatar-size',avatarSize(pack.id,page.clientWidth)+'px');
            const overhang=ring.offsetWidth*(pack.portraitClip?Math.max(geometry.cx,1-geometry.cx):1-geometry.cx)-avatar.clientWidth/2;
            avatar.style.setProperty('--profile-avatar-frame-inset',Math.max(40,Math.ceil(overhang+(pack.portraitClip?24:14)))+'px');
            if(articulated(pack)){
              avatar.style.setProperty('--atelier-avatar-bottom-gap',Math.max(12,Math.ceil(ring.getBoundingClientRect().bottom-avatar.getBoundingClientRect().bottom+18))+'px');
              const header=page.querySelector('.lf-profile-banner,.lf-reader-banner');
              if(header)page.style.setProperty('--atelier-owner-identity-inset',Math.max(18,Math.ceil(ring.getBoundingClientRect().bottom-header.getBoundingClientRect().bottom+18))+'px');
              const identity=page.querySelector('.lf-profile-identity,.lf-reader-identity');
              if(identity){
                page.style.setProperty('--atelier-identity-space',Math.ceil(ring.getBoundingClientRect().width+14)+'px');
                page.style.setProperty('--atelier-stacked-identity',Math.max(12,Math.ceil(ring.getBoundingClientRect().bottom-identity.getBoundingClientRect().top+16))+'px');
              }
            }else{avatar.style.removeProperty('--atelier-avatar-bottom-gap');page.style.removeProperty('--atelier-owner-identity-inset');}
            const connections=page.querySelector('.lf-profile-connections,.lf-reader-social-summary,.lf-reader-counts');
            if(connections)connections.style.setProperty('--profile-frame-connections-space',connectionInset(ring.getBoundingClientRect().bottom,connections.getBoundingClientRect().top)+'px');
            const bio=page.querySelector('.lf-profile-bio,.lf-reader-bio');
            if(bio&&articulated(pack)&&page.dataset.profileLayout==='reader'){
              const baseline=bio.getBoundingClientRect().top-parseFloat(root.getComputedStyle(bio).marginTop||0);
              page.style.setProperty('--atelier-reader-bio-gap',Math.max(12,Math.ceil(ring.getBoundingClientRect().bottom-baseline+12))+'px');
            }else page.style.removeProperty('--atelier-reader-bio-gap');
            if(bio && page.dataset.profileLayout==='immersive'){
              const baseline=bio.getBoundingClientRect().top-parseFloat(root.getComputedStyle(bio).marginTop||0);
              page.style.setProperty('--profile-frame-bio-gap',Math.max(24,Math.ceil(ring.getBoundingClientRect().bottom-baseline+8))+'px');
            } else page.style.removeProperty('--profile-frame-bio-gap');
            if(root.LorefyFrameMotion)root.LorefyFrameMotion.mount(ring,{...avatarMotion(pack),...motionOriginal(pack)},'avatar');
          } else {if (ring) ring.remove();avatar.classList.remove('has-decoration','has-elven-portrait','has-refined-portrait','has-calibrated-portrait');avatar.style.removeProperty('--elven-portrait-clip');avatar.style.removeProperty('--profile-avatar-frame-inset');avatar.style.removeProperty('--profile-decoration-avatar-size');page.style.removeProperty('--profile-frame-bio-gap');page.querySelector('.lf-profile-connections,.lf-reader-social-summary,.lf-reader-counts')?.style.removeProperty('--profile-frame-connections-space');}
        }
        let pin = page.querySelector(':scope > .lf-decoration-page-pin');
        const pagePack = findBundle(choice.page);
        page.classList.toggle('has-elven-page',!!pagePack&&pagePack.renderer==='elven');
        page.classList.toggle('has-halloween-page',!!pagePack&&pagePack.renderer==='halloween');
        page.classList.toggle('has-refined-page',!!pagePack&&pagePack.motionRenderer==='restored');
        page.classList.toggle('has-page-decoration',!!pagePack);
        page.classList.toggle('has-original-page-decoration',!!(pagePack&&(pagePack.renderer||pagePack.motionRenderer)));
        if (pagePack) {
          if (!pin) {
            pin = root.document.createElement('div');pin.className = 'lf-decoration-page-pin';pin.setAttribute('aria-hidden','true');
            const border = root.document.createElement('div');border.className = 'lf-decoration-page-border';pin.appendChild(border);page.prepend(pin);
          }
          styleNode(pin.firstElementChild,pagePack);
          pin.firstElementChild.style.setProperty('--decoration-height',page.clientHeight + 'px');
          if(['halloween','crafted','studio'].includes(pagePack.renderer)||pagePack.overlay||pagePack.motionRenderer)pin.firstElementChild.setAttribute('data-motion-page','true');else pin.firstElementChild.removeAttribute('data-motion-page');
          if(root.LorefyFrameMotion)root.LorefyFrameMotion.mount(pin.firstElementChild,{...pagePack.motion,...motionOriginal(pagePack)},'page');
        } else if (pin) pin.remove();
        const effectPack = findBundle(choice.effect), studioEffect = effectPack && effectPack.renderer === 'studio' ? effectPack : null;
        let pageEffect = page.querySelector(':scope > .lf-studio-page-effect');
        if (studioEffect) {
          if (pageEffect && pageEffect.getAttribute('data-effect') !== studioEffect.id) {pageEffect.remove();pageEffect = null;}
          if (!pageEffect) {pageEffect = root.document.createElement('div');pageEffect.className = 'lf-studio-page-effect';pageEffect.setAttribute('aria-hidden','true');pageEffect.setAttribute('data-effect',studioEffect.id);page.appendChild(pageEffect);}
          if (root.LorefyFrameMotion) root.LorefyFrameMotion.mount(pageEffect,{...studioEffect.motion,...motionOriginal(studioEffect)},'effect');
        } else if (pageEffect) pageEffect.remove();
        const heading = page.querySelector('.lf-profile-name,.lf-reader-identity > h1');
        if (heading) {const platePack = findBundle(choice.nameplate);nameplate(heading,platePack && platePack.renderer === 'studio' ? platePack : null);}
        const themePack = findBundle(choice.theme);
        if (themePack && themePack.renderer === 'studio') {if (page.getAttribute('data-studio-theme') !== themePack.artId) page.setAttribute('data-studio-theme',themePack.artId);}
        else page.removeAttribute('data-studio-theme');
        const banner = page.querySelector('.lf-profile-banner,.lf-reader-banner');
        if (banner) {
          const old = banner.querySelector('.lf-decoration-effect');
          if (!choice.effect || studioEffect) {if (old) old.remove();}
          else if (!old || old.getAttribute('data-effect') !== choice.effect) {
            if (old) old.remove();
            const effect = root.document.createElement('span');
            effect.className = 'lf-decoration-effect lf-shop-effect';effect.setAttribute('aria-hidden','true');effect.setAttribute('data-effect',choice.effect);styleNode(effect,effectPack);
            for (let i = 0;i < 6;i++) {
              const particle = root.document.createElement('span'),glyph = root.document.createElement('i');particle.style.setProperty('--i',i);
              glyph.setAttribute('data-lucide',i % 2 ? ({observatory:'moon',blossom:'flower-2',manuscript:'feather'}[choice.effect] || 'sparkles') : 'sparkles');particle.appendChild(glyph);effect.appendChild(particle);
            }
            banner.appendChild(effect);if (root.lucide) root.lucide.createIcons({nodes:[effect]});
          }
        }
        if (page.getAttribute('data-decoration-rendered') !== signature) page.setAttribute('data-decoration-rendered',signature);
      }
      // A visitor who likes another reader's look opens that exact pack in the store.
      function tryOn(page,value) {
        const banner = page.querySelector('.lf-reader-banner');
        if (!banner) return;
        const choice = normalizeDecoration(value), id = [choice.frame,choice.page,choice.effect,choice.nameplate,choice.theme].find(x => x && offeredBundles().some(p => p.id === x));
        let button = banner.querySelector(':scope > .lf-store-try');
        if (!id || !isAvailable(root.LorefyBackend) || !ownerId()) {if (button) button.remove();return;}
        if (!button) {
          button = root.document.createElement('button');button.type = 'button';button.className = 'lf-store-try';button.setAttribute('aria-haspopup','dialog');
          button.addEventListener('click',() => open({select:button.getAttribute('data-pack')}));
          const glyph = root.document.createElement('i');glyph.setAttribute('data-lucide','sparkles');glyph.setAttribute('aria-hidden','true');
          button.append(glyph,root.document.createElement('span'));banner.appendChild(button);
          if (root.lucide) root.lucide.createIcons({nodes:[button]});
        }
        button.setAttribute('data-pack',id);
        const label = text(root.document.documentElement.lang,'جرّب هذه الزينة','Try this look');
        if (button.lastElementChild.textContent !== label) button.lastElementChild.textContent = label;
      }
      function mount() {
        if(root.LorefyFrameMotion)root.LorefyFrameMotion.sweep();
        root.document.querySelectorAll('.lf-public-profile-page').forEach(page => {
          let choice;try {choice = JSON.parse(page.getAttribute('data-profile-decoration') || '{}');} catch (_) {}
          decorate(page,choice);
          tryOn(page,choice);
        });
        const page = root.document.querySelector('.lf-profile-page:not(.lf-public-profile-page)');
        if (!page) return;
        decorate(page,readDecoration(root.localStorage,ownerId()));
        if (!isAvailable(root.LorefyBackend)) return;
        profileSnapshot();
        const settings = page.querySelector('button[aria-label="الإعدادات"],button[aria-label="Settings"]');
        if (!settings) return;
        let button = settings.parentElement.querySelector('.lf-shop-shortcut');
        if (!button) {
          button = root.document.createElement('button'); button.type = 'button'; button.className = 'lf-shop-shortcut';
          button.setAttribute('aria-haspopup','dialog'); button.addEventListener('click',open);
          const glyph = root.document.createElement('i'); glyph.setAttribute('data-lucide','shopping-basket'); glyph.setAttribute('aria-hidden','true'); button.appendChild(glyph);
          settings.parentElement.appendChild(button);
          if (root.lucide) root.lucide.createIcons({nodes:[button]});
        }
        const label = text(root.document.documentElement.lang,'المتجر','Store');
        if (button.getAttribute('aria-label') !== label) {button.setAttribute('aria-label',label); button.title = label;}
      }
      const observer = new root.MutationObserver(() => {
        if (scheduled) return; scheduled = true;
        root.requestAnimationFrame(() => {scheduled = false; mount();});
      });
      observer.observe(root.document.getElementById('root') || root.document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-profile-decoration']});
      root.addEventListener('lorefy:decoration-change',mount);root.addEventListener('storage',mount);root.addEventListener('resize',mount);
      if (root.LorefyBackend && root.LorefyBackend.onAuth) root.LorefyBackend.onAuth(mount);
      mount();
    };
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded',boot,{once:true}); else boot();
  }
  return Object.freeze({get bundles(){return bundles;},get offered(){return offeredBundles();},collectionKey,filterCatalog,featuredStory,avatarFrame,installShopCatalog,installRestoration,installCraftedCollections,installStudioCollections,nameplate,installHalloweenCollections,installAtelierCollections,installElvenCollections,installLocalCollections,installBetaCollections,isLocalLab,findBundle,isAvailable,DECORATION_KEY,normalizeDecoration,readDecoration,applyDecoration,frameGeometry,avatarSize,connectionInset,previewParts,readWishlist,writeWishlist,readCollected,writeCollected,priceLabel,Catalog,ProfilePreview,Entry,Shop,open,start});
});
