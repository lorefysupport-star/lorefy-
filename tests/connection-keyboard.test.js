const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

function rowFixture() {
  const source=fs.readFileSync(path.join(__dirname,'../uploads/files/lorefy-app.js'),'utf8');
  const start=source.indexOf('mr=()=>{if(!Fo)'),end=source.indexOf(',vr=',start),events=[],closed=[];
  const React={createElement:(type,props,...children)=>({type,props:props||{},children:children.flat(Infinity)})};
  const window={LorefyUserExperience:{ConnectionIdentity:'identity'},LorefyI18n:{connections:()=>({})},dispatchEvent:event=>events.push(event)};
  const context={React,window,Fo:'following',W:'en',_o:0,Ht:1,C:{},X:'X',Vt:[{id:'reader-a',name:'Reader',un:'reader'}],cloudFollowing:[],cloudFollowers:[],Ue:value=>closed.push(value),CustomEvent:class {constructor(type,options){this.type=type;this.detail=options.detail;}}};
  const tree=vm.runInNewContext(source.slice(start,end)+';mr()',context);
  function nodes(node){return !node||typeof node!=='object'?[]:[node,...node.children.flatMap(nodes)];}
  const component=nodes(tree).find(n=>typeof n.type==='function');
  const followed=[];
  return {row:component.type({...component.props,btn:'Follow',onBtn:()=>followed.push(true)}),events,closed,followed};
}

test('the native follow button is independent of the profile opener',()=>{
  const {row,events,closed,followed}=rowFixture();
  assert.equal(row.props.onClick,undefined);
  assert.equal(row.props.onKeyDown,undefined);
  assert.deepEqual(row.children.map(n=>[n.type,n.props.type]),[['button','button'],['button','button']]);
  row.children[1].props.onClick();
  assert.deepEqual(followed,[true]);
  assert.deepEqual(events,[]);
  assert.deepEqual(closed,[]);
});

test('activating the native profile button closes the dialog and opens the reader',()=>{
  const {row,events,closed,followed}=rowFixture();
  row.children[0].props.onClick();
  assert.equal(events[0].type,'lorefy:open-reader-profile');
  assert.equal(events[0].detail.id,'reader-a');
  assert.equal(closed.length,1);
  assert.deepEqual(followed,[]);
});

test('the keyboard patch is scoped and repeatable',()=>{
  const patch=require('../tools/patch-connection-keys.js');
  const source=fs.readFileSync(path.join(__dirname,'../uploads/files/lorefy-app.js'),'utf8');
  assert.equal(patch(source),source);
  assert.throws(()=>patch('unknown renderer'),/Connection renderer not found/);
});
