(function(root){
  'use strict';
  function summarize(rows,total){
    var byNumber=new Map();
    rows.forEach(function(row){
      var n=Number(row.chapter),rating=Number(row.rating);
      if(!Number.isInteger(n)||n<1||n>total||!(rating>0&&rating<=5))return;
      var bucket=byNumber.get(n)||{n:n,sum:0,count:0};
      bucket.sum+=rating;bucket.count++;byNumber.set(n,bucket);
    });
    return Array.from(byNumber.values()).map(function(bucket){
      return {number:bucket.n,count:bucket.count,score:bucket.sum/bucket.count};
    }).sort(function(a,b){return b.score-a.score||b.count-a.count||a.number-b.number;});
  }
  function windowFor(total,selected){
    var first=Math.floor((Math.min(total,Math.max(1,selected))-1)/50)*50+1;
    return [first,Math.min(total,first+49)];
  }
  // Group the available chapters, keeping gaps in a verified catalogue out of the counts.
  function chapterIndex(total,read,numbers){
    var groups=new Map();
    function include(n){
      if(!Number.isInteger(n)||n<1||n>total)return;
      var start=windowFor(total,n)[0],part=Math.floor((n-1)/10);
      var group=groups.get(start);
      if(!group){group={start:n,end:n,count:0,done:0,rows:[]};groups.set(start,group);}
      var row=group.rows[group.rows.length-1];
      if(!row||row.part!==part){row={part:part,start:n,end:n,count:0,done:0};group.rows.push(row);}
      group.end=row.end=n;
      group.count++;row.count++;
      if(n<=read){group.done++;row.done++;}
    }
    if(Array.isArray(numbers))Array.from(new Set(numbers)).sort(function(a,b){return a-b;}).forEach(include);
    else for(var n=1;n<=total;n++)include(n);
    return Array.from(groups.values());
  }
  function center(content){
    var ranges=content.querySelector('.lf-chapter-ranges'),chip=ranges?.querySelector('[aria-pressed=true]');
    if(!chip||!ranges.clientWidth)return;
    var a=ranges.getBoundingClientRect(),b=chip.getBoundingClientRect();
    ranges.scrollLeft+=b.left+b.width/2-a.left-a.width/2;
  }
  var states=new WeakMap();
  function attach(section,info,reviews,read,selected,open){
    if(!info.total)return;
    var doc=section.ownerDocument,en=doc.documentElement.lang==='en';
    function t(ar,eng){return en?eng:ar;}
    function node(tag,cls,label){
      var e=doc.createElement(tag);e.className=cls;
      if(label!=null)e.textContent=label;
      return e;
    }
    function action(label,fn,cls){
      var b=node('button',cls||'',label);b.type='button';b.addEventListener('click',fn);return b;
    }
    var state=states.get(section)||{hide:false,source:'personal',mode:'list'};
    states.set(section,state);
    var mine=summarize(Object.keys(reviews).map(function(k){return {chapter:k,rating:reviews[k]?.rating};}),info.total);
    var tools=node('div','lf-guide-tools'),modes=node('div','lf-guide-modes'),panel=node('div','lf-guide-panel');
    modes.setAttribute('role','group');modes.setAttribute('aria-label',t('عرض الفصول','Chapter view'));
    var hidden=action('',function(){state.hide=!state.hide;mask();},'lf-guide-mask');
    function mask(){
      section.classList.toggle('lf-safe-chapters',state.hide);
      hidden.setAttribute('aria-pressed',String(state.hide));
      hidden.textContent=state.hide?t('إظهار التفاصيل','Show details'):t('إخفاء الحرق','Hide spoilers');
      hidden.title=t('عناوين وأغلفة الفصول غير المقروءة','Titles and artwork of unread chapters');
    }
    function go(n){state.mode='list';open(n);}
    var items=[['list',t('القائمة','List')],['index',t('الفهرس','Index')],['scores',t('التقييمات','Ratings')]];
    if(info.total<=10)items.splice(1,1);
    items.forEach(function(o){
      var b=action(o[1],function(){
        state.mode=o[0];paint();
        if(page&&section.getBoundingClientRect().top-page.getBoundingClientRect().top>200){
          section.scrollIntoView({block:'start',behavior:'instant'});
        }
      });b.dataset.mode=o[0];modes.append(b);
    });
    tools.append(modes,hidden);mask();
    section.querySelector('.lf-chapter-controls').before(tools,panel);
    var page=section.closest('.lf-detail-page');
    var toolbar=page?.querySelector('.lf-chapter-quick-actions');
    function updateResume(){
      if(!toolbar)return;
      var resume=toolbar.querySelector('.lf-resume');
      if(!read){resume?.remove();return;}
      if(!resume){
        resume=action('',function(){
          page.querySelector('#lf-work-tab-chapters')?.click();
          root.requestAnimationFrame(function(){
            var current=page.querySelector('.lf-chapter-section');
            var next=current?.querySelector('[data-reading-action=continue]');
            if(next&&!next.hidden)next.click();
            else current?.scrollIntoView({block:'start'});
          });
        },'lf-resume');
        toolbar.prepend(resume);
      }
      var percent=Math.floor(read/info.total*100);
      var dial=node('span','lf-dial',percent+'%');
      dial.style.setProperty('--read',percent+'%');
      var caption=node('span','lf-resume-label',read<info.total?t('الفصل ','Ch. ')+(read+1):t('كل الفصول','All chapters'));
      caption.append(node('small','',read<info.total?(en?(info.total-read)+' left':'متبقّي '+(info.total-read)):t('قرأت كل المتاح','Up to date')));
      resume.replaceChildren(dial,caption);
    }
    updateResume();

    // One stop per ten chapters. Scrubbing previews the target without fetching it.
    var rangeCount=Math.ceil(info.total/10);
    var scrub=node('div','lf-skim'),track=node('input',''),preview=node('output','');
    function position(){
      var start=Number(track.value)*10+1,end=Math.min(start+9,info.total);
      preview.textContent=start+' – '+end;
      track.setAttribute('aria-valuetext',preview.textContent);
      track.style.setProperty('--spot',100*track.value/(rangeCount-1)+'%');
    }
    if(rangeCount>4){
      track.type='range';track.min=0;track.max=rangeCount-1;track.step=1;
      track.value=Math.floor((selected-1)/10);
      track.setAttribute('aria-label',t('تصفّح نطاقات الفصول','Browse chapter ranges'));
      preview.dir='ltr';position();
      track.addEventListener('input',position);
      track.addEventListener('change',function(){
        section.querySelectorAll('.lf-chapter-range-chip')[Number(track.value)]?.click();
        section.querySelector('.lf-skim input')?.focus({preventScroll:true});
      });
      var first=node('span','','1'),last=node('span','',info.total);
      scrub.append(first,track,last,preview);
      var controls=section.querySelector('.lf-chapter-controls');
      controls.prepend(scrub);
      function step(delta){
        var index=Number(track.value)+delta;
        section.querySelectorAll('.lf-chapter-range-chip')[index]?.click();
      }
      var list=section.querySelector('.lf-chapter-list');
      if(list){
        var start;
        list.addEventListener('touchstart',function(e){
          var target=e.target.closest('.lf-chapter-row');
          start=e.touches.length===1&&target?e.touches[0]:null;
        },{passive:true});
        list.addEventListener('touchend',function(e){
          if(!start||e.touches.length||!e.changedTouches.length)return;
          var dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
          start=null;
          if(Math.abs(dx)>75&&Math.abs(dx)>Math.abs(dy)*2)step((en?-1:1)*Math.sign(dx));
        },{passive:true});
      }
    }
    var backend=root.LorefyBackend,live=backend?.mode==='live'&&backend.user?.id&&backend.client;
    function loadScores(){
      if(!live||state.busy||state.scores)return;
      state.busy=true;state.error=false;
      var owner=backend.user.id;
      Promise.resolve().then(function(){
        return backend.client.from('chapter_reviews').select('chapter,rating',{count:'exact'}).eq('work_id',info.id)
          .gt('rating',0).order('updated_at',{ascending:false}).order('id',{ascending:false}).limit(1000);
      }).then(function(result){
        if(result.error)throw result.error;
        if(backend.user?.id!==owner)return;
        var rows=result.data||[];
        state.limited=result.count>rows.length?rows.length:0;
        state.scores=summarize(rows,info.total);
      }).catch(function(){state.error=true;}).finally(function(){
        state.busy=false;
        if(section.isConnected&&backend.user?.id===owner)state.repaint();
      });
    }
    function directory(){
      var groups=chapterIndex(info.total,read,info.numbers);
      if(!groups.length){
        panel.append(node('p','lf-guide-note',t('لا تتوفر فصول بعد.','No chapters available yet.')));
        return;
      }
      function range(x){return x.start===x.end?String(x.start):x.start+' – '+x.end;}
      function browse(n){
        state.mode='list';open(n,true);
      }
      var start=groups[0].start,last=groups[groups.length-1].end;
      var nav=node('div','lf-index-nav');
      nav.append(action(t('أول فصل','First chapter'),function(){browse(start);}));

      if(last!==start)nav.append(action(t('آخر فصل','Latest'),function(){browse(last);}));
      panel.append(nav);
      var current=groups.find(function(g){return g.done<g.count;})||groups[0];
      var list=node('div','lf-index-list');
      var nextRow=current.rows.find(function(row){return row.done<row.count;});
      if(nextRow&&current!==groups[0])groups=[current].concat(groups.filter(function(g){return g!==current;}));
      function populate(item,group){
        if(item.children.length>1)return;
        group.rows.forEach(function(row){
          var next=row===nextRow;
          var b=action('',function(){browse(row.start);},'lf-index-row');
          var label=node('b','',range(row));label.dir='ltr';
          var status=row.done===row.count?t('مكتمل','Done'):row.done?row.done+t(' من ',' of ')+row.count:t('لم تبدأ','Unread');
          if(next){status=en?(row.count-row.done)+' left':'باقي '+(row.count-row.done);b.setAttribute('aria-current','step');}
          var meter=node('i','');meter.style.setProperty('--done',row.done/row.count*100+'%');
          b.append(label,meter,node('span','',status),node('em','',en?'›':'‹'));
          item.append(b);
        });
      }
      groups.forEach(function(group){
        var item=node('details','lf-index-block'),head=node('summary','');
        var label=node('b','',range(group));label.dir='ltr';
        var count=node('span','',group.done+' / '+group.count);count.dir='ltr';
        head.append(label,count);
        if(group===current&&read<last){
          head.classList.add('is-current');
          head.prepend(node('small','',read?t('مكانك','Current'):t('ابدأ هنا','Start here')));
        }
        item.append(head);
        if(group===current){item.open=true;populate(item,group);}
        item.addEventListener('toggle',function(){if(item.open)populate(item,group);});
        list.append(item);
      });
      panel.append(list);

    }
    function scores(){
      var options=node('div','lf-guide-sources');
      [['personal',t('تقييمي','Mine')],['public',t('القرّاء','Readers')]].forEach(function(o){
        var b=action(o[1],function(){state.source=o[0];paint();optionsFocus(o[0]);});
        b.dataset.source=o[0];b.setAttribute('aria-pressed',String(state.source===o[0]));options.append(b);
      });
      panel.append(options);
      var personal=state.source==='personal';
      if(!personal&&!live){panel.append(node('p','lf-guide-note',t('سجّل الدخول لعرض تقييمات القرّاء.','Sign in to see reader ratings.')));return;}
      if(!personal&&!state.scores){
        if(state.error)panel.append(action(t('إعادة تحميل التقييمات','Retry ratings'),function(){loadScores();paint();}));
        else{panel.append(node('p','lf-guide-note',t('تحميل التقييمات…','Loading ratings…')));loadScores();}
        return;
      }
      var data=personal?mine:state.scores;
      if(!data.length){
        panel.append(node('p','lf-guide-note',personal?t('قيّم فصلًا لتراه هنا.','Rate a chapter to see it here.'):t('لم يقيّم القرّاء أي فصل بعد.','No reader ratings yet.')));
        if(personal)panel.append(action(t('تقييم الفصل ','Rate chapter ')+selected,function(){go(selected);},'lf-guide-start'));
        return;
      }
      var mean=data.reduce(function(a,r){return a+r.score*r.count;},0)/data.reduce(function(a,r){return a+r.count;},0);
      var summary=node('div','lf-guide-rank-head');
      summary.append(node('strong','',t('الفصول المقيّمة','Rated chapters')+' · '+data.length),node('span','',t('المتوسط ','Average ')+'⁦'+mean.toFixed(2)+' / 5⁩'));
      panel.append(summary);
      if(data.length>1){
        var chart=node('div','lf-trend');
        chart.setAttribute('role','group');chart.setAttribute('aria-label',t('التقييم حسب ترتيب الفصول','Ratings in chapter order'));
        var chronological=data.slice().sort(function(a,b){return a.number-b.number;});
        chronological.forEach(function(r){
          var column=action('',function(){go(r.number);},'lf-trend-point');
          column.setAttribute('aria-label',t('الفصل ','Chapter ')+r.number+' · '+r.score.toFixed(2)+'/5');
          column.append(node('b','',Number(r.score.toFixed(2))),node('i',''),node('small','',r.number));
          column.style.setProperty('--score',r.score*20+'%');
          chart.append(column);
        });
        panel.append(node('h4','lf-trend-title',t('تغيّر التقييم عبر الفصول','Ratings by chapter')),chart);
        panel.append(node('h4','lf-trend-title',t('الترتيب','Ranking')));
      }
      if(!personal&&state.limited)panel.append(node('p','lf-guide-note',t('بحسب أحدث ','Based on the latest ')+state.limited+t(' تقييم',' ratings')));
      data.slice(0,state.limit||10).forEach(function(r,i){
        var b=action('',function(){go(r.number);},'lf-guide-rank');
        var label=node('span','',t('الفصل ','Chapter ')+r.number);
        if(!personal)label.append(node('small','',r.count+t(' صوت',' votes')));
        var meter=node('i','');meter.style.setProperty('--score',r.score*20+'%');
        var score=node('b','',r.score.toFixed(2));score.dir='ltr';
        b.append(node('small','',i+1),label,meter,score);panel.append(b);
      });
      if(data.length>(state.limit||10))panel.append(action(t('عرض المزيد','Show more'),function(){state.limit=(state.limit||10)+20;paint();}));
    }
    function optionsFocus(source){panel.querySelector('[data-source="'+source+'"]')?.focus({preventScroll:true});}
    function paint(){
      section.dataset.guide=state.mode;
      Array.from(modes.children).forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode));});
      panel.replaceChildren();panel.hidden=state.mode==='list';
      if(state.mode==='list')center(section);
      if(state.mode==='index')directory();
      if(state.mode==='scores')scores();
    }
    state.rate=function(chapter,score){
      mine=mine.filter(function(r){return r.number!==chapter;});
      if(score>0)mine.push({number:chapter,score:score,count:1});
      mine.sort(function(a,b){return b.score-a.score||a.number-b.number;});
      reviews[chapter]=Object.assign({},reviews[chapter],{rating:score});
      state.scores=null;paint();
    };
    state.repaint=paint;state.sync=function(count){if(count!==read){read=count;updateResume();if(state.mode==='index')paint();}};
    paint();
  }
  root.LorefyWorkGuide={chapterIndex:chapterIndex,center:center,summarize:summarize,windowFor:windowFor,attach:attach,
    sync:function(section,count){states.get(section)?.sync(count);},
    rated:function(section,n,rating){states.get(section)?.rate(n,rating);},
    reset:function(section){var s=states.get(section);if(s){s.mode='list';s.scores=null;}}};
})(typeof window==='undefined'?module.exports:window);
