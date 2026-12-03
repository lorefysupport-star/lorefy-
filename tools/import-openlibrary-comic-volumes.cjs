'use strict';
// Numbered collected volumes (trade paperbacks, French "tomes") of Wikidata comic series, from the Open Library search API (CC0).
// --fetch <dir> --wikidata <wikidata comics snapshot.json>  queries each notable series by title and creator;
// --input <snapshot.json>  writes new volume records and uploads/lorefy-comic-series.js (series -> ordered volumes).
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {compactRecord,featuresRuntime}=require('./build-runtime-catalog');
const policy=require('../modules/lorefy-catalog-policy');
const identity=require('../modules/lorefy-catalog-identity');
const {previousLog}=require('./fix-comic-types.cjs');
const root=path.resolve(__dirname,'..');
const UA={'User-Agent':'LorefyCatalog/1.0 (lorefysupport@gmail.com)'};
const FIELDS='key,title,author_name,cover_i,first_publish_year,edition_count';
const WORDS=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
// "Saga, Vol. 3", "Lucky Luke, tome 34", "Saga, Volume Five", "The Walking Dead, Book Two"; issues (#58) and box sets are not volumes.
const VOLUME=new RegExp('^[\\s,:.\\-–(]*(?:vol(?:ume)?\\.?|tome|book|t\\.)\\s*(\\d{1,3}|'+WORDS.join('|')+')\\b\\)?(.*)$','i');
const NOT_VOLUME=/compendium|omnibus|int[ée]grale|deluxe|absolute|box(?:ed)? set|coffret|collection|#|nº|n°/i;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const key=t=>identity.normalizeText(t).replace(/^the /,'');

async function getJson(url){
 for(let t=0;t<4;t++){
  const r=await fetch(url,{headers:UA,signal:AbortSignal.timeout(60000)}).catch(()=>null);
  if(r&&r.ok)return r.json();
  await sleep(2000*(t+1));
 }
 throw Error('Open Library request failed: '+url);
}
// Notable series (3+ Wikipedia articles) that name a creator, from the Wikidata comics snapshot.
function seriesFrom(wikidata){
 const label={},creator={};
 for(const [id,lang,value] of wikidata.labels)if(lang==='en'||!label[id])label[id]=label[id]&&lang!=='en'?label[id]:value;
 for(const [id,p,,name] of wikidata.props)if(['P50','P170','P58','P110'].includes(p)&&name)(creator[id]=creator[id]||new Set()).add(name);
 return Object.entries(wikidata.core).filter(([id,c])=>c.s>=3&&creator[id]&&label[id]&&c.classes.some(x=>['Q14406742','Q838795','Q1004'].includes(x)))
  .map(([id])=>({id,title:label[id],author:[...creator[id]][0],authors:[...creator[id]].slice(0,4)})).sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
}
async function fetchSnapshot(dir,wikidataPath){
 const series=seriesFrom(JSON.parse(fs.readFileSync(wikidataPath,'utf8'))),results=[];
 fs.mkdirSync(dir,{recursive:true});
 for(const s of series){
  const q='title:"'+s.title.replace(/"/g,'')+'" author:('+s.authors.map(a=>'"'+a.replace(/"/g,'')+'"').join(' OR ')+')';
  const j=await getJson('https://openlibrary.org/search.json?q='+encodeURIComponent(q)+'&fields='+FIELDS+'&limit=200');
  results.push({series:s.id,docs:j.docs||[]});
  await sleep(500);
 }
 fs.writeFileSync(path.join(dir,'snapshot.json'),JSON.stringify({retrievedAt:new Date().toISOString(),series,results}));
 console.log(JSON.stringify({series:series.length,docs:results.reduce((n,r)=>n+r.docs.length,0)}));
}

// Volume number of an Open Library title within a series, or 0.
function volumeOf(seriesTitle,title){
 const s=key(seriesTitle),t=String(title||'').replace(/^the\s+/i,'');
 if(!s||!key(t).startsWith(s)||NOT_VOLUME.test(title))return 0;
 // The shortest original prefix that normalizes to the series name ("X-Men:" for "x men"), ending at a word boundary.
 let end=1;
 while(end<=t.length&&!(key(t.slice(0,end))===s&&!/[\p{L}\p{N}]/u.test(t[end]||'')))end++;
 const m=t.slice(end).match(VOLUME);
 if(!m)return 0;
 const n=/^\d+$/.test(m[1])?Number(m[1]):WORDS.indexOf(m[1].toLowerCase());
 return n>0?n:0;
}

