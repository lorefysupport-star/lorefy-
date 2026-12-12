const test=require('node:test');
const assert=require('node:assert/strict');
const {sectionWorks,discoveryPool,discoveryBatch}=require('../modules/lorefy-explore-studio.js');
const rows=[
  {id:'a',auth:'Alex',pages:250,st:'مكتمل'},
  {id:'b',auth:'Alex',ch:40,r:4.5,rSrc:'source'},
  {id:'c',auth:'Bea',ch:41,r:5},
  {id:'d',auth:'Chris',pages:251,r:4,rSrc:'source',status:'Completed'},
  {id:'e',auth:'David',ch:0,r:3,rSrc:'source'},
];
const ids=items=>items.map(w=>w.id);
test('exclude owned, dismissed and spotlight works from the next preview',()=>{
  const pool=sectionWorks('for-you',rows.concat({id:'hidden',_discoveryEligible:false}),{},{e:'reading'},[]);
  assert.deepEqual(ids(discoveryPool(pool,[rows[1]],'all')),['a','c','d']);
});
test('picks honor reading length, completion and sourced ratings',()=>{
  assert.deepEqual(ids(discoveryPool(rows,[],'short')),['a','b']);
  assert.deepEqual(ids(discoveryPool(rows,[],'finished')),['a','d']);
  assert.deepEqual(ids(discoveryPool(rows,[],'rated')),['b','d']);
});
test('preview prioritizes different authors and handles small pools and wraparound',()=>{
  assert.deepEqual(ids(discoveryBatch(rows,0)),['a','c','d']);
  assert.deepEqual(ids(discoveryBatch(rows,4)),['e','a','c']);
  assert.deepEqual(ids(discoveryBatch(rows.slice(0,2),1)),['b','a']);
  assert.deepEqual(discoveryBatch([],3),[]);
});
