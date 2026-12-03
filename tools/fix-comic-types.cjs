'use strict';
// Manga, manhwa and manhua filed as «كوميكس», and library records filed as manga by a subject heading, are given
// the type MangaUpdates confirms, in place.
// --fetch <dir>  searches MangaUpdates for each candidate; --input <snapshot.json>  rewrites the raw catalog parts.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const identity=require('../modules/lorefy-catalog-identity');
const root=path.resolve(__dirname,'..');
const UA={'User-Agent':'LorefyCatalog/1.0 (lorefysupport@gmail.com)','Content-Type':'application/json'};
// MangaUpdates files Western, European and Southeast Asian comics under their origin; Lorefy calls them all comics.
const TYPES={Manga:'مانجا',Manhwa:'مانهوا',Manhua:'مانها',OEL:'كوميكس',French:'كوميكس',Spanish:'كوميكس',Nordic:'كوميكس',
 Thai:'كوميكس',Indonesian:'كوميكس',Vietnamese:'كوميكس',Malaysian:'كوميكس',Filipino:'كوميكس'};
const ASIAN=/^(?:مانجا|مانهوا|مانها)$/;
// Reviewed by hand where MangaUpdates cannot decide: Naguib Mahfouz's Cairo Trilogy novels; Western graphic novels
// filed as manga by a subject heading (Giardino, Hannah Berry, SelfMadeHero's Manga Shakespeare, the Wapsi Square
// webcomic); Korean manhwa whose creators MangaUpdates romanizes differently; Satomi Ikezawa's Othello.
const REVIEWED={'ol-OL1599738W':'رواية','ol-OL1599727W':'رواية','ol-OL2058399W':'كوميكس','ol-OL11976368W':'كوميكس',
 'ol-OL2991481W':'كوميكس','ol-OL258751W':'كوميكس','ol-OL2569663W':'كوميكس','ol-OL13753553W':'مانهوا','ol-OL8993288W':'مانهوا',
 'ol-OL12433949W':'مانهوا','ol-OL12518704W':'مانهوا','ol-comics-works-ol5739799w':'مانجا'};
const MARKER='Array.prototype.push.apply(window.LorefyMangaData,';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const norm=t=>identity.normalizeText(t).replace(/^the /,'');
// "Death Note, Vol. 8" and "Mars volume 1" are volumes of "Death Note" and "Mars"; the query keeps a bare
// trailing number ("Mob Psycho 100"), and matching also accepts the title without it ("Wish 1" is Wish).
const baseTitle=t=>String(t||'').replace(/[,:;-]?\s*(?:vol(?:ume)?\.?|tome|book|t\.)\s*\d+.*$/i,'').trim();
const names=t=>new Set([norm(t),norm(baseTitle(t)),norm(baseTitle(t).replace(/\s*[(（]?\d+[)）]?\s*$/,''))].filter(Boolean));
const tokens=a=>new Set(identity.normalizeText(a||'').split(' ').filter(x=>/^[a-z]{3,}$/.test(x)));

