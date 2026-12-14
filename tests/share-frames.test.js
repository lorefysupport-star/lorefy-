const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
globalThis.Path2D=class{arc(){}rect(){}moveTo(){}lineTo(){}addPath(){}};
const frames=require('../modules/lorefy-share-frames.js'),share=require('../modules/lorefy-share-composer.js');

// A canvas that records what is written and refuses a coordinate that is not a number.
function canvas(){
 const words=[];
 const ctx=new Proxy({words},{get(target,key){
  if(key in target)return target[key];
  if(key==='measureText')return value=>({width:String(value).length*(parseFloat(String(target.font).match(/([\d.]+)px/)?.[1])||16)*.5});
  if(/^create/.test(String(key)))return (...args)=>{args.forEach(v=>assert.ok(Number.isFinite(v),String(key)));return {addColorStop(stop,color){assert.ok(stop>=0&&stop<=1);assert.doesNotMatch(String(color),/undefined|NaN/);}};};
  return (...args)=>{args.forEach(v=>{if(typeof v==='number')assert.ok(Number.isFinite(v),String(key));});if(key==='fillText')words.push(args[0]);};
 },set(target,key,value){target[key]=value;return true;}});
 return ctx;
}
const profile={name:'Reader',handle:'reader'};
const items=n=>Array.from({length:n},(_,i)=>({name:'Pick '+(i+1)}));
async function paint(input,options,language='ar'){
 const model=share.normalize(input),s=share.settings(options),loaded=await share.loadPage(model,s,0,async()=>null),ctx=canvas();
 share.draw(ctx,model,s,loaded,share.palette(s,{}),language);
 return ctx.words.join('\n');
}

test('each kind of picture is offered its own frames first, then the four shared templates',()=>{
 const ids=kind=>share.choicesFor({kind}).map(t=>t.id);
 assert.deepEqual(['top','ranking','list','review','work','recap','quote','post'].map(kind=>ids(kind).length),[19,19,19,13,13,13,4,4]);
 for(const kind of ['top','review','recap']){assert.ok(ids(kind)[0].startsWith(kind+'-'));assert.deepEqual(ids(kind).slice(-4),['artwork','light','dark','color']);}
 assert.equal(share.settings({template:'review-story'}).template,'review-story');
});

test('every frame draws in both languages, all sizes and with few or many entries',async()=>{
 for(const language of ['ar','en'])for(const format of ['story','portrait','square'])for(const theme of ['print','app']){
  for(const f of frames.groups.top)for(const n of [1,2,3,4,6,10]){
   const words=await paint({kind:'top',subject:'characters',title:'Best picks',profile,items:items(n)},{template:f.id,format,theme},language);
   for(let i=1;i<=n;i++)assert.match(words,new RegExp('Pick '+i+'\\b|PICK '+i+'\\b'),f.id+' '+n);
   assert.match(words,/@reader/,f.id);
  }
  for(const f of frames.groups.review)for(const text of ['','A short word.','Long review. '.repeat(120)]){
   const words=await paint({kind:'review',title:'Monster',rating:4.5,text,profile,items:items(1)},{template:f.id,format,theme},language);
   assert.match(words,/Monster/,f.id);assert.match(words,language==='en'?/4\.5/:/٤٫٥/,f.id);
  }
  for(const f of frames.groups.recap)for(const activity of [Array(12).fill(0),Array.from({length:31},(_,i)=>i)]){
   assert.match(await paint({kind:'recap',title:'2026',stats:[{value:16089,label:'Chapters read'}],activity,profile,items:items(3)},{template:f.id,format,theme},language),language==='en'?/16,089/:/١٦٬٠٨٩/,f.id);
  }
 }
});

