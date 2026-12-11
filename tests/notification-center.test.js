const test=require('node:test'),assert=require('node:assert/strict');
const api=()=>require('../modules/lorefy-notification-center.js');
test('all interaction types have distinct categories and bilingual copy',()=>{
 const c=api();for(const [event,category] of [['post_like','likes'],['review_like','likes'],['post_reply','replies'],['review_reply','replies'],['post_mention','mentions'],['comment_mention','mentions'],['follow','follows']]){
  const row={kind:event==='follow'?'follow':'',data:{event,actorName:'Nora'}};
  assert.equal(c.category(row),category);assert.ok(c.copy(row,'en').body.includes('Nora'));assert.ok(c.copy(row,'ar').title);
 }
});
test('filtering keeps read history, isolates mentions and never mutates source order',()=>{
 const c=api(),rows=[{id:'old',kind:'follow',read_at:'x',created_at:'2026-01-01'},
 {id:'new',kind:'mention',created_at:'2026-11-13'},{id:'new',kind:'mention',created_at:'2026-11-13'}];
 assert.deepEqual(c.select(rows,'all').map(x=>x.id),['new','old']);
 assert.deepEqual(c.select(rows,'unread').map(x=>x.id),['new']);
 assert.equal(c.select(rows,'mentions').length,1);assert.equal(rows[0].id,'old');
});
test('unknown payloads are plain text, not synthesized links or HTML',()=>{
 const c=api(),row={title:'<script>',body:'literal',kind:'system'};
 assert.deepEqual(c.copy(row,'en'),{title:'<script>',body:'literal'});assert.equal(c.category(row),'other');
});

function dom(){
 class Element{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attributes={};this.listeners={};this._text='';this.hidden=false;}
  get textContent(){return this._text;}set textContent(value){this._text=value;this.children=[];}
  appendChild(n){if(n.parentElement)n.remove();this.children.push(n);n.parentElement=this;return n;}
  insertBefore(n,before){if(n.parentElement)n.remove();const at=this.children.indexOf(before);this.children.splice(at<0?this.children.length:at,0,n);n.parentElement=this;}
  insertAdjacentElement(where,n){const p=this.parentElement,index=p.children.indexOf(this);p.children.splice(index+(where==='afterend'?1:0),0,n);n.parentElement=p;}
  remove(){const p=this.parentElement;if(p)p.children.splice(p.children.indexOf(this),1);this.parentElement=null;}
  setAttribute(k,v){this.attributes[k]=String(v);}getAttribute(k){return this.attributes[k]??null;}
  addEventListener(k,fn){this.listeners[k]=fn;}
  querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
  querySelectorAll(selector){const matches=n=>selector[0]==='.'?String(n.className||'').split(' ').includes(selector.slice(1)):n.tagName===selector.toUpperCase();return this.children.flatMap(n=>[...(matches(n)?[n]:[]),...n.querySelectorAll(selector)]);}
 }
 const doc={createElement:tag=>new Element(tag)},page=doc.createElement('main');page.appendChild(doc.createElement('header'));return {doc,page};
}

test('relative timestamps advance without replacing a notification row or its focused control',()=>{
 const {doc,page}=dom(),previous=global.document;global.document=doc;
 try{
  let time='1m ago';const props={page,rows:[{id:'one',created_at:'2026-11-13T00:00:00Z',data:{event:'post_like',actorName:'Nora'}}],language:'en',time:()=>time,refresh(){},older(){},open(){},hasOlder:false};
  api().render(props);const row=page._lfInboxCenter.rows.get('one');assert.equal(row.time.textContent,'1m ago');
  time='4m ago';api().render(props);assert.equal(page._lfInboxCenter.rows.get('one').button,row.button);
  assert.equal(row.time.textContent,'4m ago');assert.match(row.button.getAttribute('aria-label'),/4m ago/);
 }finally{global.document=previous;}
});

test('inbox refresh stays focusable and ignores activation while busy',()=>{
 const {doc,page}=dom(),previous=global.document;global.document=doc;
 try{
  let calls=0;
  const props={page,rows:[],language:'en',refresh(){calls++;},hasOlder:false};
  api().render({...props,loading:true});
  const refresh=page._lfInboxCenter.refresh;
  assert.equal(refresh.getAttribute('aria-disabled'),'true');
  assert.ok(!refresh.disabled);
  refresh.listeners.click();
  assert.equal(calls,0);
  api().render(props);
  assert.equal(refresh.getAttribute('aria-disabled'),'false');
  refresh.listeners.click();
  assert.equal(calls,1);
 }finally{global.document=previous;}
});

