const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('modules/lorefy-review-editor.js','utf8');
function model(props={}){
 const states=[],scope={module:{exports:{}},React:{createElement:(type,attributes,...children)=>({type,attributes:attributes||{},children:children.flat(Infinity)}),useState:v=>[v,n=>states.push(n)],useRef:v=>({current:v}),useEffect(){}}};
 vm.runInNewContext(source,scope);
 const tree=scope.LorefyReviewComposer({language:'en',work:{id:'work',title:'Work'},rating:4,ratings:{},fields:[],textRef:{current:''},momentRef:{current:''},images:[],icons:{},...props});
 return {api:scope.module.exports,tree,scope,states};
}
function find(node,fn){if(!node||typeof node!=='object')return null;if(fn(node))return node;for(const c of node.children||[]){const n=find(c,fn);if(n)return n;}return null;}
test('an explicit dislike is publishable zero, not an empty rating',()=>{
 const {api}=model();assert.equal(api.canPublish(0,'no'),true);
 for(const rec of [null,undefined,'yes',''])assert.equal(api.canPublish(0,rec),false);
 for(const n of [null,'0',NaN,Infinity,-1,6])assert.equal(api.canPublish(n,'no'),false);
 assert.equal(api.canPublish(2,'no'),true);
});
test('Dislike selects zero; deselection stays unrated and a new positive slider clears dislike',()=>{
 const ratings=[],recs=[],m=model({onRating:n=>ratings.push(n),onRecommend:n=>recs.push(n)});
 const no=find(m.tree,n=>n.attributes['data-review-dislike']!==undefined);assert.ok(no);
 no.attributes.onClick();assert.deepEqual(ratings,[0]);assert.deepEqual(recs,['no']);
 const selected=model({rating:0,recommendation:'no',onRating:n=>ratings.push(n),onRecommend:n=>recs.push(n)});
 find(selected.tree,n=>n.attributes['data-review-dislike']!==undefined).attributes.onClick();assert.equal(recs.at(-1),null);
 find(selected.tree,n=>n.type==='input'&&n.attributes.type==='range').attributes.onChange({target:{value:'3.5'}});
 assert.equal(recs.at(-1),null);assert.equal(ratings.at(-1),3.5);
});
test('zero dislike publishes with no text, and keeps its draft when service fails',async()=>{
 let calls=0;const m=model({rating:0,recommendation:'no',onPublish:async()=>{calls++;return false;}});
 const footer=find(m.tree,n=>n.attributes.className==='lf-rating-footer'),button=find(footer,n=>n.type==='button');
 assert.equal(button.attributes.disabled,false);await button.attributes.onClick();assert.equal(calls,1);
 assert.ok(m.states.some(n=>typeof n==='string'&&n.includes('Your review is still here')));
});
test('restoring dislike and legacy not-recommend scores never reclassifies null as zero',()=>{
 const {api}=model();assert.equal(api.savedDraft({r:0,recVal:'no'}).recommendation,'no');
 assert.equal(api.savedDraft({r:0,rec:false}).recommendation,'no');
 assert.equal(api.savedDraft({r:2,recVal:'no'}).rating,2);
 assert.equal(api.savedDraft({r:null,rec:false}).recommendation,null);
 assert.equal(api.savedDraft({r:null,recVal:'no',rec:false}).recommendation,null);
});

test('legacy negative recommendations reopen with their original positive score and choice',()=>{
 const {api}=model();const review={r:2,rec:false,txt:'Keep my opinion',imgs:['image'],ratings:{story:3}};
 const before=JSON.stringify(review),draft=api.savedDraft(review);
 assert.equal(draft.rating,2);assert.equal(draft.recommendation,'no');assert.equal(draft.text,'Keep my opinion');
 assert.equal(draft.ratings.story,3);assert.equal(JSON.stringify(review),before);
});

test('legacy negative recommendation is visibly selected and toggles off without erasing its positive score',()=>{
 const ratings=[],recs=[],m=model({rating:2,recommendation:'no',onRating:n=>ratings.push(n),onRecommend:n=>recs.push(n)});
 const no=find(m.tree,n=>n.attributes['data-review-dislike']!==undefined);
 assert.equal(no.attributes['aria-pressed'],true);assert.ok(no.children.includes('Not for me'));
 no.attributes.onClick();assert.deepEqual(ratings,[]);assert.deepEqual(recs,[null]);
});

test('canonical unknown recommendation stays unknown instead of becoming a zero dislike',()=>{
 const {api}=model();assert.equal(api.savedDraft({r:0,recVal:null,rec:false}).recommendation,null);
 assert.equal(api.savedDraft({r:2,recVal:null,rec:false}).recommendation,null);
 assert.equal(api.savedDraft({r:0,recVal:'no',rec:false}).recommendation,'no');
});

