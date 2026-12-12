const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const api=()=>require('../modules/lorefy-library-cinema.js');
test('Library has no decorative book backdrop or extra artwork request',()=>{
 const source=fs.readFileSync('modules/lorefy-library-cinema.js','utf8'),app=fs.readFileSync('uploads/files/lorefy-app.js','utf8'),css=fs.readFileSync('styles/lorefy-library-cinema.css','utf8');
 assert.doesNotMatch(source,/function Backdrop|backdropWork|LorefyHomeCinema\.artwork/);
 assert.doesNotMatch(app,/LorefyLibraryCinema\.Backdrop/);
 assert.doesNotMatch(css,/lf-library-cinema-backdrop/);
});
test('closest unfinished checkpoint respects rows, stored unit and real totals',()=>{
 const rows=['a','b','c','d'].map(id=>({id,m:{id,ch:10,pages:100}}));
 const progress={a:{chapter:7},b:{page:80},c:{chapter:10},d:{volume:1},other:{page:99}};
 assert.equal(api().closestToFinish(rows,progress).work.id,'b');
 assert.equal(api().closestToFinish(rows.slice(2),progress),null);
 assert.equal(api().closestToFinish(rows,{}),null);
});
test('Library checkpoints show saved units and known totals, never fabricate a denominator',()=>{
 assert.equal(api().checkpoint({ch:420},{chapter:218},'en','saved'),'218 / 420 chapters');
 assert.equal(api().checkpoint({pages:412},{page:90},'ar','saved'),'90 / 412 صفحة');
 assert.equal(api().checkpoint({pages:412},{page:90},'ar','saved',true),'الصفحة 90 من 412');
 assert.equal(api().checkpoint({ch:0},{chapter:12},'ar','الفصل 12',true),'الفصل 12');
 assert.equal(api().checkpoint({vol:42},{volume:12},'en','saved'),'12 / 42 volumes');
 assert.equal(api().checkpoint({ch:0},{chapter:12},'en','12 chapters'),'12 chapters');
 assert.equal(api().checkpoint({ch:420},{chapter:0},'en','No checkpoint'),'No checkpoint');
 assert.equal(api().hasTotal({ch:0,pages:0}),false);
});
test('saved-unit percentage never uses a different unit total or exceeds one hundred',()=>{
 assert.equal(api().percentage({pages:400},{page:100}),25);
 assert.equal(api().percentage({ch:200},{chapter:50}),25);
 assert.equal(api().percentage({vol:20},{volume:4}),20);
 assert.equal(api().percentage({ch:200},{page:50}),null);
 assert.equal(api().percentage({ch:0},{chapter:50}),null);
 assert.equal(api().percentage({ch:100},{chapter:150}),100);
 assert.equal(api().percentage({ch:100},{chapter:0}),0);
});
test('Library search remains controlled and clearing returns focus to the input',()=>{
 global.React={useRef:current=>({current}),createElement:(type,props,...children)=>({type,props:props||{},children:children.flat().filter(Boolean)})};
 global.NenIcons={Search:'Search',X:'X'};let query='Berserk';
 const tree=api().Search({value:query,onChange:value=>query=value,language:'en'}),walk=n=>[n,...(n.children||[]).filter(x=>typeof x==='object').flatMap(walk)],nodes=walk(tree);
 const input=nodes.find(n=>n.type==='input');assert.equal(input.props.value,'Berserk');
 let focused=false;
 if(input.props.ref)input.props.ref.current={focus(){focused=true;}};
 input.props.onChange({target:{value:'Dune'}});assert.equal(query,'Dune');
 nodes.find(n=>n.type==='button').props.onClick();assert.equal(query,'');
 assert.equal(focused,true);
});
test('Library cinema is isolated and preserves the four original view modes and adds three',()=>{
 const css=fs.readFileSync('styles/lorefy-library-cinema.css','utf8'),app=fs.readFileSync('uploads/files/lorefy-app.js','utf8'),index=fs.readFileSync('index.html','utf8');
 assert.match(app,/lf-screen-scroll lf-library-page lf-library-cinema/);
 assert.match(app,/window\.LorefyLibraryCinema\.Search/);
 assert.match(css,/\.lf-library-cinema/);assert.doesNotMatch(css,/\.lf-profile-page|\.lf-explore-studio/);
 assert.match(css,/not\(\.is-shelf-view\):not\(\.is-spine-view\):not\(\.is-showcase-view\)/);
 assert.ok(index.indexOf('modules/lorefy-library-cinema.js')<index.indexOf('src="uploads/files/lorefy-app.js'));
 const view=require('../modules/lorefy-library-view.js');assert.deepEqual(view.options('en').map(x=>x.mode),['grid','spines','showcase','shelf','flow','stack','mosaic','podium','prints','index']);
});
test('Library header cancels legacy title padding and absolute layout controls',()=>{
 const css=fs.readFileSync('styles/lorefy-library-cinema.css','utf8');
 assert.match(css,/\.lf-library-cinema-heading h1\{[^}]*padding:0!important/);
 assert.match(css,/\.lf-library-view-switch\{[^}]*position:static!important/);
 assert.match(css,/\.lf-library-cinema \.lf-library-copy>span\{[^}]*direction:ltr!important/);
 assert.match(css,/\.lf-library-copy strong\{[^}]*white-space:normal!important/);
});

