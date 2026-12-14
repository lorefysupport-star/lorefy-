const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const alive=require('../modules/lorefy-alive.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

test('silent navigation skips audio initialization and feedback loads only its note',()=>{
  const handlers={},urls=[];
  let created=0;
  const window={
    document:{hidden:false,addEventListener:(name,fn)=>handlers[name]=fn},
    navigator:{},localStorage:{getItem:()=>null},performance:{now:()=>123},
    AudioContext:class { constructor(){created++} resume(){return Promise.resolve()} },
    setTimeout(){},clearTimeout(){},
    fetch:url=>{urls.push(url);return Promise.reject(new Error('offline'))}
  };
  require('node:vm').runInNewContext(read('modules/lorefy-sound.js'),{window});
  handlers.click({target:{closest:selector=>selector.includes('.lf-bottom-nav')}});
  assert.equal(created,0);
  assert.deepEqual(urls,[]);
  assert.equal(window.LorefySound.play('like'),true);
  assert.equal(created,1);
  assert.deepEqual(urls,['assets/sounds/like.wav']);
});

test('a press moves small and wide controls by a similar few pixels, and only big cards lean',()=>{
  const scale=(w,h)=>+alive.pressScale(w,h).toFixed(4);
  assert.equal(scale(44,44),.93);
  assert.equal(scale(366,224),.978);
  assert.equal(scale(0,0),.93);
  assert.equal(alive.tilt(44,44,.5,.5),null);
  assert.deepEqual(alive.tilt(366,224,.5,.5),{x:0,y:0});
  const corner=alive.tilt(366,224,1,0);
  assert.ok(corner.x===5&&corner.y===5,'the pressed corner goes away from the reader');
  assert.deepEqual(alive.tilt(366,224,9,-9),corner,'a point outside the card never leans further');
});

test('counting ends on the exact text and leaves dates, ratios, zero and words alone',()=>{
  for(const text of ['112','1,204','12,345,678','4.7','22.50']) {
    const count=alive.parseCount(text);
    assert.equal(alive.formatCount(count,count.value),text);
  }
  assert.equal(alive.formatCount(alive.parseCount('1,204'),37.6),'38');
  for(const text of ['0','—','Manga','3 / 5','1 / 8','مانجا','','12%',null]) assert.equal(alive.parseCount(text),null);
});

test('a card shrinks only while part of it is outside its row',()=>{
  assert.equal(alive.railScale(0,100,300),1);
  assert.equal(alive.railScale(250,100,300),.94);
  assert.equal(alive.railScale(-50,100,300),.94);
  assert.equal(alive.railScale(400,100,300),.88);
  assert.equal(alive.railScale(0,0,300),1);
});

test('only positive actions sparkle',()=>{
  for(const name of ['lf-community-post-like lf-touch-target','lf-community-like-button','lf-community-save-button','lf-reader-follow','lf-author-vote is-up','lf-shelf-pin']) assert.ok(alive.rewards(name),name);
  for(const name of ['lf-community-post-dislike','lf-community-dislike-button','lf-content-filter-chip','lf-rv-save-sheet-tab','lf-nav-item']) assert.ok(!alive.rewards(name),name);
});

test('mounting is skipped without observers, and the shell ships one version of the module after its engine',()=>{
  assert.equal(alive.mount({document:{body:{}}},{}),undefined);
  const html=read('index.html'),sw=read('sw.js'),tag=/modules\/lorefy-alive\.js\?v=[\w-]+/;
  assert.equal(html.match(tag)[0],sw.match(tag)[0]);
  assert.ok(html.indexOf('lorefy-alive.js')>html.indexOf('lorefy-interface-continuity.js'));
  assert.doesNotMatch(read('modules/lorefy-alive.js'),/setInterval|iterations/,'nothing loops');
});

test('the release counter never rewrites an unchanged label, which restyled the whole page',()=>{
  assert.match(read('modules/lorefy-home-rails.js'),/if \(count\.textContent !== label\) count\.textContent = label;/);
});

test('a new look is applied exactly once, directly when it cannot be revealed and inside the transition when it can',()=>{
  const build=(transitions,reduced)=>{
    const on={},classes=new Set(),quiet=function(){this.observe=this.unobserve=()=>{};};
    const html={classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)},animate(){},getAttribute:()=>reduced?'reduced':null};
    const doc={body:{},documentElement:html,hidden:false,addEventListener:(type,run)=>(on[type]=on[type]||[]).push(run),querySelector:()=>null,querySelectorAll:()=>[]};
    if(transitions) doc.startViewTransition=change=>{transitions.push(change);change();return {ready:Promise.resolve(),finished:Promise.resolve()};};
    const env={document:doc,innerWidth:400,innerHeight:800,performance:{now:()=>1000},MutationObserver:quiet,IntersectionObserver:quiet,Element:{prototype:{animate(){}}},addEventListener(){},requestAnimationFrame(){}};
    const runtime=alive.mount(env,require('../modules/lorefy-interface-continuity.js'));
    const touch=()=>on.pointerdown.forEach(run=>run({clientX:10,clientY:20,timeStamp:900,isPrimary:false,target:{}}));
    return {runtime,touch,doc,env};
  };
  for(const [transitions,reduced,touched,revealed] of [[null,false,true,0],[[],false,true,1],[[],false,false,0],[[],true,true,0]]) {
    const {runtime,touch}=build(transitions,reduced);let applied=0;
    if(touched) touch();
    runtime.reveal(()=>{applied++;});
    assert.equal(applied,1);
    assert.equal(transitions?transitions.length:0,revealed);
  }
  // Feathers for a finished work: only right after a touch, so a sync or a reload never celebrates.
  for(const [reduced,touched,shown] of [[false,true,1],[false,false,0],[true,true,0]]) {
    const {runtime,touch,doc,env}=build(null,reduced);const added=[];
    doc.body.appendChild=node=>added.push(node);env.setTimeout=()=>{};
    doc.createElement=()=>({style:{},setAttribute(){},insertAdjacentHTML(){},lastChild:{animate(){}}});
    if(touched) touch();
    runtime.celebrate();
    assert.equal(added.length,shown);
  }
  assert.match(read('uploads/files/lorefy-app.js'),/b\[id\]===STATUS_DONE&&before\[id\]!==STATUS_DONE\)\.length===1\)window\.LorefyAlive\?\.runtime\?\.celebrate\(\)/);
  assert.match(read('uploads/files/lorefy-app.js'),/alive\.reveal\(\(\)=>ReactDOM\.flushSync\(\(\)=>paintAppearance\(value\)\)\);else paintAppearance\(value\)/);
});

