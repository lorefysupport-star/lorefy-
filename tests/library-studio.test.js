const test=require('node:test'), assert=require('node:assert/strict');
const {LorefyShelves:studio}=require('../modules/lorefy-library-studio.js');
const api=require('../modules/lorefy-library-cinema.js');
const vm=require('node:vm'),fs=require('node:fs');
function account(){
  const values=new Map(),state=[];
  const win={LorefyLibraryCinema:api,localStorage:{getItem:key=>values.get(key),setItem:(k,v)=>values.set(k,v)},
    React:{useMemo:fn=>fn(),useState(init){if(!state.length)state.push(init());return [state[0],v=>state[0]=v];}}};
  vm.runInNewContext(fs.readFileSync('modules/lorefy-library-studio.js','utf8'),{window:win});
  const active={current:'a'},props={progress:{},readingStatus:'reading'};
  return {win,active,props,render:()=>win.LorefyShelves.useShelves(active.current,null,props,active)};
}
const row={id:'one',st:'reading',m:{auth:'Ursula Le Guin',ch:100},format:'novel'};
test('manual shelves use stable work IDs and do not alter the library',()=>{
  const shelf={ids:['one']};
  assert.ok(studio.matches(row,shelf,{}));
  assert.equal(studio.matches({...row,id:'other'},shelf,{}),false);
  assert.equal(row.st,'reading');
});
test('smart shelves intersect rules and react to progress changes',()=>{
  const app=account(),shelf={smart:true,author:'le guin',status:'reading',format:'novel',min:75};
  const s=app.render();
  assert.equal(s.test(row,shelf),false);
  app.props.progress.one={chapter:75};
  assert.equal(s.test(row,shelf),true);
  assert.equal(s.test({...row,st:'read'},shelf),false);
  assert.equal(s.test({...row,format:'comic'},shelf),false);
  assert.equal(s.test(row,s.near),true);
  app.props.progress.one={chapter:100};
  assert.equal(s.test(row,s.near),false);
});
test('shelf membership survives a reload and old callbacks cannot write as a different reader',()=>{
  const app=account(),a=app.render();
  a.update({list:[{id:'g1',name:'Trip',ids:['one']}]});
  app.active.current='b';
  a.update({list:[]});
  assert.equal(app.render().list.length,0);
  assert.equal(app.win.LorefyShelves.load('a')[0].name,'Trip');
  app.win.localStorage.setItem('lorefy.library.groups.v1:b','bad data');
  assert.equal(app.win.LorefyShelves.load('b').length,0);
});
test('manual order moves only selected IDs and leaves other rows stable',()=>{
  const ids=['one','two','three'],next=studio.move(ids,2,0);
  assert.deepEqual(next,['three','one','two']);
  assert.deepEqual(ids,['one','two','three']);
  assert.deepEqual(studio.ordered(['a','one','b','three','two'].map(id=>({id})),next).map(r=>r.id),['three','one','two','a','b']);
  assert.equal(studio.move(ids,0,-1),ids);
});
