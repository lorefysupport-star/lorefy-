(function(root,factory) {
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.LorefyReaderLayout=api;
})(typeof window!=='undefined'?window:globalThis,function(root) {
  'use strict';
  const children=node=>root.React.Children.toArray(node&&node.props&&node.props.children);
  const has=(node,name)=>!!node&&String(node.props&&node.props.className||'').split(' ').includes(name);
  const pick=(nodes,name)=>nodes.find(node=>has(node,name));
  const text=(lang,ar,en)=>lang==='en'?en:ar;
  const glyph=(name,size=20)=>root.NenIcons&&root.NenIcons[name]?root.React.createElement('span',{
    className:'lf-reader-layout-glyph','aria-hidden':true
  },root.React.createElement(root.NenIcons[name],{size,strokeWidth:1.75})):null;
  const enabled=page=>page&&page.props&&page.props['data-profile-layout']==='reader';
  function Toolbar(props) {
    const h=root.React.createElement;
    return h('header',{className:'lf-reader-layout-toolbar'},
      h('h1',null,props.visitor ? text(props.lang,'الملف الشخصي','Profile') : text(props.lang,'حسابي','Profile')),
      h('div',{className:'lf-reader-layout-tools'},
        props.onSettings&&h('button',{type:'button',onClick:props.onSettings,title:text(props.lang,'الإعدادات','Settings'),'aria-label':text(props.lang,'الإعدادات','Settings')},glyph('Settings',22)),
        props.onEdit&&h('button',{type:'button',onClick:props.onEdit,title:text(props.lang,'تعديل الملف','Edit profile'),'aria-label':text(props.lang,'تعديل الملف','Edit profile')},glyph('Pencil',22)),
        props.onBack&&h('button',{type:'button',className:'lf-reader-back lf-reader-toolbar-back',onClick:props.onBack,title:text(props.lang,'رجوع','Back'),'aria-label':text(props.lang,'رجوع','Back')},glyph(props.lang==='en'?'ChevronLeft':'ChevronRight',22))));
  }
  function ReadingLately(props) {
    const h=root.React.createElement;
    const rows=(props.reading||[]).slice(0,3);
    return h('section',{className:'lf-reader-layout-reading','aria-label':text(props.lang,'أقرأ الآن','Currently reading')},
      h('header',null,h('h2',null,text(props.lang,'أقرأ الآن','Currently reading')),
        props.onLibrary&&h('button',{type:'button',onClick:props.onLibrary},text(props.lang,'عرض الكل','See all'),glyph(props.lang==='en'?'ChevronRight':'ChevronLeft',16))),
      rows.length?rows.map(row=>{
        const value=Math.max(0,Number(row.chapter)||0),total=Math.max(0,Number(row.total)||0);
        const card=h('button',{key:row.work.id,type:'button',className:'lf-reader-layout-reading-row','data-reading-work':row.work.id,'aria-label':text(props.lang,'فتح ','Open ')+row.work.title,onClick:()=>props.onWork&&props.onWork(row.work)},
          h('img',{src:row.cover,alt:'',loading:'lazy',decoding:'async',onError:props.onImageError}),
          h('span',{className:'lf-reader-layout-reading-copy'},h('strong',{'data-no-translate':'1',dir:'auto',title:row.work.title},row.work.title),
            h('span',{className:'lf-reader-layout-reading-meta'},h('span',null,text(props.lang,'الفصل','Chapter')),
              h('bdi',{dir:'ltr'},value,total?' / '+total:'')),
            total>0&&h('progress',{value:Math.min(value,total),max:total,'aria-label':text(props.lang,'تقدم القراءة','Reading progress'),
              'aria-valuetext':text(props.lang,Math.min(value,total)+' من '+total+' فصلًا',Math.min(value,total)+' of '+total+' chapters')})));
        return root.LorefyLibraryMedia?root.LorefyLibraryMedia.card(card,{lang:props.lang,artClass:'lf-reader-layout-reading-art'}):card;
      }):h('p',{className:'lf-reader-layout-empty'},glyph('BookOpen',18),text(props.lang,'لا توجد أعمال قيد القراءة.','No reading in progress.')));
  }
  function Statistics(props) {
    const h=root.React.createElement;
    return h('section',{className:'lf-reader-layout-statistics','aria-label':text(props.lang,'إحصاءات القراءة','Reading statistics')},
      h('h2',null,text(props.lang,'إحصاءات القراءة','Reading statistics')),props.metrics);
  }
  function RecentActivity(props) {
    const h=root.React.createElement,en=props.language==='en',works=props.works;
    const title=text(props.language,'النشاط الأخير','Recent activity');
    const rows=works.map(work=>{
      const caption=h('span',{className:'lf-profile-recent-caption'},
        h('strong',{dir:'auto','data-no-translate':'1'},work.title),
        h('small',null,props.typeLabel(work.type,props.language)));
      const render=(cover,retry)=>h('article',{className:'lf-profile-recent-item'},
        h('button',{type:'button',className:'lf-profile-recent-work',onClick:()=>props.open(work)},
          h('span',{className:'lf-profile-recent-cover','aria-hidden':true},cover),caption),retry);
      const src=props.cover(work), fallback=props.fallback(work);
      return root.LorefyCoverMedia
        ? h(root.LorefyCoverMedia,{key:work.id,workId:work.id,src,fallback,loading:'lazy',language:props.language,render})
        : h(root.React.Fragment,{key:work.id},render(src&&h('img',{src,alt:'',loading:'lazy',decoding:'async'})));
    });
    return h('section',{className:'lf-profile-recent','aria-label':title},
      h('header',null,h('h2',null,title)),
      rows.length ? h('div',{className:'lf-profile-recent-rail'},rows)
        : h('div',{className:'lf-profile-recent-empty'},
          h('p',null,en?'No recent activity yet.':'لا يوجد نشاط حديث بعد.'),
          h('button',{type:'button',onClick:props.onLibrary},en?'Open library':'افتح مكتبتي')));
  }
  function OverviewLibrary(props) {
    const h=root.React.createElement,lang=props.language,title=text(lang,'مكتبتي','My library');
    const works=Object.entries(props.entries).filter(([,status])=>status===props.selected)
      .map(([id])=>props.resolveWork(id)).filter(Boolean).slice(0,props.limit);
    const cards=works.map(work=>{
      const render=(cover,retry)=>h('article',{className:'lf-profile-overview-book'},
        h('button',{type:'button','data-reading-work-id':work.id,onClick:()=>props.open(work)},
          h('span',{className:'lf-profile-recent-cover','aria-hidden':true},cover),
          h('strong',{dir:'auto','data-no-translate':'1'},work.title)),retry);
      const src=props.cover(work);
      return root.LorefyCoverMedia
        ? h(root.LorefyCoverMedia,{key:work.id,workId:work.id,src,fallback:props.fallback(work),loading:'lazy',language:lang,render})
        : h(root.React.Fragment,{key:work.id},render(src&&h('img',{src,alt:'',loading:'lazy',decoding:'async'})));
    });
    return h('section',{className:'lf-profile-overview-library','aria-label':title},
      h('header',null,h('h2',null,title),
        props.onLibrary&&h('button',{type:'button',className:'lf-profile-overview-library-link',onClick:props.onLibrary},
          text(lang,'عرض المكتبة','View library'),glyph(lang==='en'?'ChevronRight':'ChevronLeft',16))),
      h('div',{className:'lf-profile-reading-statuses',role:'group','aria-label':text(lang,'حالة القراءة','Reading status')},
        ...props.statuses.map(status=>h('button',{key:status,type:'button','aria-pressed':status===props.selected,onClick:()=>props.onStatus(status)},props.statusLabel(status)))),
      h('div',{className:'lf-profile-reading-results'},cards.length
        ? h('div',{className:'lf-profile-overview-book-grid'},...cards)
        : h('p',{className:'lf-profile-overview-library-empty',role:'status'},glyph('BookOpen',18),root.LorefyI18n.readingStatusEmpty(props.selected,lang))));
  }
  function titleFavorites(node) {
    const R=root.React;
    return R.cloneElement(node,{},...children(node).map((item,index)=>{
      const title=item&&item.props&&item.props['data-work-title'];
      if(!title)return item;
      return R.cloneElement(item,{key:item.key||index},...children(item),R.createElement('span',{className:'lf-reader-layout-cover-title','data-no-translate':'1',dir:'auto',title},title));
    }));
  }
  // Compose React elements before mounting; never move React-owned DOM nodes.
  function composeOwner(page,props) {
    if(!enabled(page))return root.LorefyLibraryMedia?root.LorefyLibraryMedia.owner(page,props):page;
    const R=root.React,h=R.createElement,nodes=children(page);
    const banner=pick(nodes,'lf-profile-banner'),identity=pick(nodes,'lf-profile-identity'),favorites=pick(nodes,'lf-profile-favorites');
    if(!banner||!identity)return page;
    const parts=children(identity),metrics=pick(parts,'lf-profile-metrics'),followingMetrics=parts[parts.indexOf(metrics)+1];
    // The legacy source gives this heading its class only after mounting.
    const favoriteHeading=pick(parts,'lf-profile-top-works-head')||(metrics&&followingMetrics?.type==='div'&&
      children(followingMetrics).some(node=>node?.type==='button')&&children(followingMetrics).some(node=>node?.type==='span')?followingMetrics:null);
    const heading=favoriteHeading&&!has(favoriteHeading,'lf-profile-top-works-head')?
      R.cloneElement(favoriteHeading,{className:'lf-profile-top-works-head'}):favoriteHeading;
    const primary=R.cloneElement(identity,{},...parts.filter(node=>node!==favoriteHeading));
    const RetryGroup=root.LorefyCoverMedia?.RetryGroup;
    const composed=R.cloneElement(page,{key:'reader-profile-layout'},banner,primary,
      heading,favorites&&titleFavorites(favorites),
      ...(favorites&&RetryGroup?[h(RetryGroup,{key:'retry-favorite-covers',language:props.lang,scope:'.lf-profile-page',covers:'.lf-profile-favorites .lf-cover-retry'})]:[]),
      h(ReadingLately,{key:'reading-lately',...props}),
      ...nodes.filter(node=>node!==banner&&node!==identity&&node!==favorites));
    return root.LorefyLibraryMedia?root.LorefyLibraryMedia.owner(composed,props):composed;
  }
  function composePublic(page,props) {
    if(!enabled(page))return page;
    const R=root.React,h=R.createElement,nodes=children(page),banner=pick(nodes,'lf-reader-banner'),surface=pick(nodes,'lf-reader-surface');
    if(!surface)return page;
    const art=banner&&R.cloneElement(banner,{},...children(banner).filter(node=>!has(node,'lf-reader-back')));
    const items=children(surface),identity=pick(items,'lf-reader-identity'),parts=children(identity),metrics=pick(parts,'lf-reader-metrics');
    const shelves=items.filter(node=>node!==identity),first=shelves.shift();
    return R.cloneElement(page,{key:'reader-public-layout'},h(Toolbar,{key:'reader-toolbar',lang:props.lang,onBack:props.onBack,visitor:true}),art,
      R.cloneElement(surface,{},R.cloneElement(identity,{},...parts.filter(node=>node!==metrics)),
        h(Statistics,{key:'reading-statistics',metrics,lang:props.lang}),first,...shelves),
      ...nodes.filter(node=>node!==banner&&node!==surface));
  }
  return {composeOwner,composePublic,ReadingLately,RecentActivity,OverviewLibrary,Toolbar,Statistics};
});
