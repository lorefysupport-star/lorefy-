const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const view=require('../modules/lorefy-library-view.js');

const fakeCard=({width='0%',done=false,known='true',src='https://img.test/a.jpg',left=0}={})=>{
 const props={},classes=new Set();
 return {props,classes,
  style:{setProperty:(k,v)=>{props[k]=v;},getPropertyValue:k=>props[k]||''},
  classList:{toggle:(name,on)=>on?classes.add(name):classes.delete(name)},
  getAttribute:name=>name==='data-progress-known'?known:null,
  getBoundingClientRect:()=>({left,width:100}),
  querySelector:sel=>sel==='.lf-library-progress i'?{style:{width}}:sel==='.lf-library-cover img'||sel==='img'?{src}:sel==='.lf-library-done'?(done?{}:null):null};
};

test('the three new library views are saved modes; unknown values fall back to covers',()=>{
 for(const mode of ['flow','stack','mosaic'])assert.equal(view.normalizeMode(mode),mode);
 assert.equal(view.normalizeMode('carousel'),'grid');
 assert.deepEqual(view.options('ar').slice(4).map(x=>x.label),['انسيابي','مكدّس','فسيفساء','المنصّة','لقطات','فهرس']);
});

test('card facts read progress, completion and only safe cover URLs',()=>{
 assert.deepEqual(view.cardFacts(fakeCard({width:'15.4%'})),{percent:15,reading:true,cover:'https://img.test/a.jpg'});
 assert.deepEqual(view.cardFacts(fakeCard({width:'40%',done:true})),{percent:100,reading:false,cover:'https://img.test/a.jpg'});
 assert.equal(view.cardFacts(fakeCard({width:'40%',known:'false'})).reading,false,'unknown totals are not shown as reading');
 assert.equal(view.cardFacts(fakeCard({width:'250%'})).percent,100);
 assert.equal(view.cardFacts(fakeCard({src:'javascript:alert(1)'})).cover,'');
});

test('decorating cards sets index, percent, cover and the reading class without breaking CSS url()',()=>{
 const cards=[fakeCard({width:'30%',src:'https://img.test/a"b\\c.jpg'}),fakeCard({done:true})];
 view.decorateCards(cards);
 assert.equal(cards[0].props['--i'],'0');assert.equal(cards[1].props['--i'],'1');
 assert.equal(cards[0].props['--p'],'30');assert.equal(cards[1].props['--pi'],'100');
 assert.equal(cards[0].props['--cover'],'url("https://img.test/abc.jpg")');
 assert.ok(cards[0].classes.has('is-reading'));assert.ok(!cards[1].classes.has('is-reading'));
});

test('flow tilts covers by their distance from the center, clamped, with the center on top',()=>{
 // Cards 80px apart; the grid center is at 200, so the card at left 150 (center 200) faces forward.
 const cards=[0,1,2,3].map(i=>fakeCard({left:70+i*80}));
 view.flowTilt({children:cards,getBoundingClientRect:()=>({left:0,width:400})});
 assert.deepEqual(cards.map(c=>c.props['--fd']),['-1.000','0.000','1.000','1.000']);
 assert.equal(cards[1].props['--fa'],'0.000');
 assert.deepEqual(cards.map(c=>Number(c.props['--fz'])),[99,100,99,98]);
});

test('flow starts with the first book and retains the chosen card when its viewport changes',()=>{
 const context={window:{Event}};
 require('node:vm').runInNewContext(fs.readFileSync(require.resolve('../modules/lorefy-library-view.js'),'utf8'),context);
 const view=context.window.LorefyLibraryView;
 const grid={
   dataset:{scene:'flow'},dir:'ltr',scrollLeft:200,clientWidth:320,dispatchEvent(){},
   getBoundingClientRect(){return {left:0,width:this.clientWidth};},
   scrollTo({left,behavior}){assert.equal(behavior,'instant');this.scrollLeft=left;}
 };
 grid.children=[0,1,2].map(i=>Object.assign(fakeCard(),{
   offsetWidth:100,dataset:{},
   getBoundingClientRect:()=>({left:110+100*i-grid.scrollLeft,width:100})
 }));
 view.flowTilt(grid);
 assert.equal(grid.dataset.index,'0');
 grid.scrollLeft=100;
 view.flowTilt(grid);
 assert.equal(grid.dataset.index,'1');
 grid.clientWidth=520;
 view.flowTilt(grid);
 assert.equal(grid.dataset.index,'1');
 assert.equal(grid.children[1].props['--distance'],'0.000');
 assert.equal(grid.children[1].dataset.center,'true');
});

