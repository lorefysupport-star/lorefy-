'use strict';
// Fantasy and science-fiction novel series from Wikidata (CC0), with Open Library (CC0) covers.
// --fetch <dir>  saves the raw snapshot; --input <dir> writes new catalog parts and uploads/lorefy-series-catalog.js.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {compactRecord,featuresRuntime}=require('./build-runtime-catalog');
const policy=require('../modules/lorefy-catalog-policy');
const identity=require('../modules/lorefy-catalog-identity');
const {previousLog}=require('./fix-comic-types.cjs');
const root=path.resolve(__dirname,'..');
const UA={'User-Agent':'LorefyCatalog/1.0 (lorefysupport@gmail.com)'};
const GENRES={Q132311:'Fantasy',Q24925:'Science Fiction'};
const AWARDS={Q255032:'hugo',Q266012:'nebula',Q898527:'world-fantasy',Q607354:'locus-fantasy',Q2576795:'locus-sf',Q708830:'clarke'};
// Literary work, written work, novel, novella, book, collection; films, episodes, comics and editions are left out.
const BOOK=new Set(['Q7725634','Q47461344','Q8261','Q149537','Q571','Q108329152']);
const NOT_BOOK=new Set(['Q11424','Q21191270','Q1004','Q3331189','Q1980247','Q202866','Q506240','Q61220733','Q100269041','Q116048824','Q17517379','Q3464665','Q20650540','Q2831984','Q14406742','Q1667921','Q277759','Q13593966','Q13137339']);
const coreQuery=genre=>`SELECT ?w ?s ?ord WHERE { ?w p:P179 ?st. ?st ps:P179 ?s; pq:P1545 ?ord. ?w wdt:P136/wdt:P279? wd:${genre}. }`;
const detailQuery=ids=>`SELECT ?x ?type ?en ?ar ?auth ?date ?ol ?award WHERE { VALUES ?x { ${ids.map(x=>'wd:'+x).join(' ')} }
 OPTIONAL{?x wdt:P31 ?type} OPTIONAL{?x rdfs:label ?en FILTER(LANG(?en)="en")} OPTIONAL{?x rdfs:label ?ar FILTER(LANG(?ar)="ar")}
 OPTIONAL{?x wdt:P50 ?a. ?a rdfs:label ?auth FILTER(LANG(?auth)="en")} OPTIONAL{?x wdt:P577 ?date} OPTIONAL{?x wdt:P648 ?ol}
 OPTIONAL{?x wdt:P166 ?award VALUES ?award { ${Object.keys(AWARDS).map(x=>'wd:'+x).join(' ')} }} }`;
const SERIAL=/^(?:مانجا|مانهوا|مانها|لايت نوفل|ويب نوفل)$/;
const VOLUME=/(?:,|:|\s)\s*Vol(?:ume|\.)?\s*\d+$/i;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const qid=v=>String(v&&v.value||v||'').replace('http://www.wikidata.org/entity/','');
const clean=v=>String(v||'').replace(/<[^>]*>/g,' ').replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,300);

