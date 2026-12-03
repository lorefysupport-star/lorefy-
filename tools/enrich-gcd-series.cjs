'use strict';
// Wikidata comic series (wd-Q, «كوميكس») missing a start year, a publisher or a status are matched to Grand Comics
// Database (GCD) series of the same exact title whose credits name one of the record's creators, or whose publisher is
// the one the record already states. GCD lists every edition of a series (reprints, translations, album collections);
// the earliest verified one is taken as the original, and two publishers in that earliest year make it ambiguous.
// Only empty fields are filled. GCD data is CC BY-SA 4.0; cover images are not used.
// --fetch <dir> --db <gcd.db>  reads the GCD SQLite dump (https://www.comics.org/download/) into <dir>/snapshot.json;
// --input <snapshot.json>  rewrites the raw catalog parts.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const identity=require('../modules/lorefy-catalog-identity');
const {rewritePart,catalogRows,previousLog}=require('./fix-comic-types.cjs');
const {KNOWN,mergeRecords}=require('./enrich-anilist-metadata.cjs');
const root=path.resolve(__dirname,'..'),uploads=path.join(root,'uploads');
const LOG=path.join(uploads,'catalog-sources','gcd-series.json');
// Wikidata often dates a series by its magazine debut, a year or three before GCD's first album or comic-book series.
const YEAR_SLACK=3;
const parts=()=>fs.readdirSync(uploads).filter(n=>/^lorefy-data-part\d+\.js$/.test(n)).map(n=>path.join(uploads,n));
const noPublisher=r=>!r.pl||r.pl==='Wikidata';
// Raw parts hold placeholders such as «غير معروفة» that the runtime shows as no status.
const noStatus=r=>!KNOWN.test(String(r.st||'').trim());
const missing=r=>!Number(r.yr)||noPublisher(r)||noStatus(r);
const key=t=>identity.normalizeText(t).replace(/^the /,'');
// Short names ("Ian") would match inside any credit list.
const people=auth=>String(auth||'').split(/,|;|&| and /).map(n=>identity.normalizeText(n)).filter(n=>n.length>=4);

function candidates(rows){
 return rows.filter(r=>/^wd-Q\d+$/.test(String(r.id))&&r.type==='كوميكس'&&missing(r)).map(r=>({id:String(r.id),title:r.title,yr:Number(r.yr)||0,
  people:people(r.auth),publishers:[noPublisher(r)?'':r.pl].concat(r.tags||[]).map(key).filter(Boolean)}));
}

// credits: the series' credit names and credit text, normalized and joined with " | ", so a name matches whole words only.
function credited(c,credits){ const blob=' '+credits+' '; return c.people.some(p=>blob.includes(' '+p+' ')); }

function fetchSnapshot(dir,dbPath){
 const {DatabaseSync}=require('node:sqlite');
 const db=new DatabaseSync(dbPath,{readOnly:true}),list=candidates(catalogRows()),wanted=new Set(list.map(c=>key(c.title)));
 const byKey=new Map();
 for(const s of db.prepare(`select s.id,s.name,s.year_began began,s.year_ended ended,s.is_current current,p.name publisher
  from gcd_series s left join gcd_publisher p on p.id=s.publisher_id where s.deleted=0 and s.is_comics_publication=1`).iterate()){
  const k=key(s.name);if(!wanted.has(k))continue;
  if(!byKey.has(k))byKey.set(k,[]);byKey.get(k).push(s);
 }
 // The first 40 issues name a series' creators; a long run needs no more. One indexed lookup per row: a joined query
 // over the 12 million story credits let SQLite scan them (about 30 seconds a series). "+deleted" keeps SQLite off the
 // deleted-flag index, which it otherwise picks over the id index.
 const issuesOf=db.prepare('select id from gcd_issue where series_id=? and +deleted=0 order by sort_code limit 40');
 const storiesOf=db.prepare('select id,script,pencils,inks from gcd_story where issue_id=? and deleted=0');
 const storyNames=db.prepare('select n.name from gcd_story_credit c join gcd_creator_name_detail n on n.id=c.creator_id where c.story_id=? and +c.deleted=0');
 const issueNames=db.prepare('select n.name from gcd_issue_credit c join gcd_creator_name_detail n on n.id=c.creator_id where c.issue_id=? and +c.deleted=0');
 const cache=new Map(),creditsOf=id=>{
  if(cache.has(id))return cache.get(id);
  const names=new Set();
  for(const i of issuesOf.all(id)){
   for(const r of issueNames.all(i.id))names.add(r.name);
   for(const s of storiesOf.all(i.id)){
    for(const v of [s.script,s.pencils,s.inks])if(v)names.add(v);
    for(const r of storyNames.all(s.id))names.add(r.name);
   }
  }
  const blob=[...names].map(n=>identity.normalizeText(n)).filter(Boolean).join(' | ');
  cache.set(id,blob);return blob;
 };
 const series={};
 for(const c of list){
  // The oldest same-title series, verified or not: an older one we cannot verify may be the real original.
  const dated=(byKey.get(key(c.title))||[]).filter(s=>s.began>0);
  if(dated.length)c.oldest=Math.min(...dated.map(s=>s.began));
  const hits=(byKey.get(key(c.title))||[]).map(s=>({id:s.id,began:s.began||0,ended:s.ended||0,current:!!s.current,publisher:s.publisher||'',
   verified:c.publishers.includes(key(s.publisher||''))||(c.people.length>0&&credited(c,creditsOf(s.id)))})).filter(s=>s.verified);
  if(hits.length)series[c.id]=hits.map(({verified,...s})=>s);
 }
 fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(path.join(dir,'snapshot.json'),JSON.stringify({dump:path.basename(dbPath),retrievedAt:new Date().toISOString(),candidates:list,series}));
 console.log(JSON.stringify({candidates:list.length,withVerifiedSeries:Object.keys(series).length,creditLookups:cache.size}));
}

