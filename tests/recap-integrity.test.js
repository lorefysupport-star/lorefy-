const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync('modules/lorefy-growth-features.js','utf8');
test('month map fills each month against the busiest one and leaves future months empty',()=>{
  const start=source.indexOf('  function wrBuildMonthMap('),end=source.indexOf('  wrStats =',start);
  const scope={el:(tag,attrs,children)=>({tag,attrs,children,appendChild(node){(this.children||=[]).push(node);}}),wrNumber:String,uiText:(ar)=>ar};
  vm.runInNewContext(source.slice(start,end),scope);
  const tiles=scope.wrBuildMonthMap([{name:'a',label:'a',total:0},{name:'b',label:'b',total:20,now:true},{name:'c',label:'c',total:90,future:true}]).children;
  assert.equal(tiles[0].children[0].attrs.style,'height:0%');
  assert.equal(tiles[1].children[0].attrs.style,'height:100%','a future month never sets the scale');
  assert.match(tiles[1].attrs.class,/is-best/);assert.match(tiles[1].attrs.class,/is-now/);
  assert.match(tiles[2].attrs.class,/is-future/);assert.equal(tiles[2].children[2].attrs.text,'—');
  assert.equal(tiles[2].children[0].attrs.style,'height:0%');
  assert.equal(tiles[1].children.at(-1).attrs['data-lucide'],'feather');
  assert.ok(!tiles[2].children.some(n=>n?.attrs['data-lucide']));
});
test('annual target is explicitly saved, never inferred from completed chapters',()=>{
  assert.doesNotMatch(source,/Math\.ceil\(Math\.max\(chYear/);
  assert.match(source,/lorefy\.user\.readingGoal\.v1/);
});

test('monthly recap counts each local day once and excludes future activity',()=>{
  const start=source.indexOf('  function wrEntryValue(');
  const end=source.indexOf('  function wrTopKey(',start);
  const scope={Date,uiText:(_,en)=>en,doc:{documentElement:{lang:'en'}}};
  vm.runInNewContext(source.slice(start,end),scope);
  const month=scope.wrMonthStats({
    '2026-11-30':14,'2026-12-1':3,'2026-12-01':3,'2026-12-03':{chapters:5},
    '2026-12-04':-1,'2026-12-12':99,'2027-1-1':40
  },new Date(2026,11,11));
  assert.equal(month.chapters,8);
  assert.equal(month.daysActive,2);
  assert.equal(month.bestDayValue,5);
  assert.equal(month.activity.length,31);
  assert.equal(month.activity[11],null);
  assert.equal(month.title,'December 2026');
  assert.equal(month.key,'2026-12');
});
