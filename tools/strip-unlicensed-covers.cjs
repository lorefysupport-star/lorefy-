'use strict';
// FreeWebNovel (a piracy site) and Jarir store photos are not licensed covers (owner decision 2026-12-03).
// uploads/lorefy-catalog-quality.js already blanks them after a part loads, but lists drawn before that pass
// still requested them, so the raw parts drop them too: the same fields, the same hosts, the facts kept.
//   node tools/strip-unlicensed-covers.cjs
const fs=require('node:fs'),path=require('node:path');
const {rewritePart}=require('./fix-comic-types.cjs');
const uploads=path.resolve(__dirname,'..','uploads');
const FIELDS=['sourceCoverUrl','cover','coverImage'],UNLICENSED=/^https?:\/\/(?:[^/]*\.)?(?:freewebnovel\.com|jarir\.com)\//i;

function strip(row){
 let changed=false;
 for(const k of FIELDS)if(UNLICENSED.test(String(row[k]||''))){row[k]='';changed=true;}
 if(/freewebnovel/i.test(String(row.pl||''))){row.pl='';changed=true;}
 return changed;
}
if(require.main===module){
 let rows=0;
 for(const n of fs.readdirSync(uploads).filter(n=>/^lorefy-data-part\d+\.js$/.test(n)))rows+=rewritePart(path.join(uploads,n),strip);
 console.log(JSON.stringify({stripped:rows}));
}
module.exports={strip};