test('a touch is felt only with the plugin and the switch on, and reduced motion does not silence it',()=>{
  const felt=[],saved={},quiet=function(){this.observe=this.unobserve=()=>{};};
  const doc={body:{},documentElement:{getAttribute:()=>'reduced'},addEventListener(){},querySelectorAll:()=>[]};
  const env={document:doc,localStorage:{getItem:key=>saved[key]??null},performance:{now:()=>0},MutationObserver:quiet,IntersectionObserver:quiet,Element:{prototype:{animate(){}}},addEventListener(){},requestAnimationFrame(){},setTimeout(){}};
  const {feel}=alive.mount(env,require('../modules/lorefy-interface-continuity.js'));
  feel('LIGHT');
  env.Capacitor={Plugins:{Haptics:{impact:o=>{felt.push(o);return Promise.reject(new Error('unsupported'));},notification:o=>{felt.push(o);return Promise.resolve();}}}};
  feel('LIGHT');feel('SUCCESS');feel('SUCCESS');feel('ERROR');
  saved['lorefy.ui.haptics.v1']='off';
  feel('LIGHT');
  assert.deepEqual(felt,[{style:'LIGHT'},{type:'SUCCESS'},{type:'ERROR'}]);
  assert.match(read('modules/lorefy-interface-settings.js'),/HAPTICS_KEY = 'lorefy\.ui\.haptics\.v1'/);
});

test('the haptics plugin is registered in every native project file',()=>{
  assert.equal(JSON.parse(read('package.json')).dependencies['@capacitor/haptics'],'8.0.2');
  assert.ok(JSON.parse(read('capacitor.config.json')).android.includePlugins.includes('@capacitor/haptics'));
  assert.ok(JSON.parse(read('ios/App/App/capacitor.config.json')).packageClassList.includes('HapticsPlugin'));
  assert.equal(read('ios/App/CapApp-SPM/Package.swift').match(/"CapacitorHaptics"/g).length,3);
  assert.match(read('android/capacitor.settings.gradle'),/include ':capacitor-haptics'/);
  assert.match(read('android/app/capacitor.build.gradle'),/project\(':capacitor-haptics'\)/);
});

