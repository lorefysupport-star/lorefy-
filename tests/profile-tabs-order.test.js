const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync('modules/lorefy-profile-sections.js','utf8');

// Kung's first open of My account: the Favorites title had no class yet, so the tabs landed under it.
test('the profile tabs follow the metrics row before the Favorites title gets its class',()=>{
  const body=source.match(/function barSpot\(identity\) \{[\s\S]*?\n  \}/)[0];
  const barSpot=new Function(body+'\nreturn barSpot;')();
  const head={name:'head'},metrics={name:'metrics',nextSibling:head};
  const identity=classed=>({querySelector:selector=>selector.includes('top-works-head')?(classed?head:null):selector.includes('metrics')?metrics:null});
  assert.equal(barSpot(identity(false)),head);
  assert.equal(barSpot(identity(true)),head);
  metrics.nextSibling=null;
  assert.equal(barSpot(identity(false)),null);
  // A changed profile header is put right before it is painted, not a frame later.
  assert.match(source,/if \(misplaced\) sync\(\);/);
});
