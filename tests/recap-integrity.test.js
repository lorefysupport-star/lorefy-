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
});
test('annual target is explicitly saved, never inferred from completed chapters',()=>{
  assert.doesNotMatch(source,/Math\.ceil\(Math\.max\(chYear/);
  assert.match(source,/lorefy\.user\.readingGoal\.v1/);
});
