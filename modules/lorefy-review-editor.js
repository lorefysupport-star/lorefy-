(function (root) {
  'use strict';
  var words = {
    ar: { title:'مراجعتك', rating:'تقييمك للعمل', empty:'لم تقيّم بعد', optional:'اختياري', details:'التقييمات التفصيلية', review:'رأيك', placeholder:'ما الذي بقي معك من هذا العمل؟', recommend:'دس لايك', yes:'أنصح به', no:'دس لايك', spoiler:'تحتوي المراجعة على حرق', extras:'إضافات المراجعة', moment:'لحظة مميزة', momentPlaceholder:'مشهد أو اقتباس لا تنساه...', images:'صور المراجعة', attach:'إرفاق صورة', premium:'إرفاق صور مع Premium', characters:'شخصياتك المفضلة', publishComplete:'نشر وإضافة للمكتملة', publish:'نشر المراجعة', publishing:'جارٍ النشر...', close:'إغلاق', remove:'إزالة الصورة', failure:'تعذّر النشر. مراجعتك محفوظة هنا؛ حاول مجددًا.', outOf:'من 5', limit:'حرف' },
    en: { title:'Your review', rating:'Your rating', empty:'Not rated yet', optional:'Optional', details:'Detailed ratings', review:'Your thoughts', placeholder:'What stayed with you after reading?', recommend:'Would you recommend it?', yes:'Recommend', no:'Not for me', spoiler:'This review contains spoilers', extras:'Review extras', moment:'A memorable moment', momentPlaceholder:'A scene or quote you will remember...', images:'Review images', attach:'Attach image', premium:'Attach images with Premium', characters:'Favorite characters', publishComplete:'Publish and mark completed', publish:'Publish review', publishing:'Publishing...', close:'Close', remove:'Remove image', failure:'Could not publish. Your review is still here; try again.', outOf:'out of 5', limit:'characters' }
  };
  function copy(lang) { return words[lang === 'en' ? 'en' : 'ar']; }
  function formatLabel(value, lang) {
    var formats = {'مانجا':'Manga','مانهوا':'Manhwa','مانها':'Manhua','مانهوا صيني':'Manhua','مانهوا صينية':'Manhua','مانهوا صينيّة':'Manhua','كوميكس':'Comics','رواية':'Novel','كتاب':'Book','لايت نوفل':'Light novel','ويب نوفل':'Web novel'};
    return lang === 'en' ? formats[value] || value : value;
  }
  function isDislike(value, recommendation) { return value === 0 && (recommendation === 'no' || recommendation === false); }
  function canPublish(value, recommendation) { return isDislike(value,recommendation) || typeof value === 'number' && Number.isFinite(value) && value >= 0.25 && value <= 5; }
  function recommendationOf(review) {
    if (review.recVal === null || review.recVal === 'yes' || review.recVal === 'no') return review.recVal;
    if (review.rec === true) return 'yes';
    return review.rec === false && canPublish(review.r, 'no') ? 'no' : null;
  }
  function ratingValue(index, part) { return Math.min(5, Math.max(0.25, index + ([0.25,0.5,0.75,1].includes(part) ? part : 1))); }
  function savedDraft(review) {
    review = review || {};
    var recommendation=recommendationOf(review);
    if(recommendation==='no'&&!canPublish(review.r,'no'))recommendation=null;
    return {rating:Math.max(0,Math.min(5,Number(review.r)||0)),text:review.txt === '—' ? '' : String(review.txt || ''),
      ratings:Object.assign({story:0,art:0,chars:0,world:0},review.ratings || {}),
      images:Array.isArray(review.imgs) ? review.imgs.slice() : [],moment:String(review.moment || ''),
      spoiler:!!review.spoiler,recommendation:recommendation};
  }
  root.LorefySavedReviewDraft = savedDraft;
  root.LorefyCanPublishReview = canPublish;
  function personalWorkRating(rows,workId,ownerId) {
    var latest=null;
    (rows||[]).forEach(function(row){
      if(!row||String(row.mid)!==String(workId)||!(row.userId==='me'||ownerId&&row.userId===ownerId))return;
      if(!latest||(Number(row.ts)||0)>=(Number(latest.ts)||0))latest=row;
    });
    if(!latest||!canPublish(latest.r,recommendationOf(latest)))return null;
    return {rating:latest.r,disliked:isDislike(latest.r,recommendationOf(latest))};
  }
  function workDislikeCount(rows, workId) {
    var count = 0;
    (rows || []).forEach(function (row) {
      if (!row || String(row.mid) !== String(workId)) return;
      if (isDislike(Number(row.r), recommendationOf(row))) count++;
    });
    return count;
  }
  root.LorefyPersonalWorkRating=personalWorkRating;
  root.LorefyWorkDislikeCount=workDislikeCount;
  if (typeof module === 'object' && module.exports) module.exports = { copy:copy, canPublish:canPublish, isDislike:isDislike, ratingValue:ratingValue, formatLabel:formatLabel, savedDraft:savedDraft, workDislikeCount:workDislikeCount };

  // Work likes and dislikes: everyone sees the totals, each reader keeps one vote that moves or clears.
  // The vote math is the author page's (LorefyAuthorPage.tally/cleanVotes/verdictOf), so both pages agree.
  root.LorefyWorkVotes = function WorkVotes(p) {
    var R=root.React,h=R.createElement,backend=root.LorefyBackend,math=root.LorefyAuthorPage,icons=root.NenIcons||{},en=p.language==='en';
    var owner=backend&&backend.mode==='live'&&backend.user&&backend.user.id||'',workId=String(p.workId||''),key=workId+':'+owner;
    var st=R.useState(null),saved=st[0],setSaved=st[1],busy=R.useRef(false),touched=R.useRef(''),pop=R.useState(0),popped=pop[0],setPop=pop[1];
    R.useEffect(function(){
      if(!owner||!math||!backend.getWorkVotes)return;
      var active=true;
      backend.getWorkVotes(workId).then(function(data){
        // A vote made while this loads is newer; keep it.
        if(active&&data&&touched.current!==key)setSaved({key:key,votes:math.cleanVotes(data)});
      },function(){});
      return function(){active=false;};
    },[key]);
    var votes=saved&&saved.key===key?saved.votes:null,t=function(ar,enText){return en?enText:ar;};
    function number(n){return Number(n).toLocaleString(en?'en-US':'ar-SA-u-nu-latn');}
    function toast(text){if(root.LorefyUI&&root.LorefyUI.toast)root.LorefyUI.toast(text);}
    function vote(direction){
      if(!owner||!math||!backend.setWorkVote){toast(t('سجّل دخولك لتصوّت','Sign in to vote'));return;}
      if(busy.current)return;
      var before=votes||math.cleanVotes(null),next=before.mine===direction?0:direction;
      busy.current=true;touched.current=key;setSaved({key:key,votes:math.tally(before,next)});setPop(next);
      backend.setWorkVote(workId,next).then(function(data){if(data)setSaved({key:key,votes:math.cleanVotes(data)});},
        function(){setSaved({key:key,votes:before});toast(t('تعذر حفظ صوتك. حاول مرة أخرى.','Could not save your vote. Try again.'));})
        .then(function(){busy.current=false;});
    }
    var v=votes||{likes:0,dislikes:0,mine:0},summary=math?math.verdictOf(v.likes,v.dislikes):{total:0,share:0},percent=Math.round(summary.share*100);
    var note=!votes?(owner?'':t('سجّل دخولك لتصوّت وترى رأي القراء','Sign in to vote and see what readers think'))
      :summary.total?t(number(percent)+'٪ أعجبهم · '+number(summary.total)+' صوت',percent+'% liked · '+number(summary.total)+(summary.total===1?' vote':' votes'))
      :t('لا أصوات بعد. كن أول من يصوّت.','No votes yet. Be the first.');
    function button(direction,Icon,label,count){
      var pressed=v.mine===direction;
      return h('button',{type:'button',className:'lf-work-vote '+(direction>0?'is-like':'is-dislike')+(pressed&&popped===direction?' is-pop':''),
        'aria-pressed':pressed,'aria-label':label+(votes?'، '+number(count):''),onClick:function(){vote(direction);}},
        Icon&&h(Icon,{size:18,'aria-hidden':true}),h('span',null,label),votes&&h('strong',{dir:'ltr'},number(count)));
    }
    return h('div',{className:'lf-work-votes',role:'group','aria-label':t('رأي القراء','Readers’ verdict')},
      h('div',{className:'lf-work-vote-buttons'},button(1,icons.ThumbsUp,t('أعجبني','Like'),v.likes),button(-1,icons.ThumbsDown,t('لم يعجبني','Dislike'),v.dislikes)),
      summary.total>0&&h('span',{className:'lf-work-vote-meter','aria-hidden':true},h('span',{className:'lf-work-vote-fill',style:{'--share':String(summary.share)}})),
      h('p',{className:'lf-work-vote-note',role:'status'},summary.divisive&&h('span',{className:'lf-work-controversy'},t('مثير للجدل','Divisive')),note));
  };

  root.LorefyWorkHeroMedia = function WorkHeroMedia(p) {
    var R=root.React,h=R.createElement,name=p.language==='en'?'Retry artwork':'إعادة تحميل صورة العمل';
    return h(root.LorefyCoverMedia,{src:p.src,fallback:p.fallback,workId:p.workId,language:p.language,alt:'',loading:'eager',fetchPriority:'high',render:function(surface,retry){
      return h(R.Fragment,null,h('span',{className:'lf-work-hero-art','aria-hidden':true},surface),retry&&R.cloneElement(retry,{className:'lf-cover-retry lf-work-hero-retry','aria-label':name,title:name}));
    }});
  };

  root.LorefyWorkIdentity = function WorkIdentity(p) {
    var h=root.React.createElement, w=p.work, english=p.language==='en';
    var personal=personalWorkRating(p.reviews,w.id,root.LorefyBackend&&root.LorefyBackend.user&&root.LorefyBackend.user.id);
    var dislikeTotal=workDislikeCount(p.reviews,w.id);
    var feather=root.NenIcons && root.NenIcons.Feather;
    var thumbsDown=root.NenIcons && root.NenIcons.ThumbsDown;
    var R=root.React,tabState=R.useState('story'),activeTab=tabState[0],setTab=tabState[1],host=R.useRef(null);
    var chapterState=R.useState(false),hasChapters=chapterState[0],setHasChapters=chapterState[1],lastReaderFilter=R.useRef('friends');
    var revealSection=R.useRef(false),nav=R.useRef(null),jacket=R.useRef(null);
    var tabs=[['story',english?'Overview':'نظرة عامة'],['reviews',english?'Reviews':'المراجعات'],['related',english?'Related':'ذات صلة']];
    if(hasChapters)tabs.splice(1,0,['chapters',english?'Chapters':'الفصول']);
    R.useEffect(function(){
      var content=host.current&&host.current.parentElement;
      if(!content)return;
      function checkChapters(){
        var section=content.querySelector('.lf-chapter-section');
        setHasChapters(Boolean(section&&section.dataset.workId===String(w.id)));
      }
      checkChapters();
      content.addEventListener('lorefy:work-chapters',checkChapters);
      return function(){content.removeEventListener('lorefy:work-chapters',checkChapters);};
    },[w.id]);
    R.useEffect(function(){
      var content=host.current&&host.current.parentElement;
      if(!content)return;
      content.dataset.workTab=activeTab;
      if(activeTab==='chapters')root.LorefyWorkGuide?.center(content);
      if(!revealSection.current||!nav.current)return;
      revealSection.current=false;
      var page=content.closest('.lf-detail-page');
      var panel=content.querySelector('#lf-work-panel-'+activeTab);
      if(page&&panel){
        var bounds=page.getBoundingClientRect(),navBounds=nav.current.getBoundingClientRect();
        var panelTop=panel.getBoundingClientRect().top;
        if(panel){
          var safeTop=parseFloat(root.getComputedStyle(nav.current).top)||0;
          var toolbar=page.querySelector('.lf-work-sticky-bar');
          var inset=toolbar?Math.max(safeTop,toolbar.offsetHeight):safeTop;
          var dest=page.scrollTop+panelTop-bounds.top-inset-navBounds.height-14;
          page.scrollTop=Math.max(0,dest);
        }
      }
    },[activeTab,w.id]);
    function activate(tab){
      if(tab===activeTab)return;
      revealSection.current=true;
      if(tab==='reviews'&&p.readerFilter!=='reviews'){
        lastReaderFilter.current=p.readerFilter||'friends';
        if(p.onReaderFilter)p.onReaderFilter('reviews');
      } else if(tab!=='reviews'&&p.readerFilter==='reviews'&&p.onReaderFilter){
        p.onReaderFilter(lastReaderFilter.current);
      }
      setTab(tab);
    }
    function moveTab(event){
      var buttons=Array.from(event.currentTarget.querySelectorAll('[role="tab"]'));
      var index=buttons.indexOf(event.target),next=index;
      if(event.key==='Home')next=0;
      else if(event.key==='End')next=buttons.length-1;
      else if(event.key===(english?'ArrowRight':'ArrowLeft'))next=(index+1)%buttons.length;
      else if(event.key===(english?'ArrowLeft':'ArrowRight'))next=(index+buttons.length-1)%buttons.length;
      else return;
      if(index<0)return;
      event.preventDefault();activate(buttons[next].dataset.workTab);buttons[next].focus({preventScroll:true});
    }
    return h(R.Fragment,null,h('div',{className:'lf-work-identity',ref:host},
      root.LorefyCoverMedia?h(root.LorefyCoverMedia,{className:'lf-work-poster',src:p.cover,fallback:p.fallback,alt:w.title,workId:w.id,language:p.language}):h('img',{className:'lf-work-poster',src:p.cover,alt:w.title,decoding:'async',onError:p.onError,'data-fallback':p.fallback}),
      h('button',{type:'button',className:'lf-jacket-zoom','aria-label':english?'View full cover':'عرض الغلاف كاملًا',onClick:function(){jacket.current.showModal();}}),
      h('dialog',{className:'lf-jacket-dialog',ref:jacket,'aria-label':w.title,onClick:function(){jacket.current.close();}},
        h('img',{alt:w.title,src:p.cover||p.fallback,loading:'lazy',onError:p.onError,'data-fallback':p.fallback}),
        h('button',{type:'button','aria-label':english?'Close':'إغلاق'},'×')),
      h('div',{className:'lf-work-copy'},
        h('p',{className:'lf-work-format'},[formatLabel(w.type,p.language),w.yr].filter(Boolean).join(' · ')),
        h('div',{className:'lf-work-title-line'},h('h1',{dir:'auto','data-no-translate':'1'},w.title)),
        p.subtitle && String(p.subtitle).toLowerCase().replace(/[\s×x]/g,'')!==String(w.title).toLowerCase().replace(/[\s×x]/g,'') && h('p',{className:'lf-work-subtitle',dir:'auto',title:p.subtitle,'data-no-translate':'1'},p.subtitle),
        p.creator && (root.LorefyProductCore && root.LorefyProductCore.authorWorks([w],p.creator).length
          ? h('button',{type:'button',className:'lf-work-creator lf-work-author-button',title:p.creator,'data-no-translate':'1',onClick:function(){ root.LorefyProductTools.openAuthor(p.creator); },'aria-label':(english?'Works by ':'أعمال ')+p.creator},h('span',{className:'lf-work-author-name',dir:'auto','data-no-translate':'1'},p.creator),root.NenIcons && h(english?root.NenIcons.ChevronRight:root.NenIcons.ChevronLeft,{size:14,'aria-hidden':true}))
          : h('p',{className:'lf-work-creator',dir:'auto',title:p.creator,'data-no-translate':'1'},p.creator)),
        h('div',{className:'lf-work-public-metrics'},
          h('div',{className:'lf-work-metric-pair'},
            h('div',{className:'lf-work-rating','data-empty':Number(p.rating)>0?undefined:'','aria-label':english?'Work rating':'تقييم العمل'},feather&&h(feather,{size:18,'aria-hidden':true}),h('strong',{className:'lf-work-rating-value'},Number(p.rating)>0?Number(p.rating).toFixed(1):'—'),h('span',{className:'lf-work-rating-caption'},english?'out of 5':'من 5'),p.ratingSource&&h('span',{className:'lf-work-rating-source',dir:'auto'},p.ratingSource)),
            h('div',{className:'lf-work-dislike-badge'+(dislikeTotal>0?' has-dislikes':''),'data-dislike-count':String(dislikeTotal),'aria-label':english?(dislikeTotal+' dislikes'):(dislikeTotal+' دس لايك')},
              thumbsDown&&h(thumbsDown,{size:14,'aria-hidden':true}),
              h('strong',{dir:'ltr'},String(dislikeTotal)),
              h('span',null,english?(dislikeTotal===1?'dislike':'dislikes'):'دس لايك'))),
          h(root.LorefyWorkVotes,{workId:w.id,language:p.language}))),
      h('div',{className:'lf-work-facts'},h('b',null,[formatLabel(w.type,p.language),w.yr].filter(Boolean).join(' · ')),w.st && h('span',null,w.st),p.metadata && h('span',null,p.metadata),w.pl && h('span',{dir:'auto'},w.pl)),
      h('section',{className:'lf-work-log','data-has-rating':personal?'yes':'no','aria-label':english?'Your reading':'سجلك القرائي'},
        h('div',{className:'lf-work-action-slot'}),
        h('div',{className:'lf-work-log-heading'},h('h2',null,english?'Your reading':'سجلك القرائي'),
          h('div',{className:'lf-work-personal-rating'},h('span',null,english?'Your rating':'تقييمك'),
            h('strong',{dir:'auto'},personal?Number(personal.rating).toFixed(2)+' / 5':english?'Not rated yet':'لم تقيّم بعد'),
            personal&&personal.disliked&&h('small',null,english?'Dislike':'عدم إعجاب'))),
        p.readingStatus&&h('div',{className:'lf-work-log-checkpoint'},
          hasChapters&&h('button',{type:'button',className:'lf-log-jump',onClick:function(){activate('chapters');},'aria-label':english?'Open chapter guide':'فتح دليل الفصول'},english?'Chapters':'الفصول',root.NenIcons&&h(english?root.NenIcons.ChevronRight:root.NenIcons.ChevronLeft,{size:15,'aria-hidden':true})),
          h('div',null,h('strong',null,english?'Reading progress':'تقدم القراءة'),h('span',null,p.readingProgress)),
        p.readingKnown&&Number.isFinite(p.readingPercent)&&h('progress',{max:100,value:Math.max(0,Math.min(100,p.readingPercent)),'aria-label':english?'Reading progress':'تقدم القراءة'})))),
      h('nav',{className:'lf-work-section-nav',ref:nav,role:'tablist','aria-label':english?'Work content':'محتوى العمل',onKeyDown:moveTab},
        tabs.map(function(item){return h('button',{key:item[0],id:'lf-work-tab-'+item[0],type:'button',role:'tab','data-work-tab':item[0],tabIndex:activeTab===item[0]?0:-1,'aria-selected':activeTab===item[0],'aria-controls':'lf-work-panel-'+item[0],onClick:function(){activate(item[0]);}},item[1]);})));

  };

  // A word for the score, so a number becomes a feeling. Quarter steps share the word of their band.
  function ratingWord(value, lang, disliked) {
    var en = lang === 'en';
    if (disliked) return en ? 'Not for me' : 'لم يعجبني';
    if (!(value > 0)) return en ? 'Tap or drag the feathers' : 'المس الريش أو اسحبه لتقيّم';
    var bands = en ? ['Disappointing','Fair','Good','Great','Amazing','Masterpiece'] : ['مخيّب','مقبول','جيد','رائع','مذهل','تحفة'];
    return value >= 5 ? bands[5] : bands[Math.min(4, Math.ceil(value) - 1)];
  }
  // Pointer position to a quarter step; any touch inside the row counts as at least a quarter.
  function pointerRating(x, left, width, rtl) {
    var share = width > 0 ? (x - left) / width : 0;
    if (rtl) share = 1 - share;
    return Math.max(0.25, Math.min(5, Math.ceil(share * 20) / 4));
  }
  root.LorefyReviewWords = { ratingWord:ratingWord, pointerRating:pointerRating };
  if (typeof module === 'object' && module.exports) Object.assign(module.exports, { ratingWord:ratingWord, pointerRating:pointerRating });

  root.LorefyReviewComposer = function ReviewComposer(p) {
    var R = root.React, h = R.createElement, w = copy(p.language), english = p.language === 'en';
    var textState = R.useState(p.textRef.current || ''), text = textState[0], setText = textState[1];
    var momentState = R.useState(p.momentRef.current || ''), moment = momentState[0], setMoment = momentState[1];
    var busyState = R.useState(false), busy = busyState[0], setBusy = busyState[1];
    var errorState = R.useState(''), error = errorState[0], setError = errorState[1];
    var host = R.useRef(null), closeButton = R.useRef(null), busyRef = R.useRef(false), dragging = R.useRef(null);
    var limit = p.premium ? 4000 : 750;
    var demo = root.LorefyBackend?.mode==='demo';
    var isCurrent = function () { return !p.isCurrent || p.isCurrent(); };
    var disliked=isDislike(p.rating,p.recommendation),valid=canPublish(p.rating,p.recommendation);
    var t=function(ar,en){return english?en:ar;};
    function pickRating(value){if(!isCurrent())return;if(value>0&&p.recommendation==='no')p.onRecommend(null);root.LorefyAlive?.runtime?.rated(value,p.rating);p.onRating(value);}
    function pickRecommendation(value){
      if(!isCurrent()||busyRef.current)return;
      if(value==='no'){
        if(p.recommendation==='no')p.onRecommend(null);
        else{p.onRating(0);p.onRecommend('no');}
      }
      else p.onRecommend(p.recommendation==='yes'?null:'yes');
    }
    var icon = function (name, props) { var component=p.icons[name]||root.NenIcons&&root.NenIcons[name];return component ? h(component, Object.assign({size:18, 'aria-hidden':true}, props || {})) : null; };
    var label = function (value) { return root.LorefyI18n ? root.LorefyI18n.translate(value, p.language) : value; };
    R.useEffect(function () {
      var previous = root.document.activeElement;
      var overlay = host.current && host.current.parentElement;
      var background = overlay && overlay.parentElement ? Array.prototype.map.call(overlay.parentElement.children, function (node) {
        if (node === overlay) return null;
        var saved = { node:node, inert:node.inert };
        node.inert = true;
        return saved;
      }).filter(Boolean) : [];
      closeButton.current && closeButton.current.focus();
      function keyboard(event) {
        if (event.key === 'Escape' && !busyRef.current) p.onClose();
        if (event.key !== 'Tab' || !host.current) return;
        var nodes = Array.prototype.filter.call(host.current.querySelectorAll('button,input,textarea,summary,[tabindex="0"]'), function (node) { return !node.disabled && node.getClientRects().length; });
        var first = nodes[0], last = nodes[nodes.length - 1];
        if (event.shiftKey && root.document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && root.document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      root.document.addEventListener('keydown', keyboard);
      return function () {
        root.document.removeEventListener('keydown', keyboard);
        background.forEach(function (saved) { saved.node.inert = saved.inert; });
        previous && previous.isConnected && previous.focus();
      };
    }, []);
    // Five feathers you touch or drag. The range input stays for keyboard and screen readers;
    // iOS does not move a range thumb on tap, so pointer input is read from the row itself.
    function feathers(value, pick, name, size) {
      function track(event) {
        var row=event.currentTarget.getBoundingClientRect();
        pick(pointerRating(event.clientX,row.left,row.width,!english));
      }
      var Feather=p.icons.Feather||root.NenIcons&&root.NenIcons.Feather,px=size==='large'?40:24;
      var row=function(on){return h('span',{className:'lf-rv-feathers'+(on?' is-on':''),'aria-hidden':true},[0,1,2,3,4].map(function(n){return Feather?h(Feather,{key:n,size:px,strokeWidth:1.6,fill:on?'currentColor':'none'}):h('i',{key:n});}));};
      return h('div', {className:'lf-rv-scale'+(size?' is-'+size:''),dir:english?'ltr':'rtl',style:{'--rv-fill':(value/5*100)+'%'},
        // A mouse rates at once; a finger rates on a tap or a sideways drag, so scrolling the sheet over the row never rates.
        onPointerDown:function(event){if(busyRef.current)return;var mouse=event.pointerType==='mouse';dragging.current={id:event.pointerId,x:event.clientX,y:event.clientY,live:mouse};try{event.currentTarget.setPointerCapture(event.pointerId);}catch(e){}if(mouse)track(event);},
        onPointerMove:function(event){var d=dragging.current;if(!d||d.id!==event.pointerId)return;if(!d.live){var dx=Math.abs(event.clientX-d.x);if(dx<8||dx<Math.abs(event.clientY-d.y))return;d.live=true;}track(event);},
        onPointerUp:function(event){var d=dragging.current;dragging.current=null;if(d&&d.id===event.pointerId)track(event);},onPointerCancel:function(){dragging.current=null;}},
        row(false),h('span',{className:'lf-rv-fill'},row(true)),
        h('input',{type:'range',min:0,max:5,step:0.25,value:value,disabled:busy,'aria-label':name,'aria-valuetext':value?Number(value).toFixed(2)+' '+w.outOf:w.empty,onChange:function(event){pick(Number(event.target.value));}}));
    }
    function grow(node){if(node&&node.style){node.style.height='auto';node.style.height=node.scrollHeight+'px';}}
    async function publish() {
      if (!isCurrent() || busyRef.current || !canPublish(p.rating,p.recommendation)) return;
      busyRef.current = true; setBusy(true); setError('');
      try { if (await p.onPublish() === false && isCurrent()) setError(w.failure); }
      catch (e) { if (isCurrent()) setError(w.failure); }
      finally { busyRef.current = false; if (isCurrent()) setBusy(false); }
    }
    function section(key, title, hint, body, open) {
      return h('details', {className:'lf-rv-more', 'data-review-more':key, open:open||undefined},
        h('summary', null, h('span', null, h('strong', null, title), h('small', null, hint)), icon(english?'ChevronRight':'ChevronLeft',{size:18,className:'lf-rv-chevron'})), body);
    }
    var rated=p.fields.filter(function(field){return p.ratings[field.k]>0;}).length;
    // Sections open by themselves only when they already hold something; afterwards the reader decides.
    var opened=R.useRef({details:rated>0,moment:!!moment,images:p.images.length>0}).current;
    var word=ratingWord(p.rating,p.language,disliked),near=text.length>=limit*0.9;
    return h('div', {className:'nc-fade lf-review-editor-overlay', 'data-no-translate':'1', dir:english ? 'ltr' : 'rtl'},
      h('button', {className:'lf-rating-scrim', tabIndex:-1, 'aria-label':w.close, disabled:busy, onClick:p.onClose}),
      h('section', {ref:host, className:'nc-sheet lf-rating-sheet lf-rv', 'data-review-mid':String(p.work.id), 'data-rated':valid?'':undefined, role:'dialog', 'aria-modal':true, 'aria-labelledby':'lf-rating-title'},
        h('header', Object.assign({className:'lf-rv-header lf-sheet-drag-header'}, root.LorefyWorkPanels?.dragHandlers(host,function(){return isCurrent()&&!busyRef.current;},p.onClose)),
          h('button', {ref:closeButton, type:'button', className:'lf-rv-close', title:w.close, 'aria-label':w.close, disabled:busy, onClick:p.onClose}, icon('X')),
          h('h2', {id:'lf-rating-title'}, w.title)),
        h('div', {className:'lf-rv-body'},
          h('div', {className:'lf-rating-work'},
            p.cover&&h('span',{className:'lf-rv-backdrop','aria-hidden':true,style:{'--rv-cover':'url("'+String(p.cover).replace(/["\\\n]/g,'')+'")'}}),
            h(root.LorefyCoverMedia,{className:'lf-review-mini-cover',src:p.cover,fallback:p.fallback,alt:p.work.title,workId:p.work.id,language:p.language}),
            h('div', null, h('span', null, [formatLabel(p.work.type,p.language),p.work.yr].filter(Boolean).join(' · ')), h('h3', {dir:'auto'}, p.work.title), p.work.auth&&h('p', {dir:'auto'}, p.work.auth))),
          h('section', {className:'lf-rv-score', 'aria-label':w.rating},
            h('output', {className:'lf-rating-number', 'aria-live':'polite'},
              h('strong', {dir:'ltr'}, valid&&!disliked ? Number(p.rating).toFixed(2) : disliked ? '0' : '—'),
              h('span', {className:'lf-rv-word'}, word)),
            h('div',{className:'lf-rv-score-row'},
              h('button',{type:'button',className:'lf-rv-step','aria-label':t('خفض التقييم','Decrease rating'),title:t('خفض التقييم','Decrease rating'),disabled:busy||p.rating<=0,onClick:function(){pickRating(Math.max(0,p.rating-.25));}},icon('Minus')),
              feathers(p.rating, pickRating, w.rating, 'large'),
              h('button',{type:'button',className:'lf-rv-step','aria-label':t('زيادة التقييم','Increase rating'),title:t('زيادة التقييم','Increase rating'),disabled:busy||p.rating>=5,onClick:function(){pickRating(Math.min(5,(p.rating||0)+.25));}},icon('Plus'))),
            h('div', {className:'lf-rv-verdict is-single', role:'group', 'aria-label':w.recommend},
              h('button', {type:'button', disabled:busy, 'data-review-dislike':'', 'aria-pressed':p.recommendation==='no', onClick:function () { pickRecommendation('no'); }},
                icon('ThumbsDown',{size:17}),
                w.no,
                h('span', {className:'lf-rv-zero-pill', dir:'ltr'}, '0 / 5')))),
          h('section', {className:'lf-rv-write'},
            h('label', {htmlFor:'lf-rating-text'}, w.review, h('small', null, w.optional)),
            h('textarea', {id:'lf-rating-text', ref:grow, dir:'auto', rows:5, value:text, placeholder:w.placeholder, maxLength:limit, 'aria-describedby':'lf-rv-count', onChange:function (event) { if (!isCurrent()) return; p.textRef.current = event.target.value; setText(event.target.value); grow(event.target); }}),
            h('div', {className:'lf-rv-write-meta'},
              h('label', {className:'lf-rv-spoiler'}, h('input', {type:'checkbox', role:'switch', checked:p.spoiler, onChange:function (event) { p.onSpoiler(event.target.checked); }}), h('span',{className:'lf-rv-switch','aria-hidden':true}), w.spoiler),
              h('span', {id:'lf-rv-count', className:'lf-rv-count'+(near?' is-near':''), dir:'ltr'}, text.length+' / '+limit))),
          p.fields.length>0&&section('details', w.details, rated?t(rated+' من '+p.fields.length,rated+' of '+p.fields.length):w.optional,
            h('div', {className:'lf-rv-metrics'}, p.fields.map(function (field) {
              return h('div', {key:field.k, className:'lf-rv-metric'}, h('div', null, h('span', null, label(field.l)), h('output', {dir:'ltr'}, p.ratings[field.k] ? Number(p.ratings[field.k]).toFixed(2) : '—')), feathers(p.ratings[field.k] || 0, function (value) { root.LorefyAlive?.runtime?.rated(value,p.ratings[field.k]); p.onMetric(field.k,value); },label(field.l)));
            })), opened.details),
          section('moment', w.moment, moment?t('مكتوبة','Added'):w.optional,
            h('div',{className:'lf-rv-moment'},h('label', {htmlFor:'lf-rating-moment',className:'lf-rv-hidden'}, w.moment), h('textarea', {id:'lf-rating-moment', dir:'auto', rows:3, value:moment, maxLength:1000, placeholder:w.momentPlaceholder, onChange:function (event) { if (!isCurrent()) return; p.momentRef.current = event.target.value; setMoment(event.target.value); }})), opened.moment),
          section('images', w.images, p.images.length?String(p.images.length):(p.premium?w.optional:'Premium'),
            h('div', {className:'lf-rating-images'}, p.images.map(function (url,index) { var name=(english?'Review image ':'صورة المراجعة ')+(index+1);return h('div', {key:index+':'+url,className:'lf-rating-attachment'}, h(root.LorefyCoverMedia,{className:'lf-review-attachment-media',src:url,alt:name,kind:'image',workId:p.work.id+':attachment:'+index,language:p.language}), h('button', {type:'button',className:'lf-rating-remove',title:w.remove+' '+(index+1), 'aria-label':w.remove+' '+(index+1), onClick:function () { p.onRemoveImage(index); }}, icon('X'))); }),
              p.premium && p.images.length < 10 ? h('label', {className:'lf-rating-attach'}, icon('ImagePlus'), h('span', null, w.attach), h('input', {type:'file', accept:'image/*', onChange:p.onUpload})) : !p.premium && h('button', {type:'button', className:'lf-rv-premium', 'aria-label':w.premium, onClick:p.onPaywall}, icon('Lock'), w.premium)), opened.images),
          h('div', {className:'lf-rating-ranking', 'data-lf-review-ranking':'', 'aria-label':w.characters})),
        h('footer', {className:'lf-rating-footer'}, error && h('p', {role:'alert'}, error),
          !valid&&!error&&h('p', {className:'lf-rv-hint', id:'lf-rv-hint'}, demo ? t('قيّم العمل لحفظ مراجعتك في المعاينة.','Rate the work to save your review locally.') : t('قيّم العمل بالريش أو اضغط «دس لايك» (0) لتنشر.','Rate with the feathers or choose “Not for me” (0) to publish.')),
          h('button', {type:'button', disabled:busy || !valid, 'aria-describedby':!valid?'lf-rv-hint':undefined, onClick:publish}, demo
            ? busy ? t('جارٍ الحفظ…','Saving…') : p.completeOnPublish ? t('حفظ محلي وإضافة للمكتملة','Save locally and mark completed') : t('حفظ في المعاينة','Save locally')
            : busy ? w.publishing : p.completeOnPublish ? w.publishComplete : w.publish))));
  };
})(typeof window !== 'undefined' ? window : this);
