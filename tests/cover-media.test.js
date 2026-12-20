const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const file='modules/lorefy-cover-media.js';
function harness(props={}){
 assert.ok(fs.existsSync(file),'managed cover module exists');
 const slots=[],effects=[],pending=[],timers=new Map(),images=new Map(),intersections=[];let cursor=0,seq=0,tree,outer;
 const h=(type,props,...children)=>({type,props:props||{},children:children.flat().filter(v=>v!==false&&v!=null)});
 const root={React:{createElement:h,useState(value){const i=cursor++;if(!(i in slots))slots[i]=typeof value==='function'?value():value;return[slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},useRef(value){const i=cursor++;if(!(i in slots))slots[i]={current:value};return slots[i];},useEffect(fn,deps){const i=cursor++,old=effects[i];if(!old||deps.some((d,n)=>d!==old.deps[n]))pending.push(()=>{old?.cleanup?.();effects[i]={deps,cleanup:fn()};});}},
  NenIcons:{BookOpen:'BookOpen',RotateCw:'RotateCw'},setTimeout(fn){const i=++seq;timers.set(i,fn);return i;},clearTimeout(i){timers.delete(i);},
  IntersectionObserver:class{constructor(fn){this.fn=fn;this.nodes=new Set();intersections.push(this);}observe(n){this.nodes.add(n);}disconnect(){this.nodes.clear();}}};
 vm.runInNewContext(fs.readFileSync(file,'utf8'),{window:root});
 const walk=n=>n&&typeof n==='object'?[n,...n.children.flatMap(walk)]:[];
 function render(){cursor=0;outer=root.LorefyCoverMedia({src:'https://example.invalid/cover.jpg',alt:'Original work',language:'en',...props});tree=typeof outer.type==='function'?outer.type(outer.props):outer;
  for(const node of walk(tree))if(node.type==='img'&&node.props.ref){
   const key=node.props.key??'image';let img=images.get(key);if(!img){const listeners={};img={complete:false,naturalWidth:0,isConnected:true,listeners,addEventListener(k,f){listeners[k]=f;},removeEventListener(k,f){if(listeners[k]===f)delete listeners[k];}};images.set(key,img);}node.props.ref.current=img;
  }
  while(pending.length)pending.shift()();return tree;
 }
 render();
 return{root,props,timers,images,intersections,render,nodes:()=>walk(tree),image:()=>[...images.values()].at(-1),
  error(){this.image().listeners.error?.();render();},load(){this.image().naturalWidth=100;this.image().complete=true;this.image().listeners.load?.();render();},
  expire(){const jobs=[...timers.values()];timers.clear();jobs.forEach(fn=>fn());render();},
  retry(){const n=walk(tree).find(n=>n.props.className==='lf-cover-retry');assert.ok(n,'visible retry control');n.props.onClick({preventDefault(){},stopPropagation(){}});render();},
  state(){return walk(tree).find(n=>n.props['data-cover-state'])?.props['data-cover-state'];},
  unmount(){effects.forEach(e=>e?.cleanup?.());}};
}
test('loading cover retains original URL and opts out of legacy generated fallbacks',()=>{
 const h=harness(),img=h.nodes().find(n=>n.type==='img');assert.equal(h.state(),'loading');assert.equal(img.props.src,'https://example.invalid/cover.jpg');assert.equal(img.props['data-lorefy-cover-managed'],'1');assert.equal(h.timers.size,1);
 assert.equal(img.props.onError,undefined);assert.equal(img.props['data-fallback'],undefined);
});

test('eager hero requests retain their explicit browser fetch priority',()=>{
 const h=harness({loading:'eager',fetchPriority:'high'}),img=h.nodes().find(n=>n.type==='img');assert.equal(img.props.fetchPriority,'high');assert.equal(img.props.loading,'eager');h.unmount();
});

test('managed covers do not leak a referrer to third-party image hosts',()=>{
 const h=harness();assert.equal(h.nodes().find(n=>n.type==='img').props.referrerPolicy,'no-referrer');h.unmount();
});
test('error shows an honest state and does not substitute any generated image',()=>{
 const h=harness();h.error();assert.equal(h.state(),'error');assert.equal(h.timers.size,0);
 assert.equal(h.nodes().find(n=>n.type==='img').props.src,'https://example.invalid/cover.jpg');
 assert.ok(h.nodes().some(n=>n.props['aria-label']==='Retry cover'));
});
test('explicit retry starts one new request and repeated taps while loading do not retry',()=>{
 const h=harness();h.error();const retry=h.nodes().find(n=>n.props.className==='lf-cover-retry').props.onClick;h.retry();assert.equal(h.state(),'loading');assert.equal(h.images.size,2);assert.equal(h.timers.size,1);
 retry({preventDefault(){},stopPropagation(){}});h.render();assert.equal(h.images.size,2);h.load();assert.equal(h.state(),'ready');assert.equal(h.timers.size,0);
});
test('poster retry recovers its own backdrop once without reloading other works',()=>{
 const h=harness();h.error();
 let count=0;
 const backdrop={click(){count++}};
 const scope={querySelector(selector){return selector.includes('.lf-work-hero-retry')?backdrop:null;}};
 const currentTarget={closest(selector){return selector.includes('.lf-work-poster')||selector.includes('.lf-detail-page')?scope:null;}};
 const retry=h.nodes().find(n=>n.props.className==='lf-cover-retry').props.onClick;
 const event={currentTarget,preventDefault(){},stopPropagation(){}};
 retry(event);retry(event);h.render();
 assert.equal(count,1);
 assert.equal(h.state(),'loading');
 h.load();assert.equal(h.state(),'ready');
});
test('a visible timeout ends once without an automatic retry loop',()=>{
 const h=harness();h.expire();assert.equal(h.state(),'error');assert.equal(h.images.size,1);assert.equal(h.timers.size,0);h.expire();assert.equal(h.images.size,1);
});
test('slow original cover recovers after the UI deadline without another request',()=>{
 const h=harness();h.expire();assert.equal(h.state(),'error');h.load();
 assert.equal(h.state(),'ready');assert.equal(h.images.size,1);assert.equal(h.timers.size,0);assert.equal(Object.keys(h.image().listeners).length,0);
});
test('a timed-out attempt cannot mark a newer image ready after retry',()=>{
 const h=harness(),old=h.image(),late=old.listeners.load;h.expire();h.retry();
 old.naturalWidth=100;old.complete=true;late?.();h.render();assert.equal(h.state(),'loading');h.load();assert.equal(h.state(),'ready');
});
test('a genuine network error after the soft deadline releases the retained listeners',()=>{
 const h=harness();h.expire();h.error();assert.equal(h.state(),'error');assert.equal(Object.keys(h.image().listeners).length,0);h.unmount();
});
test('late callbacks from the previous attempt cannot fail a retry',()=>{
 const h=harness(),old=h.image().listeners.error,deadline=[...h.timers.values()][0];h.error();h.retry();old();deadline();h.render();assert.equal(h.state(),'loading');h.load();assert.equal(h.state(),'ready');
});
test('successful cover ignores a late failure and releases its timer/listeners',()=>{
 const h=harness(),old=h.image().listeners.error;h.load();old();h.render();assert.equal(h.state(),'ready');assert.equal(h.timers.size,0);assert.equal(Object.keys(h.image().listeners).length,0);
});
test('unmount releases deadline and observation; queued callbacks become inert',()=>{
 const h=harness(),old=h.image().listeners.error;h.unmount();old();assert.equal(h.timers.size,0);assert.equal(Object.keys(h.image().listeners).length,0);
 const lazy=harness({loading:'lazy'});lazy.unmount();assert.ok(lazy.intersections.every(o=>o.nodes.size===0));
});
test('lazy images wait for intersection before the bounded timeout starts',()=>{
 const h=harness({loading:'lazy'});assert.equal(h.timers.size,0);assert.equal(h.intersections[0].nodes.size,1);
 h.intersections[0].fn([{isIntersecting:true}]);assert.equal(h.timers.size,1);h.expire();assert.equal(h.state(),'error');
});
test('missing sources show a neutral surface, or the generated title cover when one is given, without a request',()=>{
 const empty=harness({src:''});assert.equal(empty.state(),'missing');assert.equal(empty.nodes().filter(n=>n.type==='img').length,0);assert.equal(empty.timers.size,0);
 for(const props of [{src:'',fallback:'data:image/svg+xml,generated'},{src:'data:image/svg+xml,generated',fallback:'data:image/svg+xml,generated'}]){
  const h=harness(props),imgs=h.nodes().filter(n=>n.type==='img');assert.equal(h.state(),'missing');assert.equal(h.timers.size,0);
  assert.deepEqual(imgs.map(n=>[n.props.src,n.props.className]),[['data:image/svg+xml,generated','lf-cover-image lf-cover-generated']]);
  assert.ok(!h.nodes().some(n=>n.props.className==='lf-cover-retry'||n.props.className==='lf-cover-message'));
 }
 // Review pictures never borrow a title cover.
 assert.equal(harness({kind:'image',src:'',fallback:'data:image/svg+xml,generated'}).nodes().filter(n=>n.type==='img').length,0);
});
test('custom local images remain eligible rather than being treated as generated fallback artwork',()=>{
 const h=harness({src:'data:image/png;base64,user-cover',fallback:'data:image/svg+xml,generated'});assert.equal(h.state(),'loading');h.load();assert.equal(h.state(),'ready');
});
test('surface and retry can be placed as siblings so no native button is nested',()=>{
 const h=harness({render:(surface,retry)=>({type:'article',props:{},children:[{type:'button',props:{},children:[surface]},retry].filter(Boolean)})});h.error();
 const article=h.nodes().find(n=>n.type==='article');assert.equal(article.children[1].type,'button');assert.equal(article.children[0].children[0].type,'span');
});
test('Arabic copy and source identity are explicit, source changes remount a clean request',()=>{
 const h=harness({language:'ar'});h.error();assert.ok(h.nodes().some(n=>n.props['aria-label']==='إعادة تحميل الغلاف'));
 const a=h.root.LorefyCoverMedia({src:'first',workId:'a'}),b=h.root.LorefyCoverMedia({src:'second',workId:'a'});assert.notEqual(a.props.key,b.props.key);
});

test('review pictures have image-specific loading, missing and recovery copy in both languages',()=>{
 for(const language of ['ar','en']){
  const h=harness({language,kind:'image'});assert.ok(h.nodes().some(n=>n.props['aria-label']===(language==='en'?'Loading image':'جارٍ تحميل الصورة')));h.error();assert.ok(h.nodes().some(n=>n.props['aria-label']===(language==='en'?'Retry image':'إعادة تحميل الصورة')));h.unmount();
  const missing=harness({language,kind:'image',src:''});assert.ok(missing.nodes().some(n=>n.props['aria-label']===(language==='en'?'No image':'لا توجد صورة')));missing.unmount();
 }
});
test('Work and Explore cards opt in without changing hero art or picker behavior',()=>{
 const work=fs.readFileSync('modules/lorefy-review-editor.js','utf8'),explore=fs.readFileSync('modules/lorefy-explore-studio.js','utf8');
 assert.match(work,/root\.LorefyCoverMedia/);assert.match(explore,/root\.LorefyCoverMedia/);
 assert.match(explore,/renderCard\(surface, retry\)/);assert.match(explore,/function cover\(work, eager, featured\)/);
 const index=fs.readFileSync('index.html','utf8');assert.match(index,/data-lorefy-cover-managed/);
});
test('cover material reserves space, uses theme tokens and does not animate layout dimensions',()=>{
 assert.ok(fs.existsSync('styles/lorefy-cover-media.css'));
 const css=fs.readFileSync('styles/lorefy-cover-media.css','utf8');
 assert.match(css,/aspect-ratio:2\/3/);assert.match(css,/--ui-glass-fill/);assert.match(css,/--ui-glass-ink/);
 assert.match(css,/min-width:44px!important/);assert.match(css,/focus-visible/);
 assert.doesNotMatch(css,/animation:|transition:(?:width|height)/);
});
test('cover media is present before consumers with matching offline keys',()=>{
 const entry=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
 for(const file of ['modules/lorefy-cover-media.js','styles/lorefy-cover-media.css','modules/lorefy-review-editor.js','modules/lorefy-explore-studio.js','modules/lorefy-profile-sections.js']){
  const version=file==='modules/lorefy-profile-sections.js'?'20261220-android-discord-01':file==='modules/lorefy-explore-studio.js'?'20261220-android-discord-01':'20261214-interface-01';
  assert.ok(entry.includes(file+'?v='+version));
  assert.ok(sw.includes(file+'?v='+version));
 }
 assert.ok(entry.indexOf('modules/lorefy-cover-media.js')<entry.indexOf('modules/lorefy-review-editor.js'));
 assert.match(sw,/const CACHE = 'lorefy-v\d+-/);
});
test('generated title covers wrap whole words in the system font with zero letter spacing',()=>{
 const s=fs.readFileSync('uploads/files/lorefy-app.js','utf8'),grab=(name,stop)=>{const i=s.indexOf(name+'=');return s.slice(i,s.indexOf(stop,i));};
 const ctx={};vm.createContext(ctx);
 vm.runInContext('var _esc=e=>String(e||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");var '+grab('svgCover',',svgAvatar=')+';',ctx);
 const svg=t=>decodeURIComponent(ctx.svgCover(t,'Guiltythree',200,'').split(',').slice(1).join(','));
 const lines=t=>[...svg(t).matchAll(/font-weight="800" letter-spacing="0">([^<]*)</g)].map(m=>m[1]);
 assert.deepEqual(lines('Shadow Slave'),['Shadow Slave']);
 assert.deepEqual(lines('العادات الذرية'),['العادات الذرية']);
 assert.deepEqual(lines('Daily Intelligence: Starting Out, I Won a Thirty Million Lottery Grand Prize'),['Daily','Intelligence:','Starting Out, I…']);
 assert.doesNotMatch(svg('A'),/Arial|letter-spacing="(?!0")/);
});
