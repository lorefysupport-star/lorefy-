(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.LorefyContinuity = api; api.runtime = api.mount(root); api.segments(root); api.screenSheets(root); }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  var EASE = 'cubic-bezier(.22,1,.36,1)', CURVES = {};
  // Apple's spring (WWDC18): damping ratio + response in seconds, no fixed duration. Velocity is
  // normalized (px/s divided by the px still to travel) so a released gesture keeps its speed.
  function spring(response, damping, velocity) {
    var v = Math.max(-60, Math.min(60, Math.round((velocity || 0) * 10) / 10)), key = response + ':' + damping + ':' + v;
    if (CURVES[key]) return CURVES[key];
    var w = 2 * Math.PI / response, z = Math.min(1, damping), wd = w * Math.sqrt(1 - z * z), end = 0, points = [];
    function x(t) { return z < 1 ? 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w - v) / wd * Math.sin(wd * t)) : 1 - (1 + (w - v) * t) * Math.exp(-w * t); }
    for (var t = 0; t < 3; t += .004) if (Math.abs(1 - x(t)) > .002) end = t;
    var d = end + .004, n = z < 1 ? 40 : 24;
    for (var i = 0; i < n; i++) points.push(+x(d * i / n).toFixed(3));
    points.push(1);
    var linear = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('transition-timing-function', 'linear(0, 1)');
    // iOS before 17.2 has no linear(): the same settle, on the old curve.
    return CURVES[key] = linear ? {duration:Math.round(d * 1000), easing:'linear(' + points.join(',') + ')'} : {duration:Math.round(d * 700), easing:EASE};
  }
  function flip(from, to) {
    if (!from || !to || ![from.x,from.y,from.width,from.height,to.x,to.y,to.width,to.height].every(Number.isFinite) ||
        Math.min(from.width,from.height,to.width,to.height) <= 0) return null;
    return {transform:'translate3d('+(from.x-to.x)+'px,'+(from.y-to.y)+'px,0) scale('+(from.width/to.width)+','+(from.height/to.height)+')',transformOrigin:'0 0'};
  }
  function reduced(env) {
    return env.document.documentElement.getAttribute('data-lorefy-motion') === 'reduced' ||
      !!(env.matchMedia && env.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function animator(env) {
    var active = new Map();
    function cancel(node) { var record=active.get(node); if(record)record.finish(true); }
    // calm: opacity-only keyframes kept under Reduce Motion, so a sheet still reads as arriving or leaving.
    function play(node, keys, spec, cleanup, calm) {
      cancel(node);
      var still = reduced(env);
      if (env.document.hidden || (still && !calm) || !node.isConnected || !node.animate) { if(cleanup)cleanup(); return; }
      if (typeof spec === 'number') spec = {duration:spec, easing:EASE};
      var animation, done=false;
      function finish() {
        if(done)return;done=true;active.delete(node);
        if(animation)animation.cancel();
        if(cleanup)cleanup();
      }
      try {
        // A staggered item holds its first frame while it waits, so it never shows before its turn.
        animation=node.animate(still?calm:keys,still?{duration:160,easing:'ease-out',fill:'none'}:{duration:Math.min(600,spec.duration),easing:spec.easing,delay:spec.delay||0,fill:spec.delay?'backwards':'none'});
        active.set(node,{finish:finish});animation.finished.then(finish,finish);
      } catch(error) { finish(); }
    }
    return {play:play,cancel:cancel,clear:function(){Array.from(active.values()).forEach(function(r){r.finish(true);});},size:function(){return active.size;}};
  }
  // Segmented controls: the sliding thumb's size and slot. CSS :has(>button:nth-child(n)) did this before,
  // but made every DOM change on the page restyle the whole document.
  var SEGMENTS='.lf-home-feed-tabs,.lf-community-tabs,.lf-explore-tabs,.lf-design-search-modes,.lf-explore-sorts,.lf-sort-control,.lf-library-view-switch,.lf-profile-section-tabs,.lf-profile-activity-filters,.lf-customize-tabs,.lf-work-section-nav,.lf-work-reader-tabs,.lf-review-studio-tabs';
  function segmentState(children) {
    var count=children.length,index=-1;
    for(var i=0;i<count;i++){var b=children[i];if(index<0&&b.tagName==='BUTTON'&&(b.getAttribute('aria-selected')==='true'||b.getAttribute('aria-pressed')==='true'||b.classList.contains('is-active')))index=i;}
    var six=count>5&&children[5].tagName==='BUTTON';
    return {segments:Math.min(5,Math.max(2,count)),index:Math.max(0,Math.min(4,index)),thumb:index>=0&&!six};
  }
  function paintSegment(group) {
    var s=segmentState(group.children),style=group.style;
    if(style.getPropertyValue('--ios-segments')!==String(s.segments))style.setProperty('--ios-segments',String(s.segments));
    if(style.getPropertyValue('--ios-segment-index')!==String(s.index))style.setProperty('--ios-segment-index',String(s.index));
    if(group.hasAttribute('data-ios-thumb')!==s.thumb)group.toggleAttribute('data-ios-thumb',s.thumb);
  }
  // Separate from mount(): the motion engine stays idle between taps, the thumb has to follow every render.
  function segments(env) {
    var doc=env.document;if(!doc||!doc.body||!env.MutationObserver)return;
    doc.querySelectorAll(SEGMENTS).forEach(paintSegment);
    new env.MutationObserver(function(records){
      var groups=new Set();
      records.forEach(function(r){
        var t=r.target;
        if(t.matches(SEGMENTS))groups.add(t);
        else if(r.type==='attributes'&&t.parentElement&&t.parentElement.matches(SEGMENTS))groups.add(t.parentElement);
        if(r.type==='childList')r.addedNodes.forEach(function(n){if(n.nodeType!==1)return;if(n.matches(SEGMENTS))groups.add(n);n.querySelectorAll(SEGMENTS).forEach(function(g){groups.add(g);});});
      });
      groups.forEach(paintSegment);
    }).observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-selected','aria-pressed','class']});
  }
  // Screen-only sheets ship with media="not all", so the main screens never match their rules.
  // A sheet switches on when an element matching its data-lf-when appears; observer callbacks run before paint.
  function screenSheets(env) {
    var doc=env.document;if(!doc||!doc.querySelectorAll)return;
    var links=[].slice.call(doc.querySelectorAll('link[data-lf-when]')).filter(function(l){return l.media==='not all';});
    function check(node,self,selfOnly){
      links=links.filter(function(l){
        var when=l.getAttribute('data-lf-when');
        try{if(!(self&&node.matches(when))&&(selfOnly||!(node.querySelector&&node.querySelector(when))))return true;}catch(e){}
        l.media='all';return false;
      });
    }
    if(!env.MutationObserver||!doc.body){check({matches:function(){return true;}},true);return;}
    check(doc,false);if(!links.length)return;
    var observer=new env.MutationObserver(function(records){
      for(var i=0;i<records.length&&links.length;i++){
        var r=records[i];
        if(r.type==='attributes')check(r.target,true,true); // a class change adds no descendants
        else for(var j=0;j<r.addedNodes.length;j++)if(r.addedNodes[j].nodeType===1)check(r.addedNodes[j],true);
      }
      if(!links.length)observer.disconnect();
    });
    observer.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  }
  function mount(env) {
    var doc=env.document;
    if(!doc || !env.MutationObserver || !env.requestAnimationFrame || doc.documentElement.hasAttribute('data-lf-continuity'))return;
    doc.documentElement.setAttribute('data-lf-continuity','ready');
    var motion=animator(env), pending=null, raf=0, expiry=0, observer=null, pill=null;
    var surfaceSelector='[role="dialog"],.lf-settings-sheet,.lf-community-compose-sheet > section,[role="menu"]';
    var leavingSelector=surfaceSelector+',.nc-sheet,.nc-pop';
    var fadeIn=[{opacity:0},{opacity:1}],fadeOut=[{opacity:1},{opacity:0}];
    var groupSelector='.lf-bottom-nav,.lf-profile-section-tabs,.lf-community-tabs,.lf-explore-tabs,.lf-library-tabs,[role="tablist"]';
    // Controls that change what the current screen shows (tabs, segments, sorts, filter pills).
    var swapSelector='.lf-profile-section-tabs,.lf-community-tabs,.lf-explore-tabs,.lf-library-tabs,[role="tablist"],.lf-home-feed-tabs,.lf-sort-control,[role="radiogroup"],.lf-pill';
    function visible(node) {
      if(!node || !node.isConnected)return false;
      var r=node.getBoundingClientRect();
      return r.width>0 && r.height>0 && r.bottom>0 && r.right>0 && r.top<env.innerHeight && r.left<env.innerWidth;
    }
    function selected(group) { return group && group.querySelector('[aria-selected="true"],[aria-current="page"],.is-active'); }
    function painted(node) {var bg=node&&env.getComputedStyle(node).backgroundColor;return bg && bg!=='transparent' && bg!=='rgba(0, 0, 0, 0)';}
    function pillNode(node) {var icon=node?.querySelector('.lf-nav-icon');return node && (!painted(node)&&painted(icon)?icon:node);}
    function rect(node) { var r=node.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}; }
    function image(node) {
      if(!node)return null;
      var img=node.matches('img')?node:node.querySelector('img.lf-cover-image,img');
      return img && visible(img) && img.complete && img.naturalWidth>0 ? {src:img.currentSrc||img.src,rect:rect(img),node:img} : null;
    }
    function stopWatching() {
      if(observer)observer.disconnect();observer=null;
      if(raf)env.cancelAnimationFrame(raf);raf=0;
      if(expiry)env.clearTimeout(expiry);expiry=0;pending=null;
    }
    function clear() {stopWatching();motion.clear();pill=null;}
    function fly(source,target) {
      var to=image(target),delta=to && source && source.src===to.src && flip(source.rect,to.rect);
      if(!delta)return;
      // Reuse a decoded cover URL; never clone a screen or preload another asset.
      var ghost=doc.createElement('img');ghost.src=source.src;ghost.alt='';ghost.setAttribute('aria-hidden','true');
      ghost.className='lf-continuity-cover';
      Object.assign(ghost.style,{left:to.rect.x+'px',top:to.rect.y+'px',width:to.rect.width+'px',height:to.rect.height+'px'});
      doc.body.appendChild(ghost);
      motion.play(ghost,[Object.assign({opacity:1},delta),{transform:'translate3d(0,0,0) scale(1,1)',transformOrigin:'0 0',opacity:1},{transform:'translate3d(0,0,0) scale(1,1)',transformOrigin:'0 0',opacity:0}],spring(.36,1),function(){ghost.remove();});
    }
    function movePill(state) {
      var selection=selected(state.group),current=state.icon?selection?.querySelector('.lf-nav-icon'):selection;
      if(!visible(current) || current===state.selected || !state.paint)return false;
      var destination=rect(current),delta=flip(state.rect,destination);
      if(!delta)return false;
      if(pill)motion.cancel(pill.node);
      var group=state.group,host=group.getBoundingClientRect(),ghost=doc.createElement('span');
      ghost.className='lf-continuity-pill';ghost.setAttribute('aria-hidden','true');
      group.setAttribute('data-lf-moving-pill','');current.setAttribute('data-lf-pill-target','');
      Object.assign(ghost.style,state.paint,{left:(destination.x-host.x+group.scrollLeft)+'px',top:(destination.y-host.y+group.scrollTop)+'px',width:destination.width+'px',height:destination.height+'px'});
      group.appendChild(ghost);pill={node:ghost,paint:state.paint};
      motion.play(ghost,[delta,{transform:'translate3d(0,0,0) scale(1,1)',transformOrigin:'0 0'}],spring(.3,1),function(){
        ghost.remove();current.removeAttribute('data-lf-pill-target');group.removeAttribute('data-lf-moving-pill');if(pill?.node===ghost)pill=null;
      });
      return true;
    }
    // The app's own frame, not the window: the demo preview draws the app inside a phone outline.
    function frame() {var app=doc.querySelector('.lf-app');return app?app.getBoundingClientRect():{top:0,bottom:env.innerHeight,width:env.innerWidth,height:env.innerHeight};}
    // Floating sheets keep a margin above the home indicator, so "anchored low and wide" is the test.
    function sheetLike(r) {var f=frame();return r.bottom>=f.bottom-48 && r.width>=f.width*.8;}
    function scrim(node,out) {
      if(!node || !node.isConnected || !painted(node))return;
      var r=node.getBoundingClientRect(),f=frame();if(r.width<f.width*.9 || r.height<f.height*.9)return;
      var paint=env.getComputedStyle(node).backgroundColor,keys=[{backgroundColor:'transparent','--lf-veil':'transparent'},{backgroundColor:paint,'--lf-veil':paint}];
      motion.play(node,out?keys.reverse():keys,{duration:out?220:280,easing:'ease'},null,out?fadeOut:fadeIn);
    }
    function departure(node) {
      // Remember where a sheet sits so it can leave the way it came if its owner removes it.
      var chain=[],n=node;
      while(n && n!==doc.body && n.parentElement && !n.matches('.lf-app,.nc-screen')){chain.push({node:n,parent:n.parentElement,rect:rect(n)});n=n.parentElement;}
      return {surface:node,rect:node.getBoundingClientRect(),chain:chain};
    }
    function leave(record,gone) {
      var surface=record.surface;
      if(surface.isConnected || surface.closest('[data-lf-dragging]'))return false;
      var top=record.chain.find(function(link){return !link.node.isConnected && link.parent.isConnected && link.node.parentNode!==link.parent;});
      if(!top || gone.has(top.node) || top.node.querySelector('.nc-screen'))return false;
      gone.add(top.node);
      var path=[];for(var n=surface;n!==top.node;n=n.parentNode){if(!n.parentNode)return false;path.unshift(Array.prototype.indexOf.call(n.parentNode.children,n));}
      // A pointer-transparent, inert copy of the removed sheet: the owner already closed it, nothing waits on this.
      var ghost=top.node.cloneNode(true);
      ghost.classList.add('lf-continuity-exit');ghost.setAttribute('aria-hidden','true');ghost.inert=true;ghost.removeAttribute('id');
      Array.from(ghost.querySelectorAll('[id]')).forEach(function(n){n.removeAttribute('id');});
      top.parent.appendChild(ghost);
      var now=rect(ghost),was=top.rect,copy=path.reduce(function(n,i){return n&&n.children[i];},ghost);
      if(!copy || Math.abs(now.x-was.x)>2 || Math.abs(now.y-was.y)>2 || Math.abs(now.width-was.width)>2){ghost.remove();return false;}
      var s=record.rect,done=function(){ghost.remove();};
      if(reduced(env)){motion.play(ghost,null,null,done,fadeOut);return true;}
      for(var host=ghost,step=0;host!==copy;host=host.children[path[step++]]){
        scrim(host,true);
        Array.from(host.children).forEach(function(child,i){if(i!==path[step])motion.play(child,fadeOut,{duration:220,easing:'ease'});});
      }
      if(copy.matches('[role="menu"]'))motion.play(copy,[{opacity:1,scale:'1'},{opacity:0,scale:'.96'}],spring(.22,1),done);
      else if(sheetLike(s))motion.play(copy,[{translate:'0 0'},{translate:'0 '+(frame().bottom-s.top)+'px'}],spring(.32,1),done);
      else motion.play(copy,[{opacity:1,scale:'1'},{opacity:0,scale:'.96'}],spring(.25,1),done);
      return true;
    }
    function pressedState(node) {return node.getAttribute('aria-pressed')||node.getAttribute('aria-checked')||(node.matches('input[type="checkbox"]')?String(node.checked):null);}
    // A switch's knob slides to its new side; anything else that turns on answers with a small
    // spring bounce on its symbol, like an SF Symbol. Turning off stays quiet.
    function toggled(state) {
      var t=state.toggle,node=t.node;
      // Some settings rows are rebuilt on every change: follow the control to its replacement by role and name.
      if(!node.isConnected && t.label)node=Array.from(doc.querySelectorAll('[role="switch"],[aria-pressed],[aria-checked]')).find(function(n){return n.tagName===t.node.tagName && n.getAttribute('aria-label')===t.label;})||node;
      var now=node.isConnected&&pressedState(node);
      if(t.knob && node!==t.node)t.knob=node.firstElementChild;
      if(!now || now===t.was)return;
      state.toggle=null;
      if(t.knob) {
        var at=t.knob.isConnected&&rect(t.knob),dx=at?t.rect.x-at.x:0;
        if(Math.abs(dx)>1)motion.play(t.knob,[{translate:dx+'px 0'},{translate:'0 0'}],spring(.3,1));
      } else if(now==='true') {
        motion.play(node.querySelector('svg')||node,[{scale:'.82'},{scale:'1'}],spring(.32,.7));
      }
    }
    // A tab or filter changed what the screen shows: the new content settles in like the list folders,
    // a short blur-and-rise in reading order, instead of appearing all at once.
    function reveal(state) {
      var screen=doc.querySelector('.nc-screen'),list=state.swapped.splice(0);
      var nodes=list.filter(function(n,i){
        return list.indexOf(n)===i && n.isConnected && screen && screen.contains(n) && n!==screen && !state.swap.contains(n) && !n.contains(state.swap) &&
          !n.closest(surfaceSelector) && !state.shown.some(function(o){return o.contains(n);});
      });
      // Outermost changed blocks only; a block made of several cards or sections settles item by item, not as one slab.
      nodes=nodes.filter(function(n){return !nodes.some(function(o){return o!==n && o.contains(n);});});
      nodes=[].concat.apply([],nodes.map(function(n){
        var items=Array.from(n.children).filter(function(c){return visible(c) && c.getBoundingClientRect().height>=32;});
        return items.length>1 ? items : [n];
      }));
      // Anything already running its own animation (an entrance, a folder filter) is left alone; colour transitions don't count.
      nodes=nodes.filter(function(n){
        return visible(n) && n.getBoundingClientRect().height>=32 && !(n.getAnimations && n.getAnimations().some(function(a){return !a.transitionProperty;}));
      }).sort(function(a,b){return a.getBoundingClientRect().top-b.getBoundingClientRect().top;}).slice(0,16);
      var settle=spring(.32,1);
      nodes.forEach(function(n,i){
        state.shown.push(n);
        motion.play(n,[{opacity:0,filter:'blur(6px)',translate:'0 8px'},{opacity:1,filter:'blur(0)',translate:'0 0'}],
          {duration:settle.duration,easing:settle.easing,delay:Math.min(i,7)*35},null,fadeIn);
      });
    }
    function inspect() {
      raf=0;var state=pending;if(!state)return;
      var screen=doc.querySelector('.nc-screen'),changed=screen && screen!==state.screen;
      if(changed) {
        var sign=state.back?-1:1;
        if(state.navDelta)sign=state.navDelta;
        else if(doc.documentElement.dir==='rtl')sign=-sign;
        if(state.cover) {
          var target=screen.querySelector('.lf-work-poster img');
          if(state.back)target=Array.from(screen.querySelectorAll('.lf-managed-cover-card img.lf-cover-image,button img.lf-cover-image,.lf-hr-spot-cover,.lf-hr-chart-cover,.lf-author-cover img')).find(function(n){return visible(n)&&(n.currentSrc||n.src)===state.cover.src;});
          if(state.back){
            var focused=screen.querySelector('.lf-library-card[data-center="true"] img.lf-cover-image');
            if(focused&&visible(focused)&&(focused.currentSrc||focused.src)===state.cover.src)target=focused;
          }
          fly(state.cover,target);
        }
        motion.play(screen,[{opacity:.65,translate:(sign*12)+'px 0'},{opacity:1,translate:'0 0'}],spring(.28,1));
      }
      var moved=state.group && movePill(state);
      if(moved)state.group=null;
      var searchMoved=false;
      if(state.search) {
        var search=doc.querySelector('.lf-search-box:has(input[type="search"]),input[type="search"]');
        if(visible(search)) {
          var searchRect=rect(search),searchFlip=flip(state.search,searchRect);
          searchMoved=!!searchFlip && (Math.abs(state.search.y-searchRect.y)>1 || Math.abs(state.search.x-searchRect.x)>1);
          if(searchMoved)motion.play(search,[searchFlip,{transform:'translate3d(0,0,0) scale(1,1)',transformOrigin:'0 0'}],spring(.28,1));
        }
      }
      var opened=Array.from(doc.querySelectorAll(surfaceSelector)).find(function(n){return !state.surfaces.has(n)&&visible(n)&&!n.querySelector(surfaceSelector);});
      if(opened) {
        var r=opened.getBoundingClientRect(),origin=state.anchor;
        if(opened.matches('[role="menu"]')) {
          var x=origin?Math.max(0,Math.min(r.width,origin.x+origin.width/2-r.x)):r.width/2;
          var y=origin?Math.max(0,Math.min(r.height,origin.y+origin.height/2-r.y)):0;
          motion.play(opened,[{opacity:0,scale:'.96',transformOrigin:x+'px '+y+'px'},{opacity:1,scale:'1',transformOrigin:x+'px '+y+'px'}],spring(.25,1),null,fadeIn);
        } else if(sheetLike(r)) {
          // A sheet rises from the bottom edge and its dimming fades in beneath it.
          motion.play(opened,[{translate:'0 '+(frame().bottom-r.top)+'px'},{translate:'0 0'}],spring(.36,1),null,fadeIn);
          scrim(opened.parentElement,false);
        } else {
          motion.play(opened,[{opacity:0,scale:'.96'},{opacity:1,scale:'1'}],spring(.3,1),null,fadeIn);
          scrim(opened.parentElement,false);
        }
      }
      if(state.toggle)toggled(state);
      var left=false;
      var gone=new Set();
      if(!changed)state.leaving.forEach(function(record){if(leave(record,gone))left=true;});
      if(state.swap && !changed && !opened)reveal(state);
      // Swapped content can arrive over several renders, so a tab keeps watching until the window expires.
      if(changed || opened || searchMoved || left || (moved && !state.swap))stopWatching();
    }
    function schedule() {if(!raf)raf=env.requestAnimationFrame(inspect);}
    function arm(target,control) {
      stopWatching();if(doc.hidden)return;
      var screen=doc.querySelector('.nc-screen');if(!screen)return;
      var group=control && control.closest(groupSelector);
      if(group?.matches('.lf-library-tabs,.lf-inbox-filters'))group=null;
      var chosen=pillNode(selected(group));
      var oldRect=chosen&&visible(chosen)?rect(chosen):null;
      var style=oldRect&&env.getComputedStyle(chosen),paint=style&&painted(chosen)?{background:style.backgroundColor,borderRadius:style.borderRadius,boxShadow:style.boxShadow}:null;
      if(!paint && oldRect && group.matches('.lf-bottom-nav'))paint={background:style.getPropertyValue('--ui-selected'),borderRadius:style.borderRadius,boxShadow:'none'};
      // Retarget rapid selection changes from the capsule's on-screen position.
      if(pill && group && pill.node.parentElement===group){oldRect=rect(pill.node);paint=pill.paint;}
      motion.clear();
      var back=!!(control && (control.matches('.lf-navigation-back') || /^(Back|رجوع)$/.test(control.getAttribute('aria-label')||'')));
      var coverHost=target.closest('.lf-cover-open')?.parentElement || target.closest('[data-work-title],.lf-work-poster') ||
        control?.querySelector('img.lf-cover-image,.lf-hr-spot-cover,.lf-hr-chart-cover,.lf-author-cover img') ||
        control?.closest('.lf-explore-feature-open,.lf-exp-feature-cta')?.closest('.lf-explore-feature-card')?.querySelector('.lf-explore-feature-poster img');
      var nav=control?.closest('.lf-nav-item'),active=selected(doc.querySelector('.lf-bottom-nav'));
      var knob=control?.matches('[role="switch"]')&&control.firstElementChild;
      var toggle=control&&!control.matches('[role="tab"]')&&pressedState(control)!==null?{node:control,label:control.getAttribute('aria-label'),was:pressedState(control),knob:knob,rect:knob&&rect(knob)}:null;
      pending={screen:screen,back:back,cover:back?image(screen.querySelector('.lf-work-poster')):image(coverHost),
        group:oldRect?group:null,selected:chosen,rect:oldRect,anchor:control&&rect(control),
        paint:paint,icon:chosen?.classList.contains('lf-nav-icon'),
        navDelta:nav&&active?Math.sign(nav.getBoundingClientRect().x-active.getBoundingClientRect().x):0,
        search:target.matches('input[type="search"]')?rect(target.closest('.lf-search-box')||target):null,
        toggle:toggle,
        swap:control&&!control.closest('.lf-bottom-nav')&&control.closest(swapSelector)||null,swapped:[],shown:[],
        surfaces:new Set(doc.querySelectorAll(surfaceSelector)),
        leaving:Array.from(doc.querySelectorAll(leavingSelector)).filter(function(n){return visible(n)&&!n.querySelector(leavingSelector);}).map(departure)};
      observer=new env.MutationObserver(function(records){
        if(pending && pending.swap)records.forEach(function(r){
          // A filter may only remove cards (Following keeps a subset of For you), so removals count as a change too.
          if(r.type==='childList'?[].concat(Array.from(r.addedNodes),Array.from(r.removedNodes)).some(function(n){return n.nodeType===1;}):r.attributeName==='hidden'&&!r.target.hidden)pending.swapped.push(r.target);
          // The profile Overview tab is shown by CSS from this attribute, with no node added or unhidden.
          else if(r.attributeName==='data-profile-section')Array.prototype.push.apply(pending.swapped,r.target.querySelectorAll('.lf-profile-overview-content,.lf-profile-top-works-head'));
        });
        schedule();
      });
      observer.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-selected','aria-current','class','aria-pressed','aria-checked','hidden','data-profile-section']});
      expiry=env.setTimeout(stopWatching,650);schedule();
    }
    function activate(event) {
      var target=event.target;
      if(!target?.closest || target.closest('.lf-continuity-cover,.lf-continuity-pill'))return;
      var control=target.closest('button,a,[role="tab"],[role="button"],[role="switch"],input[type="checkbox"]');
      // A tap on a sheet's dimmed backdrop is not a control, yet it closes the sheet.
      if(!control){if(doc.querySelector(leavingSelector))arm(target,null);return;}
      if(control.disabled || control.getAttribute('aria-disabled')==='true' || !(control.closest('.lf-app')||control.closest(surfaceSelector)))return;
      arm(target,control);
    }
    function focusSearch(event) {
      var target=event.target;
      if(target?.matches('input[type="search"],input[role="searchbox"]') && target.closest('.lf-app'))arm(target,target);
    }
    doc.addEventListener('click', activate, true);
    doc.addEventListener('focusin', focusSearch, true);
    doc.addEventListener('keydown',function(event){if(event.key==='Escape' && doc.querySelector(leavingSelector))arm(event.target,null);},true);
    // Bubble phase on purpose: a sheet's own drag code reads the on-screen position first, so a sheet caught
    // mid-entrance stays under the finger instead of jumping to its resting place.
    doc.addEventListener('pointerdown',function(event){var surface=event.target.closest?.(surfaceSelector);if(surface){motion.cancel(surface);motion.cancel(surface.parentElement);}});
    doc.addEventListener('visibilitychange',clear);
    env.addEventListener('pagehide',clear);
    env.addEventListener('resize',clear);
    env.addEventListener('lorefy:motion-change',clear);
    env.addEventListener('lorefy:auth-changed',clear);
    env.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change',clear);
    return {clear:clear,active:motion.size,watching:function(){return !!pending;}};
  }
  return {flip:flip,spring:spring,reduced:reduced,animator:animator,mount:mount,segments:segments,segmentState:segmentState,screenSheets:screenSheets};
});
