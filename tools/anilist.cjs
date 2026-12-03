'use strict';
// AniList GraphQL for the catalog tools: public, no account; waits out rate limits (429 Retry-After) and retries.
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function anilist(query,variables){
 for(let t=0;t<5;t++){
  const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json','User-Agent':'LorefyCatalog/1.0 (lorefysupport@gmail.com)'},
   body:JSON.stringify({query,variables}),signal:AbortSignal.timeout(60000)}).catch(()=>null);
  if(r&&r.ok)return (await r.json()).data;
  await sleep(r&&r.status===429?(Number(r.headers.get('retry-after'))||60)*1000:5000*(t+1));
 }
 throw Error('AniList request failed: '+JSON.stringify(variables).slice(0,120));
}
module.exports={anilist,sleep};
