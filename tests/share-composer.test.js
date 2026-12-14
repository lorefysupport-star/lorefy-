const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function api(extra={}){const scope={module:{exports:{}},...extra};vm.runInNewContext(fs.readFileSync('modules/lorefy-share-composer.js','utf8'),scope);return scope.module.exports;}
test('share fonts are independently selectable and retain valid preferences',()=>{
 const a=api();
 assert.ok(a.fonts.length>=5);
 assert.equal(new Set(a.fonts.map(f=>f.family)).size,a.fonts.length);
 for(const {id} of a.fonts)assert.equal(a.settings({font:id}).font,id);
 assert.equal(a.settings({font:'invalid'}).font,'app');
});
test('single-work cover stays large and clear of the caption',()=>{
 const a=api(),m=a.normalize({kind:'work',title:'Lone Wolf and Cub',items:[{image:'cover.jpg'}]});
 for(const format of ['story','portrait','square']){
  const layouts=a.templates.map(t=>a.plan(m,a.settings({format,template:t.id}),0));
   for(const p of layouts){
   const {image,caption}=p.items[0];
   assert.ok(image.w>=340 && image.h>=500,JSON.stringify(image));
   assert.ok(image.y+image.h<=p.footerY && caption.y+caption.h<=p.footerY);
   assert.ok(image.y+image.h<=caption.y || image.x+image.w<=caption.x);
  }
 }
});
test('new review templates render a deliberate zero and honor all content controls',()=>{
 const a=api(),model=a.normalize({kind:'review',rating:0,title:'Title sample',subtitle:'Genre sample',text:'Reader notes sample',profile:{name:'Reader identity'},items:[{image:'cover.jpg'}]});
 function strings(template,show){
  const all=[],s=a.settings({template,showRating:show,showText:show,showProfile:show});
  const ctx=new Proxy({fillText:value=>all.push(value),measureText:t=>({width:t.length*6}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
  a.draw(ctx,model,s,{plan:a.plan(model,s,0),images:[{naturalWidth:400,naturalHeight:600}]},a.palette(s),'en');
  return all;
 }
 for(const id of a.templates.map(t=>t.id)){
  assert.ok(strings(id,true).includes('0 / 5'));
  assert.ok(strings(id,true).includes('Reader notes sample'));
  assert.ok(strings(id,true).includes('Reader identity'));
  assert.ok(strings(id,false).includes('Title sample'));
  assert.ok(!strings(id,false).some(t=>['0 / 5','Reader notes sample','Reader identity'].includes(t)));
 }
});
test('image exports label the actual page range in the reader language without requiring a byline',()=>{
 const a=api(),model=a.normalize({kind:'list',title:'Books',items:Array.from({length:24},(_,i)=>({name:'Title '+(i+1)}))});
 for(const template of a.templates)for(const [lang,range] of [['ar','٢١–٢٤ من ٢٤'],['en','21–24 of 24']]){
  const all=[],s=a.settings({template:template.id,format:'story',showProfile:false});
  const ctx=new Proxy({fillText:value=>all.push(value),measureText:t=>({width:t.length*6}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
  a.draw(ctx,model,s,{plan:a.plan(model,s,2),images:[]},a.palette(s),lang);
  assert.ok(all.includes(range),template.id+' '+lang);
 }
});

test('nested export mounts inside the active dialog rather than its inert application sibling',()=>{
 const source=fs.readFileSync('modules/lorefy-share-composer.js','utf8');
 const match=source.match(/ function exportMount\(doc,opener\)\{[\s\S]*?\n \}/);
 assert.ok(match,'explicit nested-dialog export mount is required');
 const scope={};vm.runInNewContext(match[0],scope);
 const app={name:'app'},screen={name:'screen'},body={name:'body'};
 const doc={body,querySelector:()=>app,getElementById:()=>screen};
 const dialog={isConnected:true,closest:()=>null};
 assert.equal(scope.exportMount(doc,{closest:()=>dialog}),dialog);
 dialog.closest=()=>({inert:true});assert.equal(scope.exportMount(doc,{closest:()=>dialog}),app);
 dialog.closest=()=>null;dialog.isConnected=false;assert.equal(scope.exportMount(doc,{closest:()=>dialog}),app);
 assert.equal(scope.exportMount(doc,null),app);
 doc.querySelector=()=>null;assert.equal(scope.exportMount(doc,null),screen);
 const openSource=source.slice(source.indexOf(' function open(input)'));
 assert.ok(openSource.includes('exportMount(root.document,previous)'));
 assert.ok(openSource.includes("dialog.addEventListener('keydown',keyboard)"));
 assert.ok(openSource.includes("dialog.removeEventListener('keydown',keyboard)"));
});
test('export model preserves deliberate zero, item order and long lists without invented rows',()=>{
 const a=api(),model=a.normalize({kind:'ranking',rating:0,items:Array.from({length:27},(_,i)=>({id:i,name:'Character '+i,image:'assets/'+i+'.png',rank:i+1}))});
 assert.equal(model.rating,0);assert.equal(model.items.length,27);assert.equal(model.items[26].rank,27);
 assert.equal(a.normalize({rating:null}).rating,null);assert.equal(a.normalize({rating:''}).rating,null);
 assert.equal(a.normalize({items:[null,{name:'Guts',rank:3}]}).items[0].rank,3);
 const image='data:image/png;base64,'+'A'.repeat(9000),withPhoto=a.normalize({profile:{avatar:image},items:[{image}]});assert.equal(withPhoto.items[0].image,image);assert.equal(withPhoto.profile.avatar,image);
});
test('print palettes differ by template and app and custom colors remain supported',()=>{
 const a=api(),theme={background:'#fdeaf2',accent:'#af235a',ink:'#30212a'};
 const printColors=a.templates.map(t=>a.palette(a.settings({template:t.id})).background);
 assert.equal(new Set(printColors).size,a.templates.length);
 assert.equal(a.palette(a.settings({theme:'app'}),theme).background,theme.background);
 assert.equal(a.palette(a.settings({theme:'dawn'}),theme).accent,'#933828');
 const s=a.settings({followTheme:false,background:'#192833',accent:'#82e4c8',ink:'#fafafa'});
 assert.equal(a.palette(s,theme).accent,'#82e4c8');
 assert.equal(a.palette(s,theme).background,'#192833');
 assert.equal(a.palette(s,theme).ink,'#fafafa');
 assert.equal(a.settings({template:'invalid',format:'bad',background:'url(evil)'}).template,'artwork');
 assert.equal(a.settings({template:'__proto__'}).template,'artwork');
});
test('artwork collection leads with a large first cover and keeps rank gaps',()=>{
 const a=api(),model=a.normalize({kind:'top',items:Array.from({length:10},(_,i)=>({name:'Work '+i,rank:i*2+1,image:'image-'+i}))});
 for(const format of ['portrait','story','square']){
  const p=a.plan(model,a.settings({template:'artwork',format}),0),take=format==='square'?7:10;
  assert.equal(p.items.length,take);
  assert.equal(p.pages,format==='square'?2:1);
  assert.equal(p.items[0].kind,'hero');
  assert.ok(p.items[0].image.h>2*p.items[1].image.h);
  assert.equal(p.items[take-1].item.rank,take*2-1);
 }
});
test('four export designs paginate every item and keep every image and text box in frame',()=>{
 const a=api();assert.deepEqual(Array.from(a.templates,t=>t.id),['artwork','light','dark','color']);
 for(const kind of ['work','review','ranking','top','list','quote','post','recap'])for(const template of a.templates)for(const format of ['story','portrait','square'])for(const n of [0,1,3,10,24]){
  const model=a.normalize({kind,items:Array.from({length:n},(_,i)=>({name:'A long title '+i,rank:i+1,image:'assets/'+i+'.jpg'}))}),s=a.settings({template:template.id,format});
  const seen=[];for(let page=0;page<a.pageCount(model,s);page++){
   const plan=a.plan(model,s,page);for(const item of plan.items){seen.push(item.item.rank);for(const r of [item.image,item.caption])assert.ok(r.x>=0&&r.y>=0&&r.x+r.w<=plan.width+.1&&r.y+r.h<=plan.height+.1,JSON.stringify({kind,template:template.id,format,n,r}));}
   assert.ok(plan.items.every(i=>i.caption.y+i.caption.h<=plan.footerY));
  }
  assert.deepEqual(seen,kind==='recap'&&format==='square'?[]:Array.from({length:n},(_,i)=>i+1));
 }
});
test('export fails clearly for a missing selected image and only loads the selected page',async()=>{
 const a=api(),model=a.normalize({kind:'list',items:Array.from({length:27},(_,i)=>({name:'Work '+i,image:'assets/'+i+'.jpg'}))}),calls=[];
 const images=await a.loadPage(model,a.settings({template:'journal'}),1,async src=>{calls.push(src);return {naturalWidth:100,naturalHeight:150};});
 assert.equal(calls.length,images.plan.items.length);assert.ok(calls.every(s=>s!=='assets/0.jpg'));
 await assert.rejects(a.loadPage(model,a.settings(),0,async()=>null),e=>e.code==='LOREFY_SHARE_MEDIA_UNAVAILABLE');
});
test('closing an export can unsubscribe auth without skipping other listeners',()=>{
 const scope={window:{}};vm.runInNewContext(fs.readFileSync('backend/lorefy-backend.js','utf8'),scope);const b=scope.window.LorefyBackend;let calls=[];
 let stop=b.onAuth(()=>{calls.push('export');stop();});assert.equal(typeof stop,'function');
 b.onAuth(()=>calls.push('app'));b._emit(null);b._emit(null);assert.deepEqual(calls,['export','app','app']);assert.equal(b._authCbs.length,1);
});
test('work lists, character top lists and review shares enter the same editable export flow',()=>{
 const growth=fs.readFileSync('modules/lorefy-growth-features.js','utf8');
 function extract(name){const start=growth.indexOf('  function '+name+'(');assert.ok(start>=0);const end=growth.indexOf('\n  function ',start+4);return growth.slice(start,end);}
 let saved;const scope={global:{LorefyShareComposer:{open:m=>{saved=m;return m;},currentProfile:()=>({name:'Reader'})}},mlWorkBy:id=>({id,title:id}),mlTitleOf:w=>w.title,mlCoverOf:w=>'cover-'+w.id,
  clCastCache:{work:[]},characterImageUrl:c=>c.img,doc:{querySelector:()=>null},reviewDetailSnapshot:()=>({work:'Berserk',text:'A full review',rating:'0',author:'Reader',handle:'reader',cover:'cover'}),communityCardKey:()=> 'review'};
 vm.createContext(scope);vm.runInContext(extract('mlPoster'),scope);scope.mlPoster({name:'My list',works:Array.from({length:27},(_,i)=>String(i))});assert.equal(saved.items.length,27);assert.equal(saved.kind,'list');
 vm.runInContext(extract('clPoster'),scope);scope.clPoster({mid:'work',title:'Characters',chars:Array.from({length:10},(_,i)=>({name:'Character '+i,img:'image-'+i}))},true);assert.equal(saved.items.length,10);assert.equal(saved.kind,'top');assert.equal(saved.subject,'characters');
 vm.runInContext(extract('openCommunityReviewShareSheet'),scope);scope.openCommunityReviewShareSheet({});assert.equal(saved.kind,'review');assert.equal(saved.rating,0);assert.equal(saved.text,'A full review');
 const app=fs.readFileSync('uploads/files/lorefy-app.js','utf8');assert.ok(app.includes('const exportBoard=board=>window.LorefyShareComposer.open'));assert.ok(app.includes('kind:"work",title:m.title'));
 const community=fs.readFileSync('modules/lorefy-community.js','utf8');assert.ok(community.includes('global.LorefyShareComposer.open({kind:post.kind'));
});
test('legacy art choices select print layouts without loading painted assets',async()=>{
 const a=api(),model=a.normalize({kind:'top',items:[{name:'Work',image:'cover.jpg'}]});
 for(const id of ['moon','ink','nebula','pixel']){
  const calls=[],chosen=a.settings({template:id,theme:'custom',background:'#ff0000'});
  await a.loadPage(model,chosen,0,async src=>{calls.push(src);return {naturalWidth:100,naturalHeight:150};});
  assert.deepEqual(calls,['cover.jpg']);
  assert.equal(a.palette(chosen).background,'#ff0000');
 }
});
