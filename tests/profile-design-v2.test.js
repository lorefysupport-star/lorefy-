const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');

test('profile activity groups the visible entries by local calendar day and keeps unknown dates separate',()=>{
  const {activityGroups}=require('../modules/lorefy-profile-sections');
  const first={id:'first',ts:new Date(2026,10,29,23,58).getTime()};
  const second={id:'second',ts:new Date(2026,10,29,1,10).getTime()};
  const older={id:'older',ts:new Date(2026,10,28,23,55).getTime()};
  const unknown={id:'unknown',ts:0};
  const groups=activityGroups([first,second,older,unknown],'en');
  assert.deepEqual(groups.map(g=>g.key),['2026-11-29','2026-11-28','undated']);
  assert.deepEqual(groups.map(g=>g.entries),[[first,second],[older],[unknown]]);
  assert.notEqual(activityGroups([first],'ar')[0].label,groups[0].label);
});

test('overview library offers selected reading filters and title-first, tappable work tiles',()=>{
  const vm=require('node:vm'),fs=require('node:fs');
  const h=(type,props,...children)=>({type,props:props||{},children:children.flat().filter(Boolean)});
  const root={React:{createElement:h,Fragment:'fragment'},LorefyI18n:{readingStatusEmpty:()=> 'No works'}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../modules/lorefy-reader-layout.js'),'utf8'),root);
  const actions=[],work={id:'book',title:'A titled cover'};
  const overview=root.LorefyReaderLayout.OverviewLibrary({
    language:'en',statuses:['reading','completed'],selected:'reading',statusLabel:key=>key,
    entries:{book:'reading',other:'completed'},resolveWork:()=>work,cover:()=>'/cover',
    fallback:()=>'',open:next=>actions.push(next.id),onStatus:key=>actions.push(key)
  });
  const walk=n=>!n||typeof n!=='object'?[]:[n,...n.children.flatMap(walk)];
  const nodes=walk(overview),filters=nodes.filter(n=>n.props['aria-pressed']!=null);
  assert.deepEqual(filters.map(n=>n.props['aria-pressed']),[true,false]);
  const tile=nodes.find(n=>n.props['data-reading-work-id']==='book');
  assert.equal(tile.type,'button');
  assert.ok(walk(tile).some(n=>n.type==='strong' && n.children[0]===work.title));
  filters[1].props.onClick();tile.props.onClick();
  assert.deepEqual(actions,['completed','book']);
});
