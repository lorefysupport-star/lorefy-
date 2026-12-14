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
        h('small',null,props.detail?props.detail(work):props.typeLabel(work.type,props.language)));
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
  // Reading journey: streak, this week, a 16-week calendar and the yearly goal, all from the reading log.
  const pad=n=>(n<10?'0':'')+n;
  function logValue(log,d) {
    const y=d.getFullYear(),m=d.getMonth()+1,day=d.getDate(),v=log[y+'-'+m+'-'+day]!=null?log[y+'-'+m+'-'+day]:log[y+'-'+pad(m)+'-'+pad(day)];
    return Math.max(0,Number(v&&typeof v==='object'?v.chapters||v.chapter||v.count||v.value:v)||0);
  }
  const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  // Days bought with ink (streak freeze); the ink card refreshes this cache from the server.
  const FREEZE_KEY='lorefy.user.streakFreezes.v1';
  function frozenDays() {
    try{const v=JSON.parse(root.localStorage.getItem(FREEZE_KEY)||'[]');return new Set(Array.isArray(v)?v.map(String):[]);}catch(_){return new Set();}
  }
  function journeyStats(log,now,weekStart,goals,frozen=frozenDays()) {
    log=log&&typeof log==='object'?log:{};
    const today=new Date(now.getFullYear(),now.getMonth(),now.getDate()),day=n=>new Date(today.getFullYear(),today.getMonth(),today.getDate()-n);
    let streak=0,week=0,lastWeek=0,daysWeek=0;
    // A frozen day keeps the streak going without adding to it.
    for(let i=0;i<366;i++){if(logValue(log,day(i))>0)streak++;else if(i>0&&!frozen.has(iso(day(i))))break;}
    for(let i=0;i<7;i++){const v=logValue(log,day(i));week+=v;if(v)daysWeek++;lastWeek+=logValue(log,day(i+7));}
    const count=15*7+(today.getDay()-weekStart+7)%7+1,cells=[],weekdays=Array(7).fill(0);
    let max=0,total=0,active=0;
    for(let i=count-1;i>=0;i--){const d=day(i),value=logValue(log,d);cells.push({date:d,value});max=Math.max(max,value);total+=value;if(value){active++;weekdays[d.getDay()]+=value;}}
    cells.forEach(cell=>{cell.level=cell.value?Math.min(4,Math.max(1,Math.ceil(cell.value/max*4))):0;});
    const year=today.getFullYear(),yearTotal=Object.keys(log).reduce((sum,key)=>{
      const m=String(key).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);return m&&Number(m[1])===year?sum+logValue(log,new Date(year,m[2]-1,m[3])):sum;
    },0);
    const goal=Math.max(0,Math.floor(Number(goals&&goals[year])||0));
    return {streak,week,lastWeek,daysWeek,cells,total,active,year,yearTotal,goal,
      bestDay:active?weekdays.indexOf(Math.max(...weekdays)):-1};
  }
  // "Your month in Lorefy": the first week of a month recaps the finished month, later days show this month so far.
  // The comparison uses the same number of days of the month before, so a half month is never measured against a full one.
  function monthStats(log,now) {
    log=log&&typeof log==='object'?log:{};
    const recap=now.getDate()<=7,base=recap?new Date(now.getFullYear(),now.getMonth()-1,1):new Date(now.getFullYear(),now.getMonth(),1);
    const year=base.getFullYear(),month=base.getMonth(),length=new Date(year,month+1,0).getDate(),span=recap?length:now.getDate();
    let chapters=0,days=0,best=0,bestDate=null,previous=0;
    for(let d=1;d<=span;d++){const v=logValue(log,new Date(year,month,d));chapters+=v;if(v)days++;if(v>best){best=v;bestDate=new Date(year,month,d);}}
    const before=new Date(year,month,0).getDate();
    for(let d=1;d<=Math.min(span,before);d++)previous+=logValue(log,new Date(year,month-1,d));
    return {recap,year,month,chapters,days,best,bestDate,previous};
  }
  // This week's challenges, from the same week start as the journey. The server checks the review and caps every reward.
  function weekChallenges(log,now,weekStart) {
    log=log&&typeof log==='object'?log:{};
    const today=new Date(now.getFullYear(),now.getMonth(),now.getDate()),start=new Date(today.getFullYear(),today.getMonth(),today.getDate()-(today.getDay()-weekStart+7)%7);
    let chapters=0,days=0;
    for(const d=new Date(start);d<=today;d.setDate(d.getDate()+1)){const v=logValue(log,d);chapters+=v;if(v)days++;}
    return {week:iso(start),items:[{key:'days3',value:days,goal:3,reward:15},{key:'chapters15',value:chapters,goal:15,reward:20},{key:'review',value:null,goal:1,reward:15}]};
  }
  // The missed day a freeze would bridge: the first unread day of the last week right after a read day, or null.
  function freezeOffer(log,now,frozen) {
    log=log&&typeof log==='object'?log:{};
    const day=n=>new Date(now.getFullYear(),now.getMonth(),now.getDate()-n);
    for(let i=1;i<=7;i++){if(logValue(log,day(i))>0||frozen.has(iso(day(i))))continue;return logValue(log,day(i+1))>0?iso(day(i)):null;}
    return null;
  }
  // The server treats overlapping week starts in different languages as the same claim.
  function challengeClaimed(claimed,key,week) {
    const prefix='challenge:'+key+':';
    return Array.isArray(claimed)&&claimed.some(ref=>typeof ref==='string'&&ref.startsWith(prefix)&&
      Math.abs(Date.parse(ref.slice(prefix.length))-Date.parse(week))<7*86400000);
  }
  // Ink: balance, this week's challenges and the streak freeze. Hidden until the server answers, so it never shows offline or in demo.
  function InkCard(props) {
    const h=root.React.createElement,R=root.React,lang=props.language,en=lang==='en',backend=root.LorefyBackend;
    const [localInk,setInk]=R.useState(null),[busy,setBusy]=R.useState(''),[note,setNote]=R.useState('');
    const ink=props.wallet||localInk;
    const now=props.now||new Date();
    const apply=state=>{
      if(!state||typeof state!=='object')return;
      setInk(state);
      try{root.localStorage.setItem(FREEZE_KEY,JSON.stringify(Array.isArray(state.freezes)?state.freezes:[]));}catch(_){}
      root.dispatchEvent(new root.CustomEvent('lorefy:streak-freezes'));
    };
    // Ink comes from written work reviews (paid by the database when the review is saved), challenges and ads.
    R.useEffect(()=>{
      if(props.wallet)return;
      let live=true,updated=false;
      const owner=backend.user?.id;
      const sync=event=>{if(live&&event.detail.owner===owner&&owner===backend.user?.id){updated=true;setInk(event.detail.ink);}};
      root.addEventListener('lorefy:ink-updated',sync);
      backend.getInk().then(state=>{if(live&&!updated&&owner===backend.user?.id)apply(state);}).catch(()=>{});
      return ()=>{live=false;root.removeEventListener('lorefy:ink-updated',sync);};
    },[]);
    if(!ink)return null;
    const n=value=>new Intl.NumberFormat(en?'en':'ar-u-nu-latn').format(value);
    const week=weekChallenges(props.readLog,now,en?0:6);
    const offer=freezeOffer(props.readLog,now,new Set(Array.isArray(ink.freezes)?ink.freezes:[]));
    const act=(key,run,failure)=>{
      if(busy)return;setBusy(key);setNote('');
      // "Already claimed" (a week start shifted by a language switch) is a success for the reader: just refresh.
      const refresh=()=>props.reload ? props.reload() : backend.getInk().then(apply);
      run().then(refresh).catch(error=>{const message=String(error&&error.message||'');return /already claimed/i.test(message)?refresh():setNote(failure(message));}).catch(()=>setNote(offline())).finally(()=>setBusy(''));
    };
    const offline=()=>text(lang,'تعذّر الاتصال، حاول بعد قليل','Could not connect. Try again shortly.');
    const labels={days3:text(lang,'اقرأ في 3 أيام','Read on 3 days'),chapters15:text(lang,'اقرأ 15 فصلًا','Read 15 chapters'),review:text(lang,'اكتب مراجعة','Write a review')};
    const dateLabel=new Intl.DateTimeFormat(en?'en':'ar-u-nu-latn',{weekday:'long'}).format(new Date((offer||'2026-01-01')+'T00:00'));
    return h('section',{className:'lf-pj-ink','aria-label':text(lang,'تحديات الأسبوع','Weekly challenges')},
      h('header',null,h('h3',null,text(lang,'تحديات الأسبوع','Weekly challenges')),
        props.wallet?h('bdi',{className:'lf-wallet-week-count'},week.items.filter(i=>challengeClaimed(ink.claimed,i.key,week.week)).length+' / '+week.items.length):h('button',{type:'button',className:'lf-pj-ink-balance','aria-haspopup':'dialog',title:text(lang,'فتح محفظة الحبر','Open Ink wallet'),onClick:()=>root.LorefyProfileShop?.open({ink:true})},root.LorefyInkMark?root.LorefyInkMark(14):glyph('Droplet',14),h('bdi',null,n(Number(ink.balance)||0)),h('span',null,text(lang,' حبر',' Ink')))),
      h('ul',null,week.items.map(item=>{
        const ref=item.key+':'+week.week,done=challengeClaimed(ink.claimed,item.key,week.week),ready=item.value==null||item.value>=item.goal;
        return h('li',{key:item.key,className:done?'is-done':undefined},
          props.wallet&&glyph({days3:'Calendar',chapters15:'BookOpen',review:'PenLine'}[item.key],18),
          h('span',{className:'lf-pj-ink-task'},h('strong',null,labels[item.key]),
            props.wallet&&!done&&item.value!=null&&h('bdi',{dir:'ltr'},n(Math.min(item.value,item.goal))+' / '+n(item.goal)),
            !done&&item.value!=null&&h('progress',{value:Math.min(item.value,item.goal),max:item.goal,'aria-label':n(Math.min(item.value,item.goal))+' / '+n(item.goal)})),
          done?h('span',{className:'lf-pj-ink-done'},glyph('Check',14),text(lang,'تم','Done'))
            :h('button',{type:'button',disabled:props.readOnly||!ready||!!busy,onClick:()=>act(item.key,()=>backend.claimInk('challenge',ref),message=>
              /review/i.test(message)?text(lang,'اكتب مراجعة هذا الأسبوع ثم استلم','Write a review this week, then claim'):offline())},
              busy===item.key?'… ':ready&&!props.readOnly&&(item.value===null?text(lang,'تحقّق ','Check '):text(lang,'استلم ','Claim ')),h('bdi',{dir:'ltr'},'+'+n(item.reward))));
      })),
      !props.wallet&&offer&&h('div',{className:'lf-pj-ink-freeze'},
        h('p',null,glyph('Snowflake',16),h('span',null,text(lang,'فاتتك القراءة يوم '+dateLabel+'. جمّده لتبقى سلسلتك.','You missed '+dateLabel+'. Freeze it to keep your streak.'))),
        h('button',{type:'button',disabled:!!busy||Number(ink.balance)<30,onClick:()=>act('freeze',()=>backend.spendInk('freeze',offer),message=>
          /enough/i.test(message)?text(lang,'تحتاج 30 حبرًا','You need 30 Ink'):offline())},text(lang,'جمّد · 30','Freeze · 30'))),
      note&&h('p',{className:'lf-pj-ink-note',role:'status'},note),
      !props.wallet&&h('small',null,text(lang,'5 حبر لأول مراجعة من 20 حرفًا على الأقل لكل عمل، حتى 3 أعمال في اليوم.','5 Ink per work for a review of at least 20 characters, up to 3 works daily.')));
  }
  // Three rings, outer to inner: the yearly goal, this week's chapters against the goal's weekly pace
  // (or last week without a goal), and reading days this week. Shared with the year summary page.
  function journeyRings(s) {
    const pct=(value,max)=>max>0?Math.max(0,Math.min(100,Math.round(value/max*100))):0;
    const pace=s.goal?s.goal/52:s.lastWeek;
    return [
      {key:'goal',pct:pct(s.yearTotal,s.goal),empty:!s.goal},
      {key:'week',pct:pace?pct(s.week,pace):(s.week?100:0)},
      {key:'days',pct:pct(s.daysWeek,7)}];
  }
  function JourneyRings(props) {
    const h=root.React.createElement;
    return h('svg',{className:'lf-pj-rings',viewBox:'0 0 120 120','aria-hidden':true,focusable:'false'},
      props.rings.map((ring,index)=>{const r=52-index*15;
        return h('g',{key:ring.key,className:'lf-pj-ring is-'+ring.key+(ring.empty?' is-empty':'')},
          h('circle',{className:'lf-pj-ring-track',cx:60,cy:60,r,pathLength:100}),
          ring.pct>0&&h('circle',{className:'lf-pj-ring-value',cx:60,cy:60,r,pathLength:100,strokeDasharray:ring.pct+' 100'}));}));
  }
  function ReadingJourney(props) {
    const h=root.React.createElement,lang=props.language,en=lang==='en',R=root.React;
    const readGoals=()=>{try{return JSON.parse(localStorage.getItem('lorefy.user.readingGoal.v1')||'{}')||{};}catch(_){return {};}};
    const [goals,setGoals]=R.useState(readGoals);
    // The year summary edits the goal; refresh when it saves or another tab does.
    const [,redraw]=R.useState(0);
    R.useEffect(()=>{const sync=()=>setGoals(readGoals()),again=()=>redraw(v=>v+1);root.addEventListener('lorefy:reading-goal',sync);root.addEventListener('storage',sync);root.addEventListener('lorefy:streak-freezes',again);
      return ()=>{root.removeEventListener('lorefy:reading-goal',sync);root.removeEventListener('storage',sync);root.removeEventListener('lorefy:streak-freezes',again);};},[]);
    const backend=root.LorefyBackend,inkOn=!!(backend&&backend.mode==='live'&&typeof backend.getInk==='function');
    const s=journeyStats(props.readLog,props.now||new Date(),en?0:6,goals),rings=journeyRings(s);
    const n=value=>new Intl.NumberFormat(en?'en':'ar-u-nu-latn').format(value);
    const dayName=d=>new Intl.DateTimeFormat(en?'en':'ar',{weekday:'long'}).format(new Date(2026,0,4+d));
    const delta=!s.lastWeek?(s.week?text(lang,'بداية جديدة','A fresh start'):text(lang,'لا قراءة بعد','Nothing yet')):s.week===s.lastWeek?text(lang,'مثل الأسبوع الماضي','Same as last week')
      :(s.week>s.lastWeek?'↑ ':'↓ ')+n(Math.round(Math.abs(s.week-s.lastWeek)/s.lastWeek*100))+'% '+text(lang,'عن الماضي','vs last week');
    const month=monthStats(props.readLog,props.now||new Date()),monthName=new Intl.DateTimeFormat(en?'en':'ar',{month:'long'}).format(new Date(month.year,month.month,1));
    const monthTitle=month.recap?text(lang,'شهرك في Lorefy · ','Your month in Lorefy · ')+monthName:text(lang,monthName+' حتى الآن',monthName+' so far');
    const monthDelta=!month.previous?text(lang,'بداية جديدة','A fresh start'):month.chapters===month.previous?text(lang,'مثل الشهر الماضي','Same as last month')
      :(month.chapters>month.previous?'↑ ':'↓ ')+n(Math.round(Math.abs(month.chapters-month.previous)/month.previous*100))+'% '+text(lang,month.recap?'عن الشهر الذي قبله':'عن الفترة نفسها من الشهر الماضي',month.recap?'vs the month before':'vs the same days last month');
    const label=d=>new Intl.DateTimeFormat(en?'en':'ar-u-nu-latn',{day:'numeric',month:'short'}).format(d);
    const row=(key,caption,value,note)=>h('span',{className:'lf-pj-row is-'+key},
      h('span',{className:'lf-pj-row-label'},caption),h('strong',null,value),note?h('small',null,note):null);
    const goalValue=s.goal?h('bdi',{dir:'ltr'},n(s.yearTotal)+' / '+n(s.goal)):text(lang,'حدد هدفك','Set a goal');
    const hero=[h(JourneyRings,{key:'rings',rings}),
      h('span',{key:'legend',className:'lf-pj-legend'},
        row('goal',text(lang,'هدف ','Goal ')+s.year,goalValue,s.goal?n(rings[0].pct)+'%':text(lang,'من ملخص السنة','in your year recap')),
        row('week',text(lang,'هذا الأسبوع','This week'),n(s.week)+text(lang,' فصل',' chapters'),delta),
        row('days',text(lang,'أيام القراءة','Reading days'),h('bdi',{dir:'ltr'},n(s.daysWeek)+' / 7'),text(lang,'آخر 7 أيام','last 7 days')))];
    return h('section',{className:'lf-profile-journey lf-pj','aria-label':text(lang,'رحلتي القرائية','My reading journey')},
      h('header',{className:'lf-pj-head'},
        h('h2',null,text(lang,'رحلتي القرائية','My reading journey')),
        s.streak>0&&h('span',{className:'lf-pj-streak',title:text(lang,'أيام متواصلة','Day streak')},glyph('Flame',14),h('bdi',null,n(s.streak)),h('span',{className:'lf-pj-sr'},text(lang,' أيام متواصلة',' day streak'))),
        props.onSummary&&h('button',{type:'button',className:'lf-journey-link',onClick:props.onSummary},
          text(lang,'ملخّص ','Recap ')+s.year,glyph(en?'ChevronRight':'ChevronLeft',16))),
      props.onSummary
        ?h('button',{type:'button',className:'lf-pj-hero','data-recap-open':'1',onClick:props.onSummary},...hero)
        :h('div',{className:'lf-pj-hero'},...hero),
      s.active>0&&h('div',{className:'lf-pj-calendar',role:'img','aria-label':text(lang,n(s.total)+' فصلًا في '+n(s.active)+' يومًا خلال آخر 16 أسبوعًا',n(s.total)+' chapters over '+n(s.active)+' days in the last 16 weeks')},
        s.cells.map((cell,index)=>h('i',{key:index,'data-level':cell.level,className:index===s.cells.length-1?'is-today':undefined,
          title:label(cell.date)+' · '+n(cell.value)+text(lang,' فصل',' chapters')}))),
      month.chapters>0&&h('section',{className:'lf-pj-month','aria-label':monthTitle},
        h('h3',null,monthTitle),
        h('div',{className:'lf-pj-month-facts'},
          h('span',null,h('strong',null,n(month.chapters)),h('small',null,text(lang,'فصلًا','chapters'))),
          h('span',null,h('strong',null,n(month.days)),h('small',null,text(lang,'يوم قراءة','reading days'))),
          h('span',null,h('strong',null,n(month.best)),h('small',null,text(lang,'أعلى يوم','Best day')),h('small',null,label(month.bestDate)))),
        h('p',null,monthDelta)),
      inkOn&&h(InkCard,{language:lang,readLog:props.readLog,now:props.now}),
      h('footer',{className:'lf-pj-foot'},
        h('span',null,s.bestDay>=0?text(lang,'يومك الأنشط: ','Most active on ')+dayName(s.bestDay):text(lang,'كل فصل تسجّله يملأ هذا التقويم','Every chapter you log fills this calendar')),
        s.active>0&&h('span',{className:'lf-pj-scale','aria-hidden':true},text(lang,'أقل','Less'),[0,1,2,3,4].map(level=>h('i',{key:level,'data-level':level})),text(lang,'أكثر','More'))));
  }
  // A short checklist for new profiles; it disappears when done or dismissed.
  function ProfileChecklist(props) {
    const h=root.React.createElement,lang=props.language,[hidden,setHidden]=root.React.useState(()=>{try{return localStorage.getItem('lorefy.user.profileChecklistDismissed.v1')==='1';}catch(_){return false;}});
    const items=props.items.filter(Boolean),done=items.filter(item=>item.done).length;
    if(hidden||!items.length||done===items.length)return null;
    const dismiss=()=>{try{localStorage.setItem('lorefy.user.profileChecklistDismissed.v1','1');}catch(_){}setHidden(true);};
    return h('section',{className:'lf-profile-checklist','aria-label':text(lang,'أكمل ملفك','Complete your profile')},
      h('header',null,h('div',null,h('h2',null,text(lang,'أكمل ملفك','Complete your profile')),
        h('span',null,text(lang,done+' من '+items.length+' مكتملة',done+' of '+items.length+' done'))),
        h('button',{type:'button',className:'lf-checklist-dismiss','aria-label':text(lang,'إخفاء','Hide'),onClick:dismiss},glyph('X',18))),
      h('progress',{value:done,max:items.length,'aria-hidden':true}),
      h('ul',null,items.filter(item=>!item.done).map(item=>h('li',{key:item.id},h('button',{type:'button',disabled:item.done,'aria-label':item.label+(item.done?text(lang,'، مكتمل',', done'):''),onClick:item.action},
        h('span',{className:'lf-checklist-mark'+(item.done?' is-done':''),'aria-hidden':true},item.done?glyph('Check',14):glyph(item.icon,16)),
        h('span',null,item.label),!item.done&&glyph(lang==='en'?'ChevronRight':'ChevronLeft',16))))));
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
    const pinned=pick(nodes,'lf-reader-pinned-actions');
    const art=banner&&R.cloneElement(banner,{},...children(banner).filter(node=>!has(node,'lf-reader-back')));
    const items=children(surface),identity=pick(items,'lf-reader-identity'),parts=children(identity),metrics=pick(parts,'lf-reader-metrics');
    const shelves=items.filter(node=>node!==identity),first=shelves.shift();
    return R.cloneElement(page,{key:'reader-public-layout'},pinned||h(Toolbar,{key:'reader-toolbar',lang:props.lang,onBack:props.onBack,visitor:true}),art,
      R.cloneElement(surface,{},R.cloneElement(identity,{},...parts.filter(node=>node!==metrics)),
        h(Statistics,{key:'reading-statistics',metrics,lang:props.lang}),first,...shelves),
      ...nodes.filter(node=>node!==banner&&node!==surface&&node!==pinned));
  }
  return {composeOwner,composePublic,ReadingLately,RecentActivity,OverviewLibrary,Toolbar,Statistics,ReadingJourney,ProfileChecklist,journeyStats,journeyRings,monthStats,weekChallenges,freezeOffer,InkCard,challengeClaimed};
});