function plan(snapshot,catalog){
 const byId=new Map(catalog.map(r=>[String(r.id),r])),byOl=new Map(),exact=new Map();
 // The full title: canonical keys drop volume numbers, which would merge every volume into one record.
 const exactKey=(title,auth)=>identity.normalizeText(title)+'|'+identity.normalizeText(auth);
 for(const r of catalog){
  const m=String(r.id).match(/ol(\d+)w/i);if(m)byOl.set('OL'+m[1]+'W',r);
  if(r.auth&&!exact.has(exactKey(r.title,r.auth)))exact.set(exactKey(r.title,r.auth),r);
 }
 const info=new Map(snapshot.series.map(s=>[s.id,s])),seriesOut={},newRows=[],taken=new Set();
 for(const {series:sid,docs} of snapshot.results){
  const s=info.get(sid),home=byId.get('wd-'+sid);
  if(!s||home&&home.type!=='كوميكس')continue;
  // One work per volume number: the one with a cover and the most editions (usually the original-language release).
  const best=new Map(),numbered=docs.filter(doc=>volumeOf(s.title,doc.title));
  // "Book Two" hardcovers collect two "Vol." trades; when a series has volumes, its books would clash with them.
  const book=doc=>/\bbook\b/i.test(doc.title)&&!/\bvol|\btome\b/i.test(doc.title);
  const hasVolumes=numbered.some(doc=>!book(doc));
  // Translations reuse the numbers ("SAGA - Tome 1"); prefer the numbering word most of the series uses.
  const tome=doc=>/tome/i.test(doc.title),french=numbered.filter(tome).length*2>numbered.length;
  for(const doc of numbered){
   const n=volumeOf(s.title,doc.title),k=String(doc.key||'').split('/').pop();
   if(!/^OL\d+W$/.test(k)||hasVolumes&&book(doc))continue;
   const score=(doc.cover_i?1e7:0)+(tome(doc)===french?1e6:0)+(Number(doc.edition_count)||0),prev=best.get(n);
   if(!prev||score>prev.score)best.set(n,{doc,k,score});
  }
  const entries=[];
  for(const [n,{doc,k}] of [...best].sort((a,b)=>a[0]-b[0])){
   const title=String(doc.title).trim(),auth=(doc.author_name||[]).slice(0,2).join(', ');
   const cover=doc.cover_i?'https://covers.openlibrary.org/b/id/'+doc.cover_i+'-L.jpg':'';
   let hit=byOl.get(k)||auth&&exact.get(exactKey(title,auth));
   if(hit&&(hit.type!=='كوميكس'||taken.has(hit.id)))continue;
   if(!hit){
    if(!cover||taken.has('ol-'+k))continue;
    hit={id:'ol-'+k,title,ar:'',auth,type:'كوميكس',yr:Number(doc.first_publish_year)||0,vol:n,
     genres:home&&home.genres&&home.genres.length?home.genres:['Comics'],tags:home&&home.tags||[],
     catalogLevel:'volume',metadataOnly:true,source:'Open Library',pl:home&&home.pl&&home.pl!=='Wikidata'?home.pl:'Open Library',
     sourceUrl:'https://openlibrary.org/works/'+k,sourceLicense:'CC0',r:0,rSrc:'',ch:0,pages:0,st:'',synopsis:'',sourceCoverUrl:cover,
     _apiDynamic:true,_apiSource:'Open Library',_apiSourceId:k};
    if(policy.isExcludedWork(hit)||policy.isExplicitWork(hit)||policy.isAiGeneratedWork(hit))continue;
    newRows.push(hit);
   }
   taken.add(hit.id);
   entries.push([n,hit.id,hit.title,Number(hit.yr)||0,hit.sourceCoverUrl||'']);
  }
  if(entries.length>=2)seriesOut[sid]=[s.title,String(home&&home.ar||'').replace(/\s*\([^)]*\)$/,''),entries,s.author];
 }
 return {series:seriesOut,newRows};
}

