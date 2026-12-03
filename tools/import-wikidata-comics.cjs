'use strict';
// Western comics from Wikidata (CC0): series, graphic novels, strips and webcomics, with creators, publisher, year,
// genres and a free cover (Open Library or Wikimedia Commons). Fills the earlier wd-Q shells in place and adds the rest.
// --fetch <dir> saves the raw snapshot; --input <snapshot.json> rewrites the Wikidata comics parts and appends new ones.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {compactRecord,featuresRuntime}=require('./build-runtime-catalog');
const policy=require('../modules/lorefy-catalog-policy');
const identity=require('../modules/lorefy-catalog-identity');
const root=path.resolve(__dirname,'..');
const UA={'User-Agent':'LorefyCatalog/1.0 (lorefysupport@gmail.com)'};
// Minimum Wikipedia sitelinks per class: broad classes hold many single issues and stories, so they need some notability.
const CLASSES={Q14406742:{min:0,level:'series'},Q725377:{min:0,level:'work',genre:'Graphic Novel'},Q838795:{min:1,level:'series',genre:'Comic Strip'},
 Q213369:{min:1,level:'series',genre:'Webcomic'},Q1004:{min:2,level:'work'},Q1760610:{min:2,level:'work'}};
// Manga, manhwa and manhua are imported by their own tools (Phase 3).
const ASIAN_CLASS=['Q21198342','Q8274','Q562214','Q74262765'],ASIAN_COUNTRY=['Q17','Q884','Q148','Q865'];
const LANGS=['en','fr','de','it','es','nl','pt'];
const PROPS={P31:'type',P123:'publisher',P50:'creator',P170:'creator',P58:'creator',P110:'creator',P136:'genre',P495:'country',
 P577:'date',P580:'date',P571:'date',P582:'end',P18:'image',P648:'ol'};
const GENRES=[[/superhero/i,'Superhero'],[/horror/i,'Horror'],[/fantasy|sword and sorcery/i,'Fantasy'],[/science fiction|sci-fi|space opera|cyberpunk/i,'Science Fiction'],
 [/crime|detective|noir|mystery/i,'Crime'],[/humou?r|comedy|gag|satir|funny/i,'Comedy'],[/adventure/i,'Adventure'],[/war\b|military/i,'War'],[/western/i,'Western'],
 [/child|kid|juvenile/i,'Children'],[/romance/i,'Romance'],[/drama/i,'Drama'],[/histor/i,'Historical'],[/thriller|spy/i,'Thriller'],[/slice of life|autobiograph|memoir/i,'Slice of Life']];
const ADULT=/erotic|porn|hentai|adult comic|sexual/i;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const qid=v=>String(v&&v.value||v||'').replace('http://www.wikidata.org/entity/','');
const clean=v=>String(v||'').replace(/<[^>]*>/g,' ').replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,300);

