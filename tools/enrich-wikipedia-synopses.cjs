'use strict';
// Real synopses for novels, books and comics that have none (or only Lorefy filler): the lead of the work's
// English Wikipedia article, and of its Arabic article when Wikidata links one. Text is CC BY-SA 4.0; each work
// keeps synopsisAttribution {source:'Wikipedia',license,en,ar} and the work page links the article.
//   node tools/enrich-wikipedia-synopses.cjs --fetch <dir> [--limit N]  writes <dir>/snapshot.json (network, resumable)
//   node tools/enrich-wikipedia-synopses.cjs --input <snapshot> writes the raw parts; then rebuild the runtime catalog
const fs=require('node:fs'),path=require('node:path');
const {rewritePart}=require('./fix-comic-types.cjs');
const root=path.resolve(__dirname,'..'),uploads=path.join(root,'uploads');
const TYPES=new Set(['رواية','كتاب','كوميكس']);
const KIND={'رواية':'novel','كتاب':'book','كوميكس':'comic'};
// Wikimedia's robot policy asks automated clients to name a contact; anonymous clients get far tighter limits.
const UA={'User-Agent':'LorefyCatalogEnrichment/1.0 (lorefysupport@gmail.com)','Accept':'application/json'};
const LICENSE='CC BY-SA 4.0';
// The same filler sourceSynopsis() in modules/lorefy-catalog-data.js refuses to show.
const FILLER=/this (?:lorefy|catalog) entry includes|is available in the Lorefy .* catalog|Open Library subjects:|^curated .* entry|^a cataloged .* imported|^completed web novel listed on FreeWebNovel/i;
const real=t=>typeof t==='string'&&t.trim().length>40&&!FILLER.test(t);
const arabic=t=>/[؀-ۿ]/.test(t);