function plan(snapshot){
 const year=Number(String(snapshot.retrievedAt).slice(0,4))||new Date().getFullYear(),out=[];
 for(const c of snapshot.candidates){
  const all=snapshot.series[c.id]||[];
  const hits=all.filter(s=>s.began&&(!c.yr||Math.abs(s.began-c.yr)<=YEAR_SLACK)&&s.publisher&&!/^\[|^unknown/i.test(s.publisher));
  if(!hits.length)continue;
  const began=Math.min(...hits.map(s=>s.began)),first=hits.filter(s=>s.began===began);
  if(new Set(first.map(s=>key(s.publisher))).size!==1)continue;
  // An older same-title series we could not verify may be the real original (a translation is credited to the same
  // creators): the record cannot tell which edition it is, so it is skipped.
  if(c.oldest&&c.oldest<began)continue;
  // A work is finished only when no edition is still running and every edition has ended.
  const finished=all.every(s=>!s.current&&s.ended&&s.ended<year);
  out.push({id:c.id,series:first[0].id,began,publisher:first[0].publisher,finished});
 }
 return out;
}

// The fields GCD adds to one record, without replacing what it already states.
function fill(row,m){
 const add={};
 if(!Number(row.yr))add.yr=m.began;
 if(noPublisher(row))add.pl=m.publisher;
 if(noStatus(row)&&m.finished)add.st='مكتملة';
 return add;
}

function writeOutputs(snapshotPath){
 const payload=fs.readFileSync(snapshotPath,'utf8'),snapshot=JSON.parse(payload);
 if(!Array.isArray(snapshot.candidates)||!snapshot.series)throw Error('Invalid snapshot');
 const matches=new Map(plan(snapshot).map(m=>[m.id,m])),done=[];
 for(const file of parts())rewritePart(file,row=>{
  const m=matches.get(String(row.id));if(!m)return false;
  const add=fill(row,m),keys=Object.keys(add);if(!keys.length)return false;
  Object.assign(row,add);done.push([row.id,m.series,keys]);return true;
 });
 // A record filled again keeps the fields earlier runs filled.
 const records=new Map(mergeRecords(previousLog(LOG).records,done).map(r=>[r[0],r]));
 const count={};for(const r of records.values())for(const k of r[2])count[k]=(count[k]||0)+1;
 fs.writeFileSync(LOG,JSON.stringify({source:'Grand Comics Database series (exact title, verified by creator credit or publisher; earliest edition)',
  sourceUrl:'https://www.comics.org/',dump:snapshot.dump,license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',
  covers:'not used; GCD cover images belong to their copyright holders',retrievedAt:snapshot.retrievedAt,
  inputHash:crypto.createHash('sha256').update(payload).digest('hex'),candidates:snapshot.candidates.length,
  matched:matches.size,enriched:records.size,count,records:[...records.values()]},null,1)+'\n');
 execFileSync(process.execPath,[path.join(root,'tools','build-catalog-map.js')],{stdio:'inherit'});
 console.log(JSON.stringify({candidates:snapshot.candidates.length,matched:matches.size,enriched:done.length}));
}

function main(args){
 const at=flag=>args.includes(flag)?args[args.indexOf(flag)+1]:'';
 if(at('--fetch')&&at('--db'))return fetchSnapshot(path.resolve(at('--fetch')),path.resolve(at('--db')));
 if(at('--input'))return writeOutputs(path.resolve(at('--input')));
 throw Error('Use --fetch <dir> --db <gcd.db> or --input <snapshot.json>');
}
if(require.main===module)try{main(process.argv.slice(2));}catch(e){console.error(e);process.exitCode=1;}
module.exports={plan,fill,candidates,credited,people};