async function sparql(query){
 for(let t=0;t<5;t++){
  const r=await fetch('https://query.wikidata.org/sparql?format=json',{method:'POST',signal:AbortSignal.timeout(120000),
   headers:{...UA,Accept:'application/sparql-results+json','Content-Type':'application/x-www-form-urlencoded'},body:'query='+encodeURIComponent(query)}).catch(()=>null);
  if(r&&r.ok){try{return JSON.parse(await r.text()).results.bindings;}catch{}}
  await sleep(4000*(t+1));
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
const coreQuery=(cls,min)=>`SELECT ?i ?s WHERE { ?i wdt:P31 wd:${cls}; wikibase:sitelinks ?s. FILTER(?s>=${min})
 FILTER NOT EXISTS { ?i wdt:P31 ?m VALUES ?m { ${ASIAN_CLASS.map(x=>'wd:'+x).join(' ')} } }
 FILTER NOT EXISTS { ?i wdt:P495 ?c VALUES ?c { ${ASIAN_COUNTRY.map(x=>'wd:'+x).join(' ')} } } }`;
const labelQuery=ids=>`SELECT ?x ?l WHERE { VALUES ?x { ${ids.map(x=>'wd:'+x).join(' ')} } ?x rdfs:label ?l FILTER(LANG(?l) IN (${LANGS.concat('ar').map(l=>'"'+l+'"').join(',')})) }`;
const propQuery=ids=>`SELECT ?x ?p ?v ?vl WHERE { VALUES ?x { ${ids.map(x=>'wd:'+x).join(' ')} } VALUES ?p { ${Object.keys(PROPS).map(p=>'wdt:'+p).join(' ')} }
 ?x ?p ?v. OPTIONAL { ?v rdfs:label ?vl FILTER(LANG(?vl)="en") } }`;

async function fetchSnapshot(dir){
 fs.mkdirSync(dir,{recursive:true});
 const core={};
 for(const [cls,{min}] of Object.entries(CLASSES)){
  for(const b of await sparql(coreQuery(cls,min))){const id=qid(b.i);(core[id]=core[id]||{s:Number(b.s.value),classes:[]}).classes.push(cls);}
  await sleep(1500);
 }
 const ids=Object.keys(core),labels=[],props=[];
 for(let i=0;i<ids.length;i+=200){
  const batch=ids.slice(i,i+200);
  for(const b of await sparql(labelQuery(batch)))labels.push([qid(b.x),b.l['xml:lang'],b.l.value]);
  for(const b of await sparql(propQuery(batch)))props.push([qid(b.x),qid(b.p).replace('http://www.wikidata.org/prop/direct/',''),qid(b.v),b.vl?b.vl.value:'']);
  await sleep(800);
 }
 // Wikidata often holds merged Open Library works; follow redirects to the live work for its cover.
 const ol=[...new Set(props.filter(p=>p[1]==='P648'&&/^OL\d+W$/.test(p[2])).map(p=>p[2]))],docs={},redirect={};
 async function search(list){
  for(let i=0;i<list.length;i+=40){
   const j=await getJson('https://openlibrary.org/search.json?q='+encodeURIComponent('key:('+list.slice(i,i+40).map(x=>'/works/'+x).join(' OR ')+')')+'&fields=key,cover_i&limit=100');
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
 fs.writeFileSync(path.join(dir,'snapshot.json'),JSON.stringify({retrievedAt:new Date().toISOString(),classes:CLASSES,core,labels,props,openLibrary:{docs,redirect}}));
 console.log(JSON.stringify({items:ids.length,labels:labels.length,props:props.length,openLibrary:Object.keys(docs).length}));
}

function items(snapshot){
 const out={};
 for(const [id,c] of Object.entries(snapshot.core))out[id]={id,sitelinks:c.s,classes:c.classes,labels:{},props:{}};
 for(const [id,lang,value] of snapshot.labels)if(out[id])out[id].labels[lang]=clean(value);
 for(const [id,p,v,label] of snapshot.props){
  if(!out[id])continue;const key=PROPS[p];
  (out[id].props[key]=out[id].props[key]||[]).push({p,v,label:clean(label)});
 }
 return Object.values(out);
}
const unique=list=>[...new Set(list.filter(Boolean))];
const yearOf=values=>{const years=values.map(x=>Number(String(x.v).match(/^(\d{4})-/)?.[1])).filter(Boolean);return years.length?Math.min(...years):0;};
// Modern comic art is not on Commons; a recent year or an event in the file name means a photo (cosplay, statue, convention).
const EVENT_PHOTO=/cosplay|expo|comic[- ]?con|convention|festival|statue|sculpture|museum|mural|comic wall|stripmuur|wandgem|geograph|station|exhibition|parade|signing|\b(?:199\d|20\d\d)\b/i;
const words=t=>identity.normalizeText(t).split(/\s+/).filter(w=>w.length>3);
function coverFor(item,snapshot,title){
 const ol=(item.props.ol||[]).map(x=>snapshot.openLibrary.redirect[x.v]||x.v).map(x=>snapshot.openLibrary.docs[x]).find(d=>d&&d.cover_i);
 if(ol)return 'https://covers.openlibrary.org/b/id/'+ol.cover_i+'-L.jpg';
 // A file named after a creator but not the comic is usually a portrait, not the strip or cover.
 const creators=(item.props.creator||[]).map(x=>identity.normalizeText(x.label)).filter(Boolean),titleWords=words(title);
 const file=(item.props.image||[]).map(x=>decodeURIComponent(String(x.v).split('/Special:FilePath/').pop())).find(f=>{
  const name=identity.normalizeText(f);
  return /\.(?:jpe?g|png|gif|webp)$/i.test(f)&&!(creators.some(c=>name.includes(c))&&!titleWords.some(w=>name.includes(w)))&&!EVENT_PHOTO.test(f);
 });
 return file?'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(file)+'?width=480':'';
}
// Metadata one Wikidata item contributes to a catalog record; null when it is not a comic Lorefy should list.
function describe(item,snapshot){
 const p=item.props,types=(p.type||[]).map(x=>x.v),countries=(p.country||[]).map(x=>x.v);
 if(types.some(t=>ASIAN_CLASS.includes(t))||countries.some(c=>ASIAN_COUNTRY.includes(c)))return null;
 const rawGenres=unique((p.genre||[]).map(x=>x.label));
 if(rawGenres.some(g=>ADULT.test(g)))return null;
 const title=LANGS.map(l=>item.labels[l]).find(Boolean);
 if(!title)return null;
 const kinds=item.classes.map(c=>CLASSES[c]);
 const publisher=(p.publisher||[]).map(x=>x.label).find(Boolean)||'';
 const genres=unique(['Comics',...kinds.map(k=>k.genre),...GENRES.filter(([re])=>rawGenres.some(g=>re.test(g))).map(([,label])=>label)]);
 return {title,ar:item.labels.ar||'',altTitles:unique(Object.values(item.labels)).filter(t=>t!==title&&t!==item.labels.ar).slice(0,6),
  auth:unique((p.creator||[]).map(x=>x.label)).slice(0,3).join(', '),yr:yearOf(p.date||[]),
  st:(p.end||[]).length?'مكتملة':'',publisher,genres,tags:unique([...rawGenres,publisher]),sourceCoverUrl:coverFor(item,snapshot,title),
  catalogLevel:kinds.some(k=>k.level==='series')?'series':'work',ol:(p.ol||[]).map(x=>x.v)};
}

function plan(snapshot,catalog){
 const byId=new Map(catalog.map(r=>[String(r.id),r])),byOl=new Map(),exact=new Map();
 const exactKey=(title,auth)=>identity.canonicalWorkKey(title)+'|'+identity.normalizeText(auth);
 for(const r of catalog){
  const m=String(r.id).match(/ol(\d+)w/i);if(m)byOl.set('OL'+m[1]+'W',r);
  if(r.auth&&!exact.has(exactKey(r.title,r.auth)))exact.set(exactKey(r.title,r.auth),r);
 }
 const updates={},newRows=[];
 for(const item of items(snapshot).sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}))){
  const meta=describe(item,snapshot);if(!meta)continue;
  const id='wd-'+item.id,own=byId.get(id);
  if(own){if(own.type==='كوميكس')updates[id]=meta;continue;}
  const hit=meta.ol.map(x=>byOl.get(snapshot.openLibrary.redirect[x]||x)||byOl.get(x)).find(Boolean)||meta.auth&&exact.get(exactKey(meta.title,meta.auth));
  if(hit)continue;
  const work={id,wikidataId:item.id,title:meta.title,ar:meta.ar,altTitles:meta.altTitles,auth:meta.auth,type:'كوميكس',yr:meta.yr,
   genres:meta.genres,tags:meta.tags,catalogLevel:meta.catalogLevel,metadataOnly:true,source:'Wikidata',pl:meta.publisher||'Wikidata',
   sourceUrl:'https://www.wikidata.org/wiki/'+item.id,sourceLicense:'CC0',r:0,rSrc:'',ch:0,vol:0,pages:0,st:meta.st,synopsis:'',
   sourceCoverUrl:meta.sourceCoverUrl,_apiDynamic:true,_apiSource:'Wikidata',_apiSourceId:item.id};
  if(policy.isExcludedWork(work)||policy.isExplicitWork(work)||policy.isAiGeneratedWork(work))continue;
  newRows.push(work);if(work.auth)exact.set(exactKey(work.title,work.auth),work);
 }
 return {updates,newRows};
}
// The earlier import kept the English label as `ar` and had no creators, year, publisher or cover.
function enrich(work,meta){
 return Object.assign({},work,{ar:meta.ar||(work.ar===work.title?'':work.ar),altTitles:meta.altTitles,auth:work.auth||meta.auth,yr:work.yr||meta.yr,
  genres:meta.genres,tags:meta.tags,pl:meta.publisher||work.pl,st:meta.st||work.st,catalogLevel:meta.catalogLevel,sourceCoverUrl:work.sourceCoverUrl||meta.sourceCoverUrl});
}

const HEADER='/* Wikidata CC0 comics metadata; see catalog-sources/wikidata-comics.json. Covers link Open Library or free Wikimedia Commons files. */\n';
const writePart=(file,rows)=>fs.writeFileSync(file,HEADER+'window.LorefyMangaData=window.LorefyMangaData||[];\nArray.prototype.push.apply(window.LorefyMangaData,'+JSON.stringify(rows)+');\n');
function readPart(file){const scope={window:{}};require('node:vm').runInNewContext(fs.readFileSync(file,'utf8'),scope);return scope.window.LorefyMangaData||[];}

function writeOutputs(snapshotPath){
 const payload=fs.readFileSync(snapshotPath,'utf8'),snapshot=JSON.parse(payload);
 if(!snapshot.core||!Array.isArray(snapshot.props))throw Error('Invalid snapshot');
 const uploads=path.join(root,'uploads'),runtime=path.join(uploads,'catalog-runtime'),sources=path.join(uploads,'catalog-sources');
 const manifestPath=path.join(sources,'wikidata-comics.json'),manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
 const catalog=fs.readdirSync(runtime).filter(n=>/^lorefy-data-part\d+\.json$/.test(n)).flatMap(n=>JSON.parse(fs.readFileSync(path.join(runtime,n),'utf8')));
 const result=plan(snapshot,catalog),features=featuresRuntime();
 let enriched=0;
 for(const part of manifest.parts){
  const name='lorefy-data-part'+String(part).padStart(2,'0'),raw=path.join(uploads,name+'.js');
  const rows=readPart(raw).map(w=>result.updates[w.id]?(enriched++,enrich(w,result.updates[w.id])):w);
  writePart(raw,rows);fs.writeFileSync(path.join(runtime,name+'.json'),JSON.stringify(rows.map(w=>compactRecord(w,features))));
 }
 const maxPart=Math.max(...fs.readdirSync(uploads).filter(n=>/^lorefy-data-part\d+\.js$/.test(n)).map(n=>Number(n.match(/part(\d+)/)[1])));
 const added=[];
 for(let start=0;start<result.newRows.length;start+=300){
  const part=maxPart+1+added.length,name='lorefy-data-part'+String(part).padStart(2,'0'),batch=result.newRows.slice(start,start+300);
  const raw=path.join(uploads,name+'.js'),compact=path.join(runtime,name+'.json');
  if(fs.existsSync(raw)||fs.existsSync(compact))throw Error('Refusing to overwrite '+name);
  writePart(raw,batch);fs.writeFileSync(compact,JSON.stringify(batch.map(w=>compactRecord(w,features))));added.push(part);
 }
 const parts=manifest.parts.concat(added);
 fs.writeFileSync(manifestPath,JSON.stringify({source:'Wikidata',license:'CC0',licenseUrl:'https://www.wikidata.org/wiki/Wikidata:Licensing',
  covers:'Open Library cover ids and Wikimedia Commons files (P18) only; no publisher images are copied',
  retrievedAt:snapshot.retrievedAt,classes:snapshot.classes,inputHash:crypto.createHash('sha256').update(payload).digest('hex'),
  count:parts.reduce((n,p)=>n+JSON.parse(fs.readFileSync(path.join(runtime,'lorefy-data-part'+String(p).padStart(2,'0')+'.json'),'utf8')).length,0),
  enriched,added:result.newRows.length,parts},null,2)+'\n');
 execFileSync(process.execPath,[path.join(root,'tools','build-catalog-map.js')],{stdio:'inherit'});
 console.log(JSON.stringify({enriched,added:result.newRows.length,parts:added}));
}

async function main(args){
 const at=flag=>args.includes(flag)?args[args.indexOf(flag)+1]:'';
 if(at('--fetch'))return fetchSnapshot(path.resolve(at('--fetch')));
 if(at('--input'))return writeOutputs(path.resolve(at('--input')));
 throw Error('Use --fetch <dir> or --input <snapshot.json>');
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={plan,describe,enrich,readPart,writePart};
