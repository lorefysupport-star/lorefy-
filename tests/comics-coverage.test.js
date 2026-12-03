const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function catalog(){
 const calls=[],store=new Map();
 const window={document:{readyState:'loading',addEventListener(){}},location:{hostname:'lorefy.app',search:''},
  localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},setTimeout,clearTimeout,
  LOREFY_REMOTE_CATALOG:{enabled:true,providers:{anilist:false,mangaDex:false,googleBooks:false,bookBrainz:false,wikidata:false,gcd:false,openLibrary:true}},
  fetch:async url=>{const u=new URL(url);calls.push(u);return new Response(JSON.stringify({docs:u.searchParams.get('q').includes('subject:')?
   [{key:'/works/OL999W',title:'Saga',subject:['Comics and graphic novels']}]:
   [{key:'/works/OL998W',title:'Saga',subject:['Fiction'] }]}));}};
 vm.runInNewContext(fs.readFileSync('modules/lorefy-api-catalog.js','utf8'),{window,URL,URLSearchParams,AbortController});
 return {api:window.LorefyApiCatalog,calls,window};
}
test('comic searches reach a comic-specific source query, not a general novel hit',async()=>{
 const h=catalog(),r=await h.api.search('Saga','Comics');
 assert.match(h.calls[0].searchParams.get('q'),/subject:/);
 assert.match(h.calls[0].searchParams.get('q'),/Saga/);
 assert.equal(r.works.length,1);assert.equal(r.works[0].type,'كوميكس');
});
test('all-format search includes the dedicated comics pass while preserving literary matches',async()=>{
 const h=catalog(),r=await h.api.search('Saga','All');
 assert.ok(h.calls.some(u=>u.searchParams.get('q').includes('subject:')));
 assert.ok(r.works.some(w=>w.type==='كوميكس'));
 assert.ok(r.works.some(w=>w.type==='رواية'));
 assert.equal(h.calls.filter(u=>u.searchParams.get('q').includes('subject:')).length,1);
});
test('plain book search keeps its existing query and does not force a comic format',async()=>{
 const h=catalog();await h.api.search('Saga','Book');
 assert.equal(h.calls[0].searchParams.get('q'),'Saga');
});
test('comic title punctuation is literal rather than a Solr field or group',async()=>{
 const h=catalog();await h.api.search('Batman: White Knight (DC)','Comics');
 const q=h.calls[0].searchParams.get('q');
 assert.ok(q.includes('Batman\\:'));assert.ok(q.includes('\\(DC\\)'));
});
test('long comic queries retain the full title within the gateway limit',async()=>{
 const title='The illustrated adventures of a wandering reader through distant cities and forgotten lands';
 const h=catalog();await h.api.search(title,'Comics');
 const q=h.calls[0].searchParams.get('q');assert.ok(q.length<=160);assert.ok(q.includes(title));
});
test('Wikidata comics import fills creators, publisher, year, genres and a free cover, and leaves out manga and adult comics',()=>{
 const {plan}=require('../tools/import-wikidata-comics.cjs');
 const prop=(x,p,v,label)=>[x,p,v,label||''];
 const snapshot={core:{Q1:{s:40,classes:['Q14406742']},Q2:{s:9,classes:['Q725377']},Q3:{s:5,classes:['Q14406742']},Q4:{s:5,classes:['Q14406742']},Q5:{s:5,classes:['Q725377']}},
  labels:[['Q1','fr','Blake et Mortimer'],['Q1','en','Blake and Mortimer'],['Q1','ar','بليك ومورتيمر'],['Q2','fr','Persepolis'],['Q3','en','Ninja Scroll'],['Q4','en','Lust'],['Q5','en','Already There']],
  props:[prop('Q1','P50','Q9','Edgar P. Jacobs'),prop('Q1','P123','Q8','Dargaud'),prop('Q1','P136','Q7','adventure comic'),prop('Q1','P577','1946-09-26T00:00:00Z'),prop('Q1','P582','1977-01-01T00:00:00Z'),
   prop('Q2','P170','Q6','Marjane Satrapi'),prop('Q2','P577','2000-01-01T00:00:00Z'),prop('Q2','P18','http://commons.wikimedia.org/wiki/Special:FilePath/Persepolis%20cover.jpg'),
   prop('Q3','P495','Q17','Japan'),prop('Q4','P136','Q5','erotic comics'),prop('Q5','P648','OL5W')],
  openLibrary:{docs:{OL6W:{key:'/works/OL6W',cover_i:12}},redirect:{OL5W:'OL6W'}}};
 const result=plan(snapshot,[{id:'wd-Q1',title:'Blake and Mortimer',ar:'Blake and Mortimer',type:'كوميكس'},{id:'ol-OL6W',title:'Already There',type:'كوميكس'}]);
 const shell=result.updates['wd-Q1'];
 assert.equal(shell.title,'Blake and Mortimer');assert.equal(shell.ar,'بليك ومورتيمر');assert.equal(shell.auth,'Edgar P. Jacobs');assert.equal(shell.yr,1946);
 assert.equal(shell.publisher,'Dargaud');assert.equal(shell.st,'مكتملة');assert.deepEqual(shell.genres,['Comics','Adventure']);assert.ok(shell.tags.includes('Dargaud'));
 assert.deepEqual(result.newRows.map(w=>w.id),['wd-Q2'],'Japanese series, an erotic comic and an Open Library duplicate are left out');
 const added=result.newRows[0];
 assert.equal(added.title,'Persepolis','a French label is used when there is no English one');assert.deepEqual(added.genres,['Comics','Graphic Novel']);
 assert.equal(added.catalogLevel,'work');assert.equal(added.sourceCoverUrl,'https://commons.wikimedia.org/wiki/Special:FilePath/Persepolis%20cover.jpg?width=480');
 assert.equal(added.r,0);assert.equal(added.ch,0);assert.equal(added.sourceLicense,'CC0');assert.equal(added.isAdult,undefined);
});
test('compact runtime preserves imported series/source boundaries and missing-media policy',()=>{
 const {compactRecord,featuresRuntime}=require('../tools/build-runtime-catalog');
 const record={id:'wd-Q2515',title:'Kick-Ass',type:'Comics',wikidataId:'Q2515',catalogLevel:'series',metadataOnly:true,source:'Wikidata',sourceUrl:'https://www.wikidata.org/wiki/Q2515',sourceLicense:'CC0',genres:[],r:0};
 const c=compactRecord(record,featuresRuntime());
 for(const key of ['catalogLevel','metadataOnly','wikidataId','source','sourceUrl','sourceLicense'])assert.equal(c[key],record[key],key);
});
test('bundled comics source is indexed, bounded and never fabricates content classification, reading totals or cover rights',()=>{
 const manifest=JSON.parse(fs.readFileSync('uploads/catalog-sources/wikidata-comics.json','utf8'));
 const index=JSON.parse(fs.readFileSync('uploads/catalog-search-index.json','utf8'));
 const records=manifest.parts.flatMap(part=>JSON.parse(fs.readFileSync('uploads/catalog-runtime/lorefy-data-part'+part+'.json','utf8')));
 assert.ok(records.length>2000);assert.equal(manifest.count,records.length);
 assert.equal(new Set(records.map(w=>w.id)).size,records.length);
 const indexed=new Set(index.records.map(r=>r[1]));
 // Manga confirmed by MangaUpdates (tools/fix-comic-types.cjs) keep their corrected type.
 const retyped=new Map(JSON.parse(fs.readFileSync('uploads/catalog-sources/comic-type-fixes.json','utf8')).fixes.map(f=>[f[0],f[2]]));
 for(const w of records){assert.ok(indexed.has(w.id));assert.equal(w.type,retyped.get(w.id)||'كوميكس');assert.match(w.catalogLevel,/^(?:series|work)$/);assert.equal(w.sourceLicense,'CC0');
  assert.equal(w.metadataOnly,true);assert.equal(w.r,0);assert.equal(w.ch,0);assert.equal(w.isAdult,undefined);
  assert.match(w.sourceCoverUrl,/^(?:$|https:\/\/covers\.openlibrary\.org\/|https:\/\/commons\.wikimedia\.org\/wiki\/Special:FilePath\/)/);
  assert.ok(w.sourceUrl.endsWith(w.wikidataId));}
});