async function sparql(query){
 for(let t=0;t<4;t++){
  const r=await fetch('https://query.wikidata.org/sparql?format=json',{method:'POST',signal:AbortSignal.timeout(90000),
   headers:{...UA,Accept:'application/sparql-results+json','Content-Type':'application/x-www-form-urlencoded'},body:'query='+encodeURIComponent(query)}).catch(()=>null);
  if(r&&r.ok){try{return JSON.parse(await r.text()).results.bindings;}catch{}}
  await sleep(3000*(t+1));
 }
 throw Error('Wikidata query failed');
}
async function getJson(url){
 for(let t=0;t<4;t++){
  const r=await fetch(url,{headers:UA,signal:AbortSignal.timeout(60000)}).catch(()=>null);
  if(r&&r.ok)return r.json();if(r&&r.status===404)return null;
  await sleep(2000*(t+1));
 }
 return null;
}
async function fetchSnapshot(dir){
 fs.mkdirSync(dir,{recursive:true});
 const core=[];
 for(const [genre,label] of Object.entries(GENRES)){
  for(const b of await sparql(coreQuery(genre)))core.push({w:qid(b.w),s:qid(b.s),ord:b.ord.value,genre:label});
 }
 const details=[];
 for(const ids of [[...new Set(core.map(c=>c.w))],[...new Set(core.map(c=>c.s))]]){
  for(let i=0;i<ids.length;i+=250){
   const rows=await sparql(detailQuery(ids.slice(i,i+250)));
   details.push(...rows.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,qid(v)]))));
  }
 }
 // Wikidata often holds merged Open Library works; follow redirects to the live work.
 const ol=[...new Set(details.map(d=>d.ol).filter(x=>/^OL\d+W$/.test(x||'')))],docs={},redirect={};
 const F='key,cover_i,first_publish_year,subject,number_of_pages_median';
 async function search(list){
  for(let i=0;i<list.length;i+=40){
   const j=await getJson('https://openlibrary.org/search.json?q='+encodeURIComponent('key:('+list.slice(i,i+40).map(x=>'/works/'+x).join(' OR ')+')')+'&fields='+F+'&limit=100');
   for(const d of j&&j.docs||[])docs[d.key.split('/').pop()]=d;
   await sleep(300);
  }
 }
 await search(ol);
 for(const id of ol.filter(x=>!docs[x])){
  let cur=id;
  for(let k=0;k<3;k++){const j=await getJson('https://openlibrary.org/works/'+cur+'.json');if(j&&j.type&&j.type.key==='/type/redirect'&&j.location){cur=j.location.split('/').pop();continue;}break;}
  if(cur!==id)redirect[id]=cur;
  await sleep(150);
 }
 await search([...new Set(Object.values(redirect))].filter(x=>!docs[x]));
 fs.writeFileSync(path.join(dir,'snapshot.json'),JSON.stringify({retrievedAt:new Date().toISOString(),core,details,openLibrary:{docs,redirect}}));
 console.log(JSON.stringify({core:core.length,details:details.length,openLibrary:Object.keys(docs).length}));
}

function aggregate(details){
 const map={};
 for(const r of details){
  const o=map[r.x]||(map[r.x]={id:r.x,types:new Set(),en:'',ar:'',auth:new Set(),date:'',ol:new Set(),awards:new Set()});
  if(r.type)o.types.add(r.type);if(r.en)o.en=clean(r.en);if(r.ar)o.ar=clean(r.ar);if(r.auth)o.auth.add(clean(r.auth));
  if(r.date&&(!o.date||r.date<o.date))o.date=r.date;if(r.ol)o.ol.add(r.ol);if(r.award&&AWARDS[r.award])o.awards.add(AWARDS[r.award]);
 }
 return map;
}
const isBook=w=>!!w&&!!w.en&&/^[\x20-ɏ‘-”…]+$/.test(w.en)&&[...w.types].some(t=>BOOK.has(t))&&![...w.types].some(t=>NOT_BOOK.has(t));
// Literal 1, 2.5 or "3" only: "Book One" or "I" have no reliable numeric order.
const ordinal=v=>/^\d{1,3}(?:\.\d)?$/.test(String(v).trim())?Number(v):null;

