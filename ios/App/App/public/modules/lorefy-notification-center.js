(function(root,factory){var api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.LorefyNotificationCenter=api;})(typeof window!=='undefined'?window:globalThis,function(root){
 'use strict';
 // Activity inbox in the iOS manner: filter capsules, day sections, inset grouped rows, and a monogram with a badge for each kind.
 var labels={all:['الكل','All'],unread:['غير مقروءة','Unread'],mentions:['الإشارات','Mentions'],replies:['الردود','Replies'],likes:['الإعجابات','Likes'],follows:['المتابعات','Follows'],updates:['التحديثات','Updates']};
 var emptyCopy={all:['كل شيء هادئ الآن','You’re all caught up'],unread:['لا إشعارات غير مقروءة','No unread notifications'],mentions:['لم يشر إليك أحد بعد','No mentions yet'],replies:['لا توجد ردود بعد','No replies yet'],likes:['لا توجد إعجابات بعد','No likes yet'],follows:['لا متابعين جدد','No new followers'],updates:['تابع مؤلفًا أو فعّل تنبيه الفصول لعمل، وستظهر تحديثاته هنا','Follow an author or turn on chapter alerts for a work to see updates here']};
 var emptyHint=['ستظهر هنا الإعجابات والردود والمتابعات','Likes, replies and follows will show up here'];
 var sections={today:['اليوم','Today'],yesterday:['أمس','Yesterday'],week:['هذا الأسبوع','This Week'],earlier:['أقدم','Earlier']};
 // [title ar, title en, action ar, action en, action ar for several, action en for several]
 var messages={
  post_like:['إعجاب بمنشورك','Post liked',' أعجب بمنشورك',' liked your post',' أعجبهم منشورك',' liked your post'],
  post_dislike:['تفاعل بمنشورك','Post reaction',' لم يعجبه منشورك',' disliked your post'],
  post_reply:['رد على منشورك','Reply to your post',' رد على منشورك',' replied to your post'],
  post_reply_reply:['رد على تعليقك','Reply to your comment',' رد على تعليقك',' replied to your comment'],
  review_like:['إعجاب بمراجعتك','Review liked',' أعجب بمراجعتك',' liked your review',' أعجبتهم مراجعتك',' liked your review'],
  review_dislike:['تفاعل بمراجعتك','Review reaction',' لم تعجبه مراجعتك',' disliked your review'],
  review_comment:['تعليق على مراجعتك','Review comment',' علّق على مراجعتك',' commented on your review'],
  review_reply:['رد على تعليقك','Reply to your comment',' رد على تعليقك',' replied to your comment'],
  post_mention:['أشار إليك في منشور','Mentioned in a post',' أشار إليك في منشور',' mentioned you in a post'],
  review_mention:['أشار إليك في مراجعة','Mentioned in a review',' أشار إليك في مراجعته',' mentioned you in a review'],
  comment_mention:['أشار إليك في تعليق','Mentioned in a comment',' أشار إليك في تعليق',' mentioned you in a comment'],
  follow:['متابع جديد','New follower',' بدأ بمتابعتك',' started following you',' بدأوا بمتابعتك',' started following you']
 };
 var glyphs={mentions:'at-sign',replies:'message-circle',likes:'heart',follows:'user-plus',updates:'book-open',other:'bell'};
 function category(row){var e=row.data?.event||'';if(row.kind==='update')return 'updates';if(row.kind==='mention'||e.endsWith('_mention'))return 'mentions';if(row.kind==='follow'||e==='follow')return 'follows';if(row.kind==='comment')return 'replies';if(/reply|comment/.test(e))return 'replies';if(row.kind==='reaction'||/like|heart/.test(e))return 'likes';return 'other';}
 function actor(row,en){return String(row.data?.actorName||(en?'A Lorefy reader':'قارئ Lorefy'));}
 function copy(row,lang){var en=lang==='en',data=row.data||{},m=messages[data.event];return m?{title:m[en?1:0],body:actor(row,en)+m[en?3:2]}:{title:String(row.title||(en?'New notification':'إشعار جديد')),body:String(row.body||'')};}
 function select(rows,filter){var seen=new Set();return (rows||[]).filter(function(r){return r?.id&&!seen.has(r.id)&&seen.add(r.id);}).filter(function(r){return filter==='all'||(filter==='unread'?!r.read_at:category(r)===filter);}).slice().sort(function(a,b){return (Date.parse(b.created_at)||0)-(Date.parse(a.created_at)||0)||String(b.id).localeCompare(String(a.id));});}
 function bucket(value,now){
  var t=new Date(value),d=new Date(now);if(!Number.isFinite(t.getTime()))return 'earlier';
  var start=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),day=86400000;
  return t.getTime()>=start?'today':t.getTime()>=start-day?'yesterday':t.getTime()>=start-6*day?'week':'earlier';
 }
 // Likes and follows on the same item within one section read as one row: "Nora and 3 others liked your review".
 function entries(rows,now){
  var out=[],groups=new Map();
  rows.forEach(function(row){
   var data=row.data||{},section=bucket(row.created_at,now),m=messages[data.event];
   var key=m&&m[4]?section+'|'+data.event+'|'+(data.reviewId||data.postId||''):'';
   var entry=key&&groups.get(key);
   if(entry){entry.items.push(row);return;}
   entry={key:key?'g:'+key:row.id,section:section,items:[row]};out.push(entry);if(key)groups.set(key,entry);
  });
  out.forEach(function(entry){if(entry.items.length===1)entry.key=entry.items[0].id;});
  return out;
 }
 function sentence(entry,lang){
  var en=lang==='en',row=entry.items[0],m=messages[row.data?.event];
  if(!m)return {name:copy(row,lang).title,action:'',detail:copy(row,lang).body};
  var names=[];entry.items.forEach(function(r){var n=actor(r,en);if(names.indexOf(n)<0)names.push(n);});
  var others=names.length-1,name=!others?names[0]:others===1?names[0]+(en?' and ':' و')+names[1]
   :names[0]+(en?' and '+others+' others':' و'+others+' آخرون');
  return {name:name,action:others&&m[4]?m[en?5:4]:m[en?3:2],detail:''};
 }
 function initial(name){var text=String(name||'').trim();return text?Array.from(text)[0].toUpperCase():'•';}
 function render(p){
  var doc=root.document,page=p.page,en=p.language==='en',state=page._lfInboxCenter;
  function node(tag,cls,text){var n=doc.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
  function icon(name){var n=node('i');n.setAttribute('data-lucide',name);n.setAttribute('aria-hidden','true');return n;}
  if(!state){
   var toolbar=node('section','lf-inbox-toolbar'),tabs=node('div','lf-inbox-filters'),refresh=node('button','lf-inbox-refresh');
   tabs.setAttribute('role','tablist');refresh.type='button';refresh.appendChild(icon('refresh-cw'));toolbar.appendChild(tabs);toolbar.appendChild(refresh);
   var section=page.querySelector('.lf-cloud-notifications')||node('section','lf-cloud-notifications');
   if(section.parentElement)section.remove();section.textContent='';
   var empty=node('div','lf-inbox-filter-empty'),emptyMark=node('span','lf-inbox-empty-mark'),emptyTitle=node('strong'),emptyText=node('span'),more=node('button','lf-inbox-older');
   more.type='button';empty.setAttribute('role','status');emptyMark.appendChild(icon('bell'));empty.appendChild(emptyMark);empty.appendChild(emptyTitle);empty.appendChild(emptyText);
   var head=page.querySelector('header');head.insertAdjacentElement('afterend',toolbar);toolbar.insertAdjacentElement('afterend',section);section.insertAdjacentElement('afterend',empty);empty.insertAdjacentElement('afterend',more);
   state={filter:'all',toolbar:toolbar,refresh:refresh,tabs:tabs,section:section,empty:empty,emptyTitle:emptyTitle,emptyText:emptyText,more:more,rows:new Map(),groups:new Map(),buttons:new Map()};page._lfInboxCenter=state;
   Object.keys(labels).forEach(function(key){var button=node('button'),label=node('span'),count=node('span','lf-inbox-chip-count');button.type='button';button.setAttribute('role','tab');button.appendChild(label);if(key==='unread')button.appendChild(count);button._label=label;button._count=count;
    button.addEventListener('click',function(){state.filter=key;render(state.props);});
    button.addEventListener('keydown',function(e){var keys=Object.keys(labels),at=keys.indexOf(key),next;if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();next=e.key==='Home'?0:e.key==='End'?keys.length-1:(at+(e.key===(state.props.language==='en'?'ArrowRight':'ArrowLeft')?1:-1)+keys.length)%keys.length;state.buttons.get(keys[next]).click();state.buttons.get(keys[next]).focus();});
    tabs.appendChild(button);state.buttons.set(key,button);});
   refresh.addEventListener('click',function(){if(!state.props.loading)state.props.refresh();});more.addEventListener('click',function(){state.props.older();});
  }
  state.props=p;var local=Array.from(page.querySelectorAll('.lf-local-notification'));
  state.localSignature=local.map(function(n){return n.getAttribute('data-local-kind')+n.getAttribute('data-local-read');}).join('|');
  page.setAttribute('data-inbox-filter',state.filter);
  var localVisible=0;local.forEach(function(n){var matches=state.filter==='all'||(state.filter==='unread'?n.getAttribute('data-local-read')!=='true':n.getAttribute('data-local-kind')===state.filter);if(n.hidden===matches)n.hidden=!matches;if(matches)localVisible++;});
  var all=select(p.rows,'all'),unread=all.filter(function(r){return !r.read_at;}).length+local.filter(function(n){return n.getAttribute('data-local-read')!=='true';}).length;
  state.refresh.setAttribute('aria-label',en?'Refresh notifications':'تحديث الإشعارات');state.refresh.title=state.refresh.getAttribute('aria-label');
  state.refresh.setAttribute('aria-disabled',String(!!p.loading));state.refresh.setAttribute('aria-busy',String(!!p.loading));
  state.tabs.setAttribute('aria-label',en?'Notification categories':'أنواع الإشعارات');state.toolbar.dir=en?'ltr':'rtl';
  state.buttons.forEach(function(button,key){button._label.textContent=labels[key][en?1:0];button.setAttribute('aria-selected',String(state.filter===key));button.tabIndex=state.filter===key?0:-1;
   if(key==='unread'){button._count.textContent=unread?String(unread>99?'99+':unread):'';button._count.hidden=!unread;}});
  state.section.dir=en?'ltr':'rtl';state.section.setAttribute('aria-label',en?'Notifications':'الإشعارات');
  var list=entries(select(all,state.filter),Date.now()),keep=new Set(list.map(function(e){return e.key;})),used=new Set(list.map(function(e){return e.section;}));
  state.rows.forEach(function(record,key){if(!keep.has(key)){record.button.remove();state.rows.delete(key);}});
  state.groups.forEach(function(group,key){if(!used.has(key)){group.wrap.remove();state.groups.delete(key);}});
  var order=Object.keys(sections),slots={};
  order.filter(function(key){return used.has(key);}).forEach(function(key,index){
   var group=state.groups.get(key);
   if(!group){group={wrap:node('div','lf-inbox-day'),title:node('h2','lf-inbox-day-title'),list:node('div','lf-inbox-group')};group.wrap.appendChild(group.title);group.wrap.appendChild(group.list);state.groups.set(key,group);}
   var name=sections[key][en?1:0];if(group.title.textContent!==name)group.title.textContent=name;
   var at=state.section.children[index];if(at!==group.wrap)state.section.insertBefore(group.wrap,at||null);slots[key]=0;
  });
  list.forEach(function(entry){
   var row=entry.items[0],isUnread=entry.items.some(function(r){return !r.read_at;}),relativeTime=p.time(row.created_at);
   var signature=JSON.stringify([p.language,entry.items]),record=state.rows.get(entry.key);
   if(!record){var button=node('button','lf-cloud-notification'),avatar=node('span','lf-inbox-avatar'),content=node('span','lf-cloud-notification-copy'),line=node('span','lf-inbox-line'),detail=node('span','lf-inbox-detail'),meta=node('span','lf-inbox-meta'),time=node('time'),dot=node('span','lf-cloud-notification-dot');
    button.type='button';content.appendChild(line);content.appendChild(detail);meta.appendChild(time);meta.appendChild(dot);button.appendChild(avatar);button.appendChild(content);button.appendChild(meta);
    record={button:button,avatar:avatar,line:line,detail:detail,time:time,dot:dot};button.addEventListener('click',function(){state.props.open(record.item);});state.rows.set(entry.key,record);
   }
   // Opening a grouped row marks every receipt in it as read.
   record.item=entry.items.length>1?Object.assign({},row,{groupIds:entry.items.map(function(r){return r.id;})}):row;
   if(record.signature!==signature){
    var kind=category(row),words=sentence(entry,p.language),dislike=/dislike/.test(row.data?.event||''),glyph=dislike?'thumbs-down':glyphs[kind]||'bell';
    record.button.className='lf-cloud-notification'+(isUnread?' is-unread':'');record.button.setAttribute('data-notification-id',row.id);record.button.setAttribute('data-kind',dislike?'dislikes':kind);
    record.line.textContent='';var strong=node('strong',null,words.name);record.line.appendChild(strong);if(words.action)record.line.appendChild(node('span','lf-inbox-action',words.action));record.spoken=words.name+words.action+(words.detail?' · '+words.detail:'');
    record.detail.textContent=words.detail;record.detail.hidden=!words.detail;
    record.time.setAttribute('datetime',row.created_at||'');record.dot.hidden=!isUnread;
    record.avatar.textContent='';record.avatar.className='lf-inbox-avatar'+(entry.items.length>1?' is-stacked':'')+(messages[row.data?.event]?'':' is-symbol');
    if(messages[row.data?.event]){
     var names=[],people=[];entry.items.forEach(function(r){var n=actor(r,p.language==='en');if(names.indexOf(n)<0&&names.length<2){names.push(n);people.push(r);}});
     // The reader's photo covers the initial; if it fails to load, the initial shows again.
     people.forEach(function(r,i){var mark=node('span','lf-inbox-monogram',initial(names[i]));if(/^https:\/\//.test(r.actor_avatar||'')){var img=node('img');img.alt='';img.decoding='async';img.addEventListener('error',function(){img.remove();});img.src=r.actor_avatar;mark.appendChild(img);}record.avatar.appendChild(mark);});
     var badge=node('span','lf-inbox-badge');badge.appendChild(icon(glyph));record.avatar.appendChild(badge);
    } else record.avatar.appendChild(icon(row.data?.event==='new_chapter'?'book-open':glyph));
    record.signature=signature;
   }
   var spoken=record.spoken+' · '+relativeTime+(isUnread?(en?' · Unread':' · غير مقروء'):'');
   if(record.time.textContent!==relativeTime)record.time.textContent=relativeTime;
   if(record.button.getAttribute('aria-label')!==spoken)record.button.setAttribute('aria-label',spoken);
   var target=state.groups.get(entry.section).list,at=target.children[slots[entry.section]];if(at!==record.button)target.insertBefore(record.button,at||null);slots[entry.section]++;
  });
  // Alerts the app made this session sit under the list, so the empty note and "Older" stay last.
  var lastLocal=local[local.length-1];if(lastLocal&&lastLocal.nextElementSibling!==state.empty){lastLocal.insertAdjacentElement('afterend',state.empty);state.empty.insertAdjacentElement('afterend',state.more);}
  state.empty.hidden=!!list.length||!!localVisible||p.loading||p.status==='offline';
  var emptyTitle=emptyCopy[state.filter][en?1:0],hint=state.filter==='all'?emptyHint[en?1:0]:'';
  if(state.emptyTitle.textContent!==emptyTitle)state.emptyTitle.textContent=emptyTitle;if(state.emptyText.textContent!==hint)state.emptyText.textContent=hint;state.emptyText.hidden=!hint;
  state.more.hidden=p.hasOlder===false;state.more.disabled=!!p.loadingOlder;state.more.textContent=p.loadingOlder?(en?'Loading…':'جارٍ التحميل…'):(p.olderError?(en?'Could not load older notifications · Retry':'تعذر تحميل الإشعارات السابقة · إعادة المحاولة'):(en?'Older notifications':'الإشعارات السابقة'));
  Array.from(page.children).forEach(function(n){if(n.tagName==='P'&&/No notifications|لا إشعارات/.test(n.textContent||''))n.setAttribute('data-lf-core-empty','hidden');});
  try{root.lucide?.createIcons({root:state.toolbar});root.lucide?.createIcons({root:state.section});root.lucide?.createIcons({root:state.empty});}catch(_){}
 }
 return {category:category,copy:copy,select:select,entries:entries,bucket:bucket,sentence:sentence,render:render};
});
