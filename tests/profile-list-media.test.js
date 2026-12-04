const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),Node=require('./helpers/render-dom');
const source=fs.readFileSync('modules/lorefy-profile-sections.js','utf8');
function harness(){const records=[],root={LorefyPortraitMedia:{mount(holder,p){records.push({holder,p,disposed:false});const r=records.at(-1);return{dispose(){r.disposed=true}}}}},node=(tag,attrs={},children=[])=>new Node(tag,attrs,children);
 const scope={root,node,doc:{documentElement:{lang:'en'}},clean:v=>String(v||'').trim(),safeImage:v=>/^https?:/.test(v||'')?v:''};const start=source.indexOf('  function releaseListImages(');assert.ok(start>=0,'list-owned image cleanup exists');vm.runInNewContext(source.slice(start,source.indexOf('  function identity(',start)),scope);return{...scope,records}}
test('modern list images use the projected item URL rather than viewer custom portraits',()=>{const h=harness();h.root.localStorage={getItem:()=>'{"same":"https://viewer.invalid/private.jpg"}'};h.image({id:'same',name:'Literal name',image:'https://owner.invalid/portrait.jpg'},true);assert.equal(h.records[0].p.src,'https://owner.invalid/portrait.jpg');assert.equal(h.records[0].p.alt,'Literal name');assert.equal(h.records[0].p.language,'en')});
test('decorative envelope previews stay noninteractive inside the folder button',()=>{const h=harness(),n=h.image({name:'One',image:'https://owner.invalid/a.jpg'});assert.equal(h.records[0].p.retry,false);assert.equal(n.querySelectorAll('button').length,0)});
test('the folder tucks the first three images inside one glass pocket',()=>{
 const h=harness(),scope={...h,KINDS:require('../modules/lorefy-profile-sections.js').KINDS,icon:name=>h.node('i',{'data-lucide':name})};
 vm.runInNewContext(source.slice(source.indexOf('  function folderPreview('),source.indexOf('  function chooseListKind(')),scope);
 const folder={kind:'characters',items:['a','b','c','d'].map(name=>({name,image:'https://example.com/'+name+'.jpg'}))};
 const art=scope.folderPreview(folder,true);
 assert.deepEqual(h.records.map(record=>record.p.alt),['a','b','c']);
 assert.ok(h.records.every(record=>record.p.loading==='lazy' && !record.p.retry));
 assert.equal(art.querySelectorAll('.lf-profile-folder-glass').length,1);
 assert.equal(art.querySelector('.lf-profile-folder-covers').querySelectorAll('[data-profile-list-media]').length,3);
 assert.equal(art.querySelectorAll('button').length,0);
 scope.folderPreview(folder);
 scope.folderPreview({kind:'works',items:[]},true);
 assert.equal(h.records.length,3);
});
test('ranked images can place retry externally without changing the row action owner',()=>{const h=harness(),row=h.node('li'),n=h.image({name:'One',image:''},row);assert.equal(h.records[0].p.retryHost,row);assert.equal(h.records[0].p.retry,true);assert.equal(h.records[0].p.src,'');assert.equal(n.attrs['data-profile-list-media'],'1')});
test('list-owned disposal releases only its own media controllers',()=>{const h=harness(),panel=h.node('section'),a=h.image({name:'A'}),b=h.image({name:'B'}),other=h.node('span');other._portraitMedia={dispose(){throw Error('unrelated owner')}};panel.append(a,b,other);h.releaseListImages(panel);assert.ok(h.records.every(r=>r.disposed))});
test('list images release on view replacement, hidden overview, account change and detached page',()=>{assert.match(source,/function replacePanel\(state/);assert.match(source,/releaseListImages\(state.panel\)/);assert.match(source,/releaseListImages\(results\)/);assert.match(source,/releaseListImages\(entry.row\)/);assert.match(source,/if \(tab==='overview'\) releaseListImages\(state.panel\)/)});
test('selected rows keep their image when reordered and result retry is separate from Add',()=>{assert.match(source,/image\(item,row\)/);assert.match(source,/image\(entry,true\)/);assert.match(source,/lf-profile-list-select/);assert.match(source,/select.disabled=chosen/);assert.match(source,/entry.row.remove\(\);selectedNodes.delete/)});
test('ranked list media uses an explicit retry host instead of a map index',()=>{assert.doesNotMatch(source,/\.map\(image\)/);assert.match(source,/image\(item,true\)/)});
test('retry positioning preserves 36px editor artwork and native 44px targets',()=>{const css=fs.readFileSync('styles/lorefy-cover-media.css','utf8');assert.match(css,/\.lf-profile-list-image>.lf-portrait-retry\{[^}]*calc\(50% - 22px\)/);assert.match(css,/\.lf-profile-ranked-list\.is-editing>li>.lf-portrait-retry\{[^}]*inset-inline-start:24px/);assert.match(css,/\.lf-profile-list-image\[data-profile-list-media\]/)});
