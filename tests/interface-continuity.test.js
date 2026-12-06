const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const file = '../modules/lorefy-interface-continuity.js';

test('FLIP geometry uses transforms, rejects zero and invalid bounds', () => {
  const { flip } = require(file);
  assert.equal(flip({x:0,y:0,width:0,height:20},{x:20,y:40,width:80,height:120}), null);
  assert.equal(flip({x:NaN,y:0,width:40,height:60},{x:20,y:40,width:80,height:120}), null);
  assert.deepEqual(flip({x:10,y:20,width:40,height:60},{x:30,y:50,width:80,height:120}),
    {transform:'translate3d(-20px,-30px,0) scale(0.5,0.5)', transformOrigin:'0 0'});
});

function harness(reduced = false) {
  const pending = [], frames = [], cancelled = [];
  const env = { matchMedia:()=>({matches:reduced}), document:{hidden:false,documentElement:{getAttribute:()=>null}} };
  const node = {isConnected:true, animate(keys,options){
    const p = {}; p.finished = new Promise((resolve,reject)=>Object.assign(p,{resolve,reject}));
    p.cancel=()=>{cancelled.push(p);p.reject(new Error('cancelled'));};
    pending.push(p);frames.push({keys,options});return p;
  }};
  return {env,node,pending,frames,cancelled};
}

test('animation owns one finite effect per element and cancels interrupted work', async () => {
  const api = require(file), h=harness(), motion=api.animator(h.env);
  let cleaned=0;
  motion.play(h.node,[{opacity:0},{opacity:1}],180,()=>cleaned++);
  motion.play(h.node,[{opacity:.5},{opacity:1}],180,()=>cleaned++);
  assert.equal(h.cancelled.length,1);assert.equal(cleaned,1);
  h.pending[1].resolve();await Promise.resolve();
  assert.equal(cleaned,2);assert.equal(motion.size(),0);
  assert.equal(h.frames[0].options.fill,'none');
  assert.ok(h.frames.every(x=>x.options.duration<=600));
});

test('reduced motion, hidden pages and unavailable WAAPI finish without delaying actions', () => {
  const api=require(file),h=harness(true),motion=api.animator(h.env);let cleaned=0;
  motion.play(h.node,[],240,()=>cleaned++);
  assert.equal(h.frames.length,0);assert.equal(cleaned,1);
  const normal=harness(),m=api.animator(normal.env);normal.env.document.hidden=true;
  m.play(normal.node,[],200);assert.equal(normal.frames.length,0);
  normal.env.document.hidden=false;normal.node.animate=undefined;
  m.play(normal.node,[],200);assert.equal(m.size(),0);
});

test('cancellation releases every layer even if an old finished promise resolves later', async () => {
  const api=require(file),h=harness(),motion=api.animator(h.env);let cleaned=0;
  motion.play(h.node,[],240,()=>cleaned++);motion.clear();
  h.pending[0].resolve();await Promise.resolve();
  assert.equal(cleaned,1);assert.equal(motion.size(),0);
});

