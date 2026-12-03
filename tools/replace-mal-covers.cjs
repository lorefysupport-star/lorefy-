'use strict';
// MyAnimeList covers (a risky host, see RISKY_COVER in modules/lorefy-catalog-identity.js) are replaced in the raw parts
// with the AniList cover of the same work, found by its MyAnimeList or AniList id; records without one keep theirs.
// --fetch <dir>  queries AniList in pages of 50 ids; --input <snapshot.json>  rewrites the raw catalog parts.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const data=require('../modules/lorefy-catalog-data');
const identity=require('../modules/lorefy-catalog-identity');
const {rewritePart}=require('./fix-comic-types.cjs');
const root=path.resolve(__dirname,'..'),uploads=path.join(root,'uploads');
const LOG=path.join(uploads,'catalog-sources','mal-cover-replacements.json');
const FIELDS=['sourceCoverUrl','cover','coverImage'];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const parts=()=>fs.readdirSync(uploads).filter(n=>/^lorefy-data-part\d+\.js$/.test(n)).map(n=>path.join(uploads,n));

function candidates(rows){
 return rows.filter(r=>FIELDS.some(k=>identity.isRiskyCover(r[k]))&&/myanimelist\.net/i.test(FIELDS.map(k=>r[k]).join(' '))).map(r=>({id:String(r.id),
  mal:Number(r.malId||(/^mal-[a-z]+-(\d+)/.exec(r.id)||[])[1])||0,anilist:Number(r.anilistId||(/^(?:api-)?anilist-(\d+)/.exec(r.id)||[])[1])||0}))
  .filter(c=>c.mal||c.anilist);
}

async function page(field,ids){
 const query='query($ids:[Int]){Page(perPage:50){media('+field+':$ids,type:MANGA){id idMal coverImage{extraLarge large}}}}';
 for(let t=0;t<5;t++){
  const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json','User-Agent':'LorefyCatalog/1.0 (lorefysupport@gmail.com)'},
   body:JSON.stringify({query,variables:{ids}}),signal:AbortSignal.timeout(60000)}).catch(()=>null);
  if(r&&r.ok)return (await r.json()).data.Page.media.map(m=>({id:m.id,idMal:m.idMal,cover:m.coverImage.extraLarge||m.coverImage.large||''}));
  await sleep(r&&r.status===429?(Number(r.headers.get('retry-after'))||60)*1000:5000*(t+1));
 }
 throw Error('AniList request failed');
}
async function fetchSnapshot(dir){
 const list=candidates(parts().flatMap(f=>data.extractCatalogRecords(fs.readFileSync(f,'utf8')))),media=[];
 fs.mkdirSync(dir,{recursive:true});
 for(const [field,key] of [['idMal_in','mal'],['id_in','anilist']]){
  const ids=[...new Set(list.map(c=>c[key]).filter(Boolean))];
  for(let i=0;i<ids.length;i+=50){media.push(...await page(field,ids.slice(i,i+50)));await sleep(2200);}
 }
 fs.writeFileSync(path.join(dir,'snapshot.json'),JSON.stringify({retrievedAt:new Date().toISOString(),candidates:list,media}));
 console.log(JSON.stringify({candidates:list.length,media:media.length}));
}

// An AniList id wins over a MyAnimeList id; a MyAnimeList id shared by two AniList entries is ambiguous.
function plan(snapshot){
 const byId=new Map(),byMal=new Map();
 for(const m of snapshot.media){byId.set(m.id,m);if(m.idMal)byMal.set(m.idMal,byMal.has(m.idMal)&&byMal.get(m.idMal).id!==m.id?null:m);}
 const out=[];
 for(const c of snapshot.candidates){
  const m=c.anilist&&byId.get(c.anilist)||c.mal&&byMal.get(c.mal);
  // AniList serves a placeholder ("default.jpg") for works without a cover.
  if(m&&/^https:\/\/s4\.anilist\.co\/file\/anilistcdn\/media\/manga\/cover\//.test(m.cover)&&!/\/default\.\w+$/.test(m.cover))out.push({id:c.id,anilist:m.id,cover:m.cover});
 }
 return out;
}

function writeOutputs(snapshotPath){
 const payload=fs.readFileSync(snapshotPath,'utf8'),snapshot=JSON.parse(payload);
 if(!Array.isArray(snapshot.candidates)||!Array.isArray(snapshot.media))throw Error('Invalid snapshot');
 const covers=new Map(plan(snapshot).map(p=>[p.id,p])),done=[];
 for(const file of parts())rewritePart(file,row=>{
  const p=covers.get(String(row.id));if(!p)return false;
  let changed=false;
  for(const k of FIELDS)if(identity.isRiskyCover(row[k])){row[k]=p.cover;changed=true;}
  if(changed)done.push([row.id,p.anilist]);return changed;
 });
 fs.writeFileSync(LOG,JSON.stringify({source:'AniList cover by MyAnimeList or AniList id',sourceUrl:'https://anilist.co/',retrievedAt:snapshot.retrievedAt,
  inputHash:crypto.createHash('sha256').update(payload).digest('hex'),candidates:snapshot.candidates.length,replaced:done.length,replacements:done},null,1)+'\n');
 execFileSync(process.execPath,[path.join(root,'tools','build-catalog-map.js')],{stdio:'inherit'});
 console.log(JSON.stringify({candidates:snapshot.candidates.length,replaced:done.length}));
}

async function main(args){
 const at=flag=>args.includes(flag)?args[args.indexOf(flag)+1]:'';
 if(at('--fetch'))return fetchSnapshot(path.resolve(at('--fetch')));
 if(at('--input'))return writeOutputs(path.resolve(at('--input')));
 throw Error('Use --fetch <dir> or --input <snapshot.json>');
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={plan,candidates};
