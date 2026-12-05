const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {stripTypeScriptTypes}=require('node:module'),{webcrypto}=require('node:crypto');
const source=stripTypeScriptTypes(fs.readFileSync('supabase/functions/dispatch-notifications/index.ts','utf8').replace(/^import .*createClient.*\r?\n/,''));
const A='11111111-1111-4111-8111-111111111111',N='22222222-2222-4222-8222-222222222222';
const key=(async()=>{
 const pair=await webcrypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 return '-----BEGIN PRIVATE KEY-----\n'+Buffer.from(await webcrypto.subtle.exportKey('pkcs8',pair.privateKey)).toString('base64')+'\n-----END PRIVATE KEY-----';
})();
async function runtime(devices,transport,options={}){
 let handler;const calls=[],deleted=[],timeouts=[];
 const env={PUSH_WEBHOOK_SECRET:'fixture-webhook-only',SUPABASE_URL:'https://fixture.invalid',SUPABASE_SERVICE_ROLE_KEY:'fixture-only',APNS_TEAM_ID:'FIXTURE',APNS_KEY_ID:'FIXTURE',APNS_PRIVATE_KEY:await key};
 const notification={id:N,user_id:A,kind:'test',title:'Fixture',body:'Synthetic test',target_path:'/community',data:{},event_key:'fixture-event',...options.notification};
 // A table-aware stand-in for the service client: every query is awaitable, like PostgREST builders.
 const client={from(table){const q={head:false,filters:{}};
  const result=()=>{
   if(table==='notifications'&&q.head)return q.filters['data->>event']?{count:options.groupCount??1,error:null}:{count:options.unreadCount??7,error:options.countError};
   return{data:{notifications:notification,push_device_tokens:devices,notification_settings:options.settings??null,review_comments:options.comment??null,reviews:options.review??{spoiler:false},community_posts:options.post??null}[table],error:null};
  };
  const builder={select(_,o){if(o&&o.head)q.head=true;return builder;},eq(k,v){q.filters[k]=v;return builder;},is(k,v){q.filters[k]=v;return builder;},gte(){return builder;},order(){return builder;},limit(){return builder;},
   maybeSingle:async()=>result(),then(ok,fail){return Promise.resolve(result()).then(ok,fail);},delete(){return builder;},in:async(_,ids)=>{deleted.push(...ids);return{error:null};}};
  return builder;}};
 const FakeAbortSignal={timeout(ms){timeouts.push(ms);const controller=new AbortController();setTimeout(()=>controller.abort(new Error('fixture timeout')),5);return controller.signal;}};
 vm.runInNewContext(source,{Deno:{env:{get:k=>env[k]},serve:fn=>{handler=fn;}},createClient:()=>client,crypto:webcrypto,TextEncoder,Uint8Array,Response,btoa,atob,AbortSignal:FakeAbortSignal,
  fetch:async(url,options)=>{calls.push({url,options});return transport(url,options);}});
 const request=()=>new Request('https://fixture.invalid/dispatch',{method:'POST',headers:{'x-lorefy-webhook-secret':env.PUSH_WEBHOOK_SECRET,'Content-Type':'application/json'},body:JSON.stringify({type:'INSERT',schema:'public',table:'notifications',record:{id:N,user_id:A}})});
 return{send:()=>handler(request()),calls,deleted,timeouts};
}
const device=id=>({id,token:'synthetic-'+id,environment:'production'});

test('badge is the actual unread total rather than always one',async()=>{
 const h=await runtime([device('healthy')],async()=>new Response(null,{status:200}),{unreadCount:7});await h.send();
 assert.equal(JSON.parse(h.calls[0].options.body).aps.badge,7);
});
test('a notification already read before dispatch never sends a stale system alert',async()=>{
 const h=await runtime([device('healthy')],async()=>new Response(null,{status:200}),{notification:{read_at:'2026-11-13T00:00:00Z'}});await h.send();assert.equal(h.calls.length,0);
});
test('count failure does not drop the alert or publish an invented badge',async()=>{
 const h=await runtime([device('healthy')],async()=>new Response(null,{status:200}),{countError:{message:'offline'}});await h.send();
 assert.equal(h.calls.length,1);assert.equal(JSON.parse(h.calls[0].options.body).aps.badge,undefined);
});

test('one APNs network failure does not reject the complete dispatch or delete a retryable device',async()=>{
 const h=await runtime([device('offline'),device('healthy')],async url=>{if(url.includes('offline'))throw Error('fixture offline');return new Response(null,{status:200});});
 const response=await h.send();assert.equal(response.status,202);assert.deepEqual(await response.json(),{delivered:1,unavailable:1});
 assert.equal(h.calls.length,2);assert.deepEqual(h.deleted,[]);
});

test('APNs requests have a bounded deadline within the existing five-second webhook budget',async()=>{
 const h=await runtime([device('slow')],(_,options)=>{
  if(!options.signal)return Promise.reject(Error('No request deadline'));
  return new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(options.signal.reason),{once:true}));
 });
 const response=await h.send();assert.deepEqual(await response.json(),{delivered:0,unavailable:1});
 assert.equal(h.timeouts.length,1);assert.ok(h.timeouts[0]>0&&h.timeouts[0]<=4000);assert.deepEqual(h.deleted,[]);
});

