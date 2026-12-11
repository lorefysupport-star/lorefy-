const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const growth = fs.readFileSync(path.join(root, 'modules/lorefy-growth-features.js'), 'utf8');

test('character poster headings keep the work name on its own line', () => {
  const share = require('../modules/lorefy-share-composer');
  const model = share.normalize({kind:'top',subject:'characters',title:'أفضل ١٠ شخصيات',subtitle:'Demon Slayer: Kimetsu no Yaiba'});
  const chosen = share.settings({format:'story'});
  const written = [];
  const context = new Proxy({
    fillText(value, x, y) { written.push({value, direction:this.direction, y}); },
    measureText(value) { return {width:value.length*10}; }
  },{get:(target,key)=>key in target?target[key]:()=>{}});
  share.draw(context,model,chosen,{plan:share.plan(model,chosen,0),images:[]},share.palette(chosen),'ar');
  const title = written.find(row=>row.value===model.title);
  const subtitle = written.find(row=>row.value===model.subtitle);
  assert.ok(title.y<subtitle.y);
  assert.equal(title.direction,'rtl');
  assert.equal(subtitle.direction,'ltr');
});

test('an incomplete cast stops reporting loading after the final retry', () => {
  const part = growth.slice(growth.indexOf('  function characterLoadStatus('), growth.indexOf('  function openCharacterPage('));
  const context = {characterSourceLabel:()=> 'Source', uiText:(ar)=>ar};
  vm.runInNewContext(part, context);
  assert.match(context.characterLoadStatus({}, false, 0), /جاري/);
  assert.doesNotMatch(context.characterLoadStatus({}, false, 2), /جاري/);
  assert.match(context.characterLoadStatus({}, false, 2), /المتاح/);
  assert.equal(context.characterLoadStatus({}, true, 2), 'Source');
});

test('work display titles prefer English over native script and Arabic aliases', () => {
  const part = growth.slice(growth.indexOf('  function isSupportedDisplayTitle('), growth.indexOf('  function mlLists('));
  const context = {};
  vm.runInNewContext(part, context);
  assert.equal(context.mlTitleOf({title:'Demon Slayer: Kimetsu no Yaiba', ar:'鬼滅の刃'}), 'Demon Slayer: Kimetsu no Yaiba');
  assert.equal(context.mlTitleOf({title:'Dragon Ball', ar:'دراغون بول'}), 'Dragon Ball');
});

test('saved character-list titles resolve from the current work without changing rankings', () => {
  const part = growth.slice(growth.indexOf('  function clLists('), growth.indexOf('  function clSave('));
  const context = {K_CLISTS:'lists', read:()=>[{mid:'ds',title:'鬼滅の刃',chars:[{id:'tanjiro'}]}], mlWorkBy:()=>({title:'Demon Slayer'}), mlTitleOf:w=>w.title};
  vm.runInNewContext(part, context);
  const result = context.clLists();
  assert.equal(result[0].title,'Demon Slayer');
  assert.equal(result[0].chars[0].id,'tanjiro');
});
