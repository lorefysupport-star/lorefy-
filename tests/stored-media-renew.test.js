const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('backend/lorefy-backend.js','utf8');
const path='/storage/v1/object/sign/profile-media/',base='https://tutbvvpklyqtykqoacbz.supabase.co'+path,legacyBase='https://qsroxmltioxqozmykens.supabase.co'+path;
const signed=(user,exp,root=base)=>root+user+'/avatar.jpg?token=h.'+Buffer.from(JSON.stringify({exp})).toString('base64url')+'.s';
const key='lorefy.user.privateReviews.v2',now=Math.floor(Date.now()/1000);

function harness(reviews){
 const values=new Map([['lorefy.activeUser.v1','a'],[key,JSON.stringify(reviews)]]),events=[],signs=[];
 const ls={get length(){return values.size;},key:i=>[...values.keys()][i],getItem:k=>values.has(k)?values.get(k):null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)};
 const scope={localStorage:ls,URL,LOREFY_SUPABASE:{url:'https://tutbvvpklyqtykqoacbz.supabase.co'},atob,document:{addEventListener(){},removeEventListener(){}},addEventListener(){},console:{warn(){}},
  CustomEvent:class{constructor(type,init){this.type=type;this.detail=init.detail;}},dispatchEvent:e=>events.push(e)};
 vm.runInNewContext(source,scope);const api=scope.LorefyBackend;
 api._profileMediaUrl=async url=>{signs.push(url);if(url.includes('/gone/'))throw Error('not found');return url.split('?')[0]+'?token=fresh';};
 return{api,values,events,signs};
}

test('expired avatar links in stored reviews are re-signed once and announced',async()=>{
 const old=signed('u1',now-86400),live=signed('u2',now+80000);
 const h=harness([{id:1,av:old},{id:2,av:old},{id:3,av:live}]);
 await h.api._renewStoredMediaUrls('a');
 const rows=JSON.parse(h.values.get(key));
 assert.equal(rows[0].av,base+'u1/avatar.jpg?token=fresh');assert.equal(rows[1].av,rows[0].av);assert.equal(rows[2].av,live);
 assert.deepEqual(h.signs,[old]);
 assert.ok(h.events.some(e=>e.type==='lorefy:stored-state'&&e.detail.key===key));
});

test('a failed sign keeps the old link, and a changed owner writes nothing',async()=>{
 const gone=signed('gone',now-10);
 const h=harness([{id:1,av:gone}]);await h.api._renewStoredMediaUrls('a');
 assert.equal(JSON.parse(h.values.get(key))[0].av,gone);
 const other=harness([{id:1,av:signed('u1',now-10)}]);const before=other.values.get(key);
 other.values.set('lorefy.activeUser.v1','b');await other.api._renewStoredMediaUrls('a');
 assert.equal(other.values.get(key),before);assert.equal(other.events.length,0);
});

test('live links on the pre-move server are re-signed on the current one',async()=>{
 const legacy=signed('u3',now+80000,legacyBase),live=signed('u2',now+80000);
 const h=harness([{id:1,av:legacy},{id:2,av:live}]);await h.api._renewStoredMediaUrls('a');
 assert.deepEqual(h.signs,[legacy]);
 assert.equal(h.api._profileMediaPath('u3','avatar',legacy),'u3/avatar.jpg');
 assert.equal(h.api._profileMediaPath('u3','avatar','https://evil.example'+path+'u3/avatar.jpg'),'');
});
