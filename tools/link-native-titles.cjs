'use strict';
// Open Library and Wikidata editions titled only in Japanese, Korean or Chinese script ("フルーツバスケット 23")
// get the series' English and romanized titles from AniList, so a Latin search finds them; a comic among them
// gets the type of its country of origin. Exact native title, one series, matching creator; novels are left alone.
// --fetch <dir>  queries AniList for each candidate; --input <snapshot.json>  rewrites the raw catalog parts.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const types=require('./fix-comic-types.cjs');
const root=path.resolve(__dirname,'..');
const LINKS=path.join(root,'uploads','catalog-sources','native-title-links.json');
const CJK=/[぀-ヿ一-鿿가-힯]/;
const ORIGIN={JP:'مانجا',KR:'مانهوا',CN:'مانها',TW:'مانها'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// "らんま½" and "らんま1/2" are one title.
const key=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s・·\-–—_:;!?、。,.'"「」『』~〜()[\]⁄/]/g,'');
// "愛蔵版 フルーツバスケット 4", "バガボンド(8)", "魔探偵ロキ　６巻" -> series title and volume.
function base(title){
 // Catalogues often type a minus or dash for the katakana long-vowel mark: "カ−ドキャプタ−さくら".
 const t=String(title||'').normalize('NFKC').replace(/(?<=[ァ-ヿ])[−‐―－]/g,'ー').replace(/^(?:愛蔵版|新装版|完全版|文庫版)\s*/,'').trim();
 // A bare number is a volume only after a space: "ゴルゴ13" and "らんま1/2" keep theirs.
 const m=/^(.*?)(?:\s*\((\d+)\)|\s*第?(\d+)巻|\s+(\d+))\s*$/.exec(t);
 return m&&m[1]?{title:m[1].trim(),vol:Number(m[2]||m[3]||m[4])}:{title:t,vol:0};
}
const latin=a=>new Set(String(a||'').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().split(/[^a-z]+/).filter(x=>x.length>=3));

function candidates(catalog){
 return catalog.filter(r=>/^(?:ol|wd)-/.test(String(r.id))&&/^(?:مانجا|مانهوا|مانها|كوميكس)$/.test(r.type)&&
  CJK.test(r.title||'')&&!/[A-Za-z]{3}/.test(r.title)).map(r=>Object.assign({id:String(r.id),title:r.title,auth:r.auth||'',type:r.type},base(r.title)));
}

async function request(search){
 const query='query($s:String){Page(perPage:8){media(search:$s,type:MANGA){id idMal format countryOfOrigin title{romaji english native} synonyms staff(perPage:8){nodes{name{full native}}}}}}';
 for(let t=0;t<5;t++){
  const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json','User-Agent':'LorefyCatalog/1.0 (lorefysupport@gmail.com)'},
   body:JSON.stringify({query,variables:{s:search}}),signal:AbortSignal.timeout(60000)}).catch(()=>null);
  if(r&&r.ok)return (await r.json()).data.Page.media;
  await sleep(r&&r.status===429?(Number(r.headers.get('retry-after'))||60)*1000:5000*(t+1));
 }
 throw Error('AniList request failed: '+search);
}
async function fetchSnapshot(dir){
 const list=candidates(types.catalogRows()),searches={};
 fs.mkdirSync(dir,{recursive:true});
 for(const c of list){
  if(searches[c.title])continue;
  searches[c.title]=(await request(c.title)).map(m=>({id:m.id,idMal:m.idMal,format:m.format,country:m.countryOfOrigin,romaji:m.title.romaji,
   english:m.title.english,native:m.title.native,synonyms:m.synonyms||[],staff:(m.staff&&m.staff.nodes||[]).map(n=>[n.name.full,n.name.native])}));
  await sleep(2200);
 }
 fs.writeFileSync(path.join(dir,'snapshot.json'),JSON.stringify({retrievedAt:new Date().toISOString(),candidates:list,searches}));
 console.log(JSON.stringify({candidates:list.length,searches:Object.keys(searches).length}));
}

function plan(snapshot){
 const links=[];
 for(const c of snapshot.candidates){
  const k=key(c.title);
  const hits=(snapshot.searches[c.title]||[]).filter(m=>[m.native].concat(m.synonyms).some(t=>CJK.test(t||'')&&key(t)===k));
  // One series only, and not a novel: a light novel shares its manga's native title.
  if(hits.length!==1||!/^(?:MANGA|ONE_SHOT)$/.test(hits[0].format)||!ORIGIN[hits[0].country])continue;
  const m=hits[0],own=latin(c.auth),native=key(c.auth);
  // A credited creator must be on the series' staff, by romanized name or native name.
  if(c.auth&&!m.staff.some(([full,nat])=>[...latin(full)].some(x=>own.has(x))||nat&&native.includes(key(nat))))continue;
  const names=[...new Set([m.english,m.romaji].filter(Boolean))].map(t=>c.vol?t+' '+c.vol:t);
  links.push({id:c.id,alt:names,anilist:m.id,from:c.type,to:ORIGIN[m.country]});
 }
 return links;
}

function writeOutputs(snapshotPath){
 const payload=fs.readFileSync(snapshotPath,'utf8'),snapshot=JSON.parse(payload);
 if(!Array.isArray(snapshot.candidates)||!snapshot.searches)throw Error('Invalid snapshot');
 const links=plan(snapshot),byId=new Map(links.map(l=>[l.id,l])),done=[],typed=[];
 const uploads=path.join(root,'uploads');
 for(const name of fs.readdirSync(uploads).filter(n=>/^lorefy-data-part\d+\.js$/.test(n)))
  types.rewritePart(path.join(uploads,name),row=>{
   const l=byId.get(String(row.id));if(!l)return false;
   const alt=[].concat(row.altTitles||[]),add=l.alt.filter(t=>!alt.includes(t));
   const retype=row.type!==l.to&&!row.typeSource;
   if(!add.length&&!retype)return false;
   row.altTitles=alt.concat(add);
   if(retype){typed.push([row.id,row.type,l.to,'AniList',String(l.anilist)]);row.type=l.to;row.typeSource='AniList';}
   done.push([row.id,l.anilist,add]);return true;
  });
 types.logFixes(typed);
 fs.writeFileSync(LINKS,JSON.stringify({source:'AniList native title, creators and country of origin',sourceUrl:'https://anilist.co/',
  retrievedAt:snapshot.retrievedAt,inputHash:crypto.createHash('sha256').update(payload).digest('hex'),candidates:snapshot.candidates.length,
  linked:links.length,links:links.map(l=>[l.id,l.anilist,l.alt])},null,1)+'\n');
 execFileSync(process.execPath,[path.join(root,'tools','build-catalog-map.js')],{stdio:'inherit'});
 console.log(JSON.stringify({candidates:snapshot.candidates.length,linked:links.length,updated:done.length,retyped:typed.length}));
}

async function main(args){
 const at=flag=>args.includes(flag)?args[args.indexOf(flag)+1]:'';
 if(at('--fetch'))return fetchSnapshot(path.resolve(at('--fetch')));
 if(at('--input'))return writeOutputs(path.resolve(at('--input')));
 throw Error('Use --fetch <dir> or --input <snapshot.json>');
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={plan,base,candidates};
