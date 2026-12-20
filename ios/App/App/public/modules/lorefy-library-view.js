(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LorefyLibraryView = api;
})(typeof window !== 'undefined' ? window : this, function (root) {
  'use strict';

  // The profile shelf and the Library page are set apart; visitors read the profile key from the server.
  var KEY = 'lorefy.library.view.v1';
  var PAGE_KEY = 'lorefy.library.page.view.v1';
  var activeMode = null, activePageMode = null;

  var profileOnly = ['podium','prints','index'];
  function normalizeMode(value) {
    if (profileOnly.includes(value)) return value;
    return ['spines', 'shelf', 'showcase', 'flow', 'stack', 'mosaic'].indexOf(value) >= 0 ? value : 'grid';
  }

  function options(language) {
    var english = language === 'en';
    return [
      { mode:'grid', icon:'layout-grid', label:english ? 'Covers' : 'أغلفة' },
      { mode:'spines', icon:'library-big', label:english ? 'Bookshelf' : 'رف الكتب' },
      { mode:'showcase', icon:'gallery-horizontal-end', label:english ? 'Showcase' : 'عرض بارز' },
      { mode:'shelf', icon:'list', label:english ? 'List' : 'قائمة' },
      { mode:'flow', icon:'gallery-horizontal', label:english ? 'Flow' : 'انسيابي' },
      { mode:'stack', icon:'layers', label:english ? 'Stack' : 'مكدّس' },
      { mode:'mosaic', icon:'layout-dashboard', label:english ? 'Mosaic' : 'فسيفساء' },
      { mode:'podium', icon:'trophy', label:english ? 'Podium' : 'المنصّة' },
      { mode:'prints', icon:'images', label:english ? 'Prints' : 'لقطات' },
      { mode:'index', icon:'list-ordered', label:english ? 'Index' : 'فهرس' }
    ];
  }

  // The immersive layouts belong to the private Library, never to public profile data.
  var scenes=['flow','fan','deck','orbit','gallery','film','cinema'];
  function pageModeOf(value){if(profileOnly.includes(value))return 'flow';return scenes.includes(value)||value==='wood'?value:normalizeMode(value);}
  function pageOptions(language){
    var list=options(language),en=language==='en';
    return [list[4],
      {mode:'cinema',icon:'clapperboard',label:en?'Cinema':'سينمائي'},
      {mode:'wood',icon:'library',label:en?'Bookcase':'مكتبة 3D'},
      {mode:'fan',icon:'gallery-thumbnails',label:en?'Fan':'مروحة'},
      {mode:'deck',icon:'layers',label:en?'Deck':'بطاقات'},
      {mode:'orbit',icon:'orbit',label:en?'Orbit':'مدار'},
      {mode:'gallery',icon:'panels-top-left',label:en?'Gallery':'معرض'},
      {mode:'film',icon:'film',label:en?'Film':'شريط'}
    ].concat(list.filter(function(item){return item.mode!=='flow'&&!profileOnly.includes(item.mode);}));
  }
  function reduced(){return root.document?.documentElement?.dataset.lorefyMotion==='reduced'||root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;}
  function stepTo(grid,index,instant){
    var card=grid.children[index];
    if(!card)return;
    var a=card.getBoundingClientRect(),b=grid.getBoundingClientRect();
    grid.scrollTo({left:grid.scrollLeft+a.left+a.width/2-b.left-b.width/2,behavior:instant||reduced()?'instant':'smooth'});
  }
  function bindScene(grid,profile=false){
    if(grid.dataset.boundScene)return;
    grid.dataset.boundScene='true';
    var drag=null,blocked=false;
    function enabled(){return grid.classList.contains('is-flow-view');}
    grid.addEventListener('pointerdown',function(e){
      blocked=false;
      if(enabled()&&!e.target.closest('.lf-cover-retry')&&e.pointerType==='mouse'&&e.button===0)drag={x:e.clientX,start:grid.scrollLeft,id:e.pointerId};
    });
    grid.addEventListener('dragstart',function(e){if(enabled())e.preventDefault();});
    grid.addEventListener('pointermove',function(e){
      if(!drag||drag.id!==e.pointerId||!e.buttons)return;
      var dx=e.clientX-drag.x;
      if(!blocked&&Math.abs(dx)<5)return;
      if(!blocked){grid.setPointerCapture(e.pointerId);grid.classList.add('is-dragging');blocked=true;}
      grid.scrollLeft=drag.start-dx;
    });
    function release(){
      if(drag&&blocked)grid.classList.remove('is-dragging');
      drag=null;
    }
    ['pointerup','pointercancel','lostpointercapture'].forEach(function(name){grid.addEventListener(name,release);});
    grid.addEventListener('click',function(e){
      if(!enabled())return;
      var card=e.target.closest(profile?'[data-work-title],.lf-reader-cover.is-work':'.lf-library-card');
      if(blocked&&e.detail){blocked=false;e.stopPropagation();e.preventDefault();return;}
      if(!card||(profile && !e.detail)||card.dataset.center==='true'||e.target.closest('.lf-cover-retry'))return;
      e.stopPropagation();e.preventDefault();stepTo(grid,Array.prototype.indexOf.call(grid.children,card));
    },true);
    grid.addEventListener('keydown',function(e){
      if(!enabled()||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      var delta=(e.key==='ArrowRight'?1:-1)*(root.getComputedStyle(grid).direction==='rtl'?-1:1);
      var visible=profile?Array.from(grid.children).filter(card=>card.offsetWidth):grid.children;
      var index=e.key==='Home'?0:e.key==='End'?visible.length-1:Number(grid.dataset.index)+delta;
      if(!visible[index])return;
      var item=visible[index];
      stepTo(grid,profile?Array.prototype.indexOf.call(grid.children,item):index);
      (item.querySelector('.lf-cover-open')||item).focus({preventScroll:true});
    });
  }

  function spineHeight(title) {
    var hash = 0;
    for (var i = 0; i < String(title || '').length; i++) hash = (hash * 31 + String(title).charCodeAt(i)) >>> 0;
    return 172 + hash % 4 * 8;
  }

  function profileSpineHeight(title) {
    return [176, 208, 188, 220][(spineHeight(title) - 172) / 8];
  }

  function favoriteLimit(mode) {
    if (profileOnly.includes(mode)) return mode === 'podium' ? 3 : mode === 'index' ? 6 : 7;
    return mode === 'showcase' ? 3 : mode === 'spines' ? 7 : mode === 'flow' || mode === 'mosaic' ? 5 : 4;
  }

  function setMode(value, storage) {
    var mode = normalizeMode(value), store = storage || root.localStorage;
    try {
      // Freeze the Library page's pre-split choice before the profile key moves on.
      if (store.getItem(PAGE_KEY) == null) store.setItem(PAGE_KEY, savedPageMode(store));
      store.setItem(KEY, mode);
    } catch (error) { return false; }
    activeMode = mode;
    if (root.dispatchEvent && root.CustomEvent) root.dispatchEvent(new root.CustomEvent('lorefy:library-view-change', { detail:{mode:mode} }));
    return true;
  }

  function setPageMode(value, storage) {
    var mode = pageModeOf(value);
    try { (storage || root.localStorage).setItem(PAGE_KEY, mode); } catch (error) { return false; }
    activePageMode = mode;
    if (root.dispatchEvent && root.CustomEvent) root.dispatchEvent(new root.CustomEvent('lorefy:library-page-view-change', { detail:{mode:mode} }));
    return true;
  }

  function applyMode(grid, buttons, mode) {
    mode = pageModeOf(mode);
    if(grid.dataset)grid.dataset.scene=mode;
    grid.classList.toggle('is-wood-view',mode==='wood');
    grid.closest?.('.lf-library-cinema')?.toggleAttribute('data-wood',mode==='wood');
    grid.classList.toggle('is-shelf-view', mode === 'shelf');
    grid.classList.toggle('is-spine-view', mode === 'spines');
    grid.classList.toggle('is-showcase-view', mode === 'showcase');
    grid.classList.toggle('is-flow-view', scenes.includes(mode));
    grid.classList.toggle('is-stack-view', mode === 'stack');
    grid.classList.toggle('is-mosaic-view', mode === 'mosaic');
    buttons.forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.view === mode));
    });
  }

  // The three newer views draw from what each card already shows: its cover, its progress bar and its done badge.
  function cardFacts(card) {
    var bar = card.querySelector('.lf-library-progress i'), image = card.querySelector('.lf-library-cover img');
    var percent = Math.max(0, Math.min(100, Math.round(parseFloat(bar && bar.style.width) || 0)));
    var done = !!card.querySelector('.lf-library-done');
    return { percent: done ? 100 : percent, reading: !done && card.getAttribute('data-progress-known') === 'true' && percent > 0,
      cover: image && /^(https?:|data:image\/)/i.test(image.src || '') ? image.src : '' };
  }

  function coverUrl(src) {
    return src && /^(https?:|data:image\/)/i.test(src) ? 'url("' + src.replace(/["\\\n]/g, '') + '")' : '';
  }

  function decorateCards(cards) {
    cards.forEach(function (card, index) {
      var facts = cardFacts(card);
      card.style.setProperty('--i', String(index));
      card.style.setProperty('--p', String(facts.percent));
      card.style.setProperty('--pi', String(facts.percent));
      var cover = coverUrl(facts.cover);
      if (card.style.getPropertyValue('--cover') !== cover) card.style.setProperty('--cover', cover);
      card.classList.toggle('is-reading', facts.reading);
    });
  }

  // Flow: tilt each cover by its distance from the center. Done here because view() timelines miscount in RTL and Safari lacks them.
  var flowGeometry = new WeakMap();
  function geometryOf(grid, card) {
    return [grid.clientWidth, card.offsetWidth, grid.dir || root.document?.documentElement.dir].join(':');
  }
  function flowTilt(grid) {
    var cards = Array.prototype.slice.call(grid.children), box = grid.getBoundingClientRect();
    if (cards.length < 1) return;
    // Measure the untransformed tile, not the rotated artwork inside it.
    var profile = grid.matches?.('.lf-profile-favorites,.lf-reader-shelf-rail,.lf-reader-library-grid');
    if(profile) {
      cards = cards.filter(card=>card.offsetWidth>0);
      if(!cards.length || !box.width)return;
    }
    // WebKit keeps a physical scroll offset across rotations, even if the book
    // width or reading direction changes. Recenter the same card before measuring.
    if (box.width && (profile || grid.dataset?.scene) && grid.scrollTo) {
      var geometry = geometryOf(grid,cards[0]);
      var previous = flowGeometry.get(grid);
      if (previous !== geometry) {
        flowGeometry.set(grid, geometry);
        var active = cards.find(function (card) { return card.dataset.center === 'true'; });
        if (active || !previous) stepTo(grid, active ? Array.prototype.indexOf.call(grid.children,active) : 0, true);
      }
    }
    var center = box.left + box.width / 2;
    var scene=grid.dataset?.scene;
    // Scene cards use a uniform flex stride. Measure both ends to preserve
    // fractional spacing and RTL direction without a layout read per book.
    var first = cards[0].getBoundingClientRect();
    var uniform = scene && !profile && cards.length > 1;
    var stride = uniform ? (cards[cards.length-1].getBoundingClientRect().left - first.left) / (cards.length-1) : 0;
    var step = Math.abs(stride) || (cards.length > 1 && Math.abs(cards[1].getBoundingClientRect().left - first.left)) || first.width || 1;
    var distances = cards.map(function (card, i) {
      if (stride) return (first.left + first.width / 2 - center + i * stride) / step;
      var rect = i ? card.getBoundingClientRect() : first;
      return (rect.left + rect.width / 2 - center) / step;
    });
    if(scene&&!scenes.includes(scene))return;
    var nearest=distances.reduce(function(best,d,i){return Math.abs(d)<Math.abs(distances[best])?i:best;},0);
    if(profile && grid.dataset.index!==String(nearest))grid.dataset.index=String(nearest);
    if(scene&&grid.dataset.index!==String(nearest)){
      grid.dataset.index=String(nearest);
      grid.dispatchEvent(new root.Event('shelf-focus'));
    }
    cards.forEach(function (card, index) {
      var distance = distances[index], d = Math.max(-1, Math.min(1, distance)) || 0;
      if(profile && card.dataset.center!==String(index===nearest))card.dataset.center=String(index===nearest);
      if(scene){
        // Distant cards keep their clamped transform until they approach the viewport.
        var bucket=distance>4?'right':distance< -4?'left':'';
        if(bucket&&card.dataset.distant===bucket)return;
        if(card.dataset.distant!==bucket)card.dataset.distant=bucket;
        var focused=index===nearest;
        if(card.dataset.center!==String(focused)){
          card.dataset.center=String(focused);
          var open=card.querySelector('.lf-cover-open');
          if(open)open.tabIndex=focused?0:-1;
        }
        card.style.setProperty('--distance',Math.max(-4,Math.min(4,distance)).toFixed(3));
        card.style.setProperty('--depth',Math.min(4,Math.abs(distance)).toFixed(3));
      }
      card.style.setProperty('--fd', d.toFixed(3));
      card.style.setProperty('--fa', Math.abs(d).toFixed(3));
      card.style.setProperty('--fz', String(Math.max(1, 100 - Math.round(Math.abs(distance)))));
    });
  }

  // Profile shelves (your favorites, a visitor's favorites and library) share the tile renderer.
  function decorateTiles(container, mode) {
    ['flow', 'stack', 'mosaic'].concat(profileOnly).forEach(function (name) { container.classList.toggle('is-' + name + '-view', mode === name); });
    if (mode !== 'flow' && mode !== 'stack' && mode !== 'mosaic') return;
    Array.prototype.forEach.call(container.children, function (tile) {
      var image = tile.querySelector('img'), cover = coverUrl(image && image.src);
      if (tile.style.getPropertyValue('--cover') !== cover) tile.style.setProperty('--cover', cover);
    });
    if (mode === 'flow') {
      if(container.matches?.('.lf-profile-favorites,.lf-reader-shelf-rail'))bindScene(container,true);
      flowTilt(container);
    }
  }

  function savedMode(storage) {
    try { return normalizeMode(storage.getItem(KEY)); } catch (error) { return 'grid'; }
  }

  // Before the split both used KEY, so a Library page that was never set keeps the old choice.
  function savedPageMode(storage) {
    try { var page = storage.getItem(PAGE_KEY); return page == null ? (storage.getItem(KEY)==null?'flow':pageModeOf(savedMode(storage))) : pageModeOf(page); } catch (error) { return 'flow'; }
  }

  function progressLabel(isComplete, label) {
    return isComplete && label === 'لم تحفظ مكان توقفك بعد' ? 'مكتمل' : label;
  }

  function showcasePlacement(index) {
    index=Math.max(0,Math.floor(Number(index)||0));
    return {row:Math.floor(index/3)+1,position:['center','left','right'][index%3]};
  }

  // Add presentation metadata without reordering React-owned cards or their actions.
  function syncShowcaseCards(doc, container, cards, active) {
    cards=Array.from(cards);
    container.classList.toggle('is-showcase-view',!!active);
    container.classList.toggle('is-showcase-empty',!!active&&cards.length>0&&!cards.some(function(card){return !!(card.querySelector('[data-lorefy-book-cover]')||card.querySelector('img'));}));
    if(!active) {
      // Leaving the showcase: drop its marks so other views do not inherit hidden titles or captions.
      cards.forEach(function(card) {
        if(!card.classList.contains('lf-showcase-book')&&!card.classList.contains('lf-showcase-empty'))return;
        card.classList.toggle('lf-showcase-book',false);card.classList.toggle('lf-showcase-empty',false);
        card.removeAttribute('data-showcase-position');
        card.style.removeProperty('--showcase-row');
        var cover=card.querySelector('.lf-showcase-cover'),caption=card.querySelector('.lf-showcase-caption');
        if(cover)cover.classList.toggle('lf-showcase-cover',false);
        if(caption&&caption.parentNode===card)card.removeChild(caption);
      });
      return;
    }
    var visible=0;
    cards.forEach(function(card,index) {
      var image=card.querySelector('img'),managed=card.querySelector('[data-lorefy-book-cover]'),present=managed||image;
      card.classList.toggle('lf-showcase-empty',!present);
      card.classList.toggle('lf-showcase-book',!!present);
      if(!present)return;
      var titleNode=card.querySelector('.lf-library-copy strong')||card.querySelector('.lf-reader-library-copy strong');
      var title=card.getAttribute('data-work-title')||(titleNode&&titleNode.textContent)||(image&&image.alt)||card.title||'';
      // The managed image may be absent or nested in lf-cover-surface; size the book, not that inner surface.
      var placement=showcasePlacement(visible++),cover=managed||(image.parentElement===card?image:image.parentElement);
      cover.classList.toggle('lf-showcase-cover',true);
      card.setAttribute('data-showcase-position',placement.position);
      card.style.setProperty('--showcase-row',String(placement.row));
      var caption=card.querySelector('.lf-showcase-caption');
      if(!caption) {
        caption=doc.createElement('span');caption.className='lf-showcase-caption';
        caption.setAttribute('data-no-translate','1');
        var rank=doc.createElement('span');rank.className='lf-showcase-rank';rank.setAttribute('aria-hidden','true');
        var label=doc.createElement('span');label.className='lf-showcase-title';label.setAttribute('dir','auto');
        caption.appendChild(rank);caption.appendChild(label);card.appendChild(caption);
      }
      if(caption.children[0].textContent!==String(index+1))caption.children[0].textContent=String(index+1);
      if(caption.children[1].textContent!==title)caption.children[1].textContent=title;
      if(caption.children[1].title!==title)caption.children[1].title=title;
    });
  }

  function syncProfileFavorites(doc, mode) {
    doc.querySelectorAll('.lf-profile-page > .lf-profile-favorites:not(.lf-profile-top-characters-grid)').forEach(function (favorites) {
      Array.from(favorites.children).forEach(function(slot,index) {
        slot.classList.toggle('lf-favorite-overflow',index>=favoriteLimit(mode));
      });
      if (mode === 'spines' && favorites.style?.setProperty) {
        var columns = String(Math.max(1,Math.min(favorites.children.length, favoriteLimit(mode))));
        if (favorites.style.getPropertyValue?.('--profile-spine-count') !== columns)
          favorites.style.setProperty('--profile-spine-count',columns);
      }
      var hasBooks=!!(favorites.querySelector('[data-lorefy-book-cover]')||favorites.querySelector('img'));
      favorites.classList.toggle('is-favorite-list', mode === 'shelf');
      favorites.classList.toggle('is-spine-view', normalizeMode(mode) === 'spines' && hasBooks);
      syncShowcaseCards(doc,favorites,Array.from(favorites.children),normalizeMode(mode)==='showcase'&&hasBooks);
      decorateTiles(favorites, hasBooks ? normalizeMode(mode) : 'grid');
      Array.from(favorites.children).forEach(function (slot) {
        var image = slot.querySelector('img');
        var managed = slot.querySelector('[data-lorefy-book-cover]');
        slot.classList.toggle('is-empty-spine', !managed && !image);
        if (!managed && !image) return;
        var title = slot.getAttribute('data-work-title') || (image && image.alt) || '';
        var cover = managed || image.parentElement;
        cover.classList.toggle('lf-profile-spine-cover', true);
        var label = cover.querySelector('.lf-profile-spine-title');
        if (!label) {
          label = doc.createElement('span');
          label.className = 'lf-profile-spine-title';
          label.setAttribute('aria-hidden', 'true');
          label.setAttribute('data-no-translate', '1');
          label.setAttribute('dir', 'auto');
          cover.appendChild(label);
        }
        if (label.textContent !== title) {
          label.textContent = title;
          slot.style.setProperty('--spine-height', profileSpineHeight(title) + 'px');
          slot.title = title;
        }
      });
    });
  }

  // A second layout choice begins at the positions visible under the finger, never from
  // the previous animation's destination. Capture visible covers only and batch the reads.
  var coverMotion, coverTurn = 0;
  function stopCovers() {
    coverTurn++;
    if (coverMotion) coverMotion.clear();
  }
  function coverOrigins(grid) {
    var origins = [];
    for (var el of grid.querySelectorAll('.lf-library-cover')) {
      var box = el.getBoundingClientRect();
      if (box.width && box.bottom > 0 && box.top < root.innerHeight && box.right > 0 && box.left < root.innerWidth) origins.push([el,box]);
      if (origins.length === 16) break;
    }
    return origins;
  }
  function settleCovers(grid, mode, origins, turn) {
    if (!grid.isConnected || grid.dataset.scene !== mode || turn !== coverTurn || reduced() || !root.LorefyContinuity) return;
    if (!coverMotion) coverMotion = root.LorefyContinuity.animator(root);
    var moves = [];
    origins.forEach(function (item) {
      var el=item[0],from=item[1],to=el.getBoundingClientRect();
      if (!to.width || to.top>root.innerHeight || to.bottom<0 || to.right<0 || to.left>root.innerWidth) return;
      var x=from.left+from.width/2-to.left-to.width/2,y=from.top+from.height/2-to.top-to.height/2;
      if (Math.abs(x)>root.innerWidth || Math.abs(y)>root.innerHeight) return;
      moves.push([el,{translate:x+'px '+y+'px',scale:String(Math.min(1.32,Math.max(.72,from.width/to.width)))}]);
    });
    var settle = root.LorefyContinuity.spring(.32,.9);
    moves.forEach(function (move) { coverMotion.play(move[0],[move[1],{}],settle); });
  }
  function mount(doc, storage) {
    syncProfileFavorites(doc, activeMode || savedMode(storage));
    doc.querySelectorAll('.lf-reader-shelf-rail.is-showcase-view, .lf-reader-library-grid.is-showcase-view').forEach(function(container) {
      syncShowcaseCards(doc,container,Array.from(container.children),true);
    });
    doc.querySelectorAll('.lf-reader-shelf-rail[data-library-view], .lf-reader-library-grid[data-library-view]').forEach(function(container) {
      var view=normalizeMode(container.getAttribute('data-library-view'));
      decorateTiles(container,profileOnly.includes(view)&&container.classList.contains('lf-reader-library-grid')?'grid':view);
    });
    var page = doc.querySelector('.lf-library-page');
    if (!page) return;
    var header = page.querySelector('.lf-library-header');
    var grid = page.querySelector('.lf-library-grid');
    if (!header || !grid) return;
    grid.querySelectorAll('.lf-library-card').forEach(function (card) {
      var title = card.querySelector('.lf-library-copy strong');
      var cover = card.querySelector('.lf-library-cover');
      if (title && cover) {
        var spine = cover.querySelector('.lf-library-spine-title');
        if (!spine) {
          spine = doc.createElement('span');
          spine.className = 'lf-library-spine-title';
          spine.setAttribute('aria-hidden', 'true');
          spine.setAttribute('dir', 'auto');
          cover.appendChild(spine);
        }
        if (spine.textContent !== title.textContent) {
          spine.textContent = title.textContent;
          card.style.setProperty('--spine-height', spineHeight(title.textContent) + 'px');
          card.title = title.textContent;
        }
      }
      var label = card.querySelector('.lf-library-copy span');
      if (!label) return;
      var next = progressLabel(!!card.querySelector('.lf-library-done'), label.textContent);
      if (next !== label.textContent) label.textContent = next;
    });

    var switcher = page.querySelector('.lf-library-view-switch');
    if (!switcher) {
      switcher = doc.createElement('div');
      switcher.className = 'lf-library-view-switch';
      switcher.setAttribute('role', 'group');
      switcher.setAttribute('data-no-translate', '1');
      pageOptions(doc.documentElement.lang).forEach(function (option) {
        var button = doc.createElement('button');
        button.type = 'button';
        button.dataset.view = option.mode;
        var icon = doc.createElement('i');
        icon.setAttribute('data-lucide', option.icon);
        icon.setAttribute('aria-hidden', 'true');
        button.appendChild(icon);
        var label = doc.createElement('span');
        label.textContent = option.label;
        button.appendChild(label);
        button.addEventListener('click', function (event) {
          event.stopPropagation();
          if (setPageMode(option.mode, storage)) mount(doc, storage);
        });
        switcher.appendChild(button);
      });
      var slot = page.querySelector('.lf-library-layout-slot');
      var controls = slot || page.querySelector('.lf-library-controls') || header;
      if (slot) slot.appendChild(switcher);
      else controls.insertBefore(switcher, controls.firstChild);
      try { if (root.lucide && root.lucide.createIcons) root.lucide.createIcons({ nodes: [switcher] }); } catch (error) {}
    }
    var english = doc.documentElement.lang === 'en';
    switcher.setAttribute('aria-label', english ? 'Library layout' : 'طريقة عرض المكتبة');
    pageOptions(doc.documentElement.lang).forEach(function (option) {
      var button = switcher.querySelector('[data-view="' + option.mode + '"]');
      if (!button) return;
      var label = (english ? 'View: ' : 'عرض: ') + option.label;
      button.setAttribute('aria-label', label); button.title = label;
      var text = button.querySelector('span');
      if (text && text.textContent !== option.label) text.textContent = option.label;
    });
    var pageMode = activePageMode || savedPageMode(storage);
    var previous=grid.dataset?.scene,selected=grid.querySelector('[data-center="true"]');
    var quick=page.querySelector('.lf-scene-picker select');
    if(quick&&quick.value!==pageMode)quick.value=pageMode;
    var moving=previous&&previous!==pageMode&&!reduced();
    var origins=moving?coverOrigins(grid):[];
    if (moving) stopCovers();
    var turn=coverTurn;
    applyMode(grid, Array.from(switcher.querySelectorAll('button')), pageMode);
    syncShowcaseCards(doc,grid,Array.from(grid.querySelectorAll('.lf-library-card')),normalizeMode(pageMode)==='showcase');
    decorateCards(Array.from(grid.querySelectorAll('.lf-library-card')));
    if(grid.dataset){
      var immersive=scenes.includes(pageMode)&&!!grid.querySelector('.lf-library-card');
      if(!immersive){grid.classList.remove('is-flow-view');delete grid.dataset.restoreWork;}
      page.classList.toggle('has-scene',immersive);
      if(immersive){
        bindScene(grid);
        if(grid.dataset.restoreWork){
          var position=Array.from(grid.children).findIndex(function(el){return el.dataset.workId===grid.dataset.restoreWork;});
          if(position>=0){
            flowGeometry.set(grid,geometryOf(grid,grid.children[0]));
            stepTo(grid,position,true);
            delete grid.dataset.restoreWork;
          }
        }
        if(previous!==pageMode&&selected){
          var restore=function(){
            if(grid.dataset.scene===pageMode&&selected.parentElement===grid){
              stepTo(grid,Array.prototype.indexOf.call(grid.children,selected),true);
              flowTilt(grid);
            }
          };
          root.requestAnimationFrame(restore);

        }
        flowTilt(grid);
      }else if(selected){
        grid.querySelectorAll('[data-center]').forEach(function(card){
          delete card.dataset.center; delete card.dataset.distant;
          card.querySelector('.lf-cover-open')?.removeAttribute('tabindex');
        });
      }
      if(moving)root.requestAnimationFrame(function(){ settleCovers(grid,pageMode,origins,turn); });
    }
  }

  if (root.document) {
    var doc = root.document;
    var start = function () {
      root.addEventListener('lorefy:motion-change', stopCovers);
      root.addEventListener('lorefy:auth-changed', stopCovers);
      root.addEventListener('pagehide', stopCovers);
      root.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change',stopCovers);
      doc.addEventListener('visibilitychange', function () { if (doc.hidden) stopCovers(); });
      var scheduled = false;
      mount(doc, root.localStorage);
      root.addEventListener('lorefy:library-view-change', function () { mount(doc, root.localStorage); });
      root.addEventListener('lorefy:library-page-view-change', function () { mount(doc, root.localStorage); });
      var tilting = null;
      var tiltSoon = function (grid) {
        if (tilting) return;
        tilting = grid;
        root.requestAnimationFrame(function () { var target = tilting; tilting = null; if (target.isConnected) flowTilt(target); });
      };
      root.addEventListener('scroll', function (event) {
        var target = event.target;
        if (target && target.classList && target.classList.contains('is-flow-view')) tiltSoon(target);
      }, { capture: true, passive: true });
      root.addEventListener('resize', function () { doc.querySelectorAll('.is-flow-view').forEach(flowTilt); });
      root.addEventListener('storage', function (event) {
        if (event.key !== KEY && event.key !== PAGE_KEY) return;
        activeMode = null; activePageMode = null; mount(doc, root.localStorage);
      });
      var observer = new root.MutationObserver(function (records) {
        var changed = records.some(function (record) {
          if (record.type === 'childList') return true;
          if (record.type === 'attributes') return record.attributeName === 'data-work-title' || record.attributeName === 'data-library-view';
          var parent = record.target && record.target.parentElement;
          return record.type === 'characterData' && parent && parent.closest('.lf-library-copy strong, .lf-reader-library-copy strong');
        });
        if (!changed) return;
        if (scheduled) return;
        scheduled = true;
        root.requestAnimationFrame(function () {
          scheduled = false;
          mount(doc, root.localStorage);
        });
      });
      observer.observe(doc.getElementById('root') || doc.body, { childList: true, subtree: true,
        attributes: true, attributeFilter: ['data-work-title', 'data-library-view'], characterData: true });
    };
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
  }

  return Object.freeze({ normalizeMode: normalizeMode, applyMode: applyMode, progressLabel: progressLabel, mount: mount, savedMode:savedMode, setMode:setMode, savedPageMode:savedPageMode, setPageMode:setPageMode, PAGE_KEY:PAGE_KEY, options:options, pageOptions:pageOptions, stepTo:stepTo, spineHeight:spineHeight, profileSpineHeight:profileSpineHeight, favoriteLimit:favoriteLimit, syncProfileFavorites:syncProfileFavorites, showcasePlacement:showcasePlacement, syncShowcaseCards:syncShowcaseCards, cardFacts:cardFacts, decorateCards:decorateCards, flowTilt:flowTilt, decorateTiles:decorateTiles });
});
