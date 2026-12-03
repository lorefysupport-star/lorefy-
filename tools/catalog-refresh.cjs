'use strict';
// Re-runs every catalog source tool in a fixed order, then rebuilds the runtime catalog and search index.
// Each step saves its own snapshot (<dir>/<step>/snapshot.json) before it writes anything, and a later step's
// candidates come from the catalog the earlier steps left, so steps run one after another: fetch, then input.
// The run is resumable: a saved snapshot is not fetched again, and a step listed in <dir>/done.json is skipped.
//   node tools/catalog-refresh.cjs <dir> [--only step,step]
// Afterwards: bump the catalog version pin, sync the iOS mirrors, run npm test, and review the diff before a commit.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {acquireCatalogLock}=require('./catalog-import-lock.js');
const root=path.resolve(__dirname,'..');
// Sources (new works) first, then the fixes that read them.
const STEPS=['import-wikidata-series','import-openlibrary-popular','import-wikidata-comics','import-openlibrary-comic-volumes',
 'fix-comic-types','link-native-titles','replace-mal-covers','enrich-anilist-metadata'];
// Comic volumes are searched for the series in the Wikidata comics snapshot of the same run.
const EXTRA={'import-openlibrary-comic-volumes':dir=>['--wikidata',path.join(dir,'import-wikidata-comics','snapshot.json')]};
const REBUILD=[['tools/build-runtime-catalog.js'],['tools/build-catalog-search-index.mjs'],['tools/build-arabic-enrichment.js']];

const run=args=>execFileSync(process.execPath,args,{cwd:root,stdio:'inherit'});

async function refresh(dir,only){
 const steps=only.length?STEPS.filter(s=>only.includes(s)):STEPS;
 if(only.some(s=>!STEPS.includes(s)))throw Error('Unknown step; use one of: '+STEPS.join(', '));
 if(steps.includes('import-openlibrary-comic-volumes')&&!steps.includes('import-wikidata-comics')&&!fs.existsSync(path.join(dir,'import-wikidata-comics','snapshot.json')))
  throw Error('import-openlibrary-comic-volumes reads the Wikidata comics snapshot of the same run: run import-wikidata-comics in '+dir+' first');
 fs.mkdirSync(dir,{recursive:true});
 const donePath=path.join(dir,'done.json'),done=fs.existsSync(donePath)?JSON.parse(fs.readFileSync(donePath,'utf8')):[];
 const release=await acquireCatalogLock(root);
 try{
  for(const step of steps){
   if(done.includes(step)){console.log('skip '+step+' (done)');continue;}
   const tool=path.join('tools',step+'.cjs'),snapshot=path.join(dir,step,'snapshot.json');
   if(!fs.existsSync(snapshot))run([tool,'--fetch',path.join(dir,step)].concat(EXTRA[step]?EXTRA[step](dir):[]));
   run([tool,'--input',snapshot]);
   done.push(step);fs.writeFileSync(donePath,JSON.stringify(done,null,1)+'\n');
  }
  for(const args of REBUILD)run(args);
 }finally{release();}
 console.log('Next: bump the catalog version pin, sync the iOS mirrors, run npm test, review the diff.');
}

if(require.main===module){
 const args=process.argv.slice(2),at=args.indexOf('--only');
 const only=at>=0?String(args[at+1]||'').split(',').filter(Boolean):[];
 const dir=args.find((a,i)=>!a.startsWith('--')&&(at<0||i!==at+1));
 if(!dir){console.error('Use: node tools/catalog-refresh.cjs <dir> [--only '+STEPS.join(',')+']');process.exitCode=1;}
 else refresh(path.resolve(dir),only).catch(e=>{console.error(e);process.exitCode=1;});
}
module.exports={STEPS,EXTRA};