test('only an APNs-invalid token is removed; transient rejection stays registered',async()=>{
 const h=await runtime([device('invalid'),device('transient')],async url=>new Response(JSON.stringify({reason:url.includes('invalid')?'Unregistered':'ServiceUnavailable'}),{status:url.includes('invalid')?410:503}));
 const response=await h.send();assert.deepEqual(await response.json(),{delivered:0,unavailable:2});assert.deepEqual(h.deleted,['invalid']);
 assert.ok(h.calls.every(c=>c.url.startsWith('https://api.push.apple.com/3/device/')));
 assert.ok(h.calls.every(c=>c.options.headers['apns-topic']==='com.lorefy.app'));
});

test('an account without a registered device never contacts Apple',async()=>{
 const h=await runtime([],()=>{throw Error('Unexpected delivery');}),response=await h.send();
 assert.equal(response.status,202);assert.deepEqual(await response.json(),{delivered:0,unavailable:0});assert.equal(h.calls.length,0);
});

const R='33333333-3333-4333-8333-333333333333',C='44444444-4444-4444-8444-444444444444';
const sent=h=>h.calls.map(c=>({url:c.url,headers:c.options.headers,body:JSON.parse(c.options.body)}));

test('one APNs provider token is reused, so Apple never sees TooManyProviderTokenUpdates',async()=>{
 const h=await runtime([device('a')],async()=>new Response(null,{status:200}));await h.send();await h.send();
 const [first,second]=sent(h);assert.equal(first.headers.Authorization,second.headers.Authorization);
});
test('each device reads the alert in its own language, with the comment quoted',async()=>{
 const h=await runtime([{...device('ar'),locale:'ar'},{...device('en'),locale:'en'}],async()=>new Response(null,{status:200}),{
  notification:{kind:'comment',data:{event:'review_comment',actorName:'Sara',reviewId:R,commentId:C}},comment:{body:'  The ending\n broke me  ',is_deleted:false}});
 await h.send();const byToken=Object.fromEntries(sent(h).map(s=>[s.url.split('/').pop(),s.body.aps]));
 assert.deepEqual(byToken['synthetic-ar'].alert,{title:'Sara',body:'علّق على مراجعتك: «The ending broke me»'});
 assert.deepEqual(byToken['synthetic-en'].alert,{title:'Sara',body:'commented on your review: “The ending broke me”'});
 assert.equal(byToken['synthetic-en']['thread-id'],R);
});
test('a comment under a spoiler review is announced without its text',async()=>{
 const h=await runtime([{...device('en'),locale:'en'}],async()=>new Response(null,{status:200}),{
  notification:{kind:'comment',data:{event:'review_comment',actorName:'Sara',reviewId:R,commentId:C}},comment:{body:'Gatsby dies',is_deleted:false},review:{spoiler:true}});
 await h.send();assert.equal(sent(h)[0].body.aps.alert.body,'commented on your review');
});
test('several likes on one review become one alert that names the others',async()=>{
 const h=await runtime([{...device('en'),locale:'en'}],async()=>new Response(null,{status:200}),{
  notification:{kind:'reaction',data:{event:'review_like',actorName:'Sara',reviewId:R}},groupCount:4});
 await h.send();const [s]=sent(h);
 assert.deepEqual(s.body.aps.alert,{title:'Sara and 3 others',body:'liked your review'});
 assert.equal(s.headers['apns-collapse-id'],'review_like:'+R);
});
test('dislikes stay in the inbox and never reach the lock screen',async()=>{
 const h=await runtime([device('a')],()=>{throw Error('Unexpected delivery');},{notification:{kind:'reaction',data:{event:'post_dislike',postId:R}}});
 assert.deepEqual(await (await h.send()).json(),{delivered:0,unavailable:0,muted:true});assert.equal(h.calls.length,0);
});
test('a reader who turned likes off gets no like alert, but still gets follows',async()=>{
 const off={settings:{likes:false,comments:true,mentions:true,follows:true}};
 const like=await runtime([device('a')],()=>{throw Error('Unexpected delivery');},{...off,notification:{kind:'reaction',data:{event:'review_like',reviewId:R}}});
 await like.send();assert.equal(like.calls.length,0);
 const follow=await runtime([device('a')],async()=>new Response(null,{status:200}),{...off,notification:{kind:'follow',data:{event:'follow',actorName:'Sara'}}});
 await follow.send();assert.equal(follow.calls.length,1);
});
test('a development build is sent to the APNs sandbox instead of being skipped',async()=>{
 const h=await runtime([{id:'dev',token:'synthetic-dev',environment:'development'}],async()=>new Response(null,{status:200}));
 await h.send();assert.ok(h.calls[0].url.startsWith('https://api.sandbox.push.apple.com/3/device/'));
});
