const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const backend=fs.readFileSync('backend/lorefy-backend.js','utf8');
function harness(){
 const requests=[],jobs=[];
 const localStorage={getItem:key=>key==='lorefy.activeUser.v1'?'reader':null};
 const window={localStorage,Blob,LOREFY_SUPABASE:{url:'https://test.invalid',anonKey:'fixture'},crypto:{randomUUID:()=> 'fixture'},LorefyImageUpload:{
  limit:()=>4096, async prepare(file,kind,options){jobs.push({size:file.size,kind,current:options.isCurrent()});return new Blob(['compressed'],{type:'image/webp'});}
 }};
 vm.runInNewContext(backend,{window,localStorage,atob,console,fetch:async(url,options)=>{requests.push({url,...options});return {ok:true};}});
 const b=window.LorefyBackend;
 Object.assign(b,{mode:'live',user:{id:'reader'},client:{auth:{getSession:async()=>({data:{session:{access_token:'fixture',user:{id:'reader'}}}})}}});
 return {b,window,jobs,requests};
}
const large='data:image/png;base64,'+Buffer.alloc(12000).toString('base64');
test('profile, review and artwork uploads send the smaller binary with its matching MIME and extension',async()=>{
 const {b,jobs,requests}=harness();
 await b._uploadProfileMedia('reader','avatar',large);
 await b._uploadProfileMedia('reader','banner',large);
 await b._uploadReviewMedia('reader','review',large);
 await b._uploadCustomArtwork('reader','covers',large);
 await b._uploadCustomArtwork('reader','characters',large);
 assert.deepEqual(jobs.map(j=>j.kind),['avatar','banner','review','cover','character']);
 assert.ok(jobs.every(j=>j.size===12000&&j.current));
 assert.ok(requests.every(r=>r.body.size===10&&r.headers['content-type']==='image/webp'&&r.url.endsWith('.webp')));
});
test('failed compression or account changes never dispatch big or stale uploads',async()=>{
 const {b,window,requests}=harness();
 window.LorefyImageUpload.prepare=async()=>{throw Error('conversion failed');};
 await assert.rejects(b._uploadReviewMedia('reader','review',large),/conversion failed/);
 window.LorefyImageUpload.prepare=async()=>{b._communityEpoch++;return new Blob(['small'],{type:'image/webp'});};
 await assert.rejects(b._uploadCustomArtwork('reader','covers',large),{code:'LOREFY_SESSION_INVALID'});
 assert.equal(requests.length,0);
});
test('under-budget bytes are not encoded twice, and an oversized encoder result is never sent',async()=>{
 const {b,window,jobs,requests}=harness();
 await b._uploadCustomArtwork('reader','characters','data:image/png;base64,YQ==');
 assert.equal(jobs.length,0);
 assert.equal(requests[0].body.byteLength,1);
 window.LorefyImageUpload.prepare=async()=>new Blob([Buffer.alloc(4097)],{type:'image/jpeg'});
 await assert.rejects(b._uploadProfileMedia('reader','avatar',large),/compression failed/i);
 assert.equal(requests.length,1);
});
test('late legacy dialog binding cannot disable the photo framer while editing is inert',()=>{
 const growth=fs.readFileSync('modules/lorefy-growth-features.js','utf8');
 const start=growth.indexOf('  function enhanceInteractionAccessibility(');
 const end=growth.indexOf('    var links =',start);
 let inert=true,bound=0;
 const attrs={},sheet={dataset:{},closest:selector=>selector==='[inert]'&&inert?{}:null,
  getAttribute:key=>attrs[key],setAttribute:(key,value)=>{attrs[key]=value;},querySelector:()=>null,parentElement:{}};
 const doc={body:{},querySelectorAll:selector=>selector==='.nc-sheet:not([data-lf-dialog-wired])'?[sheet]:[]};
 const scope={doc,labelIconOnlyButtons(){},enhanceReadingChoices(){},enhanceCustomizeNavigation(){},legacySheetLabel:()=> 'Photo editor',bindDialogKeys(){bound++;},
  MutationObserver:class{observe(){}}};
 vm.runInNewContext(growth.slice(start,end)+'}',scope);
 scope.enhanceInteractionAccessibility();
 assert.equal(bound,0);
 assert.equal(sheet.dataset.lfDialogWired,undefined);
 inert=false;
 scope.enhanceInteractionAccessibility();
 assert.equal(bound,1);
 assert.equal(attrs.role,'dialog');
});