function catalogRows(){
 const dir=path.join(root,'uploads','catalog-runtime');
 return fs.readdirSync(dir).filter(n=>/^lorefy-data-part\d+\.json$/.test(n)).flatMap(n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8')));
}
const FIXES=path.join(root,'uploads','catalog-sources','comic-type-fixes.json');
const previous=()=>fs.existsSync(FIXES)?JSON.parse(fs.readFileSync(FIXES,'utf8')).fixes:[];
// Comics with Japanese, Chinese or Korean titles, manga tags, or the same title and author as a manga/manhwa/manhua record;
// and manga, manhwa and manhua from library catalogues (a subject heading, not the origin, set their type).
// Records an earlier run confirmed are skipped.
function candidates(catalog,confirmed=new Set()){
 const asian=new Map();
 for(const r of catalog)if(ASIAN.test(r.type))for(const t of [r.title].concat(r.altTitles||[])){const k=norm(baseTitle(t));(asian.get(k)||asian.set(k,[]).get(k)).push(r);}
 return catalog.filter(r=>{
  if(REVIEWED[r.id]||confirmed.has(String(r.id)))return false;
  if(ASIAN.test(r.type))return /^(?:ol|wd)-/.test(String(r.id));
  if(r.type!=='كوميكس')return false;
  if(/[぀-ヿ一-鿿가-힯]/.test(r.title||'')||/\bmanga\b|manhwa|manhua|webtoon/i.test([].concat(r.genres||[],r.tags||[]).join(' ')))return true;
  const a=tokens(r.auth);
  return a.size>0&&(asian.get(norm(baseTitle(r.title)))||[]).some(m=>[...tokens(m.auth)].some(x=>a.has(x)));
 }).map(r=>({id:String(r.id),title:r.title,auth:r.auth||'',yr:Number(r.yr)||0,base:baseTitle(r.title)}));
}

async function request(url,body){
 for(let t=0;t<4;t++){
  const r=await fetch(url,{method:body?'POST':'GET',headers:UA,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(60000)}).catch(()=>null);
  if(r&&r.ok)return r.json();
  await sleep(3000*(t+1));
 }
 throw Error('MangaUpdates request failed: '+url);
}
async function fetchSnapshot(dir){
 const list=candidates(catalogRows(),new Set(previous().map(f=>String(f[0])))),searches={},series={};
 fs.mkdirSync(dir,{recursive:true});
 for(const c of list){
  if(!c.base||searches[c.base])continue;
  const j=await request('https://api.mangaupdates.com/v1/series/search',{search:c.base,perpage:10});
  searches[c.base]=(j.results||[]).map(x=>({id:String(x.record.series_id),hit:x.hit_title,title:x.record.title,type:x.record.type,year:x.record.year}));
  await sleep(1000);
  for(const hit of matches(c.title,searches[c.base]))if(!series[hit.id]){
   const d=await request('https://api.mangaupdates.com/v1/series/'+hit.id);
   series[hit.id]={type:d.type,authors:(d.authors||[]).map(a=>a.name)};
   await sleep(1000);
  }
 }
 fs.writeFileSync(path.join(dir,'snapshot.json'),JSON.stringify({retrievedAt:new Date().toISOString(),candidates:list,searches,series}));
 console.log(JSON.stringify({candidates:list.length,searches:Object.keys(searches).length,series:Object.keys(series).length}));
}
// Exact title (or the alternate title MangaUpdates matched) of an Asian-type series.
// A light novel with the same title ("涼宮ハルヒの憂鬱") makes the match ambiguous.
const matches=(title,results)=>{const own=names(title);return (results||[]).filter(x=>(TYPES[x.type]||x.type==='Novel')&&(own.has(norm(x.hit))||own.has(norm(x.title))));};

function plan(snapshot){
 const fixes=[];
 for(const c of snapshot.candidates){
  const hits=matches(c.title,snapshot.searches[c.base]),types=new Set(hits.map(x=>TYPES[x.type]||x.type));
  if(types.size!==1||!TYPES[hits[0].type])continue;
  // A record older than the series is the novel an adaptation is based on (Jekyll and Hyde, 1875).
  if(c.yr&&hits.some(x=>Number(x.year)&&c.yr<Number(x.year)-1))continue;
  // A romanized creator must be among the MangaUpdates authors; native-script names are checked by title alone.
  const a=tokens(c.auth);
  if(a.size&&!hits.some(x=>((snapshot.series[x.id]||{}).authors||[]).some(name=>[...tokens(name)].some(t=>a.has(t)))))continue;
  fixes.push({id:c.id,to:[...types][0],source:'MangaUpdates',ref:hits[0].id});
 }
 for(const id of Object.keys(REVIEWED))fixes.push({id,to:REVIEWED[id],source:'Lorefy review',ref:''});
 return fixes;
}

// Every raw part is one push of a JSON array; it is rewritten byte-for-byte apart from the changed records.
function rewritePart(file,change){
 const src=fs.readFileSync(file,'utf8'),i=src.indexOf(MARKER),j=src.lastIndexOf(');');
 if(i<0||src.indexOf(MARKER,i+1)>=0||j<i)throw Error('Unsupported part format: '+file);
 const text=src.slice(i+MARKER.length,j),rows=JSON.parse(text);
 if(JSON.stringify(rows)!==text)throw Error('Part does not round-trip: '+file);
 let changed=0;
 for(const row of rows)if(change(row))changed++;
 if(changed)fs.writeFileSync(file,src.slice(0,i+MARKER.length)+JSON.stringify(rows)+src.slice(j));
 return changed;
}

// The log is cumulative and keeps each record's original type: the runtime build reads it (build-runtime-catalog.js).
// done: [id, from, to, source, ref]; meta replaces the file's description fields, other fields are kept.
function logFixes(done,meta={}){
 const file=fs.existsSync(FIXES)?JSON.parse(fs.readFileSync(FIXES,'utf8')):{fixes:[]};
 const log=new Map(file.fixes.map(f=>[String(f[0]),f]));
 for(const f of done){const old=log.get(String(f[0]));if(old&&old[1]===f[2])log.delete(String(f[0]));else log.set(String(f[0]),old?[f[0],old[1],f[2],f[3],f[4]]:f);}
 fs.writeFileSync(FIXES,JSON.stringify(Object.assign(file,meta,{fixed:log.size,fixes:[...log.values()]}),null,1)+'\n');
}

// Source logs are cumulative too: a refresh (tools/catalog-refresh.cjs) adds its parts and records to an earlier run's.
const previousLog=file=>fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{};

function writeOutputs(snapshotPath){
 const payload=fs.readFileSync(snapshotPath,'utf8'),snapshot=JSON.parse(payload);
 if(!Array.isArray(snapshot.candidates)||!snapshot.searches)throw Error('Invalid snapshot');
 // Snapshots taken before candidates carried a year get it from the catalog.
 const years=new Map(catalogRows().map(r=>[String(r.id),Number(r.yr)||0]));
 for(const c of snapshot.candidates)if(c.yr===undefined)c.yr=years.get(c.id)||0;
 const fixes=plan(snapshot),byId=new Map(fixes.map(f=>[f.id,f])),done=[];
 const uploads=path.join(root,'uploads');
 for(const name of fs.readdirSync(uploads).filter(n=>/^lorefy-data-part\d+\.js$/.test(n)))
  rewritePart(path.join(uploads,name),row=>{const f=byId.get(String(row.id));if(!f||row.type===f.to&&row.typeSource)return false;
   if(row.type!==f.to)done.push([row.id,row.type,f.to,f.source,f.ref]);row.type=f.to;row.typeSource=f.source;return true;});
 logFixes(done,{source:'MangaUpdates series type (exact title, author check) and Lorefy review',
  sourceUrl:'https://api.mangaupdates.com/',retrievedAt:snapshot.retrievedAt,inputHash:crypto.createHash('sha256').update(payload).digest('hex'),
  candidates:snapshot.candidates.length});
 execFileSync(process.execPath,[path.join(root,'tools','build-catalog-map.js')],{stdio:'inherit'});
 const count={};for(const f of done)count[f[2]]=(count[f[2]]||0)+1;
 console.log(JSON.stringify({candidates:snapshot.candidates.length,fixed:done.length,count}));
}

async function main(args){
 const at=flag=>args.includes(flag)?args[args.indexOf(flag)+1]:'';
 if(at('--fetch'))return fetchSnapshot(path.resolve(at('--fetch')));
 if(at('--input'))return writeOutputs(path.resolve(at('--input')));
 throw Error('Use --fetch <dir> or --input <snapshot.json>');
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={plan,baseTitle,candidates,rewritePart,logFixes,catalogRows,previousLog};
