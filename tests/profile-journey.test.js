const test=require('node:test'),assert=require('node:assert/strict');
const {journeyStats,journeyRings}=require('../modules/lorefy-reader-layout.js');

test('reading journey counts streak, weeks, calendar, goal and busiest weekday from the read log',()=>{
 const log={'2026-12-2':4,'2026-12-01':2,'2026-11-30':{chapters:3},'2026-11-25':5,'2025-12-1':9,bad:7};
 const s=journeyStats(log,new Date(2026,11,2,18),6,{2026:100});
 assert.equal(s.streak,3);
 assert.equal(s.week,9);assert.equal(s.lastWeek,5);
 assert.equal(s.cells[0].date.getDay(),6,'Arabic calendar columns start on Saturday');
 assert.equal(s.cells.at(-1).date.getDate(),2,'the last cell is today');
 assert.equal(s.cells.length%7,5,'the current week is partial');
 assert.equal(s.active,4);assert.equal(s.total,14);
 assert.equal(s.yearTotal,14,'other years and malformed keys are ignored');
 assert.equal(s.goal,100);
 assert.equal(s.bestDay,3,'Wednesday has the most chapters');
 assert.deepEqual(s.cells.slice(-1).map(c=>c.level),[4]);
});

test('reading journey survives an empty or missing log',()=>{
 const s=journeyStats(null,new Date(2026,11,2),0,null);
 assert.equal(s.streak,0);assert.equal(s.active,0);assert.equal(s.goal,0);assert.equal(s.bestDay,-1);
 assert.equal(s.cells[0].date.getDay(),0,'English calendar columns start on Sunday');
 assert.ok(s.cells.every(c=>c.level===0));
});

test('a streak still counts when today has no reading yet',()=>{
 const s=journeyStats({'2026-12-1':1,'2026-11-30':1},new Date(2026,11,2),6,{});
 assert.equal(s.streak,2);
});

test('journey rings measure the goal, the weekly pace and reading days',()=>{
 const log={'2026-12-2':4,'2026-12-01':2,'2026-11-30':{chapters:3},'2026-11-25':5};
 const s=journeyStats(log,new Date(2026,11,2,18),6,{2026:520});
 assert.equal(s.daysWeek,3);
 assert.deepEqual(journeyRings(s),[{key:'goal',pct:3,empty:false},{key:'week',pct:90},{key:'days',pct:43}],'pace is the goal over 52 weeks: 9 of 10');
 const none=journeyRings(journeyStats(log,new Date(2026,11,2,18),6,{}));
 assert.equal(none[0].empty,true);assert.equal(none[0].pct,0);
 assert.equal(none[1].pct,100,'without a goal, last week is the pace and is capped at 100');
 assert.equal(journeyRings(journeyStats(null,new Date(2026,11,2),6,null))[1].pct,0);
});
