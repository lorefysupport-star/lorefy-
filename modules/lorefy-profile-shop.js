/* Owner-selected decorations. Previews never replace profile media. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.LorefyProfileShop = api;
  if (root.document && root.ReactDOM) api.start();
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  // Every pack comes from the Studio module and is bought with Ink.
  const bundles = (root.LorefyDecorationStudio || (typeof require === 'function' ? require('./lorefy-decoration-studio.js') : {packs:[]})).packs;
  const STORIES={
    studio:['قطة موتشي ودبدوب التوت وأصدقاء الثلج: شخصيات تلوّح لك من حول صورتك.','A mochi cat, a berry bear and snowy friends that wave from around your photo.'],
    crochet:['أرنب يلوّح وقطة تلعب بالخيط وقبعة ضفدع وتنين صغير: شخصيات كروشيه حيّة فوق صورتك.','A waving bunny, a kitten with her yarn, a frog hat and a baby dragon: living crochet friends on your photo.'],
    'expressive-elves':['آذان إلف وطائر يغرّد وبومة شفق وفطر الغابة، كلها تتحرك مع صورتك.','Elf ears, a singing bird, an aurora owl and a forest mushroom that move with your photo.']};
  // One featured family, changed every week; the family that already leads the arrivals is skipped.
  function featuredStory(items,now,exclude){
    const pool=[...new Set(items.map(p=>p.family))].filter(key=>STORIES[key]&&key!==exclude);
    if(!pool.length)return null;
    // Whole weeks since 1970-01-05, a Monday, so the story turns over on Monday.
    return pool[Math.floor((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/864e5-4)/7)%pool.length];
  }
  const searchKey=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f]/g,'').replace(/[أإآ]/g,'ا').toLowerCase().trim();
  const components = [
    ['all','الحزمة','Bundle'],['frame','إطار الصورة','Avatar frame'],['page','إطار الصفحة','Page frame'],
    ['effect','التأثير','Effect'],['nameplate','لوحة الاسم','Nameplate'],['theme','الثيم','Theme']
  ];
  const componentDescriptions = {
    frame:['إطار حول صورتك في الملف والمجتمع','Frames your photo on your profile and in the community'],
    page:['زخرفة تحيط بصفحة ملفك','Decorates the edges of your profile'],
    effect:['حركة تظهر عند فتح ملفك','Plays when your profile opens'],
    nameplate:['لوحة خلف اسمك','Places a plate behind your name'],
    theme:['ألوان خاصة بصفحة ملفك','Tints your profile with the collection colors']
  };
  const initialFilters = {collection:'all',query:'',sort:'newest',component:'all'};
  function filterCatalog(options={}){
    const {items=bundles,component='all',collection='all',query='',view='collections',wishlist=[],owned=[],collected=[],sort='newest',lang='ar'}=options;
    const terms=searchKey(query).split(/\s+/).filter(Boolean);
    const shown=items.filter(p=>(component==='all'||p.parts.includes(component))&&(collection==='all'||p.family===collection)&&
      (view!=='saved'||wishlist.includes(p.id))&&(view!=='owned'||owned.includes(p.id)||root.LorefyBackend?.mode==='demo'&&collected.includes(p.id))&&
      terms.every(term=>searchKey([p.names.ar,p.names.en,p.collection.ar,p.collection.en].join(' ')).includes(term)));
    // The packs already come newest first.
    if(sort==='low'||sort==='high')return shown.sort((a,b)=>sort==='low'?a.inkPrice-b.inkPrice:b.inkPrice-a.inkPrice);
    return sort==='name'?shown.sort((a,b)=>a.names[lang].localeCompare(b.names[lang],lang)):shown;
  }
  const findBundle = id => bundles.find(pack => pack.id === id) || null;
  const isAvailable = backend => !!backend && ['demo','live'].includes(backend.mode);
  const DECORATION_KEY = 'lorefy.user.profileDecoration.v1';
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
  async function applyDecoration(id, part, owner, removeBundle) {
    if (!owner || owner !== ownerId() || !isAvailable(root.LorefyBackend)) throw new Error('LOREFY_DECORATION_ACCOUNT_CHANGED');
    if (id !== null && !findBundle(id) || !['all',...PARTS].includes(part)) throw new Error('LOREFY_DECORATION_INVALID');
    if(id && part!=='all' && !findBundle(id).parts.includes(part))throw new Error('LOREFY_DECORATION_INVALID');
    if(id && !await inkOwns(id))throw new Error('LOREFY_DECORATION_PURCHASE_REQUIRED');
    if(owner!==ownerId())throw new Error('LOREFY_DECORATION_ACCOUNT_CHANGED');
    const current = readDecoration(root.localStorage,owner);
    const next = part !== 'all' ? {...current,[part]:id}
      : id ? previewParts(id,'all')
      : removeBundle ? Object.fromEntries(PARTS.map(key=>[key,current[key]===removeBundle?null:current[key]]))
      : normalizeDecoration(null);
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
  const frameGeometry = id => findBundle(id)?.geometry || {cx:.5,cy:.5,size:.6};
  function avatarSize(id,width=440) {
    const g=frameGeometry(id);return Math.min(96,(width<380?136:160)*g.size);
  }
  function connectionInset(frameBottom,connectionsTop){return [frameBottom,connectionsTop].every(Number.isFinite)?Math.max(0,Math.ceil(frameBottom+12-connectionsTop)):0;}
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
    return {'--shop-accent':pack.accent,'--shop-second':pack.second,'--shop-portrait-x':geometry.cx * 100 + '%','--shop-portrait-y':geometry.cy * 100 + '%',
      '--shop-portrait-size':geometry.size * 100 + '%','--shop-ring-scale':100 / geometry.size + '%'};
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
    // open() is also a click listener, so only a string id of a known pack may preselect a product.
    const select = options && typeof options.select === 'string' && findBundle(options.select) ? options.select : null;
    const detail = {profile:profileSnapshot(), owner:ownerId(), select};
    if(!select && options?.ink===true && inkTabAvailable())detail.ink=true;
    if (controllerReady) root.dispatchEvent(new root.CustomEvent('lorefy:profile-shop-open', {detail}));
    else pendingRequest = detail;
    return true;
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
    root.React.useEffect(()=>root.LorefyFrameMotion?root.LorefyFrameMotion.mount(ref.current,{id:pack.artId,still:!animated},kind):undefined,[pack.id,kind,animated]);
    return h(kind==='avatar'?'span':'div',{ref,className,style:packStyle(pack),'aria-hidden':true});
  }
  // A plate behind the name text, sized to the text itself so it hugs short and long names alike.
  function nameplate(heading,pack){
    let plate=heading.querySelector(':scope > .lf-studio-nameplate');
    if(!pack){if(plate)plate.remove();heading.classList.remove('has-studio-nameplate');heading.removeAttribute('data-studio-nameplate');heading.removeAttribute('data-long-name');
      const text=heading.querySelector(':scope > [data-plate-base]');if(text){text.style.setProperty('font-size',text.dataset.plateInline);delete text.dataset.plateBase;delete text.dataset.plateInline;}
      return;}
    if(!plate){plate=root.document.createElement('span');plate.className='lf-studio-nameplate';plate.setAttribute('aria-hidden','true');heading.prepend(plate);}
    heading.classList.add('has-studio-nameplate');if(heading.getAttribute('data-studio-nameplate')!==pack.artId)heading.setAttribute('data-studio-nameplate',pack.artId);
    // One line inside the plate: a name wider than its column shrinks (down to 14px) instead of wrapping into a tall oval.
    const text=heading.querySelector(':scope > :not(.lf-studio-nameplate)');
    if(text){
      const isLong=Array.from(text.textContent.trim()).length>14;
      if(heading.hasAttribute('data-long-name')!==isLong)heading.toggleAttribute('data-long-name',isLong);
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
    const pad=parseFloat(root.getComputedStyle(plate).getPropertyValue('--plate-pad'))||16;
    const style={left:Math.round((left-box.left)/k-pad)+'px',top:Math.round((top-box.top)/k-2)+'px',width:Math.round((right-left)/k+pad*2)+'px',height:Math.round((bottom-top)/k+4)+'px'};
    Object.entries(style).forEach(([key,value])=>{if(plate.style[key]!==value)plate.style[key]=value;});
  }
  function Effect({pack, replay}) {
    const ref=root.React.useRef(null);
    root.React.useEffect(()=>root.LorefyFrameMotion?root.LorefyFrameMotion.mount(ref.current,{id:pack.artId},'effect'):undefined,[pack.id,replay]);
    return h('div',{ref,className:'lf-shop-effect lf-studio-effect','data-effect':pack.id,'aria-hidden':true});
  }
  function ProfilePreview({pack, profile, part = 'all', replay = 0, compact = false,onRetry,equipped}) {
    const parts = equipped && pack.parts.includes(part)
      ? {...equipped,[part]:pack.id} : previewParts(pack.id, part);
    const resolve=id=>id===pack.id?pack:findBundle(id);
    const page=resolve(parts.page), frame=resolve(parts.frame), effect=resolve(parts.effect);
    const theme=resolve(parts.theme), rig=page||pack;
    const ref=root.React.useRef(null);
    root.React.useEffect(()=>{
      const node=ref.current;if(!node)return;
      const studio=root.LorefyDecorationStudio;let alive=true,ready=!studio,failed=false;
      const update=()=>{if(!alive||!ready)return;node.style.setProperty('--store-preview-top',(!failed&&studio?studio.layout(rig.artId,node.clientWidth,node.clientHeight).line:64)+2+'px');node.setAttribute?.('data-preview-ready','true');if(failed)node.setAttribute?.('data-preview-failed','true');};
      update();if(studio)studio.load(rig.artId).then(ok=>{ready=true;failed=!ok;update();}).catch(()=>{ready=true;failed=true;update();});
      const observer=root.ResizeObserver?new root.ResizeObserver(update):null;observer?.observe(node);return ()=>{alive=false;observer?.disconnect();};
    },[rig.id]);
    const plateRef=root.React.useRef(null),plate=resolve(parts.nameplate);
    root.React.useEffect(()=>{if(plateRef.current)nameplate(plateRef.current,plate||null);},[plate?.id]);
    return h('section', {ref,className:'lf-shop-profile lf-store-profile' + (compact ? ' is-compact' : ''), style:packStyle(theme||pack), 'data-preview-part':part,'data-studio-theme':theme?.artId,
      'aria-label':text(root.document && root.document.documentElement.lang, 'معاينة البروفايل', 'Profile preview')},
      h('div',{className:'lf-store-preview-loading',role:'status'},icon('LoaderCircle',22),text(root.document?.documentElement.lang,'جاري تحميل المعاينة','Loading preview')),
      h('div',{className:'lf-store-preview-error',role:'status'},h('span',null,text(root.document?.documentElement.lang,'تعذّر تحميل الحركة','Animation unavailable')),h('button',{type:'button',onClick:onRetry,disabled:!onRetry},text(root.document?.documentElement.lang,'إعادة المحاولة','Retry'))),
      h('div', {className:'lf-shop-art lf-shop-profile-banner', style:{backgroundImage:profile.banner ? 'url(' + JSON.stringify(profile.banner) + ')' : 'none', backgroundSize:'cover', backgroundPosition:'center'}, 'aria-hidden':true}),
      page && h(FrameArt,{pack:page,kind:'page',className:'lf-decoration-page-border is-preview'}),
      effect && h(Effect, {pack:effect, replay}),
      h('div', {className:'lf-shop-profile-identity'}, h(Avatar, {profile, pack:frame||pack, decorated:!!frame}),
        h('h2', {dir:'auto',ref:plateRef}, h('span',{className:'lf-store-name'},profile.name || 'Lorefy')), h('p', {dir:'ltr'}, profile.handle || '@lorefy'),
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
  // Show a bounded statement, never interpret a partial page as a lifetime total.
  function inkStatement(rows, filter='all'){
    if(!Array.isArray(rows))return null;
    return rows.filter(row=>row && Number.isFinite(Number(row.amount)) &&
      (filter==='earned'?row.amount>0:filter==='spent'?row.amount<0:Number(row.amount)!==0));
  }
  function InkPage({lang, ink, reload, goal, onReturn, onShop, readOnly}) {
    const R=root.React, en=lang==='en', t=(ar,english)=>text(lang,ar,english), n=value=>inkNumber(lang,value);
    const [panel,setPanel]=R.useState('earn'), [filter,setFilter]=R.useState('all');
    const [busy,setBusy]=R.useState(''), [note,setNote]=R.useState(''), [confirm,setConfirm]=R.useState('');
    const live=R.useRef(true), timers=R.useRef([]);
    R.useEffect(()=>{live.current=true;return ()=>{
      live.current=false;timers.current.forEach(id=>root.clearTimeout(id));
    };},[]);
    const refresh=async()=>{
      if(busy||readOnly)return;
      setBusy('refresh');setNote('');
      await reload();
      if(live.current)setBusy('');
    };
    const log=R.useMemo(()=>{try{return JSON.parse(root.localStorage.getItem('lorefy.user.readLog.v1')||'{}');}catch(_){return {};}},[ink?.updated]);
    if (!ink || ink.failed) return h('div',{className:'lf-store-ink',role:'status'},
      h('p',{className:'lf-store-ink-wait'},ink?t('تعذّر تحميل المحفظة','Wallet unavailable'):t('جارٍ تحميل المحفظة…','Loading wallet…')),
      ink&&h('button',{type:'button',className:'lf-shop-replay',disabled:!!busy,onClick:refresh},t('إعادة المحاولة','Retry')));
    const balance=Number(ink.balance), layout=root.LorefyReaderLayout;
    const limit=Math.max(0,Number(ink.ads_limit)||0),today=Math.min(limit,Number(ink.ads_today)||0),left=limit-today;
    const cap=Math.max(0,Number(ink.reviews_limit??3)), reviews=Math.min(cap,Math.max(0,Number(ink.reviews_today)||0));
    const missed=layout?.freezeOffer(log,new Date(),new Set(ink.freezes||[]));
    const canFreeze=missed && balance>=30 && !readOnly && !ink.stale;
    const date=new Intl.DateTimeFormat(en?'en':'ar-u-nu-latn',{month:'short',day:'numeric',year:'numeric'});
    const time=new Intl.DateTimeFormat(en?'en':'ar-u-nu-latn',{hour:'numeric',minute:'2-digit'});
    const statement=inkStatement(ink.history,filter);
    const watch=async()=>{
      if(busy||readOnly||!left)return;
      setBusy('ad');setNote('');
      try {
        await root.LorefyAds.watch();
        if(!live.current)return;
        setNote(t('بانتظار تأكيد المكافأة','Waiting for reward confirmation'));
        for(const ms of [4000,10000])timers.current.push(root.setTimeout(async()=>{
          const updated=await reload();
          if(!live.current)return;
          if(updated?.ads_today>today)setNote(t('أُضيفت المكافأة','Reward credited'));
          else if(ms===10000)setNote(t('قد يتأخر التأكيد. حدّث الرصيد لاحقًا.','Confirmation may take longer. Refresh later.'));
        },ms));
      }catch(_){if(live.current)setNote(t('لا يوجد إعلان متاح الآن.','No ad available right now.'));}
      finally{if(live.current)setBusy('');}
    };
    const freeze=async()=>{
      if(!canFreeze||busy)return;
      if(confirm!==missed){setConfirm(missed);return;}
      setBusy('freeze');setNote('');
      try{
        await root.LorefyBackend.spendInk('freeze',missed);
        const state=await reload();
        if(live.current)setNote(state?.freezes?.includes(missed)?t('تم تجميد اليوم','Day frozen'):t('حدّث الرصيد للتحقق من التجميد.','Refresh to verify this freeze.'));
      }catch(_){if(live.current)setNote(t('تعذّر تأكيد التجميد. حدّث الرصيد.','Could not verify the freeze. Refresh your balance.'));}
      finally{if(live.current){setConfirm('');setBusy('');}}
    };
    const pill=(value,spend=false)=>h('bdi',{dir:'ltr',className:'lf-store-ink-reward'+(spend?' is-spend':'')},value,inkMark(14));
    const group=(choices,current,select,label)=>h('div',{className:'lf-ink-switch',role:'group','aria-label':label},
      choices.map(([key,ar,english])=>h('button',{key,type:'button','aria-pressed':current===key,onClick:()=>select(key)},t(ar,english))));
    const iconBox=name=>h('span',{className:'lf-store-ink-icon'},icon(name,18));
    const reward=(name,title,detail,amount,count,max)=>h('div',{className:'lf-ink-earning'},
      iconBox(name),h('div',null,h('strong',null,title),h('small',null,detail)),
      count>=max?h('span',{className:'lf-ink-complete'},icon('Check',16),t('اكتمل','Done')):pill(amount),
      h('div',{className:'lf-store-ink-progress'},h('progress',{max:max||1,value:count,'aria-label':title}),
        h('bdi',{dir:'ltr'},n(count)+' / '+n(max))));
    const earned=inkStatement(ink.history,'earned')||[],spent=inkStatement(ink.history,'spent')||[];
    const sum=rows=>n(rows.reduce((total,row)=>total+Math.abs(Number(row.amount)),0));
    return h('div',{className:'lf-store-ink'},
      h('section',{className:'lf-ink-wallet','aria-label':t('رصيد الحبر','Ink balance')},
        h('span',{className:'lf-ink-wallet-art'},inkMark(154)),
        h('div',{className:'lf-ink-wallet-head'},
          h('span',null,inkMark(18),t('الرصيد المتاح','Available balance')),
          readOnly ? h('span',{className:'lf-ink-wallet-today'},t('معاينة','Preview')) :
          h('button',{type:'button',className:'lf-ink-refresh',disabled:!!busy,'aria-label':t('تحديث الرصيد','Refresh balance'),onClick:refresh},icon('RotateCcw',17))),
        h('strong',{className:'lf-ink-wallet-balance','aria-live':'polite'},
          h('bdi',{dir:'ltr'},n(balance)),h('span',null,t('حبر','Ink'))),
        h('p',null,readOnly?t('المكافآت متاحة في الحساب الفعلي','Rewards are available on a live account'):
          busy==='refresh'?t('جارٍ التحديث…','Refreshing…'):
          ink.stale?t('تعذّر التحديث · آخر رصيد معروف','Refresh failed · last known balance'):
          t('آخر تحديث ','Updated '),!readOnly&&!ink.stale&&busy!=='refresh'&&time.format(ink.updated))),
      goal && h('button',{className:'lf-ink-goal',type:'button',onClick:onReturn},
        h('strong',null,goal.names[lang]),
        h('span',null,balance>=goal.inkPrice?t('رصيدك يكفي','Ready to redeem'):
          t('باقي '+n(goal.inkPrice-balance)+' حبر',n(goal.inkPrice-balance)+' Ink to go')),
        icon(en?'ChevronRight':'ChevronLeft',16),
        h('progress',{max:goal.inkPrice,value:Math.min(goal.inkPrice,balance),'aria-label':goal.names[lang]})),
      group([['earn','المكافآت','Earn'],['spend','الاستخدام','Spend'],['history','السجل','Activity']],panel,
        key=>{setPanel(key);setConfirm('');setNote('');},t('أقسام الحبر','Wallet sections')),
      note&&h('p',{className:'lf-store-ink-note',role:'status'},note),
      panel==='earn'&&h(R.Fragment,null,
        h('section',null,h('h2',null,t('مكافآت اليوم','Daily rewards')),
          h('div',{className:'lf-store-ink-card'},
            reward('PenLine',t('مراجعة عمل','Work review'),t('20 حرفًا على الأقل · مرة لكل عمل','At least 20 characters · once per work'),'+5',reviews,cap),
            ink.ads_limit != null && adsReady() && !readOnly && limit>0 && h('div',{className:'lf-ink-ad'},
              reward('Play',t('إعلان اختياري','Optional ad'),t('تُضاف المكافأة بعد تأكيد المشاهدة','Credited after viewing is verified'),'+5',today,limit),
              left>0&&h('button',{type:'button',disabled:!!busy,onClick:watch},icon('Play',16),t('شاهد واكسب 5 حبر','Watch for 5 Ink')),
              h('a',{className:'lf-ad-report',href:'support.html#report-ad'},t('الإبلاغ عن إعلان غير مناسب','Report an inappropriate ad'))))),
        layout?.InkCard&&h(layout.InkCard,{wallet:ink,language:lang,readLog:log,reload,readOnly:readOnly||ink.stale})),
      panel==='spend'&&h(R.Fragment,null,
        bundles.length>0&&h('section',null,h('h2',null,t('زينة الاستوديو','Studio decorations')),
          h('button',{type:'button',className:'lf-ink-studio',onClick:onShop},
            iconBox('Sparkles'),h('span',null,h('strong',null,t('استكشف الحزم','Browse bundles')),h('small',null,
              t('الحزم من '+n(Math.min(...bundles.map(p=>p.inkPrice)))+' حبر · شراء مرة واحدة','Bundles from '+n(Math.min(...bundles.map(p=>p.inkPrice)))+' Ink · one-time purchase'))),icon(en?'ChevronRight':'ChevronLeft',18))),
        h('section',null,h('h2',null,t('سلسلة القراءة','Reading streak')),
          h('div',{className:'lf-store-ink-card'},
            h('div',{className:'lf-store-ink-card-head'},iconBox('Snowflake'),
              h('span',null,h('strong',null,t('تجميد يوم','Freeze a day')),h('small',null,
                missed?date.format(new Date(missed+'T12:00')):t('ما عندك يوم فائت قابل للتجميد الآن.','No missed day is eligible right now.'))),pill('30',true)),
            missed&&!readOnly&&h(R.Fragment,null,
              h('small',null,balance<30?t('ينقصك '+n(30-balance)+' حبر',n(30-balance)+' more Ink needed'):
                t('لحماية السلسلة · رصيدك بعد التجميد ','Keep your streak · balance after freezing ')+n(balance-30)),
              h('button',{type:'button',disabled:!canFreeze||!!busy,onClick:freeze},confirm===missed?t('تأكيد خصم 30 حبر','Confirm spending 30 Ink'):t('تجميد اليوم','Freeze day')),
              confirm===missed&&h('button',{type:'button',className:'lf-ink-cancel',disabled:!!busy,onClick:()=>setConfirm('')},t('إلغاء','Cancel')))))),
      panel==='history'&&h('section',{className:'lf-wallet-history'},
        !statement?h('div',{className:'lf-store-ink-card'},h('p',null,t('تعذّر تحميل السجل','Could not load activity')),
          h('button',{type:'button',onClick:refresh,disabled:!!busy},t('إعادة المحاولة','Retry'))):
        !ink.history.length?h('p',{className:'lf-store-ink-empty'},t('ستظهر هنا مكافآتك ومشترياتك.','Your rewards and purchases will appear here.')):
        h(R.Fragment,null,
          h('h2',null,t('آخر العمليات · حتى 50 عملية','Recent activity · up to 50 entries')),
          h('div',{className:'lf-ink-totals'},
            h('div',null,t('مكتسب','Earned'),h('strong',null,sum(earned),inkMark(17))),
            h('div',null,t('مصروف','Spent'),h('strong',null,sum(spent),inkMark(17)))),
          group([['all','الكل','All'],['earned','الوارد','Incoming'],['spent','الصادر','Outgoing']],filter,setFilter,t('فلترة السجل','Filter activity')),
          !statement.length?h('p',{className:'lf-store-ink-empty'},t('لا توجد عمليات مطابقة.','No matching entries.')):
          h('ul',{className:'lf-store-ink-list lf-ink-history'},statement.map((entry,index)=>{
            const [glyph,ar,english]=Object.hasOwn(INK_EVENTS,entry.reason)?INK_EVENTS[entry.reason]:['Droplet','حركة حبر','Ink activity'];
            const stamp=Date.parse(entry.created_at),value=Number(entry.amount);
            return h('li',{key:index},iconBox(glyph),
              h('span',null,h('strong',null,t(ar,english)),Number.isFinite(stamp)&&h('small',null,date.format(stamp),' · ',time.format(stamp))),
              pill((value>0?'+':'−')+n(Math.abs(value)),value<0));
          })))));
  }
  function Catalog({lang, profile, wishlist, onSelect, onWishlist, onlyWishlist=false,view='collections',owned=[],collected=[],equipped={},catalogState,onCatalogState,onBrowse}) {
    const [local,setLocal]=root.React.useState(initialFilters);
    const filters=catalogState||local,set=patch=>(onCatalogState||setLocal)({...filters,...patch});
    const currentView=onlyWishlist?'saved':view;
    const shown=filterCatalog({...filters,view:currentView,wishlist,owned,collected,lang});
    const families=[['all','الكل','All'],['studio','الاستوديو','Studio'],['crochet','الكروشيه','Crochet'],['expressive-elves','إلف حيّ','Expressive Elves']];
    // The latest batch: the eight drawn packs, first in the list.
    const newPacks=bundles.slice(0,8),equippedIds=[...new Set(Object.values(equipped).filter(Boolean))];
    const story=featuredStory(bundles,new Date(),newPacks[0]?.family),storyPack=story&&bundles.find(p=>p.family===story);
    const canReset=!!(filters.query||filters.collection!=='all'||(filters.component&&filters.component!=='all'));
    const discover=currentView==='collections'&&!canReset;
    function label(p){
      if(isOn(p.id))return text(lang,'مستخدمة','Equipped');
      if(owned.includes(p.id))return text(lang,'تملكها','Owned');
      return priceLabel(p,lang);
    }
    const isOn=id=>equippedIds.includes(id),title=text(lang,currentView==='saved'?'المحفوظات':currentView==='owned'?'مجموعتي':'كل الحزم',currentView==='saved'?'Saved':currentView==='owned'?'My collection':'All collections');
    return h('div',{className:'lf-shop-catalog'},
      h('div',{className:'lf-store-tools'},
      h('div',{className:'lf-store-search'},icon('Search',18),h('input',{type:'search',value:filters.query,'aria-label':text(lang,'ابحث عن حزمة','Search collections'),placeholder:text(lang,'ابحث عن حزمة','Search collections'),onChange:e=>set({query:e.target.value})}),
        filters.query&&h('button',{type:'button',onClick:()=>set({query:''}),'aria-label':text(lang,'مسح البحث','Clear search'),title:text(lang,'مسح البحث','Clear search')},icon('X',16))),
      h('label',{className:'lf-store-kind','data-active':!!filters.component&&filters.component!=='all'},
        icon('SlidersHorizontal',19),
        h('select',{'aria-label':text(lang,'نوع الزينة','Decoration type'),value:filters.component||'all',onChange:e=>set({component:e.target.value})},
          components.map(([key,ar,en])=>h('option',{key,value:key},key==='all'?text(lang,'كل القطع','All parts'):text(lang,ar,en)))))),
      h('div',{className:'lf-store-families',role:'group','aria-label':text(lang,'مجموعات الزينة','Decoration collections')},families.map(([key,ar,en])=>h('button',{key,type:'button','aria-pressed':filters.collection===key,onClick:e=>{set({collection:key});e.currentTarget?.scrollIntoView?.({inline:'nearest',block:'nearest'});}},text(lang,ar,en)))),
      currentView==='owned'&&!canReset&&equippedIds.length>0&&h('section',{className:'lf-store-equipped'},h('h2',null,text(lang,'مظهرك الحالي','Currently equipped')),h('div',null,equippedIds.map(id=>{const p=findBundle(id);return p&&h('button',{key:id,type:'button',onClick:()=>onSelect(id)},h(Avatar,{profile,pack:p,animated:false}),h('span',null,h('strong',null,p.names[lang]),h('small',null,p.collection[lang])),icon('Check',18));}))),
      discover&&storyPack&&h('section',{className:'lf-store-story',style:packStyle(storyPack)},
        h('button',{type:'button',className:'lf-store-story-art',onClick:()=>onSelect(storyPack.id),'aria-label':text(lang,'معاينة ','Preview ')+storyPack.names[lang]},h(Avatar,{profile,pack:storyPack,animated:false})),
        h('div',{className:'lf-store-story-copy'},
          h('span',null,text(lang,'حكاية الأسبوع','Story of the week')),
          h('h2',null,storyPack.collection[lang]),h('p',null,text(lang,...STORIES[story])),
          h('button',{type:'button',onClick:()=>set({collection:story})},text(lang,'استكشف المجموعة','Explore collection'),icon(lang==='en'?'ChevronRight':'ChevronLeft',16)))),
      discover&&newPacks.length>0&&h('section',{className:'lf-store-arrivals'},
        h('header',null,h('div',null,h('h2',null,text(lang,'وصل حديثًا','New arrivals')),h('span',null,text(lang,'شخصيات مرسومة تتحرك حول صورتك','Drawn characters that move around your photo')))),
        h('div',{className:'lf-store-arrival-art'},newPacks.map(p=>h('button',{key:p.id,type:'button',style:packStyle(p),onClick:()=>onSelect(p.id),title:text(lang,'معاينة ','Preview ')+p.names[lang]},h('span',{className:'lf-store-arrival-tile','aria-hidden':true},h(Avatar,{profile,pack:p,animated:false})),h('strong',null,p.names[lang]),' ',h('small',null,label(p)))))),
      h('header',{className:'lf-store-results'},h('div',null,h('h2',null,title),h('span',{role:'status'},inkNumber(lang,shown.length),' ',text(lang,shown.length>=3&&shown.length<=10?'حزم':'حزمة',shown.length===1?'collection':'collections'))),
        canReset&&h('button',{type:'button',className:'lf-store-reset',onClick:()=>set(initialFilters)},
          text(lang,...(components.find(([key])=>key!=='all'&&key===filters.component)?.slice(1)||['مسح','Reset'])),icon('X',14)),
        h('label',{className:'lf-store-sort'},icon('ArrowUpDown',15),h('select',{value:filters.sort,'aria-label':text(lang,'ترتيب الحزم','Sort collections'),onChange:e=>set({sort:e.target.value})},h('option',{value:'newest'},text(lang,'الأحدث','Newest')),h('option',{value:'low'},text(lang,'الأرخص','Lowest price')),h('option',{value:'high'},text(lang,'الأغلى','Highest price')),h('option',{value:'name'},text(lang,'الاسم','Name'))))),
      h('div',{className:'lf-shop-products'},shown.map(pack=>{return h('article',{className:'lf-shop-product',key:pack.id,style:packStyle(pack),'data-store-pack':pack.id},
        h('button',{className:'lf-store-product-open',type:'button','data-store-open':pack.id,'aria-label':text(lang,'معاينة ','Preview ')+pack.names[lang],onClick:()=>onSelect(pack.id)},
          h('span',{className:'lf-shop-product-preview'},h(Avatar,{profile,pack,animated:false})),
          h('span',{className:'lf-shop-product-copy'},h('strong',null,pack.names[lang]),h('span',{className:'lf-store-product-family'},pack.collection[lang]),
            h('span',{className:'lf-store-product-meta'+(isOn(pack.id)?' is-equipped':'')},isOn(pack.id)?[icon('Check',14),label(pack)]:label(pack)),newPacks.includes(pack)&&h('span',{className:'lf-store-product-badge'},text(lang,'جديد','New')))),
        h('button',{type:'button',className:'lf-shop-wishlist','aria-pressed':wishlist.includes(pack.id),'aria-label':text(lang,'حفظ في المفضلة: ','Wishlist: ')+pack.names[lang],title:text(lang,'المحفوظات','Saved'),onClick:()=>onWishlist(pack.id)},icon('Bookmark',16)));})),
      !shown.length&&h('div',{className:'lf-shop-empty',role:'status'},h('span',{className:'lf-store-empty-icon'},icon(currentView==='saved'?'Bookmark':currentView==='owned'?'Package':'Search',26)),h('h3',null,text(lang,canReset?'لا توجد نتائج':currentView==='saved'?'لا توجد محفوظات هنا':currentView==='owned'?'لم تجمع أي حزمة بعد':'لا توجد نتائج',canReset?'No results':currentView==='saved'?'No saved collections here':currentView==='owned'?'Nothing collected yet':'No results')),
        h('p',null,text(lang,canReset?'جرّب كلمة أخرى أو غيّر الفلاتر.':currentView==='saved'?'احفظ الحزم التي تعجبك لتجدها هنا.':currentView==='owned'?'ما تطبّقه أو تشتريه يظهر هنا.':'جرّب كلمة أخرى أو مجموعة مختلفة.',canReset?'Try another search or change filters.':currentView==='saved'?'Save collections you like to find them here.':currentView==='owned'?'What you apply or buy appears here.':'Try another word or collection.')),
        h('button',{type:'button',onClick:()=>canReset?set(initialFilters):onBrowse?.()},text(lang,canReset?'إعادة ضبط الفلاتر':'استكشاف الحزم',canReset?'Reset filters':'Explore collections'))));
  }
  const priceLabel = (pack,lang) => inkNumber(lang,pack.inkPrice)+text(lang,' حبر',' Ink');
  function Entry({language}) {
    if (!isAvailable(root.LorefyBackend)) return null;
    return h('button', {className:'lf-interface-entry lf-shop-settings-entry', type:'button', onClick:open, 'aria-haspopup':'dialog'},
      icon('ShoppingBasket',20), h('span',null,h('strong',null,text(language,'زينة البروفايل','Profile decorations')),h('small',null,text(language,'شخصيات تتحرك حول صورتك، تشتريها بالحبر','Characters that move around your photo, bought with Ink'))),
      icon(language === 'en' ? 'ChevronRight' : 'ChevronLeft',18));
  }
  function Shop() {
    const R = root.React;
    const [request, setRequest] = R.useState(null);
    const [selection, setSelection] = R.useState(null);
    const [part, setPart] = R.useState('all');
    const [tab, setTab] = R.useState('collections');
    const [wishlist, setWishlist] = R.useState([]);
    const [replay, setReplay] = R.useState(0);
    const [error, setError] = R.useState('');
    const [saving,setSaving] = R.useState(false);
    const [status,setStatus] = R.useState('');
    const [equipped,setEquipped] = R.useState(normalizeDecoration(null));
    const [catalogState,setCatalogState]=R.useState(initialFilters);
    const [collected, setCollected] = R.useState([]);
    const [ink, setInk] = R.useState(null);
    const [inkOwned, setInkOwned] = R.useState([]), [confirmInk, setConfirmInk] = R.useState(false);
    const [goal,setGoal]=R.useState(null);
    const [ledger,setLedger]=R.useState('pending');
    const [plain,setPlain]=R.useState(false);
    const lastProduct=R.useRef(null);
    const navigation=R.useRef(null);
    navigation.current={selection,saving};
    const browseScroll=R.useRef(0);
    const host = R.useRef(null), closeButton = R.useRef(null), previous = R.useRef(null), body = R.useRef(null);
    const lang = root.document.documentElement.lang === 'en' ? 'en' : 'ar';
    R.useEffect(() => {
      let active = true;
      const show = event => {
        if (!isAvailable(root.LorefyBackend) || event.detail.owner !== ownerId()) return;
        previous.current = root.document.activeElement;
        setPlain(false);setGoal(null);setRequest(event.detail); setSelection(event.detail.select || null); setPart('all'); setReplay(value => value + 1); setTab(event.detail.ink?'ink':'collections'); setError('');
        setCatalogState(initialFilters);lastProduct.current=null;browseScroll.current=0;
        setWishlist(readWishlist(root.localStorage, event.detail.owner));
        setCollected(readCollected(root.localStorage, event.detail.owner));
        setEquipped(readDecoration(root.localStorage,event.detail.owner));setSaving(false);setStatus('');
        setInkOwned([]);setConfirmInk(false);
        setLedger('pending');
      };
      root.addEventListener('lorefy:profile-shop-open', show);
      if (root.LorefyBackend && root.LorefyBackend.onAuth) root.LorefyBackend.onAuth(() => {
        if (active) setRequest(current => current && (current.owner !== ownerId() || !isAvailable(root.LorefyBackend)) ? null : current);
      });
      controllerReady = true;
      if (pendingRequest) {const detail = pendingRequest; pendingRequest = null; show({detail});}
      return () => {active = false; controllerReady = false; root.removeEventListener('lorefy:profile-shop-open', show);};
    }, []);
    R.useEffect(() => {
      if (!request || !host.current) return;
      const overlay = host.current.parentElement;
      const background = Array.from(overlay.parentElement.children).filter(node => node !== overlay).map(node => {
        const saved = {node, inert:node.inert}; node.inert = true; return saved;
      });
      closeButton.current.focus();
      function keyboard(event) {
        if (event.key === 'Escape') { event.preventDefault(); if(navigation.current.saving)return; if(navigation.current.selection){setSelection(null);setConfirmInk(false);setError('');setStatus('');}else setRequest(null);return; }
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
    // Only the latest refresh from this account can replace the wallet.
    const inkRevision = R.useRef(0);
    const loadInk = async () => {
      if (!inkTabAvailable() || request?.owner!==ownerId()) return;
      const owner=request.owner, backend=root.LorefyBackend, revision=++inkRevision.current;
      const current=()=>revision===inkRevision.current && backend===root.LorefyBackend && ownerId()===owner;
      try {
        const [state,history]=await Promise.all([backend.getInk(),
          typeof backend.getInkHistory==='function'?backend.getInkHistory(50).catch(()=>null):null]);
        if(!current())return;
        if(state?.balance==null||!Number.isFinite(Number(state.balance)))throw Error('Missing Ink balance');
        setInk({...state,updated:Date.now(),history:Array.isArray(history)?history:null});
        if(Array.isArray(state.freezes)){
          try{root.localStorage.setItem('lorefy.user.streakFreezes.v1',JSON.stringify(state.freezes));}catch(_){}
          root.dispatchEvent(new root.CustomEvent('lorefy:streak-freezes'));
        }
        root.dispatchEvent(new root.CustomEvent('lorefy:ink-updated',{detail:{owner,ink:state}}));
        return state;
      }catch(_){
        if(current())setInk(last=>last&&!last.failed?{...last,stale:true}:{failed:true});
      }
    };
    R.useEffect(()=>{
      setInk(null);
      if(request)loadInk();
      return ()=>{inkRevision.current++;};
    },[request]);
    R.useEffect(()=>{
      if(!request || ledger!=='pending')return;
      let live=true;
      inkDecorations().then(rows=>{
        if(!live||ownerId()!==request.owner)return;
        if(!Array.isArray(rows)){setLedger('failed');return;}
        setInkOwned(rows);setLedger('ready');
      }).catch(()=>{if(live)setLedger('failed');});
      return ()=>{live=false;};
    },[request,ledger]);
    if (!request) return null;
    const inkOn = inkTabAvailable(), balance = ink && !ink.failed ? Math.max(0, Number(ink.balance) || 0) : null;
    const previewInk=root.LorefyBackend?.mode==='demo' && root.LorefyPreviewReaders?.isActive?.();
    const pack = findBundle(selection);
    const selected = id => {browseScroll.current=body.current?.scrollTop||0;lastProduct.current=id;setPlain(false);setSelection(id); setPart(findBundle(id)?.parts.includes(catalogState.component)?catalogState.component:'all');setConfirmInk(false); setReplay(value => value + 1); setError('');setStatus('');};
    function switchTab(next){
      if(next==='ink'&&inkOn)loadInk();
      if(next===tab){if(body.current)body.current.scrollTop=0;return;}
      browseScroll.current=0;lastProduct.current=null;
      if(next!=='ink')setGoal(null);
      setCatalogState(initialFilters);setTab(next);setStatus('');setError('');setConfirmInk(false);
    }
    const purchased=pack && (root.LorefyBackend.mode==='demo' || inkOwned.includes(pack.id));
    const checkInk=!!pack && !purchased && inkOn && (ledger!=='ready'||balance===null||!!ink?.stale);
    const waiting=checkInk && (ledger==='pending'||!ink);
    const inkShort=pack&&balance!=null?Math.max(0,pack.inkPrice-balance):0;
    // The first tap previews the remaining balance. Only the confirmation spends Ink.
    async function buyWithInk(){
      if(saving||request.owner!==ownerId())return;
      if(!inkTabAvailable())return setError(text(lang,'سجّل الدخول لتشتري بالحبر.','Sign in to buy with Ink.'));
      if(inkShort>0)return setError(text(lang,'تحتاج '+inkNumber(lang,inkShort)+' حبر إضافي. اكسبه من القراءة والتحديات.','You need '+inkNumber(lang,inkShort)+' more Ink. Earn it by reading and challenges.'));
      if(!confirmInk){setConfirmInk(true);setError('');setStatus('');return;}
      setSaving(true);setError('');setStatus('');
      try{
        await root.LorefyBackend.spendInk('decoration',pack.id);
        const rows=await inkDecorations();if(ownerId()!==request.owner){setRequest(null);return;}
        if(!rows.includes(pack.id)){setLedger('failed');loadInk();setError(text(lang,'تعذّر التحقق من الملكية. أعد فتح المتجر قبل المحاولة.','Could not verify ownership. Reopen the store before retrying.'));return;}
        setInkOwned(rows);loadInk();setStatus(text(lang,'صارت الحزمة لك. طبّقها على بروفايلك.','The collection is yours. Apply it to your profile.'));
      }catch(e){setLedger('failed');setConfirmInk(false);const short=/not enough ink/i.test(String(e&&e.message));setError(text(lang,short?'رصيدك من الحبر لا يكفي.':'تعذّر إتمام الشراء، حاول مجددًا.',short?'Not enough Ink.':'Could not complete the purchase. Try again.'));}
      finally{setSaving(false);setConfirmInk(false);}
    }
    async function apply(id, component) {
      if (saving) return;
      setPlain(false);setSaving(true);setError('');setStatus('');
      try {
        const result = await applyDecoration(id,component,request.owner,pack?.id);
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
    const demo=root.LorefyBackend?.mode==='demo', summary = pack && (!purchased || demo ? priceLabel(pack,lang) : text(lang,'تملكها','Owned'));
    const applyLabel = pack && (saving ? text(lang,'جارٍ التأكيد','Confirming') :
      waiting ? text(lang,'جارٍ التحقق','Checking') : checkInk ? text(lang,'تحديث الرصيد','Refresh') : !purchased ? inkShort>0 ? text(lang,'اكسب الحبر','Earn Ink') : confirmInk ? text(lang,'تأكيد الشراء','Confirm purchase') : text(lang,'شراء الحزمة','Buy bundle') :
      isEquipped ? text(lang,'مطبّقة','Applied') : text(lang,part === 'all' ? 'تطبيق الحزمة' : 'تطبيق القطعة',part === 'all' ? 'Apply bundle' : 'Apply part'));
    const feedback = checkInk && !waiting && !error ? h('p',{className:'lf-shop-error',role:'alert'},text(lang,'حدّث الرصيد وتحقّق من ملكية الحزمة قبل الشراء.','Refresh balance and ownership before buying.')) : error ? h('p',{className:'lf-shop-error',role:'alert'},error) :
      status && h('p',{className:'lf-shop-status',role:'status'},status);
    const content = h('div', {className:'lf-shop-overlay', 'data-no-translate':'1', dir:lang === 'en' ? 'ltr' : 'rtl'},
      h('section', {className:'lf-shop-dialog lf-store-v2', role:'dialog', 'aria-modal':true, 'aria-labelledby':'lf-shop-title', ref:host,'data-store-screen':pack?'detail':'catalog'},
        h('div', {className:'lf-shop-header'},
          h('button', {type:'button', className:'lf-shop-icon-button', ref:closeButton, disabled:saving, onClick:() => {setError('');setStatus('');setConfirmInk(false);if(pack)setSelection(null);else setRequest(null);},
            'aria-label':text(lang,pack ? 'رجوع إلى الحزم' : 'إغلاق المتجر',pack ? 'Back to collections' : 'Close shop'), title:text(lang,pack?'رجوع':'إغلاق',pack?'Back':'Close')}, icon(pack?(lang === 'en' ? 'ChevronLeft' : 'ChevronRight'):'X',20)),
          h('h1', {id:'lf-shop-title'},pack?pack.collection[lang]:text(lang,'متجر الزينة','Decoration Store')),
          !pack && inkOn ? h('button', {type:'button', className:'lf-store-balance', onClick:() => {switchTab('ink');},
            'aria-label':balance == null ? text(lang,'رصيد الحبر','Ink balance') : text(lang,'رصيدك ','Your balance: ')+inkNumber(lang,balance)+text(lang,' حبر',' Ink')},
            inkMark(18), h('bdi', null, balance == null ? '—' : inkNumber(lang,balance))) :
          h('button', {type:'button', className:'lf-shop-icon-button', onClick:() => pack?toggleWishlist(pack.id):switchTab('saved'), 'aria-pressed':pack?wishlist.includes(pack.id):undefined,
            'aria-label':pack?text(lang,'حفظ في المفضلة: ','Wishlist: ')+pack.names[lang]:text(lang,'المحفوظات','Saved collections'), title:text(lang,pack?'حفظ':'المحفوظات',pack?'Save':'Saved collections')}, icon('Bookmark',19))),
        h('div', {className:'lf-shop-body', ref:body}, pack ? h(R.Fragment,null,
          h('div',{className:'lf-shop-preview-stage',style:packStyle(pack)},
            h(ProfilePreview, {key:pack.id+':'+replay+':'+plain,pack,equipped, profile:request.profile, part:plain?'none':part, replay,onRetry:()=>setReplay(value=>value+1)})),
          h('div', {className:'lf-shop-detail'},
            h('div', {className:'lf-shop-detail-title'}, h('h2',null,pack.names[lang]),
              h('div',{className:'lf-store-preview-actions'},
                h('button',{type:'button','aria-pressed':plain,onClick:()=>{setPlain(value=>!value);setConfirmInk(false);}},
                  icon('Eye',16),plain?text(lang,'عرض الزينة','Decorated'):text(lang,'بدون زينة','Original')),
                pack.parts.includes('effect')&&(part==='effect'||part==='all')&&h('button',{type:'button','aria-label':text(lang,'إعادة المعاينة','Replay preview'),onClick:()=>{setPlain(false);setReplay(value=>value+1);}},icon('RotateCcw',18)))),
            pack.story && h('p',{className:'lf-store-storyline'},text(lang,...pack.story)),
            h('div', {className:'lf-shop-parts',role:'group','aria-label':text(lang,'أجزاء الحزمة','Bundle components')},
              components.filter(([value])=>value==='all'||pack.parts.includes(value)).map(([value,ar,en]) =>
                h('button',{key:value,type:'button',disabled:saving,'aria-pressed':part === value,onClick:() => {setPlain(false);setPart(value); setReplay(count => count + 1);setStatus('');setError('');setConfirmInk(false);}},h('span',null,text(lang,ar,en))))),
            h('p',{className:'lf-store-caption'},part==='all'
              ? text(lang,'تطبيق الحزمة يستبدل الزينة الحالية.','Applying a bundle replaces your current decorations.')
              : text(lang,'تطبيق هذه القطعة يحافظ على بقية زينتك.','Applying this part keeps your other decorations.')),
            h('details',{className:'lf-store-info'},
              h('summary',null,text(lang,'كيف تظهر الزينة؟','How decorations appear')),
              h('ul',{className:'lf-shop-includes'},
                components.slice(1).filter(([key])=>pack.parts.includes(key)).map(([key])=>
                  h('li',{key},icon('Check',16),text(lang,...componentDescriptions[key]))),
                h('li',null,icon('Eye',17),text(lang,'يراها زوار بروفايلك','Visible to profile visitors')))))) :
          h(R.Fragment,null,
            h('div', {className:'lf-shop-tabs',role:'group','aria-label':text(lang,'عرض المتجر','Shop view')},
              [['collections','المتجر','Store'],['owned','مجموعتي','Mine'],['saved','المحفوظات','Saved'],...(inkOn||previewInk?[['ink','الحبر','Ink']]:[])].map(([value,ar,en]) => h('button',{key:value,type:'button','aria-pressed':tab === value,onClick:() => {switchTab(value);}},text(lang,ar,en),value === 'saved' && wishlist.length>0 && h('span',null,wishlist.length)))),
            tab==='ink'&&(inkOn||previewInk)?h(InkPage,{lang,ink:previewInk?{balance:0,history:[]}:ink,readOnly:previewInk,reload:loadInk,goal,
              onShop:()=>switchTab('collections'),onReturn:()=>{switchTab('collections');setSelection(goal.id);setPart('all');setPlain(false);setGoal(null);}}):h(Catalog, {lang, profile:request.profile, wishlist, onSelect:selected, onWishlist:toggleWishlist,view:tab==='ink'?'collections':tab,owned:inkOwned,collected:[...new Set([...collected,...Object.values(equipped).filter(Boolean)])],equipped,catalogState,onCatalogState:setCatalogState,onBrowse:()=>{browseScroll.current=0;setCatalogState(initialFilters);setTab('collections');}})),
          !pack && feedback),
        pack && h('footer', {className:'lf-shop-footer'},
          feedback,
          !purchased && balance!==null && h('div',{className:'lf-store-cost'},
            h('span',null,inkMark(16),text(lang,'رصيدك ','Balance '),inkNumber(lang,balance)),
            inkShort>0 ? h('strong',null,text(lang,'ينقصك ','Short by '),inkNumber(lang,inkShort))
              : confirmInk && h('span',null,text(lang,'بعد الشراء ','After purchase '),inkNumber(lang,balance-pack.inkPrice))),
          h('div',{className:'lf-shop-order-summary'},
            h('div',null,h('strong',null,summary),
              h('small',null,!purchased ? text(lang,'شراء الحزمة كاملة','Buy full bundle') : demo ? text(lang,'تجربة مجانية','Demo access') :
                text(lang,...components.find(([key])=>key===part).slice(1)))),
            h('button',{type:'button',className:'lf-shop-apply',disabled:saving || waiting || (purchased&&isEquipped),
              onClick:() => {
                if(purchased)return apply(pack.id,part);
                if(checkInk){setLedger('pending');setError('');loadInk();return;}
                if(inkShort>0){setGoal(pack);setSelection(null);switchTab('ink');return;}
                buyWithInk();
              }},icon(isEquipped&&purchased?'Check':purchased?'Sparkles':inkShort>0?'BookOpen':'ShoppingBag',17),applyLabel)),
          confirmInk && h('button',{type:'button',className:'lf-shop-remove',disabled:saving,onClick:()=>setConfirmInk(false)},text(lang,'إلغاء','Cancel')),
          (isEquipped || (part==='all' && Object.values(equipped).includes(pack.id))) && h('button',{type:'button',className:'lf-shop-remove',disabled:saving,onClick:()=>apply(null,part)},
            part==='all'?text(lang,'إزالة قطع هذه الحزمة','Remove this bundle’s parts'):text(lang,'إزالة هذه القطعة','Remove this part')))));
    return root.ReactDOM.createPortal(content, root.document.querySelector('.lf-app'));
  }
  function start() {
    const boot = () => {
      const host = root.document.createElement('div'); host.className = 'lf-shop-controller'; root.document.body.appendChild(host);
      root.ReactDOM.createRoot(host).render(h(Shop));
      let scheduled = false;
      function styleNode(node,pack) {Object.entries(packStyle(pack)).forEach(([key,value]) => node.style.setProperty(key,value));}
      function decorate(page,value) {
        const choice = normalizeDecoration(value), signature = JSON.stringify(choice);
        const avatar = page.querySelector('.lf-profile-avatar,.lf-reader-avatar');
        if (avatar) {
          const pack = findBundle(choice.frame);
          page.classList.toggle('has-atelier-avatar',!!pack);
          let ring = avatar.querySelector('.lf-decoration-avatar-frame');
          if (pack) {
            if (!ring) {ring = root.document.createElement('span');ring.className = 'lf-decoration-avatar-frame lf-shop-frame-art';ring.setAttribute('aria-hidden','true');avatar.appendChild(ring);}
            styleNode(ring,pack);avatar.classList.add('has-decoration');
            const geometry=frameGeometry(pack.id);
            avatar.classList.add('has-calibrated-portrait');
            avatar.style.setProperty('--profile-decoration-avatar-size',avatarSize(pack.id,page.clientWidth)+'px');
            const overhang=ring.offsetWidth*(1-geometry.cx)-avatar.clientWidth/2;
            avatar.style.setProperty('--profile-avatar-frame-inset',Math.max(40,Math.ceil(overhang+14))+'px');
            avatar.style.setProperty('--atelier-avatar-bottom-gap',Math.max(12,Math.ceil(ring.getBoundingClientRect().bottom-avatar.getBoundingClientRect().bottom+18))+'px');
            const header=page.querySelector('.lf-profile-banner,.lf-reader-banner');
            if(header)page.style.setProperty('--atelier-owner-identity-inset',Math.max(18,Math.ceil(ring.getBoundingClientRect().bottom-header.getBoundingClientRect().bottom+18))+'px');
            const identity=page.querySelector('.lf-profile-identity,.lf-reader-identity');
            if(identity){
              page.style.setProperty('--atelier-identity-space',Math.ceil(ring.getBoundingClientRect().width+14)+'px');
              page.style.setProperty('--atelier-stacked-identity',Math.max(12,Math.ceil(ring.getBoundingClientRect().bottom-identity.getBoundingClientRect().top+16))+'px');
            }
            const connections=page.querySelector('.lf-profile-connections,.lf-reader-social-summary,.lf-reader-counts');
            if(connections)connections.style.setProperty('--profile-frame-connections-space',connectionInset(ring.getBoundingClientRect().bottom,connections.getBoundingClientRect().top)+'px');
            const bio=page.querySelector('.lf-profile-bio,.lf-reader-bio');
            if(bio&&page.dataset.profileLayout==='reader'){
              const baseline=bio.getBoundingClientRect().top-parseFloat(root.getComputedStyle(bio).marginTop||0);
              page.style.setProperty('--atelier-reader-bio-gap',Math.max(12,Math.ceil(ring.getBoundingClientRect().bottom-baseline+12))+'px');
            }else page.style.removeProperty('--atelier-reader-bio-gap');
            if(bio && page.dataset.profileLayout==='immersive'){
              const baseline=bio.getBoundingClientRect().top-parseFloat(root.getComputedStyle(bio).marginTop||0);
              page.style.setProperty('--profile-frame-bio-gap',Math.max(24,Math.ceil(ring.getBoundingClientRect().bottom-baseline+8))+'px');
            } else page.style.removeProperty('--profile-frame-bio-gap');
            if(root.LorefyFrameMotion)root.LorefyFrameMotion.mount(ring,{id:pack.artId},'avatar');
          } else {if (ring) ring.remove();avatar.classList.remove('has-decoration','has-calibrated-portrait');avatar.style.removeProperty('--profile-avatar-frame-inset');avatar.style.removeProperty('--profile-decoration-avatar-size');page.style.removeProperty('--profile-frame-bio-gap');page.querySelector('.lf-profile-connections,.lf-reader-social-summary,.lf-reader-counts')?.style.removeProperty('--profile-frame-connections-space');}
        }
        let pin = page.querySelector(':scope > .lf-decoration-page-pin');
        const pagePack = findBundle(choice.page);
        page.classList.toggle('has-page-decoration',!!pagePack);
        if (pagePack) {
          if (!pin) {
            pin = root.document.createElement('div');pin.className = 'lf-decoration-page-pin';pin.setAttribute('aria-hidden','true');
            const border = root.document.createElement('div');border.className = 'lf-decoration-page-border';pin.appendChild(border);page.prepend(pin);
          }
          styleNode(pin.firstElementChild,pagePack);pin.firstElementChild.dataset.frameArt=pagePack.artId;
          pin.firstElementChild.style.setProperty('--decoration-height',page.clientHeight + 'px');
          if(root.LorefyFrameMotion)root.LorefyFrameMotion.mount(pin.firstElementChild,{id:pagePack.artId},'page');
        } else if (pin) pin.remove();
        const effectPack = findBundle(choice.effect);
        let pageEffect = page.querySelector(':scope > .lf-studio-page-effect');
        if (effectPack) {
          if (pageEffect && pageEffect.getAttribute('data-effect') !== effectPack.id) {pageEffect.remove();pageEffect = null;}
          if (!pageEffect) {pageEffect = root.document.createElement('div');pageEffect.className = 'lf-studio-page-effect';pageEffect.setAttribute('aria-hidden','true');pageEffect.setAttribute('data-effect',effectPack.id);page.appendChild(pageEffect);}
          if (root.LorefyFrameMotion) root.LorefyFrameMotion.mount(pageEffect,{id:effectPack.artId},'effect');
        } else if (pageEffect) pageEffect.remove();
        const heading = page.querySelector('.lf-profile-name,.lf-reader-identity > h1');
        if (heading) nameplate(heading,findBundle(choice.nameplate));
        const themePack = findBundle(choice.theme);
        if (themePack) {if (page.getAttribute('data-studio-theme') !== themePack.artId) page.setAttribute('data-studio-theme',themePack.artId);}
        else page.removeAttribute('data-studio-theme');
        if (page.getAttribute('data-decoration-rendered') !== signature) page.setAttribute('data-decoration-rendered',signature);
      }
      // A visitor who likes another reader's look opens that exact pack in the store.
      function tryOn(page,value) {
        const banner = page.querySelector('.lf-reader-pinned-actions') || page.querySelector('.lf-reader-banner');
        if (!banner) return;
        const choice = normalizeDecoration(value), id = [choice.frame,choice.page,choice.effect,choice.nameplate,choice.theme].find(Boolean);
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
  return Object.freeze({bundles,filterCatalog,inkStatement,featuredStory,avatarFrame,nameplate,findBundle,isAvailable,DECORATION_KEY,normalizeDecoration,readDecoration,applyDecoration,frameGeometry,avatarSize,connectionInset,previewParts,readWishlist,writeWishlist,readCollected,writeCollected,priceLabel,Catalog,ProfilePreview,Entry,Shop,open,start});
});
