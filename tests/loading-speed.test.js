const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=file=>fs.readFileSync(file,'utf8'),flush=async()=>{for(let i=0;i<40;i++)await new Promise(setImmediate);};

function characters(fetchImpl){
 const values=new Map(),box={URL,URLSearchParams,console,setTimeout,clearTimeout,fetch:fetchImpl,
  localStorage:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)}};
 box.window=box;vm.runInNewContext(read('modules/lorefy-character-system.js'),box);return box.LorefyCharacterSystem;
}
const row=id=>({role:'Main',character:{mal_id:id,name:'Hero '+id,images:{jpg:{image_url:''}}}});

test('a ready cast is shown while a slow source is still working, and two screens share the requests',async()=>{
 const calls=[];let release;const slow=new Promise(resolve=>{release=resolve;});
 const system=characters(url=>{
  calls.push(String(url));
  if(String(url).includes('api.tenrai.org'))return Promise.resolve({ok:true,status:200,json:async()=>({data:[row(1),row(2)]})});
  return slow;
 });
 const work={id:'mal-manga-9',title:'Fixture',type:'Manga'},first=[],second=[];let done=false;
 const a=system.loadCast(work,{onPartial:cast=>first.push(cast)});a.then(()=>{done=true;});
 await flush();
 assert.equal(first.at(-1).length,2);assert.equal(first.at(-1).complete,false);assert.equal(done,false);
 const before=calls.length,b=system.loadCast(work,{onPartial:cast=>second.push(cast)});
 await flush();
 assert.equal(calls.length,before,'the second screen starts no new requests');
 assert.equal(second[0].length,2);
 second[0][0].name='changed by one screen';assert.notEqual(first.at(-1)[0].name,'changed by one screen');
 release({ok:false,status:404,json:async()=>({})});
 const [x,y]=await Promise.all([a,b]);assert.equal(x.length,2);assert.equal(y.length,2);assert.equal(y.complete,x.complete);
});

function lists(stored,fetchImpl){
 const values=new Map(Object.entries(stored).map(([k,v])=>[k,JSON.stringify(v)]));
 const box={URL,URLSearchParams,console,setTimeout,clearTimeout,AbortController,fetch:fetchImpl,addEventListener(){},dispatchEvent(){},
  localStorage:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)},
  LOREFY_REMOTE_CATALOG:{enabled:true},LorefyMangaData:[]};
 box.window=box;vm.runInNewContext(read('modules/lorefy-api-catalog.js'),box);return{api:box.LorefyApiCatalog,values};
}
const media=(id,title)=>({id,title:{romaji:title},coverImage:{large:'https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/'+id+'.jpg'},format:'MANGA',countryOfOrigin:'JP',genres:[],startDate:{year:2026,month:12,day:1}});

test('an expired home list is shown at once and replaced when the new one arrives',async()=>{
 let release;const answer=new Promise(resolve=>{release=resolve;});
 const old={work:{id:'old',title:'Old',type:'Manga',genres:[]},start:{}};
 const {api}=lists({'lorefy.home.rails.v2':{'trending:':{at:Date.now()-7*3600000,rows:[old]}}},()=>answer);
 const fresh=[],rows=await api.homeRail('trending',list=>fresh.push(list));
 assert.equal(rows[0].work.title,'Old');assert.equal(fresh.length,0);
 release({ok:true,json:async()=>({data:{Page:{media:[media(7,'New')]}}})});await flush();
 assert.equal(fresh[0][0].work.title,'New');
});
