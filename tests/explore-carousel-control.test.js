const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../modules/lorefy-explore-studio'),'utf8');
function harness({lang='en',reduced=false,count=3}={}) {
  let cursor=0,tree,cleanups=[];const hooks=[],effects=[],timers=new Map();let serial=0;
  const React={Fragment:'fragment',createElement:(tag,attrs,...children)=>({tag,attrs:attrs||{},children:children.flat(Infinity).filter(Boolean)}),
    useState(initial){const i=cursor++;if(!(i in hooks))hooks[i]=initial;return[hooks[i],v=>hooks[i]=typeof v==='function'?v(hooks[i]):v];},
    useRef(initial){const i=cursor++;return hooks[i]||=( {current:initial} );},useMemo:fn=>fn(),useEffect:fn=>effects.push(fn),useLayoutEffect(){}};
  const win={React,document:{hidden:false,activeElement:null},matchMedia:()=>({matches:reduced}),addEventListener(){},removeEventListener(){},
    setInterval(fn){const id=++serial;timers.set(id,fn);return id;},clearInterval:id=>timers.delete(id),clearTimeout(){}};
  vm.runInNewContext(source,{window:win});
  const works=Array.from({length:count},(_,i)=>({id:String(i+1),title:'Work '+(i+1),type:'Book',pop:count-i,genres:[]}));
  const actions=[];
  const props={language:lang,userKey:'test',allType:'All',types:['All','Book'],genres:[],categories:[],preferences:{},library:{},getRanked:()=>works,getWork:id=>works.find(w=>w.id===id),cover:()=>'',fallback:()=>'',typeLabel:x=>x,ratingScore:()=>0,onEditProgress:work=>actions.push({kind:'add',id:work.id}),onWork:work=>actions.push({kind:'open',id:work.id})};
  function render(){cleanups.forEach(fn=>fn());cleanups=[];effects.length=0;cursor=0;tree=win.LorefyExploreStudio.Explore(props);cleanups=effects.map(fn=>fn()).filter(fn=>typeof fn==='function');return tree;}
  function nodes(node=tree){return node&&typeof node==='object'?[node,...node.children.flatMap(n=>nodes(n))]:[];}
  render();return {render,timers,nodes,win,actions,works,remount(){hooks.length=0;render();},rotation:()=>nodes().find(n=>n.attrs.className==='lf-explore-feature-rotation'),slide:()=>nodes().find(n=>n.attrs.className==='lf-explore-feature-dot'&&n.attrs['aria-pressed'])?.attrs['aria-label'],tick(){[...timers.values()].forEach(fn=>fn());render();},dispose(){cleanups.forEach(fn=>fn());}};
}
for(const lang of ['ar','en'])test('reference hero starts stable and its picker can start and pause rotation in '+lang,()=>{
  const h=harness({lang});try{
    assert.equal(h.timers.size,0);const before=h.slide(),button=h.rotation();assert.ok(button);
    assert.equal(button.tag,'button');assert.equal(button.attrs.type,'button');
    assert.equal(button.attrs['aria-label'],lang==='ar'?'تشغيل العرض التلقائي':'Start automatic slideshow');
    button.attrs.onClick();h.render();assert.equal(h.timers.size,1);assert.equal(h.slide(),before);
    assert.equal(h.rotation().attrs['aria-label'],lang==='ar'?'إيقاف العرض التلقائي':'Pause automatic slideshow');
    h.tick();assert.notEqual(h.slide(),before);h.rotation().attrs.onClick();h.render();assert.equal(h.timers.size,0);
  }finally{h.dispose();}
});
test('reduced motion has no autoplay or misleading rotation control',()=>{const h=harness({reduced:true});try{assert.equal(h.timers.size,0);assert.equal(h.rotation(),undefined);const before=h.slide();h.tick();assert.equal(h.slide(),before);}finally{h.dispose();}});
test('one featured work has no rotation control or timer',()=>{const h=harness({count:1});try{assert.equal(h.timers.size,0);assert.equal(h.rotation(),undefined);}finally{h.dispose();}});
for(const lang of ['ar','en'])test('picker arrows follow reading direction and returning keeps the selected work: '+lang,()=>{
 const h=harness({lang});try{
  h.win.NenIcons={ChevronRight:'right',ChevronLeft:'left'};h.render();
  const ar=lang==='ar',next=h.nodes().find(n=>n.attrs['aria-label']===(ar?'العمل التالي':'Next work')),prev=h.nodes().find(n=>n.attrs['aria-label']===(ar?'العمل السابق':'Previous work'));
  next.attrs.onClick();h.render();const chosen=h.slide();
  h.nodes().find(n=>n.attrs.className==='lf-explore-feature-open').attrs.onClick();h.remount();
  assert.equal(h.slide(),chosen);assert.equal(prev.children[0].tag,ar?'right':'left');assert.equal(next.children[0].tag,ar?'left':'right');
 }finally{h.dispose();}
});
test('manual navigation pauses rotation and exposes a start action',()=>{const h=harness();try{h.nodes().find(n=>n.attrs['aria-label']==='Next work').attrs.onClick();h.render();assert.equal(h.timers.size,0);assert.equal(h.rotation()?.attrs['aria-label'],'Start automatic slideshow');}finally{h.dispose();}});
test('hero poster and Add target the same selected actual work without writing a library entry',()=>{
 const h=harness();try{
  const poster=h.nodes().find(n=>n.attrs.className==='lf-explore-feature-poster'),add=h.nodes().find(n=>n.attrs.className==='lf-explore-feature-add');
  assert.ok(poster);assert.ok(add);poster.attrs.onClick();add.attrs.onClick();
  assert.deepEqual(h.actions,[{kind:'open',id:'1'},{kind:'add',id:'1'}]);
  h.nodes().find(n=>n.attrs['aria-label']==='Next work').attrs.onClick();h.render();
  h.nodes().find(n=>n.attrs.className==='lf-explore-feature-add').attrs.onClick();assert.deepEqual(h.actions.at(-1),{kind:'add',id:'2'});
 }finally{h.dispose();}
});
test('featured artwork belongs to the pick, below the navigation, and disappears outside Browse',()=>{
 const h=harness();try{
  assert.equal(h.nodes()[0].children[0].attrs.className,'lf-explore-header');
  const pick=h.nodes().find(n=>n.attrs.className==='lf-explore-feature');
  assert.equal(pick.children[0].attrs.className,'lf-explore-immersive-art');
  h.nodes().find(n=>n.attrs.id==='explore-tab-browse').attrs.onClick();h.render();
  assert.equal(h.nodes().some(n=>n.attrs.className==='lf-explore-immersive-art'),false);
 }finally{h.dispose();}
});
test('reference recommendations preview exactly three works without trimming the full shelf data',()=>{
 const h=harness({count:8});try{
  const first=h.nodes().find(n=>n.attrs['data-shelf']==='for-you');
  assert.equal(first.children.find(n=>n.attrs.className==='lf-explore-picks').children.length,3);
  assert.equal(h.works.length,8);
 }finally{h.dispose();}
});
for(const lang of ['ar','en'])test('a horizontal swipe turns the featured card with the reading direction and the ending tap opens nothing: '+lang,()=>{
 const h=harness({lang});try{
  const hero=()=>h.nodes().find(n=>n.attrs.className==='lf-explore-feature'),before=h.slide(),forward=lang==='en'?-60:60;
  hero().attrs.onPointerDown({isPrimary:true,clientX:200});hero().attrs.onPointerUp({clientX:200+forward});h.render();
  const viaArrow=harness({lang});try{viaArrow.nodes().find(n=>n.attrs['aria-label']===(lang==='ar'?'العمل التالي':'Next work')).attrs.onClick();viaArrow.render();assert.equal(h.slide(),viaArrow.slide());}finally{viaArrow.dispose();}assert.notEqual(h.slide(),before);
  let blocked=false;hero().attrs.onClickCapture({preventDefault(){blocked=true;},stopPropagation(){}});assert.equal(blocked,true);
  hero().attrs.onPointerDown({isPrimary:true,clientX:200});hero().attrs.onPointerUp({clientX:200-forward});h.render();assert.equal(h.slide(),before);
  hero().attrs.onPointerDown({isPrimary:true,clientX:200});hero().attrs.onPointerUp({clientX:220});h.render();assert.equal(h.slide(),before);
  blocked=false;hero().attrs.onClickCapture({preventDefault(){blocked=true;},stopPropagation(){}});assert.equal(blocked,false);
 }finally{h.dispose();}
});
test('the view switch on a shelf sheet saves list view and lays every result out as rows',()=>{
 const h=harness({count:8});try{
  const store=new Map();h.win.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  h.nodes().find(n=>n.tag==='button'&&n.attrs.className!=='lf-explore-feature-add'&&/lf-explore-section-head/.test(h.nodes().find(p=>p.children.includes(n))?.attrs.className||'')).attrs.onClick();h.render();
  const grid=()=>h.nodes().find(n=>/lf-explore-dialog-grid/.test(n.attrs.className||''));
  assert.equal(grid().attrs.className,'lf-explore-dialog-grid');
  h.nodes().find(n=>/lf-explore-view-toggle/.test(n.attrs.className||'')).attrs.onClick();h.render();
  assert.equal(store.get('lorefy.explore.view.v1'),'list');assert.equal(grid().attrs.className,'lf-explore-dialog-grid is-list');
  h.nodes().find(n=>/lf-explore-view-toggle/.test(n.attrs.className||'')).attrs.onClick();h.render();
  assert.equal(store.get('lorefy.explore.view.v1'),'covers');assert.equal(grid().attrs.className,'lf-explore-dialog-grid is-covers');
  h.nodes().find(n=>/lf-explore-view-toggle/.test(n.attrs.className||'')).attrs.onClick();h.render();
  assert.equal(store.get('lorefy.explore.view.v1'),'grid');assert.equal(grid().attrs.className,'lf-explore-dialog-grid');
 }finally{h.dispose();}
});
test('a mood holds works of any of its genres; Surprise me opens a work not in the library',()=>{
 const h=harness({count:8});try{
  const {sectionWorks}=h.win.LorefyExploreStudio,catalog=[{id:'a',genres:['Horror']},{id:'b',genres:['رعب']},{id:'c',genres:['Comedy']},{id:'d',genres:['Psychological']}];
  assert.deepEqual(sectionWorks('mood-dark',catalog,{},{d:'x'},[]).map(w=>w.id),['a','b']);
  assert.deepEqual(sectionWorks('mood-unknown',catalog,{},{},[]),[]);
  const moods=h.nodes().filter(n=>/^lf-explore-mood$/.test(n.attrs.className||''));assert.equal(moods.length,8);
  h.nodes().find(n=>n.attrs.className==='lf-explore-surprise').attrs.onClick();
  assert.equal(h.actions.at(-1).kind,'open');assert.ok(h.works.some(w=>w.id===h.actions.at(-1).id));
 }finally{h.dispose();}
});
