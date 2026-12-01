const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const h=(type,props,...children)=>({type,props:props||{},children:children.flat().filter(Boolean)});
const read=name=>fs.readFileSync(name,'utf8');

test('recent activity keeps opening and image recovery separate, with the title in the open target',()=>{
  const root={React:{createElement:h},LorefyCoverMedia:'cover'};
  vm.runInNewContext(read('modules/lorefy-reader-layout.js'),root);
  const work={id:'book',title:'A reading milestone',type:'novel'},opened=[];
  const section=root.LorefyReaderLayout.RecentActivity({language:'en',works:[work],cover:()=>'/cover.webp',
    fallback:()=>'/fallback.webp',typeLabel:()=> 'Novel',open:value=>opened.push(value)});
  const cover=section.children[1].children[0],retry=h('button',{className:'lf-cover-retry'});
  const {children:[target,retrySibling]}=cover.props.render(h('span',{}),retry);
  assert.equal(target.type,'button');
  assert.equal(target.children[1].children[0].children[0],work.title);
  assert.equal(retrySibling,retry);
  target.props.onClick();
  assert.deepEqual(opened,[work]);
});

test('owner follower row has separate native controls without mixing profile opening and follow',()=>{
  const source=read('uploads/files/lorefy-app.js');
  const start=source.indexOf('r=({u:o,btn:n,onBtn:s,active:d})=>');
  assert.notEqual(start,-1);
  const end=source.indexOf('\n;return React.createElement("div",{onClick:()=>Ue(null)',start);
  const actions=[];
  const row=vm.runInNewContext('('+source.slice(start+2,end)+')',{
    React:{createElement:h},window:{LorefyUserExperience:{ConnectionIdentity:'identity'},dispatchEvent:event=>actions.push(event.detail.id)},
    Ue:()=>actions.push('close'),CustomEvent:function(_,options){this.detail=options.detail;}
  })({u:{id:'reader',un:'reader'},btn:'Follow',onBtn:()=>actions.push('follow')});
  assert.deepEqual(row.children.map(node=>node.type),['button','button']);
  row.children[1].props.onClick();
  assert.deepEqual(actions,['follow']);
  row.children[0].props.onClick();
  assert.deepEqual(actions,['follow','close','reader']);
});
