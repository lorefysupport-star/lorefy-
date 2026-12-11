(function(root){
  'use strict';
  function positive(value,keys){
    for(var i=0;i<keys.length;i++){var n=Number(value&&value[keys[i]]);if(Number.isFinite(n)&&n>0)return n;}
    return 0;
  }
  var units=[{saved:['chapter','ch'],total:['ch','chapters','chapterCount'],en:'chapters',ar:'فصل'},
    {saved:['page'],total:['pages','pageCount'],en:'pages',ar:'صفحة'},
    {saved:['volume','vol'],total:['vol','volumes','volumeCount'],en:'volumes',ar:'مجلد'}];
  function savedUnit(work,progress){
    for(var i=0;i<units.length;i++){
      var current=positive(progress,units[i].saved);
      if(current)return {unit:units[i],current:current,total:positive(work,units[i].total)};
    }
    return null;
  }
  function hasTotal(work,progress){
    if(progress){var saved=savedUnit(work,progress);if(saved)return saved.total>0;}
    return units.some(function(unit){return positive(work,unit.total)>0;});
  }
  function stepLabel(saved,language,readingLabel){
    if(readingLabel&&language!=='en')return 'ال'+saved.unit.ar+' '+saved.current+' من '+saved.total;
    return saved.current+' / '+saved.total+' '+saved.unit[language==='en'?'en':'ar'];
  }
  function checkpoint(work,progress,language,fallback,readingLabel){
    var saved=savedUnit(work,progress);
    return saved&&saved.total?stepLabel(saved,language,readingLabel):fallback;
  }
  function percentage(work,progress){
    var saved=savedUnit(work,progress);
    if(!saved)return hasTotal(work,progress)?0:null;
    return saved.total?Math.max(0,Math.min(100,Math.round(saved.current/saved.total*100))):null;
  }
  function closestToFinish(rows,progress){
    var pick=null;
    for(var row of rows){
      var saved=savedUnit(row.m,progress&&progress[row.id]);
      if(!saved||!saved.total||saved.current>=saved.total)continue;
      var ratio=saved.current/saved.total;
      if(!pick||ratio>pick.ratio)pick={work:row.m,saved:saved,ratio:ratio};
    }
    return pick;
  }
  function CheckpointLink(props){
    var h=root.React.createElement,en=props.language==='en',pick=props.pick,Mark=(root.NenIcons||{}).BookOpen;
    var step=pick.saved,src=props.cover&&props.cover(pick.work);
    return h('button',{type:'button',className:'lf-library-checkpoint-link',onClick:function(){props.onOpen(pick.work);},dir:en?'ltr':'rtl'},
      src?h('img',{className:'lf-library-checkpoint-cover',src:src,alt:'',loading:'lazy',decoding:'async','data-fallback':props.fallback?props.fallback(pick.work):undefined,onError:props.onCoverError}):Mark&&h(Mark,{size:21,'aria-hidden':true}),
      h('span',{className:'lf-library-checkpoint-copy'},h('small',null,en?'Closest to finishing':'الأقرب للإنهاء'),h('b',{dir:'auto'},pick.work.title),
        h('span',{className:'lf-library-checkpoint-bar','aria-hidden':true},h('i',{style:{width:Math.round(pick.ratio*100)+'%'}}))),
      h('span',{className:'lf-library-checkpoint-units'},stepLabel(step,props.language,true)));
  }
  // The library at a glance, from the shelf itself: what is on it, what is finished, chapters read,
  // the reading streak (reading log) and which formats and genres it leans to.
  var BAR_COLORS=['#8a3be0','#2fb8a1','#e0a020','#cf4f78','#5c6178'];
  function libraryStats(rows,progress,genreLabel,language){
    var chapters=0,genres=new Map();
    rows.forEach(function(row){
      var saved=savedUnit(row.m,progress&&progress[row.id]);if(saved&&saved.unit.en==='chapters')chapters+=saved.current;
      // Only genres the app can name in both languages; tags such as "Long Strip" or "Arabic" are not genres.
      (row.m.genres||[]).forEach(function(g){
        if(!genreLabel||genreLabel(g,'en')===genreLabel(g,'ar'))return;
        var key=genreLabel(g,'en');genres.set(key,(genres.get(key)||0)+1);
      });
    });
    return {chapters:chapters,genres:Array.from(genres).sort(function(a,b){return b[1]-a[1];}).slice(0,3).map(function(e){return genreLabel(e[0],language);})};
  }
  function formatShares(formats){
    var sorted=(formats||[]).filter(function(f){return f.count>0;}).slice().sort(function(a,b){return b.count-a.count;});
    if(sorted.length<=5)return sorted;
    var rest=sorted.slice(4).reduce(function(sum,f){return sum+f.count;},0);
    return sorted.slice(0,4).concat({value:'other',label:null,count:rest});
  }
  function Insights(props){
    var h=root.React.createElement,en=props.language==='en',icons=root.NenIcons||{};
    var studio=root.LorefyExploreStudio,s=libraryStats(props.rows,props.progress,studio&&studio.genreLabel,props.language);
    var log;try{log=JSON.parse(root.localStorage.getItem('lorefy.user.readLog.v1')||'{}');}catch(_){log={};}
    var layout=root.LorefyReaderLayout,streak=layout&&layout.journeyStats?layout.journeyStats(log,new Date(),en?0:6,{}).streak:0;
    var shares=formatShares(props.formats),total=shares.reduce(function(sum,f){return sum+f.count;},0)||1;
    var n=function(value){return new Intl.NumberFormat(en?'en':'ar-u-nu-latn').format(value);};
    function tile(key,value,label){return h('span',{key:key,className:'lf-library-insight'},h('strong',null,n(value)),h('small',null,label));}
    return h('section',{className:'lf-library-insights',dir:en?'ltr':'rtl','aria-label':en?'Your library at a glance':'لمحة عن مكتبتك'},
      h('header',null,h('h2',null,en?'At a glance':'لمحة عن مكتبتك'),
        props.onJourney&&h('button',{type:'button',onClick:props.onJourney},en?'My journey':'رحلتي القرائية',icons[en?'ChevronRight':'ChevronLeft']&&h(icons[en?'ChevronRight':'ChevronLeft'],{size:15,'aria-hidden':true}))),
      h('div',{className:'lf-library-insight-row'},
        tile('done',props.done,en?'finished':'أنهيتها'),
        tile('reading',props.reading,en?'reading':'أقرؤها'),
        tile('chapters',s.chapters,en?'chapters read':'فصلًا قرأته'),
        tile('streak',streak,en?'day streak':'أيام متواصلة')),
      shares.length>1&&h('div',{className:'lf-library-format-bar',role:'img','aria-label':shares.map(function(f){return (f.label||(en?'Other':'أخرى'))+' '+Math.round(f.count/total*100)+'%';}).join('، ')},
        shares.map(function(f,i){return h('i',{key:f.value,style:{width:(f.count/total*100)+'%',background:BAR_COLORS[i]}});})),
      shares.length>1&&h('ul',{className:'lf-library-format-legend','aria-hidden':true},shares.map(function(f,i){
        return h('li',{key:f.value},h('i',{style:{background:BAR_COLORS[i]}}),f.label||(en?'Other':'أخرى'),h('b',null,n(f.count)));})),
      s.genres.length>0&&h('p',{className:'lf-library-genres'},h('span',null,en?'You lean to':'تميل إلى'),s.genres.map(function(g){return h('b',{key:g},g);})));
  }
  // "What should I read next?": a random work from the want-to-read shelf, rolled again on request.
  function NextPick(props){
    var React=root.React,h=React.createElement,en=props.language==='en',icons=root.NenIcons||{};
    var state=React.useState(null),pickId=state[0],setPick=state[1];
    var wish=props.rows.filter(function(row){return row.st===props.wishStatus;});
    if(!wish.length)return null;
    var current=wish.find(function(row){return row.id===pickId;});
    function roll(){
      var pool=wish.length>1&&current?wish.filter(function(row){return row.id!==current.id;}):wish;
      setPick(pool[Math.floor(Math.random()*pool.length)].id);
    }
    function icon(name,size){var Icon=icons[name];return Icon&&h(Icon,{size:size,'aria-hidden':true});}
    if(!current)return h('button',{type:'button',className:'lf-library-next is-prompt',dir:en?'ltr':'rtl',onClick:roll},
      h('span',{className:'lf-library-next-icon'},icon('Dices',22)),
      h('span',{className:'lf-library-next-copy'},h('b',null,en?'Not sure what to read next?':'لا تعرف ماذا تقرأ بعدها؟'),
        h('small',null,en?'Let us pick from your want-to-read list ('+wish.length+')':'دعنا نختار لك من قائمة «أرغب بالقراءة» ('+wish.length+')')),
      icon(en?'ChevronRight':'ChevronLeft',18));
    var work=current.m,src=props.cover&&props.cover(work);
    return h('div',{className:'lf-library-next',dir:en?'ltr':'rtl',role:'group','aria-label':en?'Your next read':'قراءتك التالية'},
      h('button',{type:'button',className:'lf-library-next-open',onClick:function(){props.onOpen(work);}},
        src?h('img',{className:'lf-library-checkpoint-cover',src:src,alt:'',loading:'lazy',decoding:'async','data-fallback':props.fallback?props.fallback(work):undefined,onError:props.onCoverError}):icon('BookOpen',21),
        h('span',{className:'lf-library-next-copy'},h('small',null,en?'Your next read':'قراءتك التالية'),h('b',{dir:'auto'},work.title),work.auth&&h('small',{dir:'auto'},work.auth))),
      wish.length>1&&h('button',{type:'button',className:'lf-library-next-roll','aria-label':en?'Pick another':'اختر عملًا آخر',title:en?'Pick another':'اختر عملًا آخر',onClick:roll},icon('Shuffle',18)));
  }
  function shelfCount(n,en){
    if(en)return n+(n===1?' work on your shelf':' works on your shelf');
    // Arabic counted noun follows the last two digits: 3-10 plural, 11-99 singular accusative, else singular.
    var r=n%100;
    return (n===1?'عمل واحد':n===2?'عملان':r>=3&&r<=10?n+' أعمال':r>=11?n+' عملًا':n+' عمل')+' في رفّك';
  }
  function Heading(props){
    var h=root.React.createElement,en=props.language==='en',Plus=(root.NenIcons||{}).Plus;
    return h('div',{className:'lf-library-cinema-heading',dir:en?'ltr':'rtl',style:{direction:en?'ltr':'rtl'}},
      h('div',{className:'lf-library-cinema-title'},h('h1',null,en?'My Library':'مكتبتي'),
        props.total>0&&h('p',{className:'lf-library-cinema-count'},shelfCount(props.total,en))),
      props.onExplore&&h('button',{type:'button',className:'lf-library-add','aria-label':en?'Add work':'إضافة عمل',title:en?'Add work':'إضافة عمل',onClick:props.onExplore},Plus&&h(Plus,{size:20,'aria-hidden':true})));
  }
  function Search(props){
    var h=root.React.createElement,icons=root.NenIcons||{},en=props.language==='en',input=root.React.useRef(null);
    return h('div',{className:'lf-library-search'},icons.Search&&h(icons.Search,{size:21,'aria-hidden':true}),
      h('input',{ref:input,type:'search',dir:props.value?'auto':en?'ltr':'rtl',enterKeyHint:'search',value:props.value,onChange:function(event){props.onChange(event.target.value);},placeholder:en?'Search your library':'ابحث في مكتبتك','aria-label':en?'Search library':'البحث في المكتبة'}),
      props.value&&h('button',{type:'button','aria-label':en?'Clear search':'مسح البحث',title:en?'Clear search':'مسح البحث',onClick:function(){props.onChange('');input.current.focus();}},icons.X&&h(icons.X,{size:18,'aria-hidden':true})));
  }
  function Summary(props){
    var count=Math.max(0,Math.floor(Number(props.count)||0)),en=props.language==='en';
    var h=root.React.createElement;
    return h('div',{className:'lf-library-result-summary'},h('span',{className:'lf-library-result-count','aria-live':'polite'},count+' '+(en?(count===1?'work':'works'):(count===1?'عمل':'أعمال'))),props.filtered&&h('button',{type:'button',className:'lf-library-reset',onClick:props.onReset},en?'Reset filters':'مسح الفلاتر'),
      root.LorefyCoverMedia?.RetryGroup&&h(root.LorefyCoverMedia.RetryGroup,{language:props.language,scope:'.lf-library-cinema'}));
  }
  function Tools(props){
    var h=root.React.createElement,en=props.language==='en',icons=root.NenIcons||{},options=props.formats||[];
    if(props.format&&!options.some(function(option){return option.value===props.format;}))options=options.concat({value:props.format,label:props.typeLabel?props.typeLabel(props.format):props.format,count:0});
    var label=en?'Browse options':'خيارات العرض',Icon=icons.SlidersHorizontal||icons.Settings;
    var scope=props.order==='title'?(en?'Title order':'حسب العنوان'):props.order==='progress'?(en?'Reading progress':'تقدم القراءة'):'';
    return h(root.React.Fragment,null,
      h('label',{className:'lf-library-format-field'},icons.BookOpen&&h(icons.BookOpen,{size:17,'aria-hidden':true}),
        h('select',{value:props.format||'','aria-label':en?'Work type':'نوع العمل',onChange:function(event){props.onFormat(event.target.value);}},h('option',{value:''},en?'All formats':'كل الأنواع'),options.map(function(option){return h('option',{key:option.value,value:option.value},option.label+' · '+option.count);}))),
      h('button',{type:'button',id:'lf-library-browse-toggle',className:'lf-library-browse-toggle',title:label,'aria-label':scope?label+': '+scope:label,
        'data-active':scope?'true':'false','aria-expanded':!!props.open,'aria-controls':'lf-library-browse-panel',onClick:function(){props.onOpen(!props.open);}},
        Icon?h(Icon,{size:20,'aria-hidden':true}):label),
      h('div',{className:'lf-library-options lf-library-options-content',id:'lf-library-browse-panel',dir:en?'ltr':'rtl',hidden:!props.open,onKeyDown:function(e){
        if(e.key==='Escape'){props.onOpen(false);e.currentTarget.ownerDocument.getElementById('lf-library-browse-toggle').focus();e.stopPropagation();}
      }},
      h('div',{className:'lf-library-layout-slot'},h('span',null,en?'Layout':'طريقة العرض')),
      props.onDensity&&h('fieldset',{className:'lf-library-density'},
        h('legend',null,en?'Cover size':'حجم الأغلفة'),
        ['comfortable','compact'].map(function(value){
          var compact=value==='compact';
          return h('label',{key:value},h('input',{type:'radio',name:'lf-library-density',value:value,checked:value===props.density,onChange:function(){props.onDensity(value);}}),
            h('span',null,compact?(en?'Compact':'مكثّف'):(en?'Large':'كبير')));
        })),
      h('div',{className:'lf-library-filter-tools',dir:en?'ltr':'rtl',style:{direction:en?'ltr':'rtl'}},
      h('label',{className:'lf-library-order-field'},icons.ArrowDownWideNarrow&&h(icons.ArrowDownWideNarrow,{size:17,'aria-hidden':true}),
        h('select',{value:props.order,'aria-label':en?'Sort library':'ترتيب المكتبة',onChange:function(event){props.onOrder(event.target.value);}},[['added',en?'Added order':'ترتيب الإضافة'],['title',en?'Title':'العنوان'],['progress',en?'Reading progress':'تقدم القراءة']].map(function(option){return h('option',{key:option[0],value:option[0]},option[1]);}))))));
  }
  var BATCH=42,views=new Map(),densityKey='lorefy.library.coverDensity.v1',returnTarget=null;
  function remember(owner,value){
    views.delete(owner);views.set(owner,value);
    if(views.size>8)views.delete(views.keys().next().value);
  }
  function snapshot(library,getWork,typeKey,typeLabel){
    var rows=[],counts=Object.create(null),formats=new Map(),entries=Object.entries(library||{});
    entries.forEach(function(entry){var work=getWork(entry[0]);if(!work)return;var format=typeKey(work.type);rows.push({id:entry[0],m:work,st:entry[1],format:format});counts[entry[1]]=(counts[entry[1]]||0)+1;
      if(format){var group=formats.get(format);if(group)group.count++;else formats.set(format,{value:format,label:typeLabel?typeLabel(format):work.type,count:1});}
    });
    return {rows:rows,counts:counts,formats:Array.from(formats.values()),pending:entries.length-rows.length};
  }
  function selectRows(rows,props){
    var query=String(props.query||'').trim();
    var results=rows.filter(function(row){return (props.status==='all'||row.st===props.status)&&(!query||props.matches(row.m,query));});
    if(props.order==='title')results.sort(function(a,b){return a.m.title.localeCompare(b.m.title);});
    if(props.order==='progress')results=results.map(function(row,index){return {row:row,index:index,value:Number(props.percentage(row.m,props.getProgress(row.m)))||0};}).sort(function(a,b){return b.value-a.value||a.index-b.index;}).map(function(entry){return entry.row;});
    return results;
  }
  function Collection(props){
    var React=root.React,owner=String(props.owner||'local'),saved=views.get(owner);
    var browse=React.useState(false);
    var densityState=React.useState(function(){
      try{return root.localStorage.getItem(densityKey)==='compact'?'compact':'comfortable';}catch(error){return 'comfortable';}
    });
    function onDensity(value){
      if(value!=='compact'&&value!=='comfortable')return;
      densityState[1](value);
      try{root.localStorage.setItem(densityKey,value);}catch(error){}
    }
    var revisionState=React.useState(0),revision=revisionState[0],setRevision=revisionState[1];
    var queryState=React.useState(function(){return {owner:owner,external:props.query,value:saved&&saved.externalQuery===props.query?saved.query:props.query};}),queryValue=queryState[0],setQuery=queryState[1];
    var query=queryValue.owner===owner&&queryValue.external===props.query?queryValue.value:props.query;
    var typeKey=props.typeKey||function(value){return String(value||'').trim().toLowerCase();};
    var formatState=React.useState(function(){return {owner:owner,value:saved&&saved.format||''};}),formatValue=formatState[0],setFormat=formatState[1];
    var format=formatValue.owner===owner?formatValue.value:saved&&saved.format||'';
    var context=JSON.stringify([owner,props.status,format,query,props.order]);
    var initial=saved&&saved.context===context?saved:{context:context,limit:BATCH,scroll:0};
    var paging=React.useState(function(){return initial;}),page=paging[0],setPage=paging[1];
    var limit=page.context===context?page.limit:initial.limit,node=React.useRef(null),active=React.useRef(null),restored=React.useRef(null);
    active.current=context;
    React.useEffect(function(){
      active.current=context;
      function changed(){setRevision(function(n){return n+1;});}
      root.addEventListener('lorefy:catalog-ingested',changed);root.addEventListener('lorefy:chapter-metadata',changed);
      return function(){root.removeEventListener('lorefy:catalog-ingested',changed);root.removeEventListener('lorefy:chapter-metadata',changed);active.current=null;};
    },[owner]);
    var data=React.useMemo(function(){return snapshot(props.library,props.getWork,typeKey,props.typeLabel);},[owner,props.library,revision,props.language]);
    var scoped=React.useMemo(function(){
      if(!format)return {rows:data.rows,counts:data.counts};
      var rows=[],counts=Object.create(null);data.rows.forEach(function(row){if(row.format!==format)return;rows.push(row);counts[row.st]=(counts[row.st]||0)+1;});return {rows:rows,counts:counts};
    },[data,format]);
    var results=React.useMemo(function(){return selectRows(scoped.rows,Object.assign({},props,{query:query}));},[scoped,props.status,query,props.order,props.progress]);
    var checkpointPick=React.useMemo(function(){
      if(!props.readingStatus||query.trim())return null;
      if(props.status===props.readingStatus)return closestToFinish(results,props.progress);
      return props.status==='all'?closestToFinish(results.filter(function(row){return row.st===props.readingStatus;}),props.progress):null;
    },[results,props.progress,props.status,props.readingStatus,query]);
    React.useLayoutEffect(function(){
      if(!node.current)return;
      if(initial.scroll>0||restored.current===node.current){
        if(node.current.scrollTo)node.current.scrollTo({top:initial.scroll,behavior:'instant'});
        else node.current.scrollTop=initial.scroll;
      }
      restored.current=node.current;
      var target=returnTarget;returnTarget=null;
      if(!target||target.context!==context)return;
      var frame=root.requestAnimationFrame(function(){
        if(!node.current||root.document.activeElement!==root.document.body)return;
        var cards=node.current.querySelectorAll('.lf-library-card[data-work-id]');
        var card=Array.from(cards).find(function(el){return el.dataset.workId===target.id;});
        var button=card&&card.querySelector('.lf-cover-open');
        if(button)button.focus({preventScroll:true});
      });
      return function(){root.cancelAnimationFrame(frame);};
    },[context]);
    React.useEffect(function(){
      var previous=views.get(owner);remember(owner,{context:context,query:query,format:format,externalQuery:props.query,limit:limit,scroll:previous&&previous.context===context?previous.scroll:0});
    },[owner,context,limit]);
    return props.render({browseOpen:browse[0],onBrowse:browse[1],density:densityState[0],onDensity:onDensity,checkpointPick:checkpointPick,rows:scoped.rows,counts:scoped.counts,total:data.rows.length,formats:data.formats,format:format,pending:data.pending,results:results,visible:results.slice(0,limit),empty:!results.length&&!data.pending,hasMore:results.length>limit,query:query,
      onQuery:function(value){if(active.current!==context)return;setQuery({owner:owner,external:props.query,value:String(value)});},
      onFormat:function(value){if(active.current!==context)return;setFormat({owner:owner,value:value?typeKey(value):''});},
      onMore:function(){if(active.current!==context)return;setPage(function(previous){return {context:context,limit:Math.min(results.length,(previous.context===context?previous.limit:limit)+BATCH)};});},
      pageProps:{'data-cover-density':densityState[0],ref:node,onClickCapture:function(event){
        returnTarget=null;
        if(event.detail!==0||!event.target.closest)return;
        var open=event.target.closest('.lf-cover-open'),card=open&&open.closest('.lf-library-card[data-work-id]');
        if(card)returnTarget={context:context,id:card.dataset.workId};
      },onScroll:function(event){if(active.current!==context)return;remember(owner,{context:context,query:query,format:format,externalQuery:props.query,limit:limit,scroll:event.currentTarget.scrollTop});}}});
  }
  function Empty(props){
    var h=root.React.createElement,en=props.language==='en',search=!!String(props.query||'').trim(),icons=root.NenIcons||{},Icon=search?icons.Search:icons.BookOpen;
    return h('div',{className:'lf-empty-state lf-library-empty',role:'status'},
      Icon&&h(Icon,{size:32,'aria-hidden':true}),
      h('strong',null,search||props.format?(en?'No matching works':'لا توجد أعمال مطابقة'):(props.filtered?(props.status&&root.LorefyI18n?root.LorefyI18n.readingStatusEmpty(props.status,props.language):(en?'No works in this collection':'لا توجد أعمال بهذه الحالة')):(en?'Your library starts here':'مكتبتك تبدأ هنا'))),
      h('p',null,search?(en?'Try a different title or author.':'جرّب عنوانًا أو مؤلفًا آخر.'):props.filtered?(en?'Try another format or reading status.':'جرّب نوعًا أو حالة قراءة أخرى.'):(en?'Keep the stories you want to return to.':'احتفظ بالأعمال التي تود العودة إليها.')),
      h('button',{type:'button',onClick:search?props.onClear:props.filtered&&props.onReset?props.onReset:props.onExplore},en?(search?'Clear search':props.filtered&&props.onReset?'Show all works':'Explore works'):(search?'مسح البحث':props.filtered&&props.onReset?'عرض كل الأعمال':'استكشف الأعمال')));
  }
  var api={shelfCount:shelfCount,libraryStats:libraryStats,formatShares:formatShares,Insights:Insights,NextPick:NextPick,CheckpointLink:CheckpointLink,closestToFinish:closestToFinish,hasTotal:hasTotal,checkpoint:checkpoint,percentage:percentage,Heading:Heading,Search:Search,Summary:Summary,Tools:Tools,Empty:Empty,Collection:Collection};
  root.LorefyLibraryCinema=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
