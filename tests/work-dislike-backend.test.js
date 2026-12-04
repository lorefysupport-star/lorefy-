const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function harness(){
 const values=new Map([['lorefy.activeUser.v1','owner']]),calls=[];
 const storage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 const window={localStorage:storage};vm.runInNewContext(fs.readFileSync('backend/lorefy-backend.js','utf8'),{window,localStorage:storage,URL,console,setTimeout,clearTimeout});
 const api=window.LorefyBackend;let result={count:734,data:null,error:null},gate=null;
 const client={from:table=>{calls.push(['from',table]);const q={then:(a,b)=>Promise.resolve(gate?gate():result).then(a,b)};for(const key of ['select','eq'])q[key]=(...args)=>{calls.push([key,...args]);return q;};return q;}};
 Object.assign(api,{mode:'live',user:{id:'owner'},client,_communityEpoch:1});
 return {api,values,calls,setResult:r=>result=r,setGate:g=>gate=g};
}
test('the existing publishing RPC preserves a deliberate zero and false recommendation',async()=>{
 const h=harness();let payload;
 h.api._requireAvailable=()=>{};h.api.getSession=async()=>({userId:'owner'});h.api._hydrateReview=async row=>row;
 h.api.client.rpc=async(name,args)=>{assert.equal(name,'publish_review');payload=args;return {data:{id:'saved',rating:args.review_rating,recommend:args.review_recommend},error:null};};
 const row=await h.api.publishReview({workId:'work',rating:0,recommend:false,body:'',images:[]});
 assert.equal(row.rating,0);assert.equal(row.recommend,false);assert.equal(payload.review_rating,0);assert.equal(payload.review_recommend,false);
});