function needs(row){
 if(!row||!TYPES.has(row.type)||!row.title||!row.auth)return null;
 const texts=[row.synopsisEn,row.synopsis,row.sourceSynopsis,row.originalSynopsis,row.description,row.synopsisAr];
 const en=texts.some(t=>real(t)&&!arabic(t)),ar=texts.some(t=>real(t)&&arabic(t));
 return en&&ar?null:{en:!en,ar:!ar};
}
// "King, Stephen, 1947-" -> "King"; "Frank Herbert" -> "Herbert".
function surname(auth){
 const a=String(auth||'').split(/;|&| and /)[0].replace(/\([^)]*\)/g,'').replace(/,\s*(?:b\.\s*)?\d{4}.*$/,'').trim();
 const parts=a.includes(',')?[a.split(',')[0]]:a.split(/\s+/);
 return (parts[parts.length-1]||'').replace(/[^\p{L}'-]/gu,'').toLowerCase();
}
// The article must name the author and say what kind of work it is: "Dune is a 1965 ... novel by ... Frank Herbert".
function fits(extract,row){
 const text=String(extract||''),head=text.slice(0,600).toLowerCase(),name=surname(row.auth);
 if(!name||name.length<3||!head.includes(name))return false;
 const kinds={novel:/novel|novella|book|story/,book:/book|memoir|essay|treatise|work|autobiography|biography/,comic:/comic|graphic novel|series|book/};
 return kinds[KIND[row.type]].test(head);
}
// Whole sentences up to the 400 characters the runtime catalog keeps.
function lead(extract,limit=400){
 // Arabic articles may open with a hatnote: "هذا المقال عن ... إذا كنت تبحث عن ... انظر ...".
 const text=String(extract||'').replace(/\s*\([^()]*\)/g,'').replace(/\s+/g,' ').trim().replace(/^(?:هذا المقال|هذه المقالة|لمعان[ٍ]? أخرى)[^.]*\.\s*/,'');
 const sentences=text.match(/[^.!?؟]+[.!?؟]+(?:\s|$)/g)||[text];let out='';
 for(const s of sentences){if((out+s).trim().length>limit)break;out+=s;}
 return out.trim()||(text.length<=limit?text:'');
}

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getJson(url,body){
 // Wikipedia rate-limits by IP (429 with Retry-After); a long run outlasts several limit windows, so back off up to ~2 hours.
 for(let t=0;t<20;t++){
  const r=await fetch(url,body?{method:'POST',headers:UA,body,signal:AbortSignal.timeout(60000)}:{headers:UA,signal:AbortSignal.timeout(60000)}).catch(()=>null);
  if(r&&r.ok)return r.json();
  if(r&&r.status>=400&&r.status<500&&r.status!==429)throw Error('Request refused '+r.status+': '+url.slice(0,120));
  const wait=Math.min(600,Math.max(Number(r&&r.headers.get('retry-after'))||0,15*2**Math.min(t,5)));
  console.log('retry',t+1,r?r.status:'network',url.split('?')[0],'wait',wait+'s');
  await sleep(wait*1000);
 }
 throw Error('Request failed: '+url.slice(0,120));
}
// POST: fifty long (often Arabic, percent-encoded) titles overflow the URL limit (414).
const api=(host,params)=>getJson('https://'+host+'/w/api.php',new URLSearchParams(Object.assign({format:'json',formatversion:'2'},params)));

async function fetchSnapshot(dir,limit=Infinity){
 fs.mkdirSync(dir,{recursive:true});
 const out=path.join(dir,'snapshot.json');
 const snap=fs.existsSync(out)?JSON.parse(fs.readFileSync(out,'utf8')):{retrievedAt:new Date().toISOString(),license:LICENSE,done:[],works:{}};
 const done=new Set(snap.done),save=()=>fs.writeFileSync(out,JSON.stringify(snap));
 const runtime=path.join(uploads,'catalog-runtime');
 const rows=fs.readdirSync(runtime).filter(n=>/^lorefy-data-part\d+\.json$/.test(n)).flatMap(n=>JSON.parse(fs.readFileSync(path.join(runtime,n),'utf8')));
 // Most-read first, so an interrupted run still covers the works people open.
 const todo=rows.filter(r=>needs(r)&&!done.has(r.id)).sort((a,b)=>(Number(b.pop)||0)+(Number(b.r)||0)*10-(Number(a.pop)||0)-(Number(a.r)||0)*10).slice(0,limit);
 console.log('works to look up',todo.length);
 for(let i=0;i<todo.length;i+=25){
  const batch=todo.slice(i,i+25),want=new Map();
  for(const row of batch){const t=String(row.title).trim();for(const title of [t+' ('+KIND[row.type]+')',t])(want.get(title)||want.set(title,[]).get(title)).push(row);}
  const resolved=await api('en.wikipedia.org',{action:'query',redirects:'1',prop:'pageprops',ppprop:'wikibase_item|disambiguation',titles:[...want.keys()].join('|')});
  const q=resolved.query||{},alias=new Map();
  for(const r of (q.normalized||[]).concat(q.redirects||[]))alias.set(r.from,r.to);
  const pages=new Map((q.pages||[]).filter(p=>!p.missing&&p.pageprops&&p.pageprops.wikibase_item&&!('disambiguation' in p.pageprops)).map(p=>[p.title,p]));
  const found=new Map();
  for(const [title,list] of want){let to=title;for(let k=0;k<3&&alias.has(to);k++)to=alias.get(to);const page=pages.get(to);if(page)for(const row of list)if(!found.has(row.id))found.set(row.id,page);}
  const titles=[...new Set([...found.values()].map(p=>p.title))];
  const extracts=new Map();
  for(let j=0;j<titles.length;j+=20){
   const e=await api('en.wikipedia.org',{action:'query',prop:'extracts',exintro:'1',explaintext:'1',exlimit:'20',titles:titles.slice(j,j+20).join('|')});
   for(const p of (e.query&&e.query.pages)||[])if(p.extract)extracts.set(p.title,p.extract);
   await sleep(300);
  }
  const matched=[];
  for(const row of batch){const page=found.get(row.id),text=page&&extracts.get(page.title);if(page&&fits(text,row))matched.push([row,page,text]);}
  const qids=[...new Set(matched.map(([,p])=>p.pageprops.wikibase_item))],arTitles=new Map();
  for(let j=0;j<qids.length;j+=50){
   const w=await getJson('https://www.wikidata.org/w/api.php?'+new URLSearchParams({action:'wbgetentities',format:'json',props:'sitelinks',sitefilter:'arwiki',ids:qids.slice(j,j+50).join('|')}));
   for(const [id,ent] of Object.entries(w.entities||{}))if(ent.sitelinks&&ent.sitelinks.arwiki)arTitles.set(id,ent.sitelinks.arwiki.title);
  }
  const arTexts=new Map(),wantedAr=[...new Set(matched.filter(([r,p])=>needs(r).ar&&arTitles.has(p.pageprops.wikibase_item)).map(([,p])=>arTitles.get(p.pageprops.wikibase_item)))];
  for(let j=0;j<wantedAr.length;j+=20){
   const e=await api('ar.wikipedia.org',{action:'query',prop:'extracts',exintro:'1',explaintext:'1',exlimit:'20',titles:wantedAr.slice(j,j+20).join('|')});
   for(const p of (e.query&&e.query.pages)||[])if(p.extract)arTexts.set(p.title,p.extract);
   await sleep(300);
  }
  for(const [row,page,text] of matched){
   const qid=page.pageprops.wikibase_item,arTitle=arTitles.get(qid),need=needs(row),entry={qid};
   if(need.en){entry.en=lead(text);entry.enUrl='https://en.wikipedia.org/wiki/'+encodeURIComponent(page.title.replace(/ /g,'_'));}
   if(need.ar&&arTitle&&arTexts.get(arTitle)){entry.ar=lead(arTexts.get(arTitle));entry.arUrl='https://ar.wikipedia.org/wiki/'+encodeURIComponent(arTitle.replace(/ /g,'_'));}
   if(entry.en||entry.ar)snap.works[row.id]=entry;
  }
  for(const row of batch)snap.done.push(row.id);
  save();if(i%500===0){console.log(i+batch.length,'/',todo.length,'found',Object.keys(snap.works).length);}
  await sleep(1500);
 }
 save();console.log(JSON.stringify({looked:todo.length,found:Object.keys(snap.works).length}));
}

// Fills only what is missing; an existing real synopsis or credit is never replaced.
function apply(row,entry){
 if(!entry||!needs(row))return false;
 const need=needs(row);let changed=false;
 const credit=row.synopsisAttribution&&row.synopsisAttribution.source==='Wikipedia'?row.synopsisAttribution:null;
 if(row.synopsisAttribution&&!credit)return false;
 const next=Object.assign({source:'Wikipedia',license:LICENSE},credit||{});
 if(need.en&&entry.en&&entry.enUrl){row.synopsisEn=entry.en;if(!real(row.synopsis)||FILLER.test(row.synopsis||''))row.synopsis=entry.en;next.en=entry.enUrl;changed=true;}
 if(need.ar&&entry.ar&&entry.arUrl){row.synopsisAr=entry.ar;next.ar=entry.arUrl;changed=true;}
 if(changed)row.synopsisAttribution=next;
 return changed;
}
// Titles that redirect to one article (a series page, or the first book) would all get that book's text:
// when several works share an article, only the work it is named after keeps it.
function sharedArticles(works,titleOf){
 const key=s=>String(s||'').toLowerCase().replace(/\s*\([^)]*\)\s*$/,'').replace(/^(?:the|a|an) /,'').replace(/[^\p{L}\p{N}]/gu,'');
 const byUrl=new Map(),drop=new Set();
 for(const [id,entry] of Object.entries(works))if(entry.enUrl)(byUrl.get(entry.enUrl)||byUrl.set(entry.enUrl,[]).get(entry.enUrl)).push(id);
 for(const [url,ids] of byUrl){if(ids.length<2)continue;const article=key(decodeURIComponent(url.split('/wiki/')[1]||'').replace(/_/g,' '));for(const id of ids)if(key(titleOf(id))!==article)drop.add(id);}
 return drop;
}
// Takes back text an earlier run filled from an article that turned out to be shared.
function unapply(row,entry){
 const credit=row.synopsisAttribution;if(!entry||!credit||credit.source!=='Wikipedia')return false;
 for(const field of ['synopsisEn','synopsis'])if(entry.en&&row[field]===entry.en)delete row[field];
 if(entry.ar&&row.synopsisAr===entry.ar)delete row.synopsisAr;
 delete row.synopsisAttribution;return true;
}
function writeParts(snapshotPath){
 const snap=JSON.parse(fs.readFileSync(snapshotPath,'utf8'));let rows=0;
 const runtime=path.join(uploads,'catalog-runtime'),titles=new Map();
 for(const n of fs.readdirSync(runtime).filter(n=>/^lorefy-data-part\d+\.json$/.test(n)))for(const r of JSON.parse(fs.readFileSync(path.join(runtime,n),'utf8')))titles.set(String(r.id),r.title);
 const drop=sharedArticles(snap.works,id=>titles.get(String(id)));let removed=0;
 for(const n of fs.readdirSync(uploads).filter(n=>/^lorefy-data-part\d+\.js$/.test(n)))rows+=rewritePart(path.join(uploads,n),row=>{if(!drop.has(String(row.id)))return apply(row,snap.works[row.id]);const undone=unapply(row,snap.works[row.id]);if(undone)removed++;return undone;});
 fs.writeFileSync(path.join(uploads,'catalog-sources','wikipedia-synopses.json'),JSON.stringify({source:'Wikipedia (en, ar) via the MediaWiki API',license:LICENSE,
  licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',retrievedAt:snap.retrievedAt,looked:snap.done.length,found:Object.keys(snap.works).length,applied:rows-removed,sharedArticlesSkipped:drop.size},null,2)+'\n');
 console.log(JSON.stringify({applied:rows-removed,removed,skipped:drop.size}));
}
if(require.main===module){
 const args=process.argv.slice(2),at=f=>args.includes(f)?args[args.indexOf(f)+1]:'';
 if(at('--fetch'))fetchSnapshot(path.resolve(at('--fetch')),Number(at('--limit'))||Infinity).catch(e=>{console.error(e);process.exit(1);});
 else if(at('--input'))writeParts(path.resolve(at('--input')));
 else throw Error('Use --fetch <dir> or --input <snapshot.json>');
}
module.exports={needs,surname,fits,lead,apply,sharedArticles,unapply};