test('continuity is activation-scoped, never an idle observer or recurring list animation', () => {
  const src=fs.readFileSync(path.join(__dirname,file),'utf8');
  assert.match(src,/addEventListener\('click', activate, true\)/);
  assert.match(src,/addEventListener\('focusin', focusSearch, true\)/);
  assert.match(src,/observer\.disconnect\(\)/);
  assert.match(src,/650/);
  assert.doesNotMatch(src,/setInterval|preventDefault|stopPropagation|startViewTransition|fetch\(/);
  assert.match(src,/visibilitychange/);
  assert.match(src,/lorefy:motion-change/);
});

test('real activation window is finite, ignores disabled controls and tears down on auth changes', () => {
  const api=require(file),listeners={},attrs=new Map(),timers=new Map();let observed=0,disconnected=0;
  const offscreen={isConnected:true,querySelector:()=>null,classList:{contains:()=>false},
    getBoundingClientRect:()=>({x:-55,y:0,width:44,height:44,left:-55,right:-11,top:0,bottom:44})};
  const group={querySelector:()=>offscreen,matches:()=>false};
  const screen={},app={},control={disabled:false,closest:s=>s==='.lf-app'?app:s.startsWith('.lf-bottom-nav,')?group:null,matches:()=>false,
    querySelector:()=>null,getAttribute:()=>null,getBoundingClientRect:()=>({x:0,y:0,width:44,height:44})};
  const target={closest:s=>s.startsWith('button,')?control:null,matches:()=>false};
  const doc={hidden:false,body:app,documentElement:{hasAttribute:k=>attrs.has(k),setAttribute:(k,v)=>attrs.set(k,v),getAttribute:k=>attrs.get(k)},
    querySelector:s=>s==='.nc-screen'?screen:s==='.lf-app'?app:null,querySelectorAll:()=>[],addEventListener:(k,fn)=>listeners[k]=fn};
  const env={document:doc,innerWidth:390,innerHeight:844,getComputedStyle:()=>({backgroundColor:'rgb(20, 20, 20)'}),
    matchMedia:()=>({matches:false}),requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{},
    addEventListener:(k,fn)=>listeners[k]=fn,setTimeout:(fn,delay)=>{timers.set(1,{fn,delay});return 1;},clearTimeout:id=>timers.delete(id),
    MutationObserver:class{observe(){observed++;}disconnect(){disconnected++;}}};
  const runtime=api.mount(env);
  assert.equal(observed,0,'idle pages must not be observed');
  control.disabled=true;listeners.click({target});assert.equal(observed,0);
  control.disabled=false;listeners.click({target});assert.equal(observed,1);assert.equal(runtime.watching(),true);
  assert.equal(timers.get(1).delay,650);timers.get(1).fn();assert.equal(runtime.watching(),false);
  listeners.click({target});listeners['lorefy:auth-changed']();
  assert.equal(runtime.watching(),false);assert.equal(timers.size,0);assert.equal(disconnected,2);
});

test('return covers exclude backdrop art; crossflights require a decoded matching image', () => {
  const src=fs.readFileSync(path.join(__dirname,file),'utf8');
  assert.match(src,/\.lf-managed-cover-card img\.lf-cover-image,button img\.lf-cover-image/);
  assert.match(src,/img\.complete && img\.naturalWidth>0/);
  assert.match(src,/source\.src===to\.src/);
  assert.doesNotMatch(src,/innerHTML|localStorage|sessionStorage/);
  // Owner request 2026-12-04: a closed sheet leaves the way it came. The only copy is that leaving sheet:
  // made after its owner removed it, inert, hidden from assistive technology and stripped of ids.
  assert.equal(src.match(/cloneNode/g).length,1);
  assert.match(src,/ghost\.inert=true/);
  assert.match(src,/querySelectorAll\('\[id\]'\)/);
  assert.match(src,/surface\.isConnected \|\| surface\.closest\('\[data-lf-dragging\]'\)/);
});

test('springs follow Apple damping and response, carry release velocity and settle finitely', () => {
  const {spring}=require(file);
  const calm=spring(.35,1),bouncy=spring(.35,.8),thrown=spring(.3,1,6);
  for(const c of [calm,bouncy,thrown]){assert.ok(c.duration>100&&c.duration<=600,String(c.duration));assert.equal(typeof c.easing,'string');}
  assert.equal(spring(.35,1),calm,'curves are cached');
  // Without CSS linear() (iOS before 17.2) the old curve keeps working.
  assert.equal(calm.easing,'cubic-bezier(.22,1,.36,1)');
  global.CSS={supports:()=>true};
  try{
    const live=spring(.4,.8,2),points=live.easing.slice(7,-1).split(',').map(Number);
    assert.equal(points[0],0);assert.equal(points.at(-1),1);
    assert.ok(Math.max(...points)>1,'damping .8 overshoots a little');
    const steady=spring(.4,1).easing.slice(7,-1).split(',').map(Number);
    assert.ok(Math.max(...steady)<=1,'critically damped never overshoots');
    assert.ok(spring(.4,1,8).easing.slice(7,-1).split(',').map(Number)[1]>steady[1],'a thrown sheet starts faster');
  }finally{delete global.CSS;}
});

test('the sheet drag projects a flick, rubber-bands at the top and hands its speed to the spring', () => {
  const src=fs.readFileSync(path.join(__dirname,'../modules/lorefy-work-panels.js'),'utf8');
  assert.match(src,/\.998 \/ \(1 - \.998\)/);
  assert.match(src,/LorefyContinuity\.spring\(/);
  assert.match(src,/velocity \/ travel/);
  assert.match(src,/data-lf-dragging/);
  assert.match(src,/60 \* \.55/);
});

test('entry and offline cache ship the shared engine and suppress duplicate route motion', () => {
  for(const name of ['index.html','sw.js']){
    const src=fs.readFileSync(path.join(__dirname,'..',name),'utf8');
    assert.ok(src.includes('modules/lorefy-interface-continuity.js?v=20261206-smooth-v1'));
    assert.ok(src.includes('styles/lorefy-interface-continuity.css?v=20261204-apple-motion-v1'));
  }
  const css=fs.readFileSync(path.join(__dirname,'../styles/lorefy-interface-continuity.css'),'utf8');
  assert.match(css,/data-lf-continuity.*\.nc-screen/);
  assert.match(css,/pointer-events:\s*none/);
  assert.doesNotMatch(css,/transition:\s*all|filter:\s*blur|will-change/);
});

test('sheet dimming keeps its fade, follows the drag, and a rising sheet can be caught in place', () => {
  const app=fs.readFileSync(path.join(__dirname,'../uploads/files/lorefy-app.js'),'utf8');
  // Several sheets paint their dimming on the .nc-fade overlay itself; it must keep fading in.
  assert.doesNotMatch(app,/\.nc-fade:has/);
  assert.match(app,/\.nc-fade\{animation:ncFade/);
  const src=fs.readFileSync(path.join(__dirname,file),'utf8');
  // Bubble phase: the sheet's drag code reads the on-screen position before the entrance is cancelled.
  assert.match(src,/addEventListener\('pointerdown',function\(event\)\{[^\n]*\}\);/);
  assert.doesNotMatch(src,/addEventListener\('pointerdown',[^\n]*\},true\)/);
  const panels=fs.readFileSync(path.join(__dirname,'../modules/lorefy-work-panels.js'),'utf8');
  assert.match(panels,/shade\(drag,y\)/);
  assert.ok(panels.includes('match(/rgba?\\(([^)]+)\\)/)'),'the backdrop colour is parsed');
  assert.match(panels,/setProperty\('--lf-veil'/);
  assert.match(fs.readFileSync(path.join(__dirname,'../styles/lorefy-work-studio.css'),'utf8'),/@property --lf-veil[^}]*<color>[^]*background:var\(--lf-veil\)!important/);
  assert.match(panels,/drag\.veil\.alpha \* \(1 - Math\.min\(1, Math\.max\(0, y \/ drag\.height\)\)\)/);
});

test('a switch knob slides to its new side; a control that turns on bounces its symbol, turning off stays quiet', () => {
  const api=require(file),listeners={},frames=[],played=[];let mutated=()=>{};
  const animated=name=>({isConnected:true,animate(keys,options){played.push({name,keys,options});const p={cancel(){}};p.finished=new Promise(()=>{});return p;}});
  let knobX=0;const knob=Object.assign(animated('knob'),{getBoundingClientRect:()=>({x:knobX,y:0,width:24,height:24})});
  const icon=animated('icon'),attrs={'aria-checked':'false','aria-pressed':'false'},app={},screen={};
  const control=(role,attr)=>({role,disabled:false,firstElementChild:knob,closest:s=>s==='.lf-app'?app:null,querySelector:s=>s==='svg'?icon:null,
    matches:s=>s==='[role="'+role+'"]',getAttribute:k=>k===attr?attrs[attr]:null,isConnected:true,getBoundingClientRect:()=>({x:0,y:0,width:50,height:44})});
  const doc={hidden:false,body:app,documentElement:{hasAttribute:()=>false,setAttribute(){},getAttribute:()=>null},
    querySelector:s=>s==='.nc-screen'?screen:null,querySelectorAll:()=>[],addEventListener:(k,fn)=>listeners[k]=fn};
  api.mount({document:doc,innerWidth:390,innerHeight:844,getComputedStyle:()=>({}),matchMedia:()=>({matches:false}),
    requestAnimationFrame:fn=>{frames.push(fn);return frames.length;},cancelAnimationFrame(){},addEventListener(){},setTimeout:()=>1,clearTimeout(){},
    MutationObserver:class{constructor(cb){mutated=cb;}observe(){}disconnect(){}}});
  const tap=c=>{listeners.click({target:{closest:s=>s.startsWith('.lf-continuity')?null:c,matches:()=>false}});};
  const flush=()=>{mutated();while(frames.length)frames.shift()();};
  tap(control('switch','aria-checked'));flush();
  knobX=20;attrs['aria-checked']='true';flush();
  assert.deepEqual(played.map(p=>p.name),['knob']);
  assert.deepEqual(played[0].keys,[{translate:'-20px 0'},{translate:'0 0'}]);
  tap(control('button','aria-pressed'));flush();attrs['aria-pressed']='true';flush();
  assert.deepEqual(played.map(p=>p.name),['knob','icon']);
  assert.deepEqual(played[1].keys,[{scale:'.82'},{scale:'1'}]);
  tap(control('button','aria-pressed'));flush();attrs['aria-pressed']='false';flush();
  assert.equal(played.length,2,'turning off does not bounce');
});

test('tabs and filters reveal the content they swap in, like the list folders', () => {
  const api=require(file),h=harness(),motion=api.animator(h.env);
  // A staggered item holds its first frame while it waits; an unstaggered one adds no fill.
  motion.play(h.node,[{opacity:0},{opacity:1}],{duration:300,easing:'ease',delay:70});
  assert.deepEqual([h.frames[0].options.delay,h.frames[0].options.fill],[70,'backwards']);
  const src=fs.readFileSync(path.join(__dirname,file),'utf8');
  // Only selection controls on the same screen, never the dock (that is a screen change).
  assert.match(src,/swap:control&&!control\.closest\('\.lf-bottom-nav'\)&&control\.closest\(swapSelector\)/);
  assert.match(src,/var swapSelector='[^']*\.lf-home-feed-tabs[^']*\.lf-sort-control[^']*'/);
  // Outermost changed blocks, in reading order, at most 16, a 35ms stagger capped at 7 steps; running animations are left alone.
  assert.match(src,/!nodes\.some\(function\(o\)\{return o!==n && o\.contains\(n\);\}\)/);
  assert.match(src,/n\.getAnimations\(\)\.some\(function\(a\)\{return !a\.transitionProperty;\}\)/);
  // A block of several cards or sections settles item by item; removing cards counts as a change.
  assert.match(src,/return items\.length>1 \? items : \[n\];/);
  assert.match(src,/Array\.from\(r\.removedNodes\)/);
  // Overview is shown by CSS from data-profile-section, so that attribute is watched too.
  assert.match(src,/r\.attributeName==='data-profile-section'/);
  assert.match(src,/\.slice\(0,16\)/);
  assert.match(src,/delay:Math\.min\(i,7\)\*35/);
  // Same blur-and-rise as the folders; Reduce Motion keeps an opacity fade only.
  assert.match(src,/\{opacity:0,filter:'blur\(6px\)',translate:'0 8px'\}.*null,fadeIn\)/s);
  assert.match(src,/attributeFilter:\[[^\]]*'hidden','data-profile-section'\]/);
});

test('segmented thumb follows the selected button without CSS :has()', () => {
  const { segmentState } = require(file);
  const b = (on, tag = 'BUTTON') => ({ tagName: tag, getAttribute: k => (k === 'aria-selected' && on ? 'true' : null), classList: { contains: () => false } });
  assert.deepEqual(segmentState([b(false), b(true), b(false)]), { segments: 3, index: 1, thumb: true });
  assert.deepEqual(segmentState([b(false), b(false)]), { segments: 2, index: 0, thumb: false }, 'no selection, no thumb');
  assert.equal(segmentState([b(true), b(), b(), b(), b(), b()]).thumb, false, 'six buttons fall back to plain buttons');
  assert.deepEqual(segmentState([b(true)]), { segments: 2, index: 0, thumb: true }, 'one button keeps the old two-slot width');
  const css = fs.readFileSync(path.join(__dirname, '../styles/lorefy-ios-controls.css'), 'utf8');
  assert.doesNotMatch(css, /:has\(>button/);
});