test('hidden reader, rating and words stay out of the picture, and a list shows no ranks',async()=>{
 for(const f of frames.groups.review){
  const words=await paint({kind:'review',title:'Monster',rating:4.5,text:'Secret words',profile,items:items(1)},{template:f.id,showProfile:false,showRating:false,showText:false},'en');
  assert.doesNotMatch(words,/reader|4\.5|Secret/i,f.id);
 }
 for(const f of frames.groups.top)assert.doesNotMatch(await paint({kind:'list',title:'Next',profile,items:items(10)},{template:f.id},'en'),/^#?0?[2-9]$|rank|top/im,f.id);
});

test('recaps separate zero days from future dates and never label twelve days as a year',async()=>{
 for(const f of frames.groups.recap){
  const input={kind:'recap',subject:'month',title:'March',stats:[{value:17,label:'Chapters'}],activity:[0,4,0,...Array(9).fill(null)]};
  const words=await paint(input,{template:f.id,format:'story'},'en');
  assert.match(words,/day 2/i,f.id);
  assert.match(words,f.id==='recap-orbit'?/^Day 3$/m:/^3$/m,f.id);
  assert.doesNotMatch(words,/^4$|February/m,f.id);
  const empty=await paint({...input,activity:[0,null]},{template:f.id},'en');
  assert.match(empty,/No activity recorded/,f.id);
 }
});

test('editor detects incomplete reviews and suppresses warnings for hidden copy',async()=>{
 for(const f of frames.groups.review){
  for(const [text,showText,clipped] of [['Loved it',true,false],['word '.repeat(780),true,true],['word '.repeat(780),false,false]]){
   const model=share.normalize({kind:'review',items:items(1),title:'Title',text});
   const s=share.settings({template:f.id,showText,format:'square'}),loaded=await share.loadPage(model,s,0,async()=>null);
   share.draw(canvas(),model,s,loaded,share.palette(s,{}),'en');
   assert.equal(loaded.textClipped,clipped,f.id);
  }
 }
});

test('numbered names in a review become chips and ordinary writing does not',()=>{
 assert.deepEqual(frames.tagsOf('T9 manga (btw t24 media of all). Top characters 1.Dr. Kenzo Tenma = Wolfgang Grimmer. / 2.Johan Liebert. / 3.Heinrich Lunge. /'),['Dr. Kenzo Tenma','Wolfgang Grimmer','Johan Liebert','Heinrich Lunge']);
 assert.deepEqual(frames.tagsOf('It took 3 days to read 20 volumes, and I rate it 4.5 out of 5.'),[]);
});

test('the frames load before the composer and are ready offline',()=>{
 const html=fs.readFileSync('index.html','utf8'),worker=fs.readFileSync('sw.js','utf8');
 assert.ok(html.indexOf('lorefy-share-frames.js')>0&&html.indexOf('lorefy-share-frames.js')<html.indexOf('lorefy-share-composer.js?'));
 for(const asset of html.match(/modules\/lorefy-share-(?:frames|composer)\.js\?v=[\w-]+/g))assert.ok(worker.includes(asset),asset);
});

test('a comparison exports exactly the selected pair and never paginates the source list',async()=>{
 for(const subject of ['works','characters']){
  const model=share.normalize({kind:'top',subject,title:'Choices',items:items(24)});
  const s=share.settings({template:'compare',format:'story'});
  assert.ok(share.choicesFor(model).some(t=>t.id==='compare'));
  model.pair=[14,22];
  const seen=[];
  const loaded=await share.loadPage(model,s,6,async(_,item)=>{seen.push(item.name);return null;});
  assert.deepEqual(seen,['Pick 15','Pick 23']);
  assert.equal(loaded.plan.pages,1);
  const ctx=canvas();share.draw(ctx,model,s,loaded,share.palette(s,{}),'en');
  assert.ok(ctx.words.includes('Pick 15')&&ctx.words.includes('Pick 23'));
 }
 for(const model of [{kind:'top',subject:'authors',items:items(4)},{kind:'list',items:items(1)}]){
  assert.equal(share.choicesFor(model).some(t=>t.id==='compare'),false);
 }
});
test('saved styles exclude reader identity, captions, media, review marks and visibility',()=>{
 const style=share.visualStyle({template:'recap-winter',theme:'custom',format:'story',background:'#fdfdfd',font:'serif',showProfile:true,photo:'user photo',title:'private title',text:'private review',showText:true,showRating:true});
 assert.equal(style.template,'recap-winter');assert.equal(style.format,'story');
 assert.equal(style.background,'#fdfdfd');
 assert.deepEqual(Object.keys(style).sort(),['accent','background','bottom','font','format','gradient','ink','template','theme']);
});
test('continuations resume from the first undrawn glyph in mixed-script and quoted copy',()=>{
 const caption='هذا نصّ  طويل 👩🏽‍💻   و تكملة English';
 assert.equal(share.reviewRemainder('“'+caption+'”',caption,{lines:['“هذا نصّ','طويل 👩🏽‍💻…']}),'و تكملة English');
 assert.equal(share.reviewRemainder('abcdef','abcdef',{lines:['abc…']}),'def');
});

test('all rating exports draw the Lorefy vane, preserve fractions and use the chosen hue',async t=>{
 const old=globalThis.lucide,OldPath=globalThis.Path2D;
 t.after(()=>{globalThis.Path2D=OldPath;globalThis.lucide=old;});
 globalThis.Path2D=class extends OldPath{constructor(d){super();this.d=d;}};
 const paths=fs.readFileSync('index.html','utf8').split('if (feather) feather[2] = [')[1].split('];')[0];
 const parts=Array.from(paths.matchAll(/d:'([^']+)'/g),m=>['path',{d:m[1]}]);
 assert.equal(parts.length,3);
 globalThis.lucide={icons:{Feather:['svg',{},parts]}};
 async function marks(template,language,theme,showRating=true,rating=4.5,accent='#7b1352'){
  const s=share.settings({template,theme,showRating,accent,background:'#ffffff',bottom:'#ffffff'});
  const model=share.normalize({kind:'review',title:'Title',text:'Notes',rating,items:items(1)});
  const ctx=canvas(),filled=[],outlines=[],rects=[];
  ctx.fill=path=>{if(path?.d===parts[0][1].d)filled.push(ctx.fillStyle);};
  ctx.stroke=path=>{if(path?.d===parts[0][1].d)outlines.push(ctx.strokeStyle);};
  ctx.rect=(x,y,w,h)=>{if(h===24)rects.push([x,w]);};
  const colors=share.palette(s,{rating:'#047a65',accent:'#047a65',background:'#ffffff',bottom:'#ffffff'});
  share.draw(ctx,model,s,await share.loadPage(model,s,0,async()=>null),colors,language);
  return {filled,outlines,rects};
 }
 for(const language of ['ar','en'])for(const {id} of share.choicesFor({kind:'review'})){
  const expected=frames.groups.review.some(f=>f.id===id)?1:5;
  const custom=await marks(id,language,'custom');
  assert.deepEqual(custom.filled,Array(expected).fill('#7b1352'),id);
  assert.deepEqual((await marks(id,language,'app')).filled,Array(expected).fill('#047a65'),id);
  assert.equal((await marks(id,language,'print')).filled.length,expected,id);
  assert.equal((await marks(id,language,'print',false)).outlines.length,0,id);
  if(expected===5){
   assert.deepEqual(custom.rects.at(-1),[language==='ar'?12:0,12]);
   const zero=await marks(id,language,'custom',true,0);
   assert.equal(zero.outlines.length,5);assert.equal(zero.filled.length,0);
  }
 }
});