test('stale dislike controls cannot change a replacement editor',()=>{
 let calls=0;const m=model({isCurrent:()=>false,onRating:()=>calls++,onRecommend:()=>calls++});
 const no=find(m.tree,n=>n.attributes['data-review-dislike']!==undefined);assert.ok(no);no.attributes.onClick();assert.equal(calls,0);
});
test('Home displays explicit zero as Dislike but unrated zero stays a dash',()=>{
 const scope={React:{createElement:(type,attributes,...children)=>({type,attributes:attributes||{},children:children.flat(Infinity)})},NenIcons:{ThumbsDown:'ThumbsDown',Star:'Star'}};
 vm.runInNewContext(fs.readFileSync('modules/lorefy-home-cinema.js','utf8'),scope);
 const no=scope.LorefyHomeCinema.ReviewRating({value:0,recommendation:'no',language:'en'});
 assert.equal(no.attributes['data-rating'],'0');assert.match(no.attributes['aria-label'],/Dislike/);
 assert.ok(find(no,n=>n.type==='ThumbsDown'));
 assert.equal(scope.LorefyHomeCinema.ReviewRating({value:null,recommendation:'no',language:'en'}).attributes['data-rating'],'');
});
test('review sharing preserves explicit zero instead of borrowing another displayed number',()=>{
 const growth=fs.readFileSync('modules/lorefy-growth-features.js','utf8'),start=growth.indexOf('function reviewDetailRating('),end=growth.indexOf('function reviewAvatarSource(',start);
 const scope={communityRenderedStarRating:()=>4.5};vm.runInNewContext(growth.slice(start,end),scope);
 assert.equal(scope.reviewDetailRating({getAttribute:()=> '0'},[{textContent:'4.5'}]),'0');
 assert.equal(scope.reviewDetailRating({getAttribute:()=> null,setAttribute(){}},[]),'4.5');
});

function votesModel(backend){
 // A tiny hook store: state and refs keep their values across renders, by call order.
 const states=[],effects=[],toasts=[],slots=[];let slot=0;
 const hook=init=>{const i=slot++;if(!(i in slots))slots[i]=init;return i;};
 const scope={LorefyUI:{toast:m=>toasts.push(m)},LorefyAuthorPage:require('../modules/lorefy-author-page.js'),NenIcons:{},LorefyBackend:backend,
  React:{createElement:(type,attributes,...children)=>({type,attributes:attributes||{},children:children.flat(Infinity)}),
   useState:v=>{const i=hook(v);return [slots[i],n=>{slots[i]=n;if(i===0)states.push(JSON.parse(JSON.stringify(n)));}];},
   useRef:v=>{const i=hook({current:v});return slots[i];},useEffect:fn=>effects.push(fn)}};
 vm.runInNewContext(source,scope);
 const render=()=>{slot=0;return scope.LorefyWorkVotes({workId:'work',language:'en'});};
 return {scope,states,effects,toasts,render};
}
test('work votes: signed-out readers are asked to sign in and nothing is sent',()=>{
 const h=votesModel({mode:'demo',user:null});const tree=h.render();assert.equal(h.effects.length,1);h.effects[0]();
 find(tree,n=>/is-like/.test(n.attributes.className||'')).attributes.onClick();
 assert.deepEqual(h.toasts,['Sign in to vote']);assert.equal(h.states.length,0);
});
test('work votes: a tap moves the count at once, the server total wins, and a failure restores it',async()=>{
 const calls=[];let fail=false;
 const h=votesModel({mode:'live',user:{id:'owner'},getWorkVotes:async()=>({likes:6,dislikes:4,mine:0}),
  setWorkVote:async(id,n)=>{calls.push([id,n]);if(fail)throw Error('offline');return {likes:9,dislikes:4,mine:1};}});
 h.render();h.effects[0]();await new Promise(r=>setImmediate(r));
 assert.deepEqual(h.states.at(-1),{key:'work:owner',votes:{likes:6,dislikes:4,mine:0}});
 find(h.render(),n=>/is-like/.test(n.attributes.className||'')).attributes.onClick();
 assert.deepEqual(h.states.find(s=>s&&s.votes&&s.votes.mine===1).votes,{likes:7,dislikes:4,mine:1},'optimistic');
 await new Promise(r=>setImmediate(r));assert.deepEqual(calls,[['work',1]]);assert.deepEqual(h.states.at(-1).votes,{likes:9,dislikes:4,mine:1});
 fail=true;find(h.render(),n=>/is-dislike/.test(n.attributes.className||'')).attributes.onClick();
 await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));
 assert.deepEqual(h.states.at(-1).votes,{likes:9,dislikes:4,mine:1},'restored to the state before the tap');assert.match(h.toasts.at(-1),/Could not save/);
});
test('work votes live behind two guarded functions with the reaction rate limit',()=>{
 const sql=fs.readFileSync('supabase/migrations/20261204210000_work_votes.sql','utf8').replace(/\r\n/g,'\n');
 for(const guard of ['primary key (work_id, user_id)','alter table public.work_votes enable row level security;\nrevoke all on table public.work_votes from public, anon, authenticated;',
  'perform private.consume_reaction_quota();','grant execute on function public.set_work_vote(text, integer) to authenticated;',
  'where auth.uid() is not null and work_id ='])assert.ok(sql.includes(guard),guard);
 assert.doesNotMatch(sql,/to anon/);
 assert.ok(fs.readFileSync('backend/lorefy-backend.js','utf8').includes('rpc("set_work_vote", { work_ref:workId, vote_value:vote > 0 ? 1 : vote < 0 ? -1 : 0 })'));
});