function writeOutputs(snapshotPath){
 const payload=fs.readFileSync(snapshotPath,'utf8'),snapshot=JSON.parse(payload);
 if(!Array.isArray(snapshot.results)||!Array.isArray(snapshot.series))throw Error('Invalid snapshot');
 const uploads=path.join(root,'uploads'),runtime=path.join(uploads,'catalog-runtime');
 const catalog=fs.readdirSync(runtime).filter(n=>/^lorefy-data-part\d+\.json$/.test(n)).flatMap(n=>JSON.parse(fs.readFileSync(path.join(runtime,n),'utf8')));
 const result=plan(snapshot,catalog),rows=result.newRows.sort((a,b)=>a.id.localeCompare(b.id));
 const maxPart=Math.max(...fs.readdirSync(uploads).filter(n=>/^lorefy-data-part\d+\.js$/.test(n)).map(n=>Number(n.match(/part(\d+)/)[1])));
 const features=featuresRuntime(),added=[];
 for(let start=0;start<rows.length;start+=300){
  const part=maxPart+1+added.length,name='lorefy-data-part'+String(part).padStart(2,'0'),batch=rows.slice(start,start+300);
  const raw=path.join(uploads,name+'.js'),compact=path.join(runtime,name+'.json');
  if(fs.existsSync(raw)||fs.existsSync(compact))throw Error('Refusing to overwrite '+name);
  fs.writeFileSync(raw,'/* Open Library CC0 search metadata: numbered comic volumes. See catalog-sources/openlibrary-comic-volumes.json. */\nwindow.LorefyMangaData=window.LorefyMangaData||[];\nArray.prototype.push.apply(window.LorefyMangaData,'+JSON.stringify(batch)+');\n');
  fs.writeFileSync(compact,JSON.stringify(batch.map(w=>compactRecord(w,features))));added.push(part);
 }
 // Series records without a cover show their first volume's (Explore and publisher pages need a cover).
 const wikidata=require('./import-wikidata-comics.cjs'),seriesCovers=new Map(Object.entries(result.series).filter(([,s])=>s[2][0][4]).map(([sid,s])=>['wd-'+sid,s[2][0][4]]));
 let covered=0;
 for(const part of JSON.parse(fs.readFileSync(path.join(uploads,'catalog-sources','wikidata-comics.json'),'utf8')).parts){
  const name='lorefy-data-part'+String(part).padStart(2,'0'),raw=path.join(uploads,name+'.js');let changed=false;
  const parts=wikidata.readPart(raw).map(w=>w.sourceCoverUrl||!seriesCovers.has(w.id)?w:(changed=true,covered++,Object.assign({},w,{sourceCoverUrl:seriesCovers.get(w.id)})));
  if(changed){wikidata.writePart(raw,parts);fs.writeFileSync(path.join(runtime,name+'.json'),JSON.stringify(parts.map(w=>compactRecord(w,features))));}
 }
 fs.writeFileSync(path.join(uploads,'lorefy-comic-series.js'),'/* Generated by tools/import-openlibrary-comic-volumes.cjs: Wikidata comic series -> numbered Open Library volumes. */\nwindow.LorefyComicSeries='+
  JSON.stringify({schema:1,source:'Wikidata + Open Library',license:'CC0',series:result.series,awards:{},arabic:{}})+';\n');
 const logPath=path.join(uploads,'catalog-sources','openlibrary-comic-volumes.json'),was=previousLog(logPath);
 fs.writeFileSync(logPath,JSON.stringify({source:'Open Library',license:'CC0',
  licenseUrl:'https://openlibrary.org/developers/licensing',series:'Wikidata comic series with 3+ Wikipedia articles and a named creator',
  retrievedAt:snapshot.retrievedAt,inputHash:crypto.createHash('sha256').update(payload).digest('hex'),
  queried:snapshot.series.length,seriesWithVolumes:Object.keys(result.series).length,added:(was.added||0)+rows.length,parts:(was.parts||[]).concat(added),seriesCovers:(was.seriesCovers||0)+covered},null,2)+'\n');
 execFileSync(process.execPath,[path.join(root,'tools','build-catalog-map.js')],{stdio:'inherit'});
 console.log(JSON.stringify({series:Object.keys(result.series).length,volumes:Object.values(result.series).reduce((n,s)=>n+s[2].length,0),added:rows.length,parts:added}));
}

async function main(args){
 const at=flag=>args.includes(flag)?args[args.indexOf(flag)+1]:'';
 if(at('--fetch'))return fetchSnapshot(path.resolve(at('--fetch')),path.resolve(at('--wikidata')));
 if(at('--input'))return writeOutputs(path.resolve(at('--input')));
 throw Error('Use --fetch <dir> --wikidata <snapshot.json> or --input <snapshot.json>');
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={plan,volumeOf,seriesFrom};
