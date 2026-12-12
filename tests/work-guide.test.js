const test = require('node:test');
const assert = require('node:assert/strict');
const {summarize,windowFor,chapterIndex} = require('../modules/lorefy-work-guide.js').LorefyWorkGuide;

test('chapter guide ignores notes, invalid scores and chapters outside this work', () => {
  const rows = [[1,0],[2,5],[2,3.5],[3,4.25],[4,6],[5,5],[6,4.25],[7,5],[1.5,4]];
  assert.deepEqual(summarize(rows.map(([chapter,rating])=>({chapter,rating})),6),[
    {number:5,count:1,score:5},{number:2,count:2,score:4.25},
    {number:3,count:1,score:4.25},{number:6,count:1,score:4.25}
  ]);
});

test('chapter index includes the next chapter and clamps the last page', () => {
  assert.deepEqual(windowFor(420,317),[301,350]);
  assert.deepEqual(windowFor(420,421),[401,420]);
  assert.deepEqual(windowFor(1,0),[1,1]);
  assert.deepEqual(windowFor(100,50),[1,50]);
  assert.deepEqual(windowFor(100,51),[51,100]);
});

test('directory counts the current range, last partial group and completed works', () => {
  const groups=chapterIndex(417,316);
  assert.equal(groups.length,9);
  assert.equal(groups[6].done,16);
  assert.deepEqual(groups[6].rows[1],{part:31,start:311,end:320,done:6,count:10});
  assert.equal(groups[8].count,17);
  assert.equal(chapterIndex(5,5)[0].done,5);
});
test('directory respects missing chapters and removes duplicate catalogue rows', () => {
  const groups=chapterIndex(120,15,[11,11,6,19,105,124,0]);
  assert.deepEqual(groups.map(g=>[g.start,g.end,g.count,g.done]),[[6,19,3,2],[105,105,1,0]]);
  assert.deepEqual(chapterIndex(100,0,[]),[]);
});