test('sounds wait for their switch, never repeat in one moment, and a new post and a finished work share one melody',async()=>{
  const played=[],saved={};let now=1000,made=0;
  class AudioContext{constructor(){made++;this.state='running';}resume(){return Promise.resolve();}decodeAudioData(bytes,done){done(bytes);}createBufferSource(){return {playbackRate:{},connect(){},start(){played.push([this.buffer,this.playbackRate.value]);}};}}
  const fetch=async path=>({ok:true,arrayBuffer:async()=>{const bytes=fs.readFileSync(path);assert.equal(bytes.toString('latin1',0,4),'RIFF');return path.match(/(\w+)\.wav/)[1];}});
  const audioSession={},window={AudioContext,fetch,navigator:{audioSession},document:{hidden:false,addEventListener(){}},performance:{now:()=>now},setTimeout(){},clearTimeout(){},localStorage:{getItem:key=>saved[key]??null,setItem:(key,value)=>{saved[key]=value;}}};
  require('node:vm').runInNewContext(read('modules/lorefy-sound.js'),{window,Math,Promise,Error});
  const sound=window.LorefySound;
  sound.setOn(false);assert.equal(sound.play('like'),false);assert.equal(made,0,'no audio is prepared while sounds are off');
  sound.setOn(true);assert.equal(sound.play('like'),true);assert.equal(audioSession.type,'ambient','follows the silent switch and mixes with music');
  assert.equal(sound.play('like'),false);
  now=2000;assert.equal(sound.play('post'),true);now=2300;assert.equal(sound.play('done'),false);now=3000;assert.equal(sound.play('done'),true);
  assert.equal(sound.play('nothing'),false);window.document.hidden=true;now=9000;assert.equal(sound.play('like'),false);
  window.document.hidden=false;now=12000;sound.play('rate',1);now=13000;sound.play('rate',5);now=14000;sound.play('page');
  now=14000;await new Promise(resolve=>setTimeout(resolve,20));assert.equal(made,1,'one shared player');
  assert.deepEqual(played,[['page',undefined]],'a sound that missed its moment stays silent');
  now=15000;sound.play('rate',1);await new Promise(setImmediate);now=16000;sound.play('rate',5);await new Promise(setImmediate);
  assert.ok(played[1][0]==='rate'&&played[2][1]>played[1][1],'a higher rating sounds higher');
  now=17000;sound.play('like');sound.setOn(false);sound.setOn(true);await new Promise(setImmediate);
  now=18000;sound.play('like');window.document.hidden=true;await new Promise(setImmediate);
  assert.equal(played.length,3,'muting or leaving cancels queued sounds');
  window.document.hidden=false;now=19000;sound.play('rate',3.5);await new Promise(setImmediate);
  assert.ok(Number.isFinite(played.at(-1)[1]));
  for(const file of ['index.html','sw.js']) assert.match(read(file),/modules\/lorefy-sound\.js\?v=20261214-smooth-02/);
  for(const kind of ['rate','like','shelf','page','post','done','error']) assert.ok(read('sw.js').includes("'./assets/sounds/"+kind+".wav'"),kind);
});

test('no page-wide rule restyles everything on every change, and a save closes its sheet before suggestions are worked out',()=>{
  const dir=path.join(__dirname,'..','styles');
  for(const file of fs.readdirSync(dir).filter(name=>name.endsWith('.css'))) assert.doesNotMatch(read('styles/'+file),/:has\([^{}]*\)\s*>?\s*\*\s*[,{]/,file+' ends a :has() rule with *');
  assert.match(read('modules/lorefy-library-view.js'),/toggleAttribute\('data-wood',mode==='wood'\)/);
  assert.match(read('modules/lorefy-explore-studio.js'),/React\.useDeferredValue\(props\)/);
});

test('only the offline Morphicons core ships before gestures, with matching native copies',()=>{
  const asset='vendor/morphicons.core.min.js',tag=asset+'?v=2.0.2',code=read(asset);
  const html=read('index.html');
  assert.ok(html.includes(tag)&&html.indexOf(tag)<html.indexOf('modules/lorefy-alive.js'));
  assert.ok(read('sw.js').includes('./'+tag));
  assert.match(read('vendor/morphicons.LICENSE.txt'),/MIT License/);
  for(const folder of ['ios-web','ios/App/App/public']) {
    assert.equal(read(folder+'/'+asset),code);
    assert.equal(read(folder+'/vendor/morphicons.LICENSE.txt'),read('vendor/morphicons.LICENSE.txt'));
  }
  const sandbox={};
  require('node:vm').runInNewContext(code,sandbox);
  const core=sandbox.LorefyMorph;
  const plan=core.buildPlan(core.resampleIcon('M6 12L18 12',40),core.resampleIcon([['path',{d:'M5 12L10 17L19 6'}]],40));
  const out=core.allocOutputs(plan);
  const frames=[0,.5,1].map(t=>{
    core.interpPolar(plan,t,out);
    return core.serialize(out,plan.items.map(part=>part.closed));
  });
  assert.equal(new Set(frames).size,3);
  for(const frame of frames) {assert.match(frame,/^M/);assert.doesNotMatch(frame,/NaN|Infinity/);}
});
