'use strict';
// MyAnimeList and AniList records missing a publication status, a chapter or volume count, or alternate titles get
// them from AniList, found by id. Only empty fields are filled; nothing a record already states is replaced.
// --fetch <dir>  queries AniList in pages of 50 ids; --input <snapshot.json>  rewrites the raw catalog parts.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const data=require('../modules/lorefy-catalog-data');
const {rewritePart,previousLog}=require('./fix-comic-types.cjs');
const {anilist,sleep}=require('./anilist.cjs');
const root=path.resolve(__dirname,'..'),uploads=path.join(root,'uploads');
const LOG=path.join(uploads,'catalog-sources','anilist-metadata.json');
// The same values uploads/lorefy-catalog-quality.js (publicationStatus) reads; anything else counts as unknown.
const STATUS={FINISHED:'مكتملة',RELEASING:'مستمرة',HIATUS:'متوقفة',CANCELLED:'متوقفة',NOT_YET_RELEASED:'قادمة'};
const KNOWN=/^(?:مكتملة?|مستمرة?|متوقفة?|قادمة|completed?|finished|ongoing|publishing|releasing|(?:on )?hiatus|paused|stalled|cancell?ed|discontinued|upcoming|not_yet_released)$/i;
const parts=()=>fs.readdirSync(uploads).filter(n=>/^lorefy-data-part\d+\.js$/.test(n)).map(n=>path.join(uploads,n));
const ids=r=>({mal:Number(r.malId||(/^mal-[a-z]+-(\d+)/.exec(r.id)||[])[1])||0,anilist:Number(r.anilistId||(/^(?:api-)?anilist-(\d+)/.exec(r.id)||[])[1])||0});
const missing=r=>!KNOWN.test(String(r.st||'').trim())||!Number(r.ch)||!Number(r.vol)||!(r.altTitles||[]).length;

function candidates(rows){
 return rows.filter(r=>/^(?:mal|anilist|api-anilist)-/.test(String(r.id))&&missing(r)).map(r=>Object.assign({id:String(r.id)},ids(r))).filter(c=>c.mal||c.anilist);
}

async function fetchSnapshot(dir){
 const list=candidates(parts().flatMap(f=>data.extractCatalogRecords(fs.readFileSync(f,'utf8')))),media=[];
 fs.mkdirSync(dir,{recursive:true});
 for(const [field,key] of [['idMal_in','mal'],['id_in','anilist']]){
  const all=[...new Set(list.map(c=>c[key]).filter(Boolean))];
  for(let i=0;i<all.length;i+=50){
   const d=await anilist('query($ids:[Int]){Page(perPage:50){media('+field+':$ids,type:MANGA){id idMal status chapters volumes title{romaji english native} synonyms}}}',{ids:all.slice(i,i+50)});
   media.push(...d.Page.media);await sleep(2200);
  }
 }
 fs.writeFileSync(path.join(dir,'snapshot.json'),JSON.stringify({retrievedAt:new Date().toISOString(),candidates:list,media}));
 console.log(JSON.stringify({candidates:list.length,media:media.length}));
}

// An AniList id wins over a MyAnimeList id; a MyAnimeList id shared by two AniList entries is ambiguous.
function lookup(media){
 const byId=new Map(),byMal=new Map();
 // AniList returns null for an entry it no longer serves.
 for(const m of media.filter(Boolean)){byId.set(m.id,m);if(m.idMal)byMal.set(m.idMal,byMal.has(m.idMal)&&(byMal.get(m.idMal)||{}).id!==m.id?null:m);}
 return c=>c.anilist&&byId.get(c.anilist)||c.mal&&byMal.get(c.mal)||null;
}
// The fields AniList adds to one record, without replacing what it already states.
function fill(row,m){
 const add={};
 if(!KNOWN.test(String(row.st||'').trim())&&STATUS[m.status])add.st=STATUS[m.status];
 if(!Number(row.ch)&&m.chapters>0)add.ch=m.chapters;
 if(!Number(row.vol)&&m.volumes>0)add.vol=m.volumes;
 if(!(row.altTitles||[]).length){
  const own=String(row.title||'').trim().toLowerCase(),seen=new Set([own]);
  const alt=[m.title.english,m.title.romaji,m.title.native].concat((m.synonyms||[]).slice(0,4)).map(t=>String(t||'').trim())
   .filter(t=>t&&!seen.has(t.toLowerCase())&&seen.add(t.toLowerCase()));
  if(alt.length)add.altTitles=alt;
 }
 return add;
}

// Earlier runs' records stay; a record enriched again lists every field AniList has filled. Records: [id, anilistId, fields].
function mergeRecords(previous,done){
 const records=new Map((previous||[]).map(r=>[r[0],r]));
 for(const [id,al,keys] of done)records.set(id,[id,al,[...new Set((records.get(id)||[0,0,[]])[2].concat(keys))]]);
 return [...records.values()];
}

function writeOutputs(snapshotPath){
 const payload=fs.readFileSync(snapshotPath,'utf8'),snapshot=JSON.parse(payload);
 if(!Array.isArray(snapshot.candidates)||!Array.isArray(snapshot.media))throw Error('Invalid snapshot');
 const find=lookup(snapshot.media),done=[],count={};
 for(const file of parts())rewritePart(file,row=>{
  if(!/^(?:mal|anilist|api-anilist)-/.test(String(row.id)))return false;
  const m=find(ids(row));if(!m)return false;
  const add=fill(row,m),keys=Object.keys(add);if(!keys.length)return false;
  Object.assign(row,add);for(const k of keys)count[k]=(count[k]||0)+1;done.push([row.id,m.id,keys]);return true;
 });
 const records=mergeRecords(previousLog(LOG).records,done);
 const total={};for(const r of records)for(const k of r[2])total[k]=(total[k]||0)+1;
 fs.writeFileSync(LOG,JSON.stringify({source:'AniList status, chapters, volumes and titles by MyAnimeList or AniList id',sourceUrl:'https://anilist.co/',
  retrievedAt:snapshot.retrievedAt,inputHash:crypto.createHash('sha256').update(payload).digest('hex'),candidates:snapshot.candidates.length,
  enriched:records.length,count:total,records},null,1)+'\n');
 execFileSync(process.execPath,[path.join(root,'tools','build-catalog-map.js')],{stdio:'inherit'});
 console.log(JSON.stringify({candidates:snapshot.candidates.length,enriched:done.length,count}));
}

async function main(args){
 const at=flag=>args.includes(flag)?args[args.indexOf(flag)+1]:'';
 if(at('--fetch'))return fetchSnapshot(path.resolve(at('--fetch')));
 if(at('--input'))return writeOutputs(path.resolve(at('--input')));
 throw Error('Use --fetch <dir> or --input <snapshot.json>');
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={fill,lookup,candidates,mergeRecords,KNOWN};