function plan(snapshot,catalog){
 const works=aggregate(snapshot.details),{docs,redirect}=snapshot.openLibrary;
 const olDoc=id=>docs[redirect[id]||id]||docs[id];
 const books=new Map(Object.values(works).filter(isBook).map(w=>[w.id,w]));
 const byOl=new Map(),byKey=new Map(),serialKey=new Map(),exact=new Map(),usedHits=new Set();
 const exactKey=(title,auth)=>identity.canonicalWorkKey(title)+'|'+identity.normalizeText(auth);
 for(const r of catalog){
  if(r.auth&&!exact.has(exactKey(r.title,r.auth)))exact.set(exactKey(r.title,r.auth),r);
  // Manga and light-novel volumes are catalogued as literary works too; AniList and MangaDex own those formats.
  if(SERIAL.test(r.type)){const k=identity.canonicalWorkKey(r.title);(serialKey.get(k)||serialKey.set(k,[]).get(k)).push(r);continue;}
  if(!/^(?:كتاب|رواية)$/.test(r.type))continue;
  const m=String(r.id).match(/ol(\d+)w/i);if(m)byOl.set('OL'+m[1]+'W',r);
  const k=identity.canonicalWorkKey(r.title);(byKey.get(k)||byKey.set(k,[]).get(k)).push(r);
 }
 const genreOf=new Map();for(const c of snapshot.core)if(!genreOf.has(c.w))genreOf.set(c.w,c.genre);
 const idFor=new Map(),newRows=[];
 for(const b of books.values()){
  const yr=Number(b.date.slice(0,4))||0,auth=[...b.auth][0]||'';
  let hit=null;
  for(const o of b.ol){hit=byOl.get(o)||byOl.get(redirect[o]);if(hit)break;}
  if(!hit&&auth)hit=(byKey.get(identity.canonicalWorkKey(b.en))||[]).find(r=>identity.sameWork({id:'wd-'+b.id,title:b.en,auth,yr,type:'رواية'},Object.assign({},r,{type:'رواية'}),{}));
  // Same title and author with a distant year: an edition date, not a different book.
  const same=auth&&exact.get(exactKey(b.en,auth));
  if(!hit&&same&&/^(?:كتاب|رواية)$/.test(same.type))hit=same;
  if(hit&&!usedHits.has(hit.id)){usedHits.add(hit.id);idFor.set(b.id,{id:hit.id,existing:hit});continue;}
  if(hit)continue;// a second Wikidata entity for a work already matched (translation, duplicate item)
  if(same||VOLUME.test(b.en)||auth&&(serialKey.get(identity.canonicalWorkKey(b.en))||[]).some(r=>identity.sameWork({id:'wd-'+b.id,title:b.en,auth,yr,type:r.type},r,{})))continue;
  const doc=[...b.ol].map(olDoc).find(Boolean);
  const subjects=(doc&&doc.subject||[]).filter(s=>/^[A-Za-z ,'-]{3,40}$/.test(s)&&!/fiction$/i.test(s)).slice(0,6);
  const work={id:'wd-'+b.id,wikidataId:b.id,title:b.en,ar:b.ar||'',auth,type:b.types.has('Q108329152')?'كتاب':'رواية',yr:yr||Number(doc&&doc.first_publish_year)||0,
   genres:[genreOf.get(b.id)||'Fantasy'].concat(subjects),pages:Number(doc&&doc.number_of_pages_median)||0,
   sourceCoverUrl:doc&&doc.cover_i?'https://covers.openlibrary.org/b/id/'+doc.cover_i+'-L.jpg':'',
   catalogLevel:'work',metadataOnly:true,source:'Wikidata',pl:'Wikidata',sourceUrl:'https://www.wikidata.org/wiki/'+b.id,sourceLicense:'CC0',
   r:0,rSrc:'',ch:0,vol:0,st:'',synopsis:'',_apiDynamic:true,_apiSource:'Wikidata',_apiSourceId:b.id};
  if(policy.isExcludedWork(work)||policy.isExplicitWork(work)||policy.isAiGeneratedWork(work))continue;
  idFor.set(b.id,{id:work.id,work});newRows.push(work);
 }
 const series={},awards={};
 const seriesLabels=works;
 for(const c of snapshot.core){
  const target=idFor.get(c.w),n=ordinal(c.ord);if(!target||n===null)continue;
  const s=series[c.s]||(series[c.s]=new Map());
  if(!s.has(n))s.set(n,target);
 }
 const out={};
 for(const [sid,entries] of Object.entries(series)){
  const label=seriesLabels[sid];
  if(entries.size<2||!label||!label.en)continue;
  const list=[...entries].sort((a,b)=>a[0]-b[0]).map(([,t])=>t.work||t.existing);
  // The usual author lets the work page recognise curated copies titled "Series: Book".
  const authors=list.map(w=>w.auth).filter(Boolean),author=authors.sort((a,b)=>authors.filter(x=>x===b).length-authors.filter(x=>x===a).length)[0]||'';
  out[sid]=[label.en,label.ar||'',[...entries].sort((a,b)=>a[0]-b[0]).map(([n,t])=>{
   const w=t.work||t.existing;return [n,t.id,w.title,Number(w.yr)||0,w.sourceCoverUrl||''];
  }),author];
 }
 for(const b of books.values()){const t=idFor.get(b.id);if(t&&b.awards.size)awards[t.id]=[...b.awards].sort();}
 // The build keeps a record's own Arabic title; this only fills empty ones.
 const arabic={};for(const b of books.values()){const t=idFor.get(b.id);if(t&&t.existing&&b.ar)arabic[t.id]=b.ar;}
 return {newRows,series:out,awards,arabic};
}

function readCatalog(){
 const dir=path.join(root,'uploads/catalog-runtime');
 return fs.readdirSync(dir).filter(n=>/^lorefy-data-part\d+\.json$/.test(n)).flatMap(n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8')));
}

function writeOutputs(snapshotPath){
 const payload=fs.readFileSync(snapshotPath,'utf8'),snapshot=JSON.parse(payload);
 if(!Array.isArray(snapshot.core)||!Array.isArray(snapshot.details)||!snapshot.openLibrary)throw Error('Invalid snapshot');
 const uploads=path.join(root,'uploads'),runtime=path.join(uploads,'catalog-runtime');
 const known=new Set(readCatalog().map(r=>String(r.id)));
 const result=plan(snapshot,readCatalog());
 const rows=result.newRows.filter(r=>!known.has(r.id)).sort((a,b)=>a.id.localeCompare(b.id));
 const files=fs.readdirSync(uploads).filter(n=>/^lorefy-data-part\d+\.js$/.test(n));
 const maxPart=Math.max(...files.map(n=>Number(n.match(/part(\d+)/)[1])));
 const features=featuresRuntime(),added=[];
 for(let start=0;start<rows.length;start+=300){
  const part=maxPart+1+added.length,name='lorefy-data-part'+String(part).padStart(2,'0'),batch=rows.slice(start,start+300);
  const raw=path.join(uploads,name+'.js'),compact=path.join(runtime,name+'.json');
  if(fs.existsSync(raw)||fs.existsSync(compact))throw Error('Refusing to overwrite '+name);
  fs.writeFileSync(raw,'/* Wikidata CC0 fantasy and science-fiction novels; Open Library CC0 covers. See catalog-sources/wikidata-fantasy-series.json. */\nwindow.LorefyMangaData=window.LorefyMangaData||[];\nArray.prototype.push.apply(window.LorefyMangaData,'+JSON.stringify(batch)+');\n');
  fs.writeFileSync(compact,JSON.stringify(batch.map(w=>compactRecord(w,features))));added.push(part);
 }
 fs.writeFileSync(path.join(uploads,'lorefy-series-catalog.js'),'/* Generated by tools/import-wikidata-series.cjs from Wikidata (CC0). Loaded on demand by modules/lorefy-book-series.js. */\nwindow.LorefySeriesCatalog='+
  JSON.stringify({schema:1,source:'Wikidata',license:'CC0',series:result.series,awards:result.awards,arabic:result.arabic})+';\n');
 const sourceDir=path.join(uploads,'catalog-sources');fs.mkdirSync(sourceDir,{recursive:true});
 const logPath=path.join(sourceDir,'wikidata-fantasy-series.json'),was=previousLog(logPath);
 fs.writeFileSync(logPath,JSON.stringify({source:'Wikidata',license:'CC0',
  licenseUrl:'https://www.wikidata.org/wiki/Wikidata:Licensing',covers:'Open Library Covers API (CC0 metadata; images remain the publishers\')',
  retrievedAt:snapshot.retrievedAt,queries:Object.keys(GENRES).map(coreQuery),inputHash:crypto.createHash('sha256').update(payload).digest('hex'),
  added:(was.added||0)+rows.length,series:Object.keys(result.series).length,awarded:Object.keys(result.awards).length,parts:(was.parts||[]).concat(added)},null,2)+'\n');
 require('node:child_process').execFileSync(process.execPath,[path.join(root,'tools','build-catalog-map.js')],{stdio:'inherit'});
 console.log(JSON.stringify({added:rows.length,parts:added,series:Object.keys(result.series).length,awarded:Object.keys(result.awards).length,arabic:Object.keys(result.arabic).length}));
}

async function main(args){
 const at=flag=>args.includes(flag)?args[args.indexOf(flag)+1]:'';
 if(at('--fetch'))return fetchSnapshot(path.resolve(at('--fetch')));
 if(at('--input'))return writeOutputs(path.resolve(at('--input')));
 throw Error('Use --fetch <dir> or --input <snapshot.json>');
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={plan,ordinal};
