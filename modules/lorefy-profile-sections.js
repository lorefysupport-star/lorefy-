(function(root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.LorefyProfileSections = api;
})(typeof window !== 'undefined' ? window : null, function(root) {
  'use strict';
  const KEY = 'lorefy.user.profileLists.v1';
  const KINDS = {works:'book-open', characters:'users', authors:'pen-line'};  // list kind → icon
  const clean = (value, limit = 160) => String(value || '').trim().slice(0, limit);
  const safeImage = value => /^https?:\/\//i.test(clean(value, 2000)) ? clean(value, 2000) : '';
  function normalizeFolders(rows) {
    const ids = new Set();
    return (Array.isArray(rows) ? rows : []).slice(0, 40).map(row => {
      if (!row || typeof row !== 'object') return null;
      const id = clean(row.id, 100), name = clean(row.name, 100);
      if (!id || !name || ids.has(id)) return null;
      ids.add(id);
      const seen = new Set(), kind = row.kind === 'characters' || row.kind === 'authors' ? row.kind : 'works';
      const items = (Array.isArray(row.items) ? row.items : []).slice(0, 50).map(item => {
        if (!item || typeof item !== 'object') return null;
        const entryId = clean(item.id, 120), workId = clean(item.workId, 120);
        const key = workId + ':' + entryId;
        if (!entryId || seen.has(key)) return null;
        seen.add(key);
        return {id:entryId, workId, name:clean(item.name), image:safeImage(item.image)};
      }).filter(Boolean);
      return {id, name, description:clean(row.description, 500), kind,
        isPublic:row.isPublic === true, items, updatedAt:clean(row.updatedAt, 40)};
    }).filter(Boolean);
  }
  function read(storage, key, fallback) {
    try { return JSON.parse(storage.getItem(key) || 'null') || fallback; } catch (_) { return fallback; }
  }
  function account(storage) {
    return storage.getItem('lorefy.activeUser.v1') || read(storage, 'lorefy.session.v1', {}).userId ||
      read(storage, 'lorefy.identity.v1', {}).id || '00000000-0000-4000-8000-000000000099';
  }
  function foldersFor(profile, owner, storage) {
    return normalizeFolders(owner ? read(storage, KEY, []) : profile.profile_lists).filter(row => owner || row.isPublic);
  }
  function assertOwner(storage, owner) {
    if (!owner || account(storage) !== owner) throw Error('Profile list account changed');
  }
  function saveFolder(storage, owner, folder) {
    assertOwner(storage, owner);
    const normalized = normalizeFolders([folder])[0];
    if (!normalized) throw Error('Invalid profile list');
    const rows = foldersFor({}, true, storage);
    const index = rows.findIndex(row => row.id === normalized.id);
    if (index >= 0) rows[index] = normalized;
    else {
      if (rows.length >= 40) throw Error('Profile list limit reached');
      rows.unshift(normalized);
    }
    storage.setItem(KEY, JSON.stringify(rows));
    return normalized;
  }
  function deleteFolder(storage, owner, id) {
    assertOwner(storage, owner);
    storage.setItem(KEY, JSON.stringify(foldersFor({}, true, storage).filter(row => row.id !== id)));
  }
  async function removeFolderAndSync(storage, owner, folder, backend, legacy) {
    assertOwner(storage, owner);
    if (folder.legacyId) {
      if (!legacy || !legacy.remove) throw Error('Legacy list unavailable');
      legacy.remove(folder, owner);
    } else deleteFolder(storage, owner, folder.id);
    let synced = true;
    if (backend && backend.mode === 'live') {
      try { synced = await backend.push() !== false; } catch (_) { synced = false; }
    }
    assertOwner(storage, owner);
    return synced;
  }
  function setFolderVisibility(storage, owner, id, isPublic) {
    assertOwner(storage, owner);
    if (typeof isPublic !== 'boolean') throw Error('Invalid profile list visibility');
    const folder = foldersFor({}, true, storage).find(row => row.id === id);
    if (!folder) throw Error('Profile list no longer exists');
    const saved = saveFolder(storage, owner, Object.assign({}, folder, {isPublic, updatedAt:new Date().toISOString()}));
    if (root && storage === root.localStorage) root.dispatchEvent(new root.CustomEvent('lorefy:stored-state', {detail:{key:KEY}}));
    return saved;
  }
  function moveItem(items, index, delta) {
    const result = items.slice(), target = index + delta;
    if (index >= 0 && index < result.length && target >= 0 && target < result.length)
      [result[index], result[target]] = [result[target], result[index]];
    return result;
  }
  function postsFor(rows, profile) {
    return rows.filter(row => !row.parent_id && !row.is_deleted &&
      (profile.id ? String(row.user_id) === String(profile.id) :
        clean(row.profile && row.profile.username).toLowerCase() === clean(profile.username).toLowerCase()))
      .sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
  }
  function profileEntries(posts, reviews, profile, owner) {
    const entries=postsFor(posts,profile).filter(post => owner || (post.is_public !== false && !post.private)).map(post=>({id:'post:'+post.id,ts:Date.parse(post.created_at)||0,post}));
    const seen=new Set();
    (reviews||[]).forEach(review=>{
      if (!review || (!owner && (review.is_public === false || review.is_deleted || review.private === true)) || seen.has(String(review.id)) || !(review.userId===profile.id || owner && review.userId==='me'))return;
      seen.add(String(review.id));entries.push({id:'review:'+review.id,ts:Number(review.ts)||0,review});
    });
    return entries.sort((a,b)=>b.ts-a.ts);
  }
  function activityGroups(entries, language) {
    const en=language==='en', days=new Map();
    const display=new Intl.DateTimeFormat(en?'en':'ar-u-nu-latn',{month:'long',day:'numeric',year:'numeric'});
    for (const entry of entries) {
      const day=new Date(entry.ts);
      const valid=entry.ts>0 && Number.isFinite(day.getTime());
      const key=valid?[day.getFullYear(),day.getMonth()+1,day.getDate()].map(n=>String(n).padStart(2,'0')).join('-'):'undated';
      if (!days.has(key)) days.set(key,{key,label:valid?display.format(day):(en?'Undated':'بدون تاريخ'),entries:[]});
      days.get(key).entries.push(entry);
    }
    return Array.from(days.values());
  }
  function labels(lang) {
    const en = lang === 'en';
    return en ? {
      tabs:['Overview','Lists','Activity'], filters:{all:'All',post:'Posts',review:'Reviews'},emptyActivity:'No activity yet',emptyReviews:'No reviews yet', navigation:'Profile sections', create:'New list', edit:'Edit list',
      name:'List name', description:'Description', works:'Works', characters:'Characters', authors:'Authors', public:'Visible to everyone',
      publicShort:'Public', private:'Private', save:'Save list', cancel:'Cancel', back:'Back to lists', remove:'Delete list', options:'List options', emptyList:'This list is empty',
      confirm:'Delete this list?', yes:'Delete', no:'Keep list', empty:'No lists yet', deleted:'List deleted',
      emptyPosts:'No posts yet', write:'Write a post', search:'Search works', searchCharacters:'Search characters', searchAuthors:'Search authors',
      chooseWork:'Choose a work', changeWork:'Change work', loading:'Loading...', retry:'Retry',
      failed:'Could not load. Try again.', saved:'List saved', saveFailed:'Could not save the list.',
      syncPending:'Saved on this device. Cloud sync is pending.', older:'Older posts', more:'Show more',
      unavailable:'Could not load public lists. Try again.',
      up:'Move up', down:'Move down', removeItem:'Remove item', limit:'Up to 50 entries per list',
      add:'Add', selected:'Selected', noResults:'No results', count:'entries', position:'Position', newTitle:'New ranked list'
    } : {
      tabs:['لمحة','القوائم','النشاط'], filters:{all:'الكل',post:'المنشورات',review:'المراجعات'},emptyActivity:'لا يوجد نشاط بعد',emptyReviews:'لا توجد مراجعات بعد', navigation:'أقسام البروفايل', create:'قائمة جديدة', edit:'تعديل القائمة',
      name:'اسم القائمة', description:'الوصف', works:'أعمال', characters:'شخصيات', authors:'مؤلفون', public:'ظاهرة للجميع',
      publicShort:'عامة', private:'خاصة', save:'حفظ القائمة', cancel:'إلغاء', back:'العودة للقوائم', remove:'حذف القائمة', options:'خيارات القائمة', emptyList:'القائمة فارغة',
      confirm:'حذف هذه القائمة؟', yes:'حذف', no:'إبقاء القائمة', empty:'لا توجد قوائم بعد', deleted:'تم حذف القائمة',
      emptyPosts:'لا توجد منشورات بعد', write:'منشور جديد', search:'ابحث عن عمل', searchCharacters:'ابحث عن شخصية', searchAuthors:'ابحث عن مؤلف',
      chooseWork:'اختيار عمل', changeWork:'تغيير العمل', loading:'جارٍ التحميل...', retry:'إعادة المحاولة',
      failed:'تعذر التحميل. حاول مجدداً.', saved:'تم حفظ القائمة', saveFailed:'تعذر حفظ القائمة.',
      syncPending:'حُفظت على هذا الجهاز. المزامنة السحابية معلقة.', older:'تغريدات أقدم', more:'عرض المزيد',
      unavailable:'تعذر تحميل القوائم العامة. حاول مجدداً.',
      up:'رفع الترتيب', down:'خفض الترتيب', removeItem:'إزالة العنصر', limit:'حتى 50 عنصراً لكل قائمة',
      add:'إضافة', selected:'محدد', noResults:'لا توجد نتائج', count:'عنصر', position:'الترتيب', newTitle:'قائمة مرتبة جديدة'
    };
  }
  function matchesFolder(folder, query) {
    const normalize=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f\u0640\u064b-\u065f]/g,'').toLowerCase();
    const needle=normalize(query).trim();
    return !needle || [folder.name,folder.description,...(folder.items||[]).map(item=>item.name)].some(value=>normalize(value).includes(needle));
  }
  const api = {KEY, KINDS, matchesFolder, account, normalizeFolders, foldersFor, saveFolder, deleteFolder, removeFolderAndSync, setFolderVisibility, moveItem, postsFor, profileEntries, activityGroups, labels};
  if (!root || !root.document) return api;
  const doc = root.document, states = new WeakMap(), liveStates = new Set();
  let scheduled = false, serial = 0;
  const text = () => labels(doc.documentElement.lang);
  function node(tag, attrs = {}, children = []) {
    const element = doc.createElement(tag);
    Object.entries(attrs).forEach(([key,value]) => {
      if (key === 'text') element.textContent = value;
      else if (key === 'class') element.className = value;
      else if (key.startsWith('on')) element.addEventListener(key.slice(2),value);
      else if (value != null) element.setAttribute(key,value);
    });
    for (const child of children) if (child) element.appendChild(child);
    return element;
  }
  const icon = name => node('i', {'data-lucide':name, 'aria-hidden':'true'});
  function hydrate(host) { if (root.lucide) root.lucide.createIcons({root:host}); }
  function button(label, symbol, action, cls = '') {
    return node('button', {type:'button', class:'lf-profile-section-button ' + cls, 'aria-label':label,
      title:label, onclick:action}, [symbol && icon(symbol), !cls.includes('is-icon') && node('span',{text:label})]);
  }
  function releaseListImages(host) {
    host.querySelectorAll('[data-profile-list-media]').forEach(holder => {
      if (holder._portraitMedia) holder._portraitMedia.dispose(true);
      holder._portraitMedia=null;
    });
  }
  function replacePanel(state, ...children) {
    releaseListImages(state.panel);
    state.panel.replaceChildren(...children);
  }
  function image(item, retryHost) {
    const holder = node('span', {class:'lf-profile-list-image','data-profile-list-media':'1'});
    if (root.LorefyPortraitMedia) {
      if (retryHost) {
        holder.tabIndex=-1;
        holder.setAttribute('role','group'); holder.setAttribute('aria-label',clean(item.name));
      }
      holder._portraitMedia=root.LorefyPortraitMedia.mount(holder,{
        src:safeImage(item.image),alt:clean(item.name),initials:clean(item.name).slice(0,1),
        language:doc.documentElement.lang,loading:'lazy',retry:!!retryHost,
        retryHost:retryHost===true?holder:retryHost || undefined,
        focusTarget:() => holder.parentElement?.querySelector('.lf-profile-list-select:not(:disabled),.lf-profile-rank-tools button:not(:disabled)') || holder
      });
      return holder;
    }
    if (safeImage(item.image)) {
      const img = node('img', {src:item.image, alt:'', loading:'lazy', decoding:'async'});
      img.addEventListener('error',() => { img.remove(); holder.textContent = clean(item.name).slice(0,1); });
      holder.appendChild(img);
    } else holder.textContent = clean(item.name).slice(0,1);
    return holder;
  }
  function identity() {
    const raw = read(root.localStorage,'lorefy.identity.v1',{});
    return {id:account(root.localStorage), username:raw.un || raw.username, name:raw.name, avatar:raw.avatar};
  }
  function contentHeader(title, action) {
    return node('header',{class:'lf-profile-section-head'},[node('h2',{text:title}), action]);
  }
  function emptySection(message, symbol) {
    return node('div',{class:'lf-profile-section-empty is-profile-empty-state',role:'status'},[
      icon(symbol),node('p',{text:message})
    ]);
  }
  function notice(state, message) {
    replacePanel(state,node('p',{class:'lf-profile-section-empty',role:'status',text:message}));
  }
  function current(state) { return state.page.isConnected && states.get(state.page)===state &&
    (!state.owner || account(root.localStorage) === state.profile.id); }
  function folderMeta(folder, t, compact=false) {
    return t[folder.kind]+' · '+folder.items.length+(compact?'':' '+t.count);
  }
  function folderVisibility(folder, t, compact=false) {
    return node('span',{class:'lf-profile-folder-visibility'},[
      icon(folder.isPublic?'globe':'lock'),node('small',{text:folder.isPublic?(compact?t.publicShort:t.public):t.private})
    ]);
  }
  function folderPreview(folder, showItems=false) {
    const previews=showItems?folder.items.slice(0,3):[];
    // Covers sit inside a frosted pocket and fan out of it on press (CSS only).
    return node('span',{class:'lf-profile-folder-stage','data-folder-kind':folder.kind,'data-preview-count':previews.length,'aria-hidden':'true'},[
      previews.length ? node('span',{class:'lf-profile-folder-covers'},previews.map(item=>image(item))) : null,
      node('span',{class:'lf-profile-folder-glass'},[previews.length ? null : icon(KINDS[folder.kind])])
    ]);
  }
  function chooseListKind(state) {
    const t=text(), en=doc.documentElement.lang==='en';
    replacePanel(state,contentHeader(t.create,button(t.back,doc.documentElement.lang==='en'?'arrow-left':'arrow-right',()=>renderFolders(state))),
      node('p',{class:'lf-profile-list-kind-intro',text:en?'What would you like to collect?':'ما الذي تريد جمعه؟'}));
    [['works','book-open',en?'Work list':'قائمة أعمال',en?'Collect, rank and share your reads':'اجمع أعمالك ورتّبها وشاركها'],
     ['characters','users',en?'Character list':'قائمة شخصيات',en?'Your favourite characters, ranked':'شخصياتك المفضلة بالترتيب'],
     ['authors','pen-line',en?'Author list':'قائمة مؤلفين',en?'The writers and artists you love, ranked':'كتّابك ورسّاميك المفضلون بالترتيب']].forEach(([kind,symbol,title,description])=>{
      state.panel.appendChild(node('button',{type:'button',class:'lf-profile-list-kind',onclick:()=>editFolder(state,null,kind)},[
        icon(symbol),node('span',{},[node('strong',{text:title}),node('small',{text:description})]),icon('chevron-right')]));
    }); hydrate(state.panel);
  }
  function visibleFolders(state) {
    return foldersFor(state.profile,state.owner,root.localStorage).concat(state.owner && root.LorefyLegacyLists ? root.LorefyLegacyLists.rows() : []);
  }
  function renderFolders(state) {
    const t = text(), rows = visibleFolders(state);
    replacePanel(state,contentHeader(t.tabs[1],state.owner && button(t.create,'plus',() => chooseListKind(state),'is-profile-create')));
    if (!state.owner && state.profile.profile_details_pending) {
      state.panel.appendChild(node('p',{role:'status',class:'lf-profile-section-empty',text:t.loading}));
      return;
    }
    if (!state.owner && state.profile.profile_lists_error) {
      state.panel.appendChild(node('p',{role:'status',class:'lf-profile-section-empty',text:t.unavailable}));
      state.panel.appendChild(button(t.retry,'rotate-cw',() => reloadFolders(state)));
      return;
    }
    if (!rows.length) {
      if(state.owner){
        const en=state.lang==='en';
        const group=node('div',{class:'lf-portrait-start'});
        for(const [kind,symbol] of Object.entries(KINDS)){
          group.appendChild(button(t[kind],symbol,()=>editFolder(state,null,kind)));
        }
        state.panel.appendChild(node('p',{class:'lf-portrait-intro',text:en?'Start a list with your favorites':'ابدأ قائمة من مفضلاتك'}));state.panel.appendChild(group);
      }else state.panel.appendChild(emptySection(t.empty,'folder'));
      hydrate(state.panel); return;
    }
    const grid = node('div',{class:'lf-profile-folder-grid'}), mixed = new Set(rows.map(row=>row.kind)).size>1;
    const filter = mixed && rows.some(row=>row.kind===state.folderFilter) ? state.folderFilter : 'all';
    state.folderFilter=filter;
    const label=state.lang==='en'?'Search lists and their contents':'ابحث في القوائم ومحتوياتها';
    const noResults=node('p',{class:'lf-portrait-intro',role:'status',text:t.noResults,hidden:''});
    const search=node('input',{type:'search',class:'lf-portrait-search',placeholder:label,'aria-label':label});
    function updateResults(){
      let visible=0;
      Array.from(grid.children).forEach((entry,i)=>{
        if(entry._folderFade){entry._folderFade.cancel();entry._folderFade=null;}
        entry.hidden=!(state.folderFilter==='all'||entry.dataset.folderKind===state.folderFilter)||!matchesFolder(rows[i],search.value);
        if(!entry.hidden)visible++;
      });
      noResults.hidden=visible>0;
    }
    if(rows.length>1){
      search.addEventListener('input',updateResults);
      state.panel.appendChild(search);
    }
    if (mixed) state.panel.appendChild(node('div',{class:'lf-profile-activity-filters lf-profile-folder-filters',role:'group','aria-label':t.tabs[1]},
      [['all',t.filters.all,'layers']].concat(Object.keys(KINDS).filter(key=>rows.some(row=>row.kind===key)).map(key=>[key,t[key],KINDS[key]])).map(([key,label,symbol])=>
        node('button',{type:'button','data-folder-filter':key,'aria-pressed':String(key===filter),
          onclick:event=>{filterFolders(state,grid,key,event.currentTarget);if(search.value)updateResults();}},[icon(symbol),node('span',{text:label})]))));
    rows.forEach(folder => {
      const card = node('button',{type:'button',class:'lf-profile-folder','data-profile-folder':folder.id,
        'aria-label':folder.name+' · '+folderMeta(folder,t)+' · '+(folder.isPublic?t.public:t.private),
        onclick:event => {
          state.listReturnTop=event.currentTarget.getBoundingClientRect().top;
          state.listReturnScroll=[];
          for (let n=event.currentTarget.parentElement;n;n=n.parentElement) {
            if (n===doc.scrollingElement || (n.scrollHeight>n.clientHeight && /auto|scroll/.test(root.getComputedStyle(n).overflowY)))
              state.listReturnScroll.push([n,n.scrollTop]);
          }
          showFolder(state,folder);
        }},[
        folderPreview(folder,true),
        node('span',{class:'lf-profile-folder-caption'},[
          node('strong',{'data-no-translate':'true',dir:'auto',text:folder.name}),
          node('span',{class:'lf-profile-folder-meta'},[node('small',{text:folderMeta(folder,t,true)}),folderVisibility(folder,t,true)])
        ])
      ]);
      grid.appendChild(node('div',{class:'lf-profile-folder-entry','data-folder-kind':folder.kind,
        hidden:filter==='all'||folder.kind===filter?null:''},[card]));
    });
    state.panel.appendChild(grid); state.panel.appendChild(noResults); hydrate(state.panel);
  }
  function filterFolders(state, grid, key, trigger) {
    state.folderFilter=key;
    trigger.parentElement.querySelectorAll('[data-folder-filter]').forEach(option=>option.setAttribute('aria-pressed',String(option===trigger)));
    const calm=!root.matchMedia || root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    grid.querySelectorAll('.lf-profile-folder-entry').forEach(entry=>{
      const show=key==='all' || entry.dataset.folderKind===key;
      if (entry._folderFade) entry._folderFade.cancel();
      if (show===!entry.hidden) return;
      if (show) {
        entry.hidden=false;
        if (!calm) entry._folderFade=entry.animate([{opacity:0,filter:'blur(8px)',transform:'scale(.94)'},{opacity:1,filter:'blur(0)',transform:'none'}],
          {duration:320,easing:'cubic-bezier(.22,1,.36,1)'});
      } else if (calm) entry.hidden=true;
      else {
        const fade=entry._folderFade=entry.animate([{opacity:1,filter:'blur(0)'},{opacity:0,filter:'blur(8px)',transform:'scale(.94)'}],
          {duration:200,easing:'ease-out',fill:'forwards'});
        fade.onfinish=()=>{ entry.hidden=true; fade.cancel(); };
      }
    });
  }
  async function reloadFolders(state) {
    if (!current(state) || state.listsBusy || state.owner) return;
    const viewer=account(root.localStorage), profileId=state.profile.id;
    state.listsBusy=true; notice(state,text().loading);
    try {
      const profile=await root.LorefyBackend.getPublicProfile(profileId);
      if (!current(state) || viewer!==account(root.localStorage) || state.profile.id!==profileId) return;
      if (profile && profile.id===profileId) state.profile=Object.assign({},state.profile,{
        profile_lists:profile.profile_lists,profile_lists_error:!!profile.profile_lists_error
      });
      state.page.__lorefyProfileSnapshot=state.profile;
    } catch (_) {
      if (!current(state) || viewer!==account(root.localStorage)) return;
      state.profile.profile_lists_error=true;
    } finally {
      state.listsBusy=false;
      if (current(state) && viewer===account(root.localStorage) && state.tab==='lists') renderFolders(state);
    }
  }
  function refreshListView(state) {
    const intro=state.panel.querySelector('.lf-profile-list-intro');
    if (!intro) {
      if (!state.panel.querySelector('.lf-profile-list-editor,.lf-profile-list-kind')) renderFolders(state);
      return;
    }
    const folder=visibleFolders(state).find(row=>row.id===intro.dataset.folderId);
    if (!folder || (!state.owner && state.profile.profile_lists_error)) { renderFolders(state); return; }
    if (JSON.stringify(folder)!==intro.folderStamp) showFolder(state,folder,false);
  }
  function folderOptions(state, folder) {
    const t=text(), trigger=node('summary',{'aria-label':t.options,title:t.options},[icon('ellipsis')]);
    const options=node('details',{class:'lf-profile-list-options lf-profile-list-toolbar-actions',onkeydown:event=>{
      if (event.key!=='Escape' || !options.open) return;
      event.preventDefault(); event.stopPropagation();
      options.open=false; trigger.focus();
    }},[trigger,
      node('div',{class:'lf-profile-list-action-popover'},[
        button(t.edit,'pencil',() => {
          options.open=false;
          if (folder.legacyId) root.LorefyLegacyLists.open(folder);
          else editFolder(state,folder);
        }),
        folder.items.length>0 && root.LorefyShareComposer?.open &&
          button(doc.documentElement.lang==='en'?'Share image':'مشاركة كصورة','share-2',() => {
            if (!current(state)) return;
            options.open=false;
            trigger.focus();
            root.LorefyShareComposer.open({
              kind:'top', subject:folder.kind, title:folder.name, text:folder.description,
              profile:root.LorefyShareComposer.currentProfile(), items:folder.items
            });
          }),
        button(t.remove,'trash-2',() => {
          options.open=false;
          confirmDelete(state,folder,trigger);
        },'is-destructive')
      ])
    ]);
    options.addEventListener('focusout',event=>{
      if (event.relatedTarget && !options.contains(event.relatedTarget)) options.open=false;
    });
    return options;
  }
  function showFolder(state, folder, enter=true) {
    const t = text(), items=folder.items, kind=t[folder.kind], authors=folder.kind==='authors' && root.LorefyAuthorPage;
    const intro = node('header',{class:'lf-profile-list-intro','data-folder-id':folder.id},[
      node('div',{class:'lf-profile-list-cover-stack','aria-hidden':'true'}, items.length
        ? items.slice(0,3).map(item=>image(item)) : [icon(KINDS[folder.kind])]),
      node('div',{class:'lf-profile-list-intro-copy'},[
        node('span',{class:'lf-profile-list-kind-label',text:kind}),
        node('h2',{'data-no-translate':'true',dir:'auto',text:folder.name}),
        node('div',{class:'lf-profile-list-meta'},[folderVisibility(folder,t,true)])
      ]),
      folder.description && node('p',{class:'lf-profile-list-description','data-no-translate':'true',dir:'auto',text:folder.description})
    ]);
    intro.folderStamp=JSON.stringify(folder);
    replacePanel(state,node('div',{class:'lf-profile-list-toolbar'},[
      button(t.back,doc.documentElement.lang==='en'?'arrow-left':'arrow-right',() => {
        renderFolders(state);
        const card = Array.from(state.panel.querySelectorAll('[data-profile-folder]')).find(el => el.dataset.profileFolder===folder.id);
        if (card) card.focus({preventScroll:true});
        for (const [scroller,top] of state.listReturnScroll || []) {
          if (scroller.isConnected) scroller.scrollTo({top,behavior:'instant'});
        }
        if (card && state.listReturnScroll?.length) {
          const target=Math.min(Math.max(state.listReturnTop,0),Math.max(0,root.innerHeight-card.offsetHeight));
          for (const [scroller] of state.listReturnScroll) {
            if (scroller.isConnected) scroller.scrollTo({top:scroller.scrollTop+card.getBoundingClientRect().top-target,behavior:'instant'});
          }
        } else card?.scrollIntoView({block:'nearest',behavior:'instant'});
        state.listReturnScroll=null;
      },'is-back'),
      state.owner && folderOptions(state,folder)
    ]),intro);
    const list = node('ol',{class:'lf-profile-ranked-list is-detail-list','aria-label':kind,'data-list-kind':folder.kind});
    items.forEach((item,index) => list.appendChild(node('li',{},[
      image(item,true),
      // An author opens their page; works and characters stay plain rows.
      authors ? node('button',{type:'button',class:'lf-profile-list-author-link',onclick:()=>authors.open(item.name)},
        [node('strong',{'data-no-translate':'true',dir:'auto',text:item.name})])
        : node('strong',{'data-no-translate':'true',dir:'auto',text:item.name}),
      node('span',{class:'lf-profile-list-rank','aria-hidden':'true',text:String(index+1)})
    ])));
    state.panel.appendChild(node('section',{class:'lf-profile-list-contents'},[
      node('header',{class:'lf-profile-list-contents-head'},[
        node('h3',{text:kind}),node('span',{text:String(items.length)})
      ]),
      items.length?list:emptySection(t.emptyList,KINDS[folder.kind])
    ]));
    hydrate(state.panel);
    if (enter) {
      state.panel.scrollIntoView({block:'start',behavior:'instant'});
      state.panel.querySelector('.is-back').focus({preventScroll:true});
    }
  }
  function confirmDelete(state, folder, opener=doc.activeElement) {
    if (!state.owner || !current(state)) return;
    const t=text();
    state.panel.querySelector('.lf-profile-list-confirm')?.remove();
    const confirmation=node('div',{class:'lf-profile-list-confirm',role:'group','aria-label':t.confirm},[
      node('p',{text:t.confirm+' '+folder.name})
    ]);
    const cancel=button(t.no,'x',()=>{confirmation.remove(); if(opener?.isConnected)opener.focus();});
    const accept=button(t.yes,'trash-2',async()=>{
      if (accept.disabled || !current(state)) return;
      accept.disabled=true; cancel.disabled=true;
      try {
        const synced=await removeFolderAndSync(root.localStorage,state.profile.id,folder,root.LorefyBackend,root.LorefyLegacyLists);
        if (!current(state) || state.tab!=='lists') return;
        renderFolders(state);
        state.panel.appendChild(node('p',{role:'status',class:'lf-profile-list-meta',text:synced?t.deleted:t.syncPending}));
        state.panel.querySelector('.is-profile-create')?.focus({preventScroll:true});
      } catch (_) {
        if (!current(state) || state.tab!=='lists') return;
        accept.disabled=false; cancel.disabled=false;
        confirmation.appendChild(node('p',{role:'alert',text:t.saveFailed}));
      }
    },'is-destructive');
    confirmation.addEventListener('keydown',event=>{
      if (event.key==='Escape' && !cancel.disabled) { event.preventDefault(); cancel.click(); }
    });
    confirmation.append(accept,cancel); state.panel.prepend(confirmation); hydrate(confirmation);
    cancel.focus(); confirmation.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function catalog() { return root.LorefyMangaData || []; }
  function workItem(work) {
    const cover = root.LorefyCoverAPI;
    return {id:String(work.id), workId:String(work.id), name:work.titleEnglish || work.title || work.ar,
      image:safeImage(cover && cover.primary ? cover.primary(work) : work.cover || work.sourceCoverUrl || work.coverImage)};
  }
  function editFolder(state, source, initialKind) {
    const t = text(), draft = source ? JSON.parse(JSON.stringify(source)) :
      {id:root.crypto.randomUUID(),name:'',description:'',kind:initialKind||'characters',isPublic:true,items:[]};
    const editOwner = state.profile.id;
    replacePanel(state,contentHeader(source?t.edit:t.newTitle,button(t.cancel,'x',() => {
      const saved=source && foldersFor(state.profile,state.owner,root.localStorage).find(row=>row.id===source.id);
      if (saved) showFolder(state,saved); else renderFolders(state);
    })));
    const form = node('form',{class:'lf-profile-list-editor'});
    const name = node('input',{type:'text',maxlength:100,required:'required',value:draft.name,'aria-label':t.name,placeholder:t.name,dir:'auto','data-no-translate':'true'});
    const description = node('textarea',{maxlength:500,'aria-label':t.description,placeholder:t.description,dir:'auto','data-no-translate':'true'});
    description.value = draft.description;
    const kind = node('select',{'aria-label':t.tabs[1]},[
      node('option',{value:'characters',text:t.characters}),node('option',{value:'works',text:t.works}),node('option',{value:'authors',text:t.authors})
    ]);
    kind.value = draft.kind; kind.disabled = draft.items.length > 0;
    const visibility = node('input',{type:'checkbox'}); visibility.checked = draft.isPublic;
    form.append(name,description,node('div',{class:'lf-profile-list-options'},[
      kind,node('label',{},[visibility,node('span',{text:t.public})])
    ]));
    const selected = node('ol',{class:'lf-profile-ranked-list is-editing','data-list-kind':draft.kind});
    const status = node('p',{role:'status',class:'lf-profile-list-meta'});
    const search = node('input',{type:'search','aria-label':draft.kind==='authors'?t.searchAuthors:t.search,placeholder:draft.kind==='authors'?t.searchAuthors:t.search,dir:'auto','data-no-translate':'true'});
    const results = node('div',{class:'lf-profile-list-results'});
    const workLabel = node('div',{class:'lf-profile-list-work-label'});
    let activeWork = null, cast = [], castBusy = false, generation = 0;
    function isEditing() { return current(state) && form.isConnected && editOwner === account(root.localStorage); }
    const selectedNodes=new Map();
    let resultUpdates=[];
    function updateResultSelection(){resultUpdates.forEach(update=>update());}
    function selectedRows(focusIndex, action) {
      const retained=new Set(draft.items);
      selectedNodes.forEach((entry,item)=>{if(!retained.has(item)){releaseListImages(entry.row);entry.row.remove();selectedNodes.delete(item);}});
      draft.items.forEach((item,index) => {
        let entry=selectedNodes.get(item);
        if(!entry){
          function move(delta) {
            const from=draft.items.indexOf(item);if(from<0)return;
            draft.items=moveItem(draft.items,from,delta);
            selectedRows(from+delta,delta<0?0:1);
            status.textContent=item.name+' · '+t.position+' '+(from+delta+1)+' / '+draft.items.length;
          }
          const up=button(t.up+' · '+item.name,'arrow-up',()=>move(-1),'is-icon');
          const down=button(t.down+' · '+item.name,'arrow-down',()=>move(1),'is-icon');
          const rank=node('span',{class:'lf-profile-list-rank'});
          const row=node('li');
          row.append(rank,image(item,row),node('strong',{'data-no-translate':'true',dir:'auto',text:item.name}),
            node('div',{class:'lf-profile-rank-tools'},[up,down,button(t.removeItem+' · '+item.name,'x',()=>{
              const at=draft.items.indexOf(item);if(at<0)return;
              draft.items.splice(at,1);selectedRows(Math.min(at,draft.items.length-1),2);updateResultSelection();
            },'is-icon')]));
          entry={row,rank,up,down};selectedNodes.set(item,entry);hydrate(row);
        }
        entry.rank.textContent=String(index+1);entry.up.disabled=index===0;entry.down.disabled=index===draft.items.length-1;
        if(selected.children[index]!==entry.row)selected.insertBefore(entry.row,selected.children[index]||null);
      });
      kind.disabled=draft.items.length>0;status.textContent=draft.items.length+' / 50';
      if(action!=null){
        const row=selected.children[focusIndex],controls=row&&row.querySelector('.lf-profile-rank-tools').querySelectorAll('button');
        const control=controls&&(controls[action].disabled?controls[action===0?1:0]:controls[action]);
        (control||search).focus();
      }
    }
    function add(item) {
      if(draft.items.length>=50){status.textContent=t.limit;return;}
      if(draft.items.some(row=>row.id===item.id&&row.workId===item.workId))return;
      draft.items.push(item);selectedRows();updateResultSelection();
    }
    async function chooseWork(work) {
      activeWork=work; cast=[]; castBusy=true; const request=++generation;
      search.value=''; search.placeholder=t.searchCharacters; search.setAttribute('aria-label',t.searchCharacters);
      workLabel.replaceChildren(node('strong',{'data-no-translate':'true',dir:'auto',text:work.title}),
        button(t.changeWork,'arrow-left-right',() => {
          ++generation; activeWork=null; castBusy=false; workLabel.replaceChildren();
          search.value=''; search.placeholder=t.search; search.setAttribute('aria-label',t.search); searchResults(); search.focus();
        }));
      const system=root.LorefyCharacterSystem;
      cast=system && system.catalogCast ? system.catalogCast(work.sourceWork || work) : [];
      searchResults();
      try {
        if (system && system.loadCast) cast=await system.loadCast(work.sourceWork || work,{allowTitleSearch:true,onPartial:rows => {
          if (isEditing() && request===generation) { cast=rows; searchResults(); }
        }});
        if (!isEditing() || request!==generation) return;
        castBusy=false; searchResults();
      } catch (_) {
        if (!isEditing() || request!==generation) return;
        castBusy=false; status.textContent=t.failed; searchResults();
        results.appendChild(button(t.retry,'rotate-cw',() => chooseWork(work)));
      }
    }
    // Authors come from the author page's picker list: your library, ratings and Top authors, then the catalog.
    function authorResults(q) {
      const pages=root.LorefyAuthorPage, rows=pages ? pages.candidates(q).slice(0,25) : [];
      rows.forEach(row => {
        const top=pages.topAuthors().find(r=>r.key===row.key);
        const entry={id:'author:'+row.key,workId:'',name:pages.displayName(row.name),image:top?top.image:''}, source=row.name;
        const isChosen=()=>draft.items.some(item=>item.id===entry.id);
        const select=button(entry.name,isChosen()?'check':'plus',() => {
          if (isChosen()) return;
          add(entry);
          // Fill in a Wikipedia portrait once it is known; the row redraws with it.
          if (!entry.image) pages.info(source).then(data => {
            if (!data || !data.image || !isEditing() || !draft.items.includes(entry)) return;
            entry.image=data.image; const old=selectedNodes.get(entry);
            if (old) { releaseListImages(old.row); old.row.remove(); selectedNodes.delete(entry); }
            selectedRows();
          });
        },'lf-profile-list-select');
        const result=node('div',{class:'lf-profile-section-button is-result is-author','data-no-translate':'true'},[image(entry,true),select]);
        select.disabled=isChosen();
        result.addEventListener('click',event=>{if(!event.target.closest('button'))select.click();});
        resultUpdates.push(()=>{const selected=isChosen();select.disabled=selected;
          if(result.dataset.selected!==String(selected)){result.dataset.selected=String(selected);const symbol=select.querySelector('i,svg');if(symbol)symbol.replaceWith(icon(selected?'check':'plus'));hydrate(select);}});
        result.dataset.selected=String(isChosen()); results.appendChild(result);
      });
      if (!rows.length) results.appendChild(node('p',{text:q?t.noResults:t.searchAuthors}));
    }
    function searchResults() {
      resultUpdates=[];
      releaseListImages(results); results.replaceChildren();
      const q=search.value.trim().toLowerCase();
      if (draft.kind==='authors') authorResults(q);
      else if (activeWork && draft.kind==='characters') {
        const matches=cast.filter(character => [character.name,character.latin,character.nameAr].join(' ').toLowerCase().includes(q)).slice(0,40);
        matches.forEach(character => {
          const entry={id:String(character.id || character.key || character.name),workId:String(activeWork.id),
            name:character.name || character.latin,image:safeImage(character.image || character.img || character.cover)};
          const chosen=draft.items.some(item=>item.id===entry.id && item.workId===entry.workId);
          const select=button(entry.name,chosen?'check':'plus',() => add(entry),'lf-profile-list-select');
          const result=node('div',{class:'lf-profile-section-button is-result','data-no-translate':'true'},[image(entry,true),select]);
          select.disabled=chosen;
          result.addEventListener('click',event=>{if(!event.target.closest('button'))select.click();});
          resultUpdates.push(()=>{const selected=draft.items.some(item=>item.id===entry.id&&item.workId===entry.workId);select.disabled=selected;
            if(result.dataset.selected!==String(selected)){result.dataset.selected=String(selected);const symbol=select.querySelector('i,svg');if(symbol)symbol.replaceWith(icon(selected?'check':'plus'));hydrate(select);}});
          result.dataset.selected=String(chosen); results.appendChild(result);
        });
        if (castBusy) results.appendChild(node('p',{text:t.loading,role:'status'}));
        else if (!matches.length) results.appendChild(node('p',{text:t.noResults}));
      } else {
        const library=read(root.localStorage,'lorefy.user.library.v2',{});
        const matches=catalog().filter(work => q ?
          (root.LorefyCatalogData && root.LorefyCatalogData.matchesCatalogQuery ?
            root.LorefyCatalogData.matchesCatalogQuery(work,q) :
            [work.title,work.titleEnglish,work.ar].join(' ').toLowerCase().includes(q)) : library[work.id]).slice(0,25);
        matches.forEach(work => {
          const entry=workItem(work), chosen=draft.kind==='works' && draft.items.some(item=>item.id===entry.id);
          const select=button(entry.name,chosen?'check':draft.kind==='characters'?'chevron-left':'plus',
            () => draft.kind==='characters'?chooseWork(work):add(entry),'lf-profile-list-select');
          const result=node('div',{class:'lf-profile-section-button is-result','data-no-translate':'true'},[image(entry,true),select]);
          select.disabled=chosen;
          result.addEventListener('click',event=>{if(!event.target.closest('button'))select.click();});
          resultUpdates.push(()=>{const selected=draft.kind==='works'&&draft.items.some(item=>item.id===entry.id);select.disabled=selected;
            if(result.dataset.selected!==String(selected)){result.dataset.selected=String(selected);const symbol=select.querySelector('i,svg');if(symbol)symbol.replaceWith(icon(selected?'check':draft.kind==='characters'?'chevron-left':'plus'));hydrate(select);}});
          result.dataset.selected=String(chosen); results.appendChild(result);
        });
        if (!matches.length) results.appendChild(node('p',{text:q?t.noResults:t.chooseWork}));
      }
      hydrate(results); hydrate(workLabel);
    }
    kind.addEventListener('change',() => {
      draft.kind=kind.value; selected.dataset.listKind=draft.kind; ++generation; activeWork=null; castBusy=false; workLabel.replaceChildren();
      const hint=draft.kind==='authors'?t.searchAuthors:t.search;
      search.value=''; search.placeholder=hint; search.setAttribute('aria-label',hint); searchResults();
    });
    search.addEventListener('input',searchResults);
    const save=button(t.save,'check',() => {}); save.type='submit';
    const saveError=node('p',{role:'alert',class:'lf-profile-list-error'});
    form.addEventListener('submit',async event => {
      event.preventDefault(); if (save.disabled || !isEditing()) return;
      draft.name=name.value; draft.description=description.value; draft.isPublic=visibility.checked;
      draft.updatedAt=new Date().toISOString();
      try { saveFolder(root.localStorage,editOwner,draft); }
      catch (_) { saveError.textContent=t.saveFailed; return; }
      save.disabled=true;
      const backend=root.LorefyBackend;
      let synced=true;
      if (backend && backend.mode==='live') {
        try { synced=await backend.push() !== false; } catch (_) { synced=false; }
      }
      if (!isEditing()) return;
      renderFolders(state);
      state.panel.appendChild(node('p',{role:'status',class:'lf-profile-list-meta',text:synced?t.saved:t.syncPending}));
    });
    form.append(selected,status,workLabel,search,results,saveError,save);
    state.panel.appendChild(form); selectedRows(); searchResults(); hydrate(state.panel); name.focus({preventScroll:true});
  }
  async function loadPosts(state, more=false) {
    const community=root.LorefyCommunity;
    if (!community) return;
    if (state.postBusy) { state.postDirty=true; return; }
    const request=++state.postRequest;
    state.postBusy=true; state.postError=false; renderPosts(state);
    try {
      const rows=await community.readProfilePosts(state.profile,more?state.cursor:null);
      if (!current(state) || request!==state.postRequest) return;
      const byId=new Map((more?state.posts:[]).concat(postsFor(rows,state.profile)).map(post=>[post.id,post]));
      state.posts=postsFor([...byId.values()],state.profile);
      state.cursor=rows.length ? {created_at:rows[rows.length-1].created_at,id:rows[rows.length-1].id} : null;
      state.more=rows.length===50; state.postLoaded=true;
    } catch (_) {
      if (!current(state) || request!==state.postRequest) return;
      state.postError=true;
    } finally {
      if (request===state.postRequest) {
        state.postBusy=false;
        if (state.tab==='posts' && current(state)) {
          renderPosts(state);
          if (state.postDirty) { state.postDirty=false; loadPosts(state); }
        }
      }
    }
  }
  function renderPosts(state) {
    if (state.tab!=='posts') return;
    const t=text(), community=root.LorefyCommunity;
    const filter=state.activityFilter||'all', waitingForPosts=filter!=='review';
    const focused=doc.activeElement?.dataset?.activityFilter;
    const controls=node('div',{class:'lf-profile-activity-filters',role:'group','aria-label':t.tabs[2]},
      Object.entries(t.filters).map(([key,label])=>node('button',{type:'button','data-activity-filter':key,'aria-pressed':String(key===filter),onclick:()=>{
        if(filter===key)return;
        state.activityFilter=key;state.postLimit=24;renderPosts(state);
        state.panel.querySelector('[data-activity-filter="'+key+'"]')?.focus({preventScroll:true});
      }},[icon({all:'layers',post:'message-circle',review:'feather'}[key]),node('span',{text:label})])));
    replacePanel(state,contentHeader(t.tabs[2],state.owner && community && button(t.write,'feather',() => community.openComposer(),'is-profile-create')),controls);
    if(focused)controls.querySelector('[data-activity-filter="'+focused+'"]')?.focus({preventScroll:true});
    const feed=node('div',{class:'lf-profile-post-feed'});
    if(state.reviewRoots)state.reviewRoots.forEach(root=>root.unmount());state.reviewRoots=[];
    const reviews=activityReviews(state.profile,state.owner);
    const entries=profileEntries(state.posts,reviews,state.profile,state.owner).filter(entry=>filter==='all'||entry[filter]);
    state.reviewStamp=JSON.stringify(reviews);
    const limit=state.postLimit || 24;
    activityGroups(entries.slice(0,limit),doc.documentElement.lang).forEach(day=>{
      const group=node('section',{class:'lf-profile-activity-day'},[
        node('h3',{},[node(day.key==='undated'?'span':'time',{datetime:day.key==='undated'?null:day.key,text:day.label})])
      ]);
      day.entries.forEach(entry=>{
        if(entry.post && community)group.appendChild(community.postCard(entry.post,false));
        else if(entry.review && root.LorefyProfileReviewCard && root.ReactDOM){
          const host=node('div',{class:'lf-profile-review-entry'});group.appendChild(host);
          const viewerStyle=!state.owner&&root.LorefyPublicAppearance?.viewerStyle?.(state.profile);
          if(viewerStyle)Object.entries(viewerStyle).forEach(([key,value])=>host.style.setProperty(key,value));
          const renderer=root.ReactDOM.createRoot(host);state.reviewRoots.push(renderer);
          renderer.render(root.React.createElement(root.LorefyProfileReviewCard,{rev:entry.review}));
        }
      });
      feed.appendChild(group);
    });
    state.panel.appendChild(feed);
    if (waitingForPosts && state.postBusy) state.panel.appendChild(node('p',{role:'status',class:'lf-profile-section-empty',text:t.loading}));
    else if (waitingForPosts && state.postError) state.panel.appendChild(node('div',{class:'lf-profile-section-empty'},[
      node('p',{role:'alert',text:t.failed}),button(t.retry,'rotate-cw',() => loadPosts(state,!!state.posts.length))]));
    else if (!entries.length) state.panel.appendChild(emptySection(filter==='all'?t.emptyActivity:filter==='review'?t.emptyReviews:t.emptyPosts,filter==='review'?'book-open':'feather'));
    if (entries.length>limit)
      state.panel.appendChild(button(t.more,'chevron-down',() => {state.postLimit=limit+24;renderPosts(state);}));
    else if (waitingForPosts && state.more && !state.postBusy && !state.postError)
      state.panel.appendChild(button(t.older,'chevron-down',() => loadPosts(state,true)));
    hydrate(state.panel);
  }
  function revealSection(state, previous) {
    const page=state.page, dock=doc.querySelector('.lf-bottom-nav');
    if (state.tab==='overview') {
      if(state.peek && Math.abs(page.scrollTop-state.peek.end)<=2)page.scrollTop=state.peek.start;
      state.peek=null;
      return;
    }
    const header=state.panel.querySelector('.lf-profile-section-head');
    if(!header)return;
    const pageBounds=page.getBoundingClientRect();
    const lower=Math.min(pageBounds.bottom,dock?.getBoundingClientRect().top||pageBounds.bottom);
    const missing=150-(lower-header.getBoundingClientRect().bottom);
    const available=state.bar.getBoundingClientRect().top-pageBounds.top-12;
    const step=Math.min(missing,available);
    if(step<=0)return;
    const start=page.scrollTop;
    page.scrollTop+=Math.ceil(step);
    if(previous==='overview')state.peek={start,end:page.scrollTop};
    else if(state.peek && Math.abs(start-state.peek.end)<=2)state.peek.end=page.scrollTop;
  }
  function activityReviews(profile, owner) {
    if (!owner && Array.isArray(profile.publicReviews)) return profile.publicReviews;
    return root.LorefyProfileReviews?.(profile, owner) || [];
  }
  function selectTab(state, tab, focus=false, activated=false) {
    const previous=state.tab;
    state.tab=tab; state.page.dataset.profileSection=tab;
    state.panel.hidden=tab==='overview';
    if (tab==='overview') releaseListImages(state.panel);
    state.buttons.forEach((button,index) => {
      const chosen=['overview','lists','posts'][index]===tab;
      button.setAttribute('aria-selected',String(chosen)); button.tabIndex=chosen?0:-1;
      if (chosen && focus) button.focus({preventScroll:true});
    });
    state.panel.setAttribute('aria-labelledby',state.buttons[['overview','lists','posts'].indexOf(tab)].id);
    if (tab==='lists') renderFolders(state);
    if (tab==='posts') { renderPosts(state); if (!state.postLoaded) loadPosts(state); }
    if(activated)revealSection(state,previous);
  }
  // Only use works the current profile has actually made visible.
  function galleryBooks(shelf) {
    return Array.from(shelf.children).filter(slot=>slot.matches('[data-work-title],.lf-reader-cover.is-work') &&
      !slot.classList.contains('lf-favorite-overflow') && slot.offsetWidth).map(slot=>{
      const img=slot.querySelector('img.lf-cover-image,img');
      return {title:slot.dataset.workTitle || (slot.getAttribute('aria-label')||'').replace(/^(فتح|Open) /,''),
        src:img?.currentSrc || img?.getAttribute('src'), opener:slot.matches('button')?slot:slot.querySelector('.lf-cover-open')};
    }).filter(book=>book.title && book.opener);
  }
  function viewGallery(state,shelf) {
    const books=galleryBooks(shelf);
    if(!books.length)return;
    const en=state.lang==='en', title=en?'Favorite works':'الأعمال المفضلة';
    const dialog=node('dialog',{class:'lf-portrait-gallery','aria-label':title,dir:en?'ltr':'rtl'});
    let index=0,start;
    const close=button(en?'Close':'إغلاق','x',()=>dialog.close(),'is-icon');
    const art=node('div',{class:'lf-portrait-art'});
    const name=node('h2',{dir:'auto','aria-live':'polite','data-no-translate':'1'});
    const count=node('bdi',{dir:'ltr'});
    const prev=button(en?'Previous':'السابق',en?'chevron-left':'chevron-right',()=>show(index-1),'is-icon');
    const next=button(en?'Next':'التالي',en?'chevron-right':'chevron-left',()=>show(index+1),'is-icon');
    const open=button(en?'Open work':'فتح العمل','book-open',()=>{
      const target=books[index].opener;
      dialog.close();
      if(target.isConnected)target.click();
    },'lf-portrait-open');
    function show(i){
      index=(i+books.length)%books.length;
      const book=books[index];
      name.textContent=book.title;
      count.textContent=(index+1)+' / '+books.length;
      const fallback=node('strong',{text:book.title,dir:'auto'});
      art.replaceChildren(fallback);
      if(book.src){
        const img=node('img',{alt:'',referrerpolicy:'no-referrer'});
        img.onload=()=>{if(img.parentNode===art)fallback.hidden=true;};
        img.onerror=()=>img.remove();
        art.appendChild(img);img.src=book.src;
      }
    }
    art.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;},{passive:true});
    art.addEventListener('touchend',e=>{
      if(!start)return;
      const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
      if(Math.abs(dx)>44 && Math.abs(dx)>Math.abs(dy))show(index+Math.sign(dx)*(en?-1:1));
      start=null;
    },{passive:true});
    dialog.addEventListener('keydown',e=>{
      if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(index+((e.key==='ArrowRight')===en?1:-1));}
    });
    dialog.append(node('header',{},[close,node('strong',{text:title}),count]),
      node('div',{class:'lf-portrait-stage'},[prev,art,next]),name,open);
    dialog.onclose=()=>{dialog.remove();state.gallery=null;};
    state.gallery=dialog;
    state.page.appendChild(dialog);
    dialog.showModal();show(0);hydrate(dialog);close.focus();
  }
  function galleryLink(state) {
    const shelf=state.page.querySelector(state.owner?':scope > .lf-profile-favorites': '[data-profile-shelf="works"] .lf-reader-shelf-rail');
    if(!shelf || !root.HTMLDialogElement?.prototype.showModal){
      state.galleryLink?.remove();return;
    }
    if(!state.galleryLink || state.galleryShelf!==shelf || state.galleryLanguage!==state.lang){
      state.galleryLink?.remove();
      state.galleryShelf=shelf;state.galleryLanguage=state.lang;
      const label=state.lang==='en'?'View gallery':'معرض المفضلة';
      state.galleryLink=button(label,'gallery-horizontal-end',()=>viewGallery(state,shelf),'lf-portrait-link lf-profile-overview-content');
      hydrate(state.galleryLink);
    }
    const banner=state.owner && state.page.querySelector(':scope > .lf-profile-banner');
    if(banner && !state.page.matches('[data-profile-style="minimal"],.has-page-decoration,:has(.lf-profile-avatar.has-decoration)')){
      if(state.galleryLink.parentNode!==banner)banner.appendChild(state.galleryLink);
    }else if(state.galleryLink.parentNode!==shelf.parentNode)shelf.after(state.galleryLink);
    const missing=!shelf.querySelector('[data-work-title]:not(.lf-favorite-overflow),.lf-reader-cover.is-work');
    if(state.galleryLink.hidden!==missing)state.galleryLink.hidden=missing;
  }

  function compactMetrics(page) {
    const socialLabels = new Set(['مراجعة','Review','Reviews','منشور','Post','Posts']);
    page.querySelectorAll('.lf-profile-metrics,.lf-reader-metrics').forEach(metrics => {
      let count = 0;
      Array.from(metrics.children).forEach(row => {
        const stat = row.getAttribute('data-profile-stat');
        const redundant = stat === 'MessageCircle' || stat === 'MessagesSquare' ||
          Array.from(row.querySelectorAll('p,span')).some(label => socialLabels.has(label.textContent.trim()));
        row.classList.toggle('is-profile-social-stat',redundant);
        if(!redundant){
          const labels=Array.from(row.querySelectorAll('p,span')),label=labels[labels.length-1]?.textContent.trim();
          if(label&&row.title!==label)row.title=label;
        }
        if (!redundant) count++;
      });
      metrics.classList.add('lf-profile-reading-metrics');
      const value = String(Math.max(1,count));
      if (metrics.style.getPropertyValue('--profile-metric-count') !== value)
        metrics.style.setProperty('--profile-metric-count',value);
    });
  }
  function sync() {
    liveStates.forEach(state=>{if(!state.page.isConnected){releaseListImages(state.panel);if(state.reviewRoots)state.reviewRoots.forEach(renderer=>renderer.unmount());liveStates.delete(state);}});
    const lang=doc.documentElement.lang;
    doc.querySelectorAll('.lf-profile-page').forEach(page => {
      const owner=!page.classList.contains('lf-public-profile-page');
      const profile=owner?identity():page.__lorefyProfileSnapshot;
      if (!profile || !profile.id) return;
      const container=owner?page:page.querySelector('.lf-reader-surface');
      const identityNode=page.querySelector(owner?'.lf-profile-identity':'.lf-reader-identity');
      if (!container || !identityNode) return;
      compactMetrics(page);
      let state=states.get(page);
      if (state && state.profile.id!==profile.id) {
        releaseListImages(state.panel);
        if(state.reviewRoots)state.reviewRoots.forEach(renderer=>renderer.unmount());
        state.gallery?.close();state.galleryLink?.remove();state.bar.remove(); state.panel.remove(); states.delete(page); liveStates.delete(state); state=null;
      }
      if (!state) {
        const id='lf-profile-sections-'+(++serial);
        const bar=node('nav',{class:'lf-profile-section-tabs',role:'tablist','aria-label':text().navigation});
        const panel=node('section',{class:'lf-profile-section-panel',role:'tabpanel',id:id+'-panel',tabindex:'0',hidden:'hidden'});
        state={page,profile,owner,bar,panel,tab:'overview',lang,posts:[],postRequest:0,postLoaded:false};
        states.set(page,state);liveStates.add(state);
        state.buttons=['overview','lists','posts'].map((tab,index) => {
          const b=node('button',{type:'button',role:'tab',id:id+'-'+tab,'aria-controls':tab==='overview'?id+'-overview-panel':panel.id,
            onclick:() => {if (state.tab!==tab) selectTab(state,tab,false,true);}},[icon(['layout-grid','folder-heart','feather'][index]),node('span',{text:text().tabs[index]})]);
          b.addEventListener('keydown',event => {
            const keys=['ArrowLeft','ArrowRight','Home','End'];
            if (!keys.includes(event.key)) return;
            event.preventDefault();
            const step=event.key==='ArrowRight'?(state.lang==='en'?1:-1):(state.lang==='en'?-1:1);
            const target=event.key==='Home'?0:event.key==='End'?2:(index+step+3)%3;
            if (target!==index) selectTab(state,['overview','lists','posts'][target],true,true);
          });
          bar.appendChild(b); return b;
        });
        container.insertBefore(panel,identityNode.nextSibling);
        if (owner) identityNode.insertBefore(bar,barSpot(identityNode));
        else container.insertBefore(bar,panel);
        selectTab(state,'overview'); hydrate(bar);
      }
      state.profile=profile;
      galleryLink(state);
      if(state.tab==='posts' && state.reviewStamp!==JSON.stringify(activityReviews(profile,owner)))renderPosts(state);
      const spot=owner && barSpot(identityNode);
      if (spot && spot!==state.bar && state.bar.nextSibling!==spot) identityNode.insertBefore(state.bar,spot);
      if (!state.bar.isConnected) {
        if (owner) identityNode.insertBefore(state.bar,barSpot(identityNode));
        else container.insertBefore(state.bar,identityNode.nextSibling);
      }
      if (!state.panel.isConnected) container.insertBefore(state.panel,owner?identityNode.nextSibling:state.bar.nextSibling);
      // Leave React-owned children in place; only classify the overview sections.
      Array.from(container.children).forEach(child => {
        if (child===state.gallery || child===state.bar || child===state.panel || child===identityNode ||
          child.classList.contains('lf-profile-banner') || child.matches('canvas,svg,[data-decoration-layer],.lf-profile-page-frame,.lf-profile-effect-layer')) return;
        if (owner && (child.compareDocumentPosition(identityNode) & root.Node.DOCUMENT_POSITION_FOLLOWING)) return;
        if (!child.classList.contains('lf-profile-overview-content')) child.classList.add('lf-profile-overview-content');
      });
      const overview=container.querySelector('.lf-profile-overview-content:not(.lf-portrait-link)');
      if (overview && !overview.id) {
        overview.id=state.buttons[0].getAttribute('aria-controls');
        overview.setAttribute('role','tabpanel'); overview.setAttribute('aria-labelledby',state.buttons[0].id);
      }
      if (state.lang!==lang) {
        state.lang=lang; state.bar.setAttribute('aria-label',text().navigation);
        state.buttons.forEach((b,i) => b.querySelector('span').textContent=text().tabs[i]);
        // Keep the active draft and native input node intact during language refreshes.
        if (!state.panel.querySelector(".lf-profile-list-editor")) selectTab(state,state.tab);
      }
    });
  }
  // The Favorites title gets its class a frame late, so on a first open the tabs follow the metrics row instead.
  function barSpot(identity) {
    const metrics=identity.querySelector(':scope > .lf-profile-metrics');
    return identity.querySelector(':scope > .lf-profile-top-works-head') || (metrics && metrics.nextSibling) || null;
  }
  function schedule() {
    // A new or redrawn own profile gets its tabs before the next paint, so the Favorites title never jumps under them.
    const misplaced=Array.prototype.some.call(doc.querySelectorAll('.lf-profile-page:not(.lf-public-profile-page) .lf-profile-identity'),identity => {
      const bar=identity.querySelector(':scope > .lf-profile-section-tabs'),spot=barSpot(identity);
      return !bar || (spot!==bar && bar.nextSibling!==spot);
    });
    if (misplaced) sync();
    if (scheduled) return;
    scheduled=true; root.requestAnimationFrame(() => { scheduled=false; sync(); });
  }
  const observer=new root.MutationObserver(schedule);
  observer.observe(doc.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['lang']});
  root.addEventListener('lorefy:stored-state',event => {
    if (!event.detail || event.detail.key !== KEY) return;
    liveStates.forEach(state => {
      if (state.owner && current(state) && state.tab === 'lists') refreshListView(state);
    });
  });
  root.addEventListener('lorefy:profile-snapshot',event => {
    schedule();
    doc.querySelectorAll('.lf-public-profile-page').forEach(page => {
      const state=states.get(page);
      if (state && event.detail && event.detail.profile && state.profile.id===event.detail.profile.id) {
        state.profile=event.detail.profile;
        if (state.tab==='lists') refreshListView(state);
      }
    });
  });
  root.addEventListener('lorefy:community-post-changed',() => {
    doc.querySelectorAll('.lf-profile-page').forEach(page => {
      const state=states.get(page);
      if (state) { state.postLoaded=false; if (state.tab==='posts') loadPosts(state); }
    });
  });
  root.addEventListener('lorefy:open-profile-section',event => {
    const page=doc.querySelector('.lf-profile-page'), state=page && states.get(page);
    if (state) selectTab(state,event.detail && event.detail.tab || 'overview');
  });
  api.enhance=sync; schedule();
  return api;
});
