const test=require('node:test'),assert=require('node:assert/strict');
const {journeyStats,journeyRings,monthStats,weekChallenges,freezeOffer}=require('../modules/lorefy-reader-layout.js');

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

test('the month card recaps the finished month in its first week, then shows this month against the same days before',()=>{
 const log={'2026-11-3':4,'2026-11-20':6,'2026-10-2':2,'2026-10-25':8,'2026-12-1':1,'2026-12-9':3,'2026-11-9':5};
 const recap=monthStats(log,new Date(2026,11,4));
 assert.equal(recap.recap,true);assert.equal(recap.month,10);
 assert.equal(recap.chapters,15);assert.equal(recap.days,3);assert.equal(recap.best,6);assert.equal(recap.bestDate.getDate(),20);
 assert.equal(recap.previous,10,'the whole of October');
 const now=monthStats(log,new Date(2026,11,10));
 assert.equal(now.recap,false);assert.equal(now.month,11);assert.equal(now.chapters,4);
 assert.equal(now.previous,9,'only November 1-10');
 const january=monthStats({'2025-12-31':2},new Date(2026,0,3));
 assert.equal(january.year,2025);assert.equal(january.month,11);assert.equal(january.chapters,2);
 assert.equal(monthStats(null,new Date(2026,2,31)).chapters,0);
});

test('a day frozen with ink bridges the streak without adding to it',()=>{
 const log={'2026-12-4':1,'2026-12-2':2,'2026-12-1':1};
 const now=new Date(2026,11,4,9);
 assert.equal(journeyStats(log,now,6,{},new Set()).streak,1);
 assert.equal(journeyStats(log,now,6,{},new Set(['2026-12-03'])).streak,3);
 assert.equal(freezeOffer(log,now,new Set()),'2026-12-03','offers the missed day right after a read day');
 assert.equal(freezeOffer(log,now,new Set(['2026-12-03'])),null);
 assert.equal(freezeOffer({'2026-12-1':1},now,new Set()),null,'a gap longer than one day is not offered');
 assert.equal(freezeOffer({},now,new Set()),null);
});

test('weekly challenges count reading days and chapters since the week start',()=>{
 const log={'2026-12-4':6,'2026-12-3':5,'2026-11-28':4,'2026-11-27':9};
 const ar=weekChallenges(log,new Date(2026,11,4,9),6),en=weekChallenges(log,new Date(2026,11,4,9),0);
 assert.equal(ar.week,'2026-11-28','Arabic weeks start on Saturday');
 assert.deepEqual(ar.items.map(i=>[i.key,i.value]),[['days3',3],['chapters15',15],['review',null]]);
 assert.equal(en.week,'2026-11-29');
 assert.deepEqual(en.items.slice(0,2).map(i=>i.value),[2,11]);
});