test('new views ship in their own stylesheet in every bundle, after the profile styles',()=>{
 for(const root of ['','ios-web/','ios/App/App/public/']){
  const css=fs.readFileSync(root+'styles/lorefy-library-views.css','utf8');
  assert.match(css,/is-flow-view/);assert.match(css,/is-stack-view/);assert.match(css,/is-mosaic-view/);
 }
 const index=fs.readFileSync('index.html','utf8');
 assert.ok(index.indexOf('styles/lorefy-library-views.css')>index.indexOf('styles/lorefy-profile-styles.css'));
 assert.match(fs.readFileSync('sw.js','utf8'),/styles\/lorefy-library-views\.css\?v=20261205-profile-views-v1/);
});

test('profile shelves get the same three views: class, safe cover tint and the flow tilt',()=>{
 const classes=new Set(),box=tiles=>({classList:{toggle:(n,on)=>on?classes.add(n):classes.delete(n)},children:tiles,getBoundingClientRect:()=>({left:0,width:400})});
 const tiles=[fakeCard({src:'https://img.test/a.jpg'}),fakeCard({src:'javascript:alert(1)'})];
 view.decorateTiles(box(tiles),'mosaic');
 assert.deepEqual([...classes],['is-mosaic-view']);
 assert.equal(tiles[0].props['--cover'],'url("https://img.test/a.jpg")');assert.equal(tiles[1].style.getPropertyValue('--cover'),'','unsafe cover URLs never reach CSS');
 const flow=[0,1,2].map(i=>fakeCard({left:70+i*80}));
 view.decorateTiles(box(flow),'flow');
 assert.deepEqual([...classes],['is-flow-view']);assert.equal(flow[1].props['--fd'],'0.000');
 view.decorateTiles(box(tiles),'spines');
 assert.equal(classes.size,0,'old views leave no new-view class behind');
});

test('favorites show as many works as each view lays out',()=>{
 assert.deepEqual(['grid','spines','shelf','showcase','flow','stack','mosaic'].map(view.favoriteLimit),[4,7,4,3,5,4,5]);
});

test('visitors see the owner\'s new view; unknown values still fall back to covers',()=>{
 const appearance=require('../modules/lorefy-public-appearance.js');
 for(const mode of ['flow','stack','mosaic'])assert.equal(appearance.normalize({library_view:mode}).library_view,mode);
 assert.equal(appearance.normalize({library_view:'carousel'}).library_view,'grid');
 assert.match(fs.readFileSync('modules/lorefy-user-discovery.js','utf8'),/\['spines','shelf','showcase','flow','stack','mosaic','podium','prints','index'\]\.includes\(reader\.library_view\)/);
 const sql=fs.readFileSync('supabase/migrations/20261202180000_public_library_views.sql','utf8');
 for(const guard of ['auth.uid() is not null','p.id=auth.uid()','not p.is_private','private.author_has_blocked_viewer','private.reader_has_blocked_author'])assert.ok(sql.includes(guard),guard);
 assert.match(sql,/library_view in \('spines','shelf','showcase','flow','stack','mosaic'\)/);
});

test('profile-only views survive public projection and cannot replace a private library layout',()=>{
 const appearance=require('../modules/lorefy-public-appearance.js');
 const sql=fs.readFileSync('supabase/migrations/20261213010000_profile_portrait_options.sql','utf8');
 for (const [mode,limit] of [['podium',3],['prints',7],['index',6]]) {
   assert.equal(view.favoriteLimit(mode),limit);
   assert.equal(appearance.normalize({library_view:mode}).library_view,mode);
   assert.equal(view.pageOptions('ar').some(option=>option.mode===mode),false);
   assert.equal(view.savedPageMode({getItem:()=>mode}),'flow');
   assert.ok(sql.includes("'"+mode+"'"));
 }
});

test('the small-library centering rules leave the flow view alone', () => {
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'styles/lorefy-design-system.css'), 'utf8');
  const rules = css.split('\n').filter(line => /lf-library-grid[^{]*:has\(> \.lf-library-card:(nth-child\(2\)|first-child):last-child\)/.test(line));
  assert.equal(rules.length, 2);
  // Centering the flex row pushes covers past the scroll start, so two works never sit in place.
  rules.forEach(rule => assert.match(rule, /:not\(\.is-flow-view\)/));
});