test('Library tools expose named format and sort controls with owned format counts',()=>{
 global.React={createElement:(type,props,...children)=>({type,props:props||{},children:children.flat().filter(Boolean)})};
 global.NenIcons={BookOpen:'BookOpen',ArrowDownWideNarrow:'ArrowDownWideNarrow'};
 let format='',order='added';const tree=api().Tools({language:'en',format:'رواية',formats:[{value:'رواية',label:'Novel',count:4}],typeLabel:()=> 'Novel',order,onFormat:value=>format=value,onOrder:value=>order=value});
 const walk=n=>n&&typeof n==='object'?[n,...(n.children||[]).flatMap(walk)]:[],nodes=walk(tree);
 const select=nodes.find(n=>n.props['aria-label']==='Work type');assert.equal(select.props.value,'رواية');
 assert.ok(nodes.some(n=>n.type==='option'&&n.children.includes('Novel · 4')));select.props.onChange({target:{value:''}});assert.equal(format,'');
 nodes.find(n=>n.props['aria-label']==='Sort library').props.onChange({target:{value:'title'}});assert.equal(order,'title');
});

test('the browse button exposes its linked panel and restores focus on keyboard dismissal',()=>{
 global.React={Fragment:'Fragment',createElement:(type,props,...children)=>({type,props:props||{},children:children.flat().filter(Boolean)})};
 let open=false,focused=false;
 const props={language:'ar',open,onOpen:v=>open=v};
 const [format,toggle,hidden]=api().Tools(props).children;
 assert.equal(format.props.className,'lf-library-format-field');
 assert.notEqual(format.props.hidden,true);
 assert.equal(toggle.props['aria-controls'],hidden.props.id);
 assert.equal(hidden.props.hidden,true);
 toggle.props.onClick();assert.equal(open,true);
 const [,expanded,panel]=api().Tools({...props,open}).children;
 assert.equal(expanded.props['aria-expanded'],true);assert.equal(panel.props.hidden,false);
 panel.props.onKeyDown({key:'Escape',currentTarget:{ownerDocument:{getElementById:id=>id===toggle.props.id&&{focus(){focused=true;}}}},stopPropagation(){}});
 assert.equal(open,false);assert.equal(focused,true);
});
test('Library heading has a named add action and summary can reset active filters',()=>{
 global.React={createElement:(type,props,...children)=>({type,props:props||{},children:children.flat().filter(Boolean)})};global.NenIcons={Plus:'Plus'};
 let adds=0,resets=0;const heading=api().Heading({language:'en',onExplore:()=>adds++});
 const action=heading.children.find(n=>n.type==='button');assert.equal(action.props['aria-label'],'Add work');action.props.onClick();assert.equal(adds,1);
 const summary=api().Summary({count:2,total:9,language:'en',filtered:true,onReset:()=>resets++});
 summary.children.find(n=>n.type==='button').props.onClick();assert.equal(resets,1);
});

test('an empty Library sizes its row from the message instead of overflowing a book-height track',()=>{
 const css=fs.readFileSync('styles/lorefy-library-refined.css','utf8');
 const rule=css.match(/\.lf-library-grid:has\(>\s*\.lf-library-empty\)\s*\{([^}]+)\}/);
 assert.ok(rule,'empty layouts need their own content-sized row');
 assert.match(rule[1],/grid-auto-rows:\s*auto\s*!important/);
 assert.match(rule[1],/align-items:\s*start\s*!important/);
});

test('Library heading counts the shelf with Arabic number agreement',()=>{
 const count=api().shelfCount;
 assert.equal(count(1,false),'عمل واحد في رفّك');assert.equal(count(2,false),'عملان في رفّك');
 assert.equal(count(7,false),'7 أعمال في رفّك');assert.equal(count(14,false),'14 عملًا في رفّك');
 assert.equal(count(100,false),'100 عمل في رفّك');assert.equal(count(103,false),'103 أعمال في رفّك');assert.equal(count(150,false),'150 عملًا في رفّك');
 assert.equal(count(1,true),'1 work on your shelf');assert.equal(count(14,true),'14 works on your shelf');
});
test('the All view leads with the closest-to-finish work among those being read',()=>{
 const src=fs.readFileSync('modules/lorefy-library-cinema.js','utf8');
 assert.match(src,/props\.status==='all'\?closestToFinish\(results\.filter\(function\(row\)\{return row\.st===props\.readingStatus;\}\)/);
 assert.match(fs.readFileSync('uploads/files/lorefy-app.js','utf8'),/CheckpointLink,\{pick:libraryModel\.checkpointPick,language:W,onOpen:T,cover:I,fallback:legalCoverOf,onCoverError:R\}/);
});
test('library at a glance counts chapters read and names only real genres, merged across languages',()=>{
 const labels={Fantasy:['خيال','Fantasy'],'خيال':['خيال','Fantasy'],Drama:['دراما','Drama']};
 const genreLabel=(g,lang)=>labels[g]?labels[g][lang==='en'?1:0]:g;
 const rows=[{id:'a',m:{ch:10,genres:['Fantasy','Long Strip']}},{id:'b',m:{pages:300,genres:['خيال','Drama']}},{id:'c',m:{genres:['Arabic']}}];
 const s=api().libraryStats(rows,{a:{chapter:7},b:{page:90}},genreLabel,'ar');
 assert.equal(s.chapters,7,'pages are not chapters');
 assert.deepEqual(s.genres,['خيال','دراما']);
});
test('the format mix keeps four formats and folds the rest into one share',()=>{
 const f=(value,count)=>({value,label:value,count});
 assert.deepEqual(api().formatShares([f('a',1),f('b',5),f('c',0)]).map(x=>x.value),['b','a']);
 const many=api().formatShares([f('a',6),f('b',5),f('c',4),f('d',3),f('e',2),f('g',1)]);
 assert.deepEqual(many.map(x=>[x.value,x.count]),[['a',6],['b',5],['c',4],['d',3],['other',3]]);
});
