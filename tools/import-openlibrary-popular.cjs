'use strict';
// Most-read genre novels (all time and 2015-2026) and Project Gutenberg links from the Open Library search API (CC0).
// --fetch <dir> saves the raw snapshot; --input <snapshot.json> writes new catalog parts and uploads/lorefy-free-reads.js.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {compactRecord,featuresRuntime}=require('./build-runtime-catalog');
const policy=require('../modules/lorefy-catalog-policy');
const identity=require('../modules/lorefy-catalog-identity');
const {previousLog}=require('./fix-comic-types.cjs');
const root=path.resolve(__dirname,'..');
const UA={'User-Agent':'LorefyCatalog/1.0 (lorefysupport@gmail.com)'};
const FIELDS='key,title,author_name,first_publish_year,cover_i,subject,edition_count,ratings_average,ratings_count,readinglog_count,id_project_gutenberg,number_of_pages_median';
const GENRES={fantasy:'Fantasy',science_fiction:'Science Fiction',horror:'Horror',romance:'Romance',mystery:'Mystery'};
const QUERIES=Object.keys(GENRES).flatMap(subject=>[
 {genre:GENRES[subject],q:'subject:'+subject,sort:'editions',pages:3},
 {genre:GENRES[subject],q:'subject:'+subject+' first_publish_year:[2015 TO 2026]',sort:'readinglog',pages:3}
]).concat([{genre:'',q:'id_project_gutenberg:*',sort:'editions',pages:20}]);
const SERIAL=/^(?:مانجا|مانهوا|مانها|لايت نوفل|ويب نوفل|كوميكس)$/;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

async function getJson(url){
 for(let t=0;t<4;t++){
  const r=await fetch(url,{headers:UA,signal:AbortSignal.timeout(60000)}).catch(()=>null);
  if(r&&r.ok)return r.json();
  await sleep(2000*(t+1));
 }
 throw Error('Open Library request failed: '+url);
}
async function fetchSnapshot(dir){
 fs.mkdirSync(dir,{recursive:true});
 const results=[];
 for(const query of QUERIES){
  for(let page=1;page<=query.pages;page++){
   const j=await getJson('https://openlibrary.org/search.json?q='+encodeURIComponent(query.q)+'&sort='+query.sort+'&fields='+FIELDS+'&limit=100&page='+page);
   results.push({genre:query.genre,q:query.q,docs:j.docs||[]});
   await sleep(400);
  }
 }
 fs.writeFileSync(path.join(dir,'snapshot.json'),JSON.stringify({retrievedAt:new Date().toISOString(),queries:QUERIES,results}));
 console.log(JSON.stringify({pages:results.length,docs:results.reduce((n,r)=>n+r.docs.length,0)}));
}

const latinOrArabic=t=>/^[\x20-ɏ‘-”…؀-ۿ]+$/.test(t);
// Lowest number is the first upload of the text; later numbers are alternate editions.
const gutenbergOf=doc=>{const ids=(doc.id_project_gutenberg||[]).map(Number).filter(n=>Number.isInteger(n)&&n>0);return ids.length?Math.min(...ids):0;};
// 2022+ books need real readers before import: Lorefy does not import unvetted recent self-publishing.
const established=doc=>Number(doc.first_publish_year)<2022||Number(doc.edition_count)>=3&&(Number(doc.ratings_count)>=5||Number(doc.readinglog_count)>=100);