test('rows fall into Today, Yesterday, This Week and Earlier by local day',()=>{
 const c=api(),now=new Date(2026,11,5,9,0).getTime();
 assert.equal(c.bucket(new Date(2026,11,5,0,5).toISOString(),now),'today');
 assert.equal(c.bucket(new Date(2026,11,4,23,0).toISOString(),now),'yesterday');
 assert.equal(c.bucket(new Date(2026,11,1).toISOString(),now),'week');
 assert.equal(c.bucket(new Date(2026,10,20).toISOString(),now),'earlier');
 assert.equal(c.bucket('not a date',now),'earlier');
});

test('likes on one item group into one row; replies and other items stay apart',()=>{
 const c=api(),now=new Date(2026,11,5,12).getTime(),at=h=>new Date(2026,11,5,h).toISOString();
 const like=(id,name,reviewId,h)=>({id,created_at:at(h),data:{event:'review_like',actorName:name,reviewId}});
 const rows=c.select([like('a','Nora','r1',11),like('b','Sara','r1',10),like('c','Omar','r1',9),like('d','Nora','r2',8),
  {id:'e',created_at:at(7),data:{event:'review_comment',actorName:'Ali',reviewId:'r1'}}],'all');
 const list=c.entries(rows,now);
 assert.deepEqual(list.map(e=>e.items.map(r=>r.id).join('')),['abc','d','e']);
 assert.equal(list[1].key,'d','a lone row keeps its own id');
 const en=c.sentence(list[0],'en'),ar=c.sentence(list[0],'ar');
 assert.equal(en.name+en.action,'Nora and 2 others liked your review');
 assert.equal(ar.name+ar.action,'Nora و2 آخرون أعجبتهم مراجعتك');
 assert.equal(c.sentence(c.entries(rows.slice(0,2),now)[0],'en').name,'Nora and Sara');
});

test('opening a grouped row hands every receipt id to the inbox',()=>{
 const {doc,page}=dom(),previous=global.document;global.document=doc;
 try{
  let opened=null;const now=new Date().toISOString();
  const rows=['x','y'].map((id,i)=>({id,created_at:now,data:{event:'follow',actorName:i?'Sara':'Nora'}}));
  api().render({page,rows,language:'en',time:()=>'1m',refresh(){},older(){},open:item=>{opened=item;},hasOlder:false});
  const record=[...page._lfInboxCenter.rows.values()];assert.equal(record.length,1);
  record[0].button.listeners.click();assert.deepEqual([...opened.groupIds].sort(),['x','y']);
  assert.match(record[0].button.getAttribute('aria-label'),/^(Nora and Sara|Sara and Nora) started following you · 1m/);
 }finally{global.document=previous;}
});

test('a reader photo covers the initial, and only https photos are used',()=>{
 const {doc,page}=dom(),previous=global.document;global.document=doc;
 try{
  const now=new Date().toISOString(),row=(id,actor_avatar)=>({id,created_at:now,actor_avatar,data:{event:'review_comment',actorName:'Nora',reviewId:id}});
  api().render({page,rows:[row('a','https://cdn/a.png'),row('b','javascript:alert(1)')],language:'en',time:()=>'1m',refresh(){},older(){},open(){},hasOlder:false});
  const mark=id=>page._lfInboxCenter.rows.get(id).avatar.querySelector('.lf-inbox-monogram');
  assert.equal(mark('a').textContent,'N');assert.equal(mark('a').querySelector('img').src,'https://cdn/a.png');
  assert.equal(mark('b').querySelector('img'),null);
 }finally{global.document=previous;}
});

test('alerts the app makes itself carry English text and show it in English',()=>{
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../uploads/files/lorefy-app.js'),'utf8');
 assert.match(source,/type:"chapter",txt:`[^`]*`,txtEn:`Chapter alerts are on for \$\{n\.title\}/);
 assert.match(source,/type:"like",txt:`[^`]*`,txtEn:`Your review of \$\{m\.title\} is published`/);
 assert.match(source,/W==="en"&&r\.txtEn\?r\.txtEn:r\.txt/);
 assert.match(source,/r\.time==="[^"]*"\?uiText\(W,"[^"]*","Now"\)/);
});
