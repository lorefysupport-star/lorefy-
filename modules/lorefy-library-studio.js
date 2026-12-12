(function(root){
  'use strict';
  var key='lorefy.library.groups.v1:';
  function load(owner){
    try{
      var list=JSON.parse(root.localStorage.getItem(key+owner)||'[]');
      return Array.isArray(list)?list.filter(function(g){return g&&typeof g.id==='string'&&typeof g.name==='string'&&Array.isArray(g.ids);}):[];
    }catch(e){return [];}
  }
  function feedback(){
    if(root.document?.documentElement.dataset.lorefyMotion==='reduced'||root.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    try{
      var haptics=root.Capacitor?.Plugins?.Haptics;
      if(haptics)haptics.impact({style:'LIGHT'}).catch(function(){});
      else root.navigator?.vibrate?.(8);
    }catch(e){}
  }
  function move(ids,from,to){
    if(from<0||to<0||from>=ids.length||to>=ids.length||from===to)return ids;
    var next=ids.slice();next.splice(to,0,next.splice(from,1)[0]);return next;
  }
  function ordered(rows,ids){
    var rank=new Map(ids.map(function(id,i){return [id,i];}));
    return rows.slice().sort(function(a,b){return (rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity);});
  }
  function matches(row,group,progress,reading){
    if(!group)return true;
    if(!group.smart)return group.ids.includes(row.id);
    if(group.status&&row.st!==group.status||group.format&&row.format!==group.format)return false;
    if(group.author&&!String(row.m.auth||'').toLowerCase().includes(group.author.trim().toLowerCase()))return false;
    if(group.min){
      var pct=root.LorefyLibraryCinema.percentage(row.m,progress[row.id]);
      if(pct==null||pct<group.min||group.remaining&&pct>=100)return false;
    }
    return !group.remaining||row.st===reading;
  }
  function useShelves(owner,saved,props,active){
    var R=root.React,en=props.language==='en';
    function initial(){return {owner:owner,list:load(owner),id:saved?.group||''};}
    var state=R.useState(initial),data=state[0].owner===owner?state[0]:initial();
    var near=R.useMemo(function(){return {id:'near',name:en?'Almost finished':'قاربت على الإنهاء',smart:true,min:75,remaining:true};},[en]);
    var group=data.id==='near'?near:data.list.find(function(g){return g.id===data.id;});
    function update(part){
      if(active.current!==owner)return;
      if(part.list)try{root.localStorage.setItem(key+owner,JSON.stringify(part.list));}
      catch(e){state[1](Object.assign({},data,{error:en?'Could not save on this device':'تعذّر الحفظ على هذا الجهاز'}));return;}
      state[1](Object.assign({},data,{error:null},part));
    }
    function select(id){update({id:id,dialog:null});}
    function show(id){update({dialog:id?{screen:'work',id:id}:{screen:'groups'}});}
    return {list:data.list,group:group,near:near,select:select,show:show,update:update,error:data.error,dialog:data.dialog,owner:owner,
      test:function(row,g){return matches(row,g,props.progress,props.readingStatus);}};
  }
  function icon(name,size){
    var Icon=root.NenIcons?.[name];
    return Icon&&root.React.createElement(Icon,{size:size||19,'aria-hidden':true});
  }
  function Studio(p){
    var R=root.React,h=R.createElement,m=p.model,s=m.shelves,en=p.language==='en',dialog=s.dialog;
    var ref=R.useRef(null),draftState=R.useState(null),draft=draftState[0],setDraft=draftState[1],search=R.useState('');
    var row=dialog&&m.allRows.find(function(r){return r.id===dialog.id;});
    var t=function(ar,english){return en?english:ar;};
    function close(){s.update({dialog:null});}
    function button(label,action,symbol,style,extra){
      return h('button',Object.assign({type:'button',onClick:action,className:style||''},extra),symbol&&icon(symbol),label);
    }
    R.useLayoutEffect(function(){
      if(!dialog){setDraft(null);return;}
      var el=ref.current;
      el.showModal();
      return function(){el.close();};
    },[!!dialog]);
    R.useEffect(function(){
      var page=ref.current.closest('.lf-library-cinema');
      var timer,start,block,until=0;
      function stop(){clearTimeout(timer);start=null;}
      function card(e){return !e.target.closest('.lf-shelf-pin,.lf-cover-retry')&&e.target.closest('.lf-library-card[data-work-id],.lf-shelf-now[data-work-id]');}
      function reveal(node){
        if(!node||!node.isConnected)return;
        block=node;until=Date.now()+650;
        feedback();s.show(node.dataset.workId);
      }
      function down(e){
        stop();block=null;
        var node=card(e);
        if(!node||e.button!==0||!e.isPrimary)return;
        start=[e.clientX,e.clientY];
        timer=setTimeout(function(){stop();reveal(node);},470);
      }
      function move(e){if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>9)stop();}
      function context(e){var node=card(e);if(node){e.preventDefault();stop();if(!dialog)reveal(node);}}
      function click(e){if(block&&e.detail&&Date.now()<until&&block.contains(e.target)){e.preventDefault();e.stopPropagation();block=null;}}
      var previous=page.scrollTop;
      function scroll(e){
        stop();
        if(e.target!==page)return;
        var top=page.scrollTop;
        if(Math.abs(top-previous)<9)return;
        page.classList.toggle('lf-browsing-down',top>210&&top>previous);
        previous=top;
      }
      function saved(e){if(e.target.closest('.lf-status-studio .lf-studio-primary'))feedback();}
      root.document.addEventListener('click',saved,true);
      var events={pointerdown:down,pointermove:move,pointerup:stop,pointercancel:stop,scroll:scroll,contextmenu:context,click:click};
      Object.keys(events).forEach(function(k){page.addEventListener(k,events[k],true);});
      return function(){stop();root.document.removeEventListener('click',saved,true);Object.keys(events).forEach(function(k){page.removeEventListener(k,events[k],true);});};
    },[s.owner,s.list,s.group?.id,dialog]);
    function openGroup(id){p.clearFilters();s.select(id);}
    function openWork(){
      // Route through the visible cover to reuse its transition and return position.
      var page=ref.current.closest('.lf-library-cinema');
      var card=Array.from(page.querySelectorAll('.lf-library-card')).find(function(c){return c.dataset.workId===row.id;});
      var button=card?.querySelector('.lf-cover-open');
      close();
      if(!button||card.dataset.center==='false'){p.open(row.m);return;}
      root.requestAnimationFrame(function(){if(button.isConnected)button.click();});
    }
    function edit(g,smart){
      search[1]('');
      setDraft(g||{name:'',smart:!!smart,ids:row?[row.id]:[],status:'',format:'',min:0,author:''});
    }
    function patch(part){setDraft(Object.assign({},draft,part));}
    function save(){
      var group=Object.assign({},draft,{name:draft.name.trim(),confirm:false,id:draft.id||'g'+Date.now()});
      if(!group.name)return;
      var list=draft.id?s.list.map(function(g){return g.id===draft.id?group:g;}):s.list.concat(group);
      s.update({list:list,dialog:null,id:row?s.group?.id||'':group.id});
      if(!row){p.clearFilters();}
    }
    function member(ids,id){return ids.includes(id)?ids.filter(function(x){return x!==id;}):ids.concat(id);}
    function entry(r){
      var i=draft.ids.indexOf(r.id);
      function reorder(to){patch({ids:move(draft.ids,i,to)});}
      function release(e){
        var target=root.document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-member]');
        if(target)reorder(Number(target.dataset.member));
        e.currentTarget.closest('.lf-member').classList.remove('is-dragging');
      }
      return h('div',{key:r.id,className:'lf-member','data-member':i>=0?i:undefined},
        button(r.m.title,function(){patch({ids:member(draft.ids,r.id)});},i>=0?'Check':'Plus','',{'aria-pressed':i>=0}),
        i>=0&&draft.ids.length>1&&button(null,function(e){if(!e.detail)reorder(i===0?1:i-1);},'GripVertical','lf-reorder',{
          'aria-label':t('ترتيب ','Reorder ')+r.m.title,title:t('اسحب أو استخدم الأسهم','Drag or use arrow keys'),
          onKeyDown:function(e){if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();reorder(i+(e.key==='ArrowUp'?-1:1));}},
          onPointerDown:function(e){e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.closest('.lf-member').classList.add('is-dragging');},
          onPointerUp:release,onPointerCancel:function(e){e.currentTarget.closest('.lf-member').classList.remove('is-dragging');}
        }));
    }
    function choice(label,value,options,change){
      return h('label',null,label,h('select',{value:value,onChange:function(e){change(e.target.value);}},
        options.map(function(o){return h('option',{key:o[0],value:o[0]},o[1]);})));
    }
    function field(label,key,placeholder){
      return h('label',null,label,h('input',{type:'text',maxLength:48,placeholder:placeholder,value:draft[key]||'',onChange:function(e){patch({[key]:e.target.value});}}));
    }
    function groupRow(g){
      var count=m.allRows.filter(function(r){return s.test(r,g);}).length;
      return h('div',{key:g.id,className:'lf-group-row'},
        button([h('span',{key:'title'},g.name),h('small',{key:'count'},count)],function(){openGroup(g.id);},g.smart?'Sparkles':'Folder','',{'aria-pressed':s.group?.id===g.id}),
        g!==s.near&&button(null,function(){edit(g);},'Pencil','lf-group-pencil',{'aria-label':t('تعديل ','Edit ')+g.name}));
    }
    var content,title=t('رفوفي','My shelves');
    if(draft){
      title=draft.smart?t('رف ذكي','Smart shelf'):t('رف مخصص','Custom shelf');
      var duplicate=s.list.some(function(g){return g.id!==draft.id&&g.name.toLowerCase()===draft.name.trim().toLowerCase();});
      var filtered=m.allRows.filter(function(r){return draft.smart?s.test(r,draft):(r.m.title+' '+(r.m.auth||'')).toLowerCase().includes(search[0].toLowerCase());});
      var valid=draft.name.trim()&&!duplicate&&(!draft.smart||draft.min||draft.format||draft.status||draft.author?.trim());
      content=h(R.Fragment,null,field(t('اسم الرف','Shelf name'),'name',t('مثلًا، قراءات الصيف','Summer reading')),
        duplicate&&h('small',{role:'alert'},t('الاسم مستخدم','Name already used')),
        draft.smart?h(R.Fragment,null,
          choice(t('حالة القراءة','Reading status'),draft.status,[['',t('الكل','All')]].concat(p.statuses),function(v){patch({status:v});}),
          choice(t('النوع','Format'),draft.format,[['',t('كل الأنواع','All formats')]].concat(m.formats.map(function(f){return [f.value,f.label];})),function(v){patch({format:v});}),
          field(t('المؤلف','Author'),'author',t('أي مؤلف','Any author')),
          choice(t('أقل نسبة تقدّم','Minimum progress'),draft.min,[[0,t('أي نسبة','Any')],[25,'25%'],[50,'50%'],[75,'75%'],[90,'90%']],function(v){patch({min:Number(v)});}),
          h('p',null,t('يتحدّث تلقائيًا عند تطابق كل الشروط','Updates when all rules match')+' · '+filtered.length),
          h('small',null,filtered.slice(0,3).map(function(r){return r.m.title;}).join(' · '))):
          h(R.Fragment,null,h('input',{type:'search',placeholder:t('ابحث لإضافة أعمال','Search to add works'),'aria-label':t('ابحث لإضافة أعمال','Search to add works'),value:search[0],onChange:function(e){search[1](e.target.value);}}),
            draft.ids.length>1&&h('small',null,t('اسحب المقبض لترتيب الأعمال المحددة','Drag the handles to sort selected works')),
            h('div',{className:'lf-group-books'},ordered(filtered,draft.ids).map(entry))),
        draft.id&&button(draft.confirm?t('تأكيد حذف الرف فقط','Confirm deleting shelf only'):t('حذف الرف','Delete shelf'),function(){
          if(!draft.confirm)return patch({confirm:true});
          s.update({list:s.list.filter(function(g){return g.id!==draft.id;}),id:s.group?.id===draft.id?'':s.group?.id,dialog:null});
        },'Trash2','is-danger'),
        button(t('حفظ الرف','Save shelf'),save,'Check','is-primary',{disabled:!valid}));
    }else if(row){
      title=t('خيارات العمل','Work actions');
      var cover=p.cover(row.m);
      content=h(R.Fragment,null,h('div',{className:'lf-action-preview'},cover&&h('img',{alt:'',src:cover,onError:function(e){e.target.hidden=true;}}),h('strong',{dir:'auto'},row.m.title),h('small',{dir:'auto'},row.m.auth)),
        button(t('فتح العمل','Open work'),openWork,'BookOpen'),
        button(t('تعديل حالة القراءة','Edit reading status'),function(){close();p.edit(row.m);},'Pencil'),
        button(m.pins.has(row.id)?t('إلغاء التثبيت','Unpin'):t('تثبيت','Pin'),function(){m.onPin(row.id);close();},'Pin'),
        h('h3',null,t('الرفوف المخصصة','Custom shelves')),
        s.list.filter(function(g){return !g.smart;}).map(function(g){
          var on=g.ids.includes(row.id);
          return button(g.name,function(){s.update({list:s.list.map(function(a){return a===g?Object.assign({},a,{ids:member(a.ids,row.id)}):a;})});},on?'Check':'Plus','',{key:g.id,'aria-pressed':on});
        }),button(t('إضافة إلى رف جديد','Add to new shelf'),function(){edit(null,false);},'Plus'));
    }else if(dialog){
      content=h(R.Fragment,null,button(t('كل المكتبة','Entire library'),function(){openGroup('');},'Library','',{'aria-pressed':!s.group}),
        groupRow(s.near),s.list.map(groupRow),h('div',{className:'lf-group-create'},
          button(t('رف مخصص','Custom shelf'),function(){edit(null,false);},'Plus'),
          button(t('رف ذكي','Smart shelf'),function(){edit(null,true);},'Sparkles')),
        h('p',null,t('تُحفظ رفوفك الخاصة على هذا الجهاز. اضغط مطوّلًا على غلاف لإضافته إلى رف.','Shelves are stored on this device. Hold a cover to add it to a shelf.')));
    }
    return h('dialog',{ref:ref,className:'lf-shelf-sheet',dir:en?'ltr':'rtl','aria-label':title,onCancel:close,
      onClick:function(e){if(e.target===ref.current)close();}},
      h('section',null,h('header',null,draft&&button(null,function(){setDraft(null);},en?'ChevronLeft':'ChevronRight','',{'aria-label':t('رجوع','Back')}),
        h('h2',null,title),button(null,close,'X','',{'aria-label':t('إغلاق','Close')})),
        s.error&&h('p',{role:'alert'},s.error),content));
  }
  root.LorefyShelves={ordered:ordered,move:move,feedback:feedback,useShelves:useShelves,Studio:Studio,matches:matches,load:load};
})(typeof window==='undefined'?module.exports:window);