function plan(snapshot,catalog){
 const byOl=new Map(),exact=new Map(),byKey=new Map();
 const exactKey=(title,auth)=>identity.canonicalWorkKey(title)+'|'+identity.normalizeText(auth);
 for(const r of catalog){
  const m=String(r.id).match(/ol(\d+)w/i);if(m&&!SERIAL.test(r.type))byOl.set('OL'+m[1]+'W',r);
  if(r.auth&&!exact.has(exactKey(r.title,r.auth)))exact.set(exactKey(r.title,r.auth),r);
  const k=identity.canonicalWorkKey(r.title);(byKey.get(k)||byKey.set(k,[]).get(k)).push(r);
 }
 const docs=new Map();
 for(const page of snapshot.results)for(const doc of page.docs){
  const key=String(doc.key||'').split('/').pop();if(!/^OL\d+W$/.test(key))continue;
  const seen=docs.get(key)||docs.set(key,{doc,genres:new Set()}).get(key);
  if(page.genre)seen.genres.add(page.genre);
 }
 const freeReads={},newRows=[];
 for(const [key,{doc,genres}] of docs){
  const title=String(doc.title||'').trim(),auth=(doc.author_name||[])[0]||'',yr=Number(doc.first_publish_year)||0,pg=gutenbergOf(doc);
  let hit=byOl.get(key)||auth&&exact.get(exactKey(title,auth));
  if(!hit&&auth)hit=(byKey.get(identity.canonicalWorkKey(title))||[]).find(r=>!SERIAL.test(r.type)&&identity.sameWork({id:'ol-'+key,title,auth,yr,type:r.type},r,{}));
  if(hit){if(pg&&!SERIAL.test(hit.type))freeReads[hit.id]=pg;continue;}
  // Gutenberg-only results are mixed fiction and nonfiction: they only link existing works.
  if(!genres.size||!doc.cover_i||!auth||!title||!latinOrArabic(title)||!established(doc))continue;
  const subjects=(doc.subject||[]).map(String);
  // Graphic novels and manga belong to the comics importers, not to the novel shelf.
  if(subjects.some(s=>/comic|graphic novel|manga|cartoons/i.test(s)))continue;
  // Imported as «رواية»: keep only fiction, not poetry, plays or history found under the same subject.
  if(!subjects.some(s=>/fiction|novel|stories|tales|romance|mystery|horror|fantasy/i.test(s))||subjects.some(s=>/^poetry$|poems|^drama$/i.test(s))&&!subjects.some(s=>/fiction/i.test(s)))continue;
  const work={id:'ol-'+key,title,ar:'',auth,type:'رواية',yr,
   genres:[...genres].concat(subjects.filter(s=>/^[A-Za-z ,'-]{3,40}$/.test(s)&&!/fiction$|^fiction|general$/i.test(s)).slice(0,6)),
   tags:subjects.slice(0,40),pages:Number(doc.number_of_pages_median)||0,
   sourceCoverUrl:'https://covers.openlibrary.org/b/id/'+doc.cover_i+'-L.jpg',
   r:Number(doc.ratings_count)>=25?Math.round(Number(doc.ratings_average)*100)/100:0,rSrc:Number(doc.ratings_count)>=25?'Open Library':'',
   catalogLevel:'work',metadataOnly:true,source:'Open Library',pl:'Open Library',sourceUrl:'https://openlibrary.org/works/'+key,sourceLicense:'CC0',
   ch:0,vol:0,st:'',synopsis:'',_apiDynamic:true,_apiSource:'Open Library',_apiSourceId:key};
  if(policy.isExcludedWork(work)||policy.isExplicitWork(work)||policy.isAiGeneratedWork(work))continue;
  newRows.push(work);exact.set(exactKey(title,auth),work);
  const k=identity.canonicalWorkKey(title);(byKey.get(k)||byKey.set(k,[]).get(k)).push(work);
  if(pg)freeReads[work.id]=pg;
 }
 return {newRows,freeReads};
}

function writeOutputs(snapshotPath){
 const payload=fs.readFileSync(snapshotPath,'utf8'),snapshot=JSON.parse(payload);
 if(!Array.isArray(snapshot.results))throw Error('Invalid snapshot');
 const uploads=path.join(root,'uploads'),runtime=path.join(uploads,'catalog-runtime');
 const catalog=fs.readdirSync(runtime).filter(n=>/^lorefy-data-part\d+\.json$/.test(n)).flatMap(n=>JSON.parse(fs.readFileSync(path.join(runtime,n),'utf8')));
 const result=plan(snapshot,catalog);
 const rows=result.newRows.sort((a,b)=>a.id.localeCompare(b.id));
 const maxPart=Math.max(...fs.readdirSync(uploads).filter(n=>/^lorefy-data-part\d+\.js$/.test(n)).map(n=>Number(n.match(/part(\d+)/)[1])));
 const features=featuresRuntime(),added=[];
 for(let start=0;start<rows.length;start+=300){
  const part=maxPart+1+added.length,name='lorefy-data-part'+String(part).padStart(2,'0'),batch=rows.slice(start,start+300);
  const raw=path.join(uploads,name+'.js'),compact=path.join(runtime,name+'.json');
  if(fs.existsSync(raw)||fs.existsSync(compact))throw Error('Refusing to overwrite '+name);
  fs.writeFileSync(raw,'/* Open Library CC0 search metadata: most-read genre novels. See catalog-sources/openlibrary-popular.json. */\nwindow.LorefyMangaData=window.LorefyMangaData||[];\nArray.prototype.push.apply(window.LorefyMangaData,'+JSON.stringify(batch)+');\n');
  fs.writeFileSync(compact,JSON.stringify(batch.map(w=>compactRecord(w,features))));added.push(part);
 }
 fs.writeFileSync(path.join(uploads,'lorefy-free-reads.js'),'/* Generated by tools/import-openlibrary-popular.cjs: catalog id -> Project Gutenberg ebook number (public domain texts). */\nwindow.LorefyFreeReads='+
  JSON.stringify({schema:1,source:'Project Gutenberg',works:result.freeReads})+';\n');
 const logPath=path.join(uploads,'catalog-sources','openlibrary-popular.json'),was=previousLog(logPath);
 fs.writeFileSync(logPath,JSON.stringify({source:'Open Library',license:'CC0',
  licenseUrl:'https://openlibrary.org/developers/licensing',freeReads:'Project Gutenberg ebook numbers from Open Library; texts are public domain in the United States',
  retrievedAt:snapshot.retrievedAt,queries:snapshot.queries,inputHash:crypto.createHash('sha256').update(payload).digest('hex'),
  added:(was.added||0)+rows.length,freeReads:Object.keys(result.freeReads).length,parts:(was.parts||[]).concat(added)},null,2)+'\n');
 execFileSync(process.execPath,[path.join(root,'tools','build-catalog-map.js')],{stdio:'inherit'});
 console.log(JSON.stringify({added:rows.length,parts:added,freeReads:Object.keys(result.freeReads).length}));
}

async function main(args){
 const at=flag=>args.includes(flag)?args[args.indexOf(flag)+1]:'';
 if(at('--fetch'))return fetchSnapshot(path.resolve(at('--fetch')));
 if(at('--input'))return writeOutputs(path.resolve(at('--input')));
 throw Error('Use --fetch <dir> or --input <snapshot.json>');
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={plan,gutenbergOf,established};
