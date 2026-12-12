const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../uploads/files/lorefy-app.js'),'utf8');
function harness(options={}) {
  const values=new Map([['lorefy.activeUser.v1','a'],['lorefy.session.v1','{"userId":"a"}'],['lorefy.identity.v1','{"name":"Reader A"}']]);
  const timers=new Map();let now=0,timerId=0;
  const clock={setTimeout(fn,ms){const id=++timerId;timers.set(id,{fn,at:now+ms});return id;},clearTimeout(id){timers.delete(id);}};
  function advance(ms){now+=ms;for(const [id,t]of [...timers])if(t.at<=now&&timers.delete(id))t.fn();}
  const writes=[],toasts=[],readers=[],images=[],canvases=[],queued=[],calls=[];
  const backend={mode:'live',user:{id:'a'},_communityEpoch:1,saveProfile(body){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});calls.push({body,resolve,reject});return promise;}};
  const React={createElement:(type,props,...children)=>({type,props:props||{},children:children.flat(Infinity)})};
  const scope={window:{...clock,LorefyBackend:backend,LorefyProfileLayout:{normalize:v=>v,Picker(){}},LorefyProfileShop:{Entry(){}},LorefyCustomizeCamera(){},LorefyInterfaceSettings(){},LorefyPhotoFramer:{open(config){scope.crop=config;if(!options.manualCrop)config.onApply('data:image/webp;base64,prepared-'+canvases.indexOf(config.source));return()=>config.onCancel();}},
    localStorage:{getItem:k=>values.get(k)||null,setItem(k,v){writes.push(['storage',k]);values.set(k,v);}},dispatchEvent(){writes.push(['event']);}},localStorage:null,
    React,profileEditor:{current:null},profileSaveBusy:{current:false},profileSaving:false,yn:false,
    Ie:[],profileLayout:'normal',profileLayoutDraft:'normal',J:'Reader A',Y:'reader_a',_e:'bio',Z:'avatar-original',mt:'banner-original',So:50,mn:50,bt:{},me:{},
    mo:'',xo:'',vt:'',xt:'',wt:'',Ct:50,zt:50,W:options.language||'en',C:new Proxy({},{get:()=> '#111'}),customizeTab:'profile',appearance:{},b:{},SOCIAL_LIST:[],
    currentUILang:()=>options.language||'en',uiText:(lang,ar,en)=>lang==='en'?en:ar,A:(message,kind)=>toasts.push({message,kind}),
    svgAvatar:s=>'avatar:'+s,svgBanner:s=>'banner:'+s,Yo:()=>()=>{},SocialGlyph(){},workById:()=>null,I:()=>'',legalCoverOf:()=>'',setCustomizeTab(){},setAppearance(){},CustomEvent:class{},
    FileReader:class{constructor(){if(options.readerConstructor)throw Error('read unavailable');readers.push(this);}readAsDataURL(){if(options.readThrows)throw Error('read failed');this.result='data:image/png;base64,input';}},
    Image:class{constructor(){images.push(this);this.width=options.width??2000;this.height=options.height??1000;}},
    document:{getElementById:()=>({click(){}}),createElement(){const c={width:0,height:0,getContext(){if(options.nullContext)return null;return{drawImage(){if(options.drawThrows)throw Error('draw failed');}};},toDataURL(type,quality){assert.equal(type,'image/jpeg');assert.equal(quality,.82);if(options.encodeThrows)throw Error('encode failed');return'data:image/jpeg;base64,prepared-'+canvases.indexOf(c);}};canvases.push(c);return c;}}};
  scope.localStorage=scope.window.localStorage;
  function setter(name,key,persist=false){scope[name]=value=>{const apply=()=>{scope[key]=typeof value==='function'?value(scope[key]):value;writes.push([name,scope[key]]);};if(options.queued&&(persist||name==='kt'||name==='St'))queued.push(apply);else apply();};}
  for(const [name,key]of [['setProfileLayoutDraft','profileLayoutDraft'],['vo','mo'],['ko','xo'],['wo','vt'],['kt','xt'],['St','wt'],['Co','Ct'],['zo','zt'],['Oe','me'],['Xe','yn'],['setProfileSaving','profileSaving']])setter(name,key);
  for(const name of ['setProfileLayout','gn','pn','bn','vn','un','fn','hn','ho'])setter(name,'saved_'+name,true);
  vm.createContext(scope);const start=source.indexOf('function lorefyReviewRequestScope(');
  vm.runInContext(source.slice(start,source.indexOf('const{useState',start)),scope);
  for(const [name,end]of [['Ho',',Yo='],['Uo',',Gn='],['br',',mr=()=>']]){const at=source.indexOf(name+'=');vm.runInContext('const '+source.slice(at,source.indexOf(end,at))+';this.'+name+'='+name+';',scope);}
  function open(){scope.Ho();while(queued.length)queued.shift()();writes.length=0;toasts.length=0;}
  function tree(){return scope.br();}function nodes(n){return n&&typeof n==='object'?[n,...(n.children||[]).flatMap(nodes)]:[];}
  function input(slot){return nodes(tree()).find(n=>n.props.id===(slot==='avatar'?'avatarUp':'bannerUp'));}
  function upload(slot='avatar',file={type:'image/png',size:120}){const field={files:[file],value:'selected'};input(slot).props.onChange({target:field});return field;}
  open();return{timers,advance,scope,values,writes,toasts,readers,images,canvases,queued,calls,open,tree,nodes,upload,
    close(){tree().props.onClick();},save(){return nodes(tree()).find(n=>'aria-busy'in n.props).props.onClick();},
    preset(slot){const src=slot==='avatar'?'avatar:F':'banner:aurora';nodes(tree()).find(n=>n.props.onClick&&n.children.some(c=>c?.type==='img'&&c.props.src===src)).props.onClick();},
    switchAccount(){values.set('lorefy.activeUser.v1','b');values.set('lorefy.session.v1','{"userId":"b"}');backend.user={id:'b'};backend._communityEpoch++;},
    read(i=readers.length-1){readers[i].onload();},decode(i=images.length-1){images[i].onload();},flush(){while(queued.length)queued.shift()();}};
}
test('old account file completion never starts decoding in another account',()=>{const h=harness();h.upload();h.switchAccount();h.read();assert.equal(h.images.length,0);});
for(const transition of ['close','reopen'])test('decoded photo cannot change a '+transition+'d editor',()=>{const h=harness();h.upload();h.read();if(transition==='close')h.close();else h.open();h.writes.length=0;h.decode();assert.equal(h.writes.length,0);assert.equal(h.canvases.length,0);});
test('latest avatar selection wins even if its older decoder finishes last',()=>{const h=harness();h.upload();h.read();h.upload();h.read();h.decode(1);const current=h.scope.xt;h.decode(0);assert.equal(h.scope.xt,current);assert.equal(h.canvases.length,1);});
test('avatar and banner preparation remain independent',()=>{const h=harness();h.upload('avatar');h.read();h.upload('banner');h.read();h.decode(0);h.decode(1);assert.notEqual(h.scope.xt,h.scope.wt);assert.equal(h.canvases.length,2);});
for(const slot of ['avatar','banner'])test('selecting a preset supersedes a pending '+slot+' upload',()=>{const h=harness();h.upload(slot);h.read();h.preset(slot);const key=slot==='avatar'?'xt':'wt',current=h.scope[key];h.decode();assert.equal(h.scope[key],current);assert.equal(h.canvases.length,0);});
for(const language of ['ar','en'])for(const stage of ['read','decode'])test('localized '+stage+' failure preserves the draft in '+language,()=>{const h=harness({language});h.upload();if(stage==='decode')h.read();const target=stage==='read'?h.readers[0]:h.images[0];assert.equal(typeof target.onerror,'function');target.onerror();assert.equal(h.toasts.length,1);assert.match(h.toasts[0].message,language==='en'?/read|open/i:/قراءة|فتح/);assert.equal(h.scope.xt,'avatar-original');});
for(const option of ['readerConstructor','readThrows','nullContext','drawThrows'])test('profile image preparation handles '+option,()=>{const h=harness({[option]:true});let field;assert.doesNotThrow(()=>{field=h.upload();if(h.readers.length&&!option.startsWith('read'))h.read();if(h.images.length)h.decode();});assert.equal(field.value,'');assert.equal(h.toasts.length,1);assert.equal(h.scope.xt,'avatar-original');});
test('current photo preserves the framing raster bounds and avoids encoding twice',()=>{const h=harness();h.upload();h.read();h.decode();assert.equal(h.canvases[0].width,1400);assert.equal(h.canvases[0].height,700);assert.equal(h.scope.crop.source,h.canvases[0]);assert.equal(h.scope.crop.src,undefined);assert.equal(h.scope.Ct,50);assert.equal(h.scope.zt,50);assert.equal(h.scope.Z,'avatar-original');assert.equal(h.values.get('lorefy.identity.v1'),'{"name":"Reader A"}');});
test('queued photo updates recheck the editor before applying',()=>{const h=harness({queued:true});h.upload();h.read();h.decode();h.switchAccount();h.flush();assert.equal(h.scope.xt,'avatar-original');});
test('retained upload callbacks cannot read into a replacement editor',()=>{const h=harness(),input=h.nodes(h.tree()).find(n=>n.props.id==='avatarUp');h.open();input.props.onChange({target:{files:[{type:'image/png',size:2}],value:'selected'}});assert.equal(h.readers.length,0);});
test('a stale read error never notifies a different account',()=>{const h=harness();h.upload();h.switchAccount();assert.equal(typeof h.readers[0].onerror,'function');h.readers[0].onerror();assert.equal(h.toasts.length,0);assert.equal(h.tree(),null);});
test('save does not send the old photo while a new selection is still being prepared',async()=>{const h=harness();h.upload();const pending=h.save();assert.equal(h.calls.length,0);await pending;assert.equal(h.toasts.length,1);});
test('late profile save success does not modify another account',async()=>{const h=harness(),p=h.save();h.switchAccount();h.writes.length=0;h.calls[0].resolve({avatar:'old-account',username:'old_user'});await p;assert.equal(h.writes.length,0);assert.equal(h.values.get('lorefy.identity.v1'),'{"name":"Reader A"}');});
test('late profile save failure does not notify another account',async()=>{const h=harness(),p=h.save();h.switchAccount();h.calls[0].reject(Error('old failure'));await p;assert.equal(h.toasts.length,0);});
test('old save completion never closes a replacement editor or applies its persistent data',async()=>{const h=harness(),p=h.save();h.close();h.open();h.writes.length=0;h.calls[0].resolve({avatar:'old-avatar'});await p;assert.equal(h.scope.yn,true);assert.ok(!h.writes.some(([k])=>k==='pn'||k==='storage'||k==='Xe'));});
test('same-account saves stay serialized across an editor replacement',async()=>{const h=harness(),p=h.save();h.close();h.open();await h.save();assert.equal(h.calls.length,1);h.calls[0].resolve({});await p;assert.equal(h.scope.profileSaving,false);});
test('an old account cannot release the new account save lock',async()=>{const h=harness(),old=h.save();h.switchAccount();h.open();const current=h.save();assert.equal(h.calls.length,2);h.calls[0].resolve({});await old;assert.equal(h.scope.profileSaving,true);h.calls[1].resolve({});await current;assert.equal(h.scope.profileSaving,false);});
test('successful save preserves selected artwork and commits only after the response',async()=>{const h=harness();h.scope.xt='chosen-avatar';h.scope.wt='chosen-banner';const p=h.save();assert.ok(!h.writes.some(([k])=>k==='pn'));assert.equal(h.calls[0].body.avatar,'chosen-avatar');h.calls[0].resolve({avatar:'stored-avatar',banner:'stored-banner',username:'reader_a'});await p;assert.equal(h.scope.saved_pn,'stored-avatar');assert.equal(h.scope.saved_gn,'stored-banner');assert.equal(h.scope.yn,false);});
test('queued persistent profile updates recheck their account after the editor closes',async()=>{const h=harness({queued:true}),p=h.save();h.calls[0].resolve({avatar:'stored-avatar'});await p;h.switchAccount();h.flush();assert.equal(h.scope.saved_pn,undefined);});
test('retained save callbacks cannot submit a replacement editor',async()=>{const h=harness(),save=h.nodes(h.tree()).find(n=>'aria-busy'in n.props).props.onClick;h.open();const p=save();if(h.calls[0])h.calls[0].resolve({});await p;assert.equal(h.calls.length,0);});
test('current save failure preserves the draft and releases its own lock',async()=>{const h=harness();h.scope.xt='unsaved-avatar';const p=h.save();h.calls[0].reject(Error('current failure'));await p;assert.equal(h.scope.yn,true);assert.equal(h.scope.xt,'unsaved-avatar');assert.equal(h.toasts.length,1);assert.equal(h.scope.profileSaving,false);assert.equal(h.values.get('lorefy.identity.v1'),'{"name":"Reader A"}');});
test('save commits the selected layout and crop positions',async()=>{const h=harness();h.scope.profileLayoutDraft='immersive';h.scope.Ct=20;h.scope.zt=75;const p=h.save();h.calls[0].resolve({});await p;assert.equal(h.scope.saved_setProfileLayout,'immersive');assert.equal(h.scope.saved_bn,20);assert.equal(h.scope.saved_vn,75);});
test('oversized and unsupported files fail locally with clear English messages',()=>{const h=harness();h.upload('avatar',{type:'image/png',size:24*1024*1024+1});assert.match(h.toasts[0].message,/24 MB/);assert.equal(h.readers.length,0);h.upload('banner',{type:'text/plain',size:10});assert.match(h.toasts[1].message,/valid image/);assert.equal(h.readers.length,0);});
test('read abort is terminal and clears the pending image before a later save',async()=>{const h=harness();h.upload();assert.equal(typeof h.readers[0].onabort,'function');h.readers[0].onabort();h.readers[0].onerror();h.read();assert.equal(h.toasts.length,1);assert.equal(h.images.length,0);const p=h.save();assert.equal(h.calls.length,1);h.calls[0].resolve({});await p;});
test('invalid decoded dimensions report failure without replacing the avatar',()=>{const h=harness({width:0,height:100});h.upload();h.read();assert.doesNotThrow(()=>h.decode());assert.equal(h.toasts.length,1);assert.equal(h.scope.xt,'avatar-original');});
test('file selection cancellation is silent and does not block saving',async()=>{const h=harness();const input=h.nodes(h.tree()).find(n=>n.props.id==='avatarUp');input.props.onChange({target:{files:[],value:''}});assert.equal(h.readers.length,0);assert.equal(h.toasts.length,0);const p=h.save();h.calls[0].resolve({});await p;});
test('only the editor currently saving disables its image inputs',async()=>{const h=harness(),p=h.save();assert.ok(h.nodes(h.tree()).filter(n=>n.props.type==='file').every(n=>n.props.disabled===true));h.upload();assert.equal(h.readers.length,0);h.calls[0].resolve({});await p;});
test('a replacement draft can prepare photos while the same account old save finishes',async()=>{const h=harness(),p=h.save();h.close();h.open();assert.ok(h.nodes(h.tree()).filter(n=>n.props.type==='file').every(n=>!n.props.disabled));h.upload();h.read();h.decode();const current=h.scope.xt;h.calls[0].resolve({avatar:'old-save'});await p;assert.equal(h.scope.yn,true);assert.equal(h.scope.xt,current);});

for(const slot of ['avatar','banner'])for(const language of ['ar','en'])for(const stage of ['read','decode'])test('a stalled '+slot+' '+stage+' expires without changing artwork in '+language,()=>{
 const h=harness({language});h.upload(slot);if(stage==='decode')h.read();h.advance(29999);assert.equal(h.toasts.length,0);h.advance(1);
 assert.equal(h.toasts.length,1);assert.match(h.toasts[0].message,language==='en'?/timed out/i:/تأخر/);assert.equal(h.scope.profileEditor.current.pending[slot],0);assert.equal(h.scope[slot==='avatar'?'xt':'wt'],slot==='avatar'?'avatar-original':'banner-original');
 if(stage==='read')h.read();else h.decode();assert.equal(h.canvases.length,0);assert.equal(h.toasts.length,1);assert.equal(h.timers.size,0);
});
test('timed out preparation releases Save and preserves the prior avatar',async()=>{const h=harness();h.upload();h.advance(30000);const p=h.save();assert.equal(h.calls.length,1);assert.equal(h.calls[0].body.avatar,'avatar-original');h.calls[0].resolve({});await p;});
test('successful profile preparation clears its deadline',()=>{const h=harness();h.upload();assert.equal(h.timers.size,1);h.read();h.decode();assert.equal(h.timers.size,0);h.advance(60000);assert.equal(h.toasts.length,0);});
test('profile read failure clears its deadline without a second toast',()=>{const h=harness();h.upload();h.readers[0].onerror();assert.equal(h.timers.size,0);h.advance(60000);assert.equal(h.toasts.length,1);});
test('the profile deadline covers reading and decoding together',()=>{const h=harness();h.upload();h.advance(25000);h.read();h.advance(5000);assert.equal(h.toasts.length,1);assert.equal(h.scope.profileEditor.current.pending.avatar,0);});
test('an expired old selection cannot release the newer avatar request',()=>{const h=harness();h.upload();h.advance(10000);h.upload();const request=h.scope.profileEditor.current.pending.avatar;h.advance(20000);assert.equal(h.scope.profileEditor.current.pending.avatar,request);assert.equal(h.toasts.length,0);h.advance(10000);assert.equal(h.toasts.length,1);assert.equal(h.scope.profileEditor.current.pending.avatar,0);});
for(const transition of ['close','reopen','account'])test('profile timeout is silent after '+transition,()=>{const h=harness();h.upload();if(transition==='close')h.close();else if(transition==='reopen')h.open();else h.switchAccount();h.writes.length=0;h.advance(30000);assert.equal(h.toasts.length,0);assert.equal(h.writes.length,0);assert.equal(h.timers.size,0);});
test('avatar timeout does not clear the newer banner preparation',()=>{const h=harness();h.upload('avatar');h.advance(10000);h.upload('banner');h.advance(20000);assert.equal(h.scope.profileEditor.current.pending.avatar,0);assert.ok(h.scope.profileEditor.current.pending.banner);h.read();h.decode();assert.equal(h.scope.profileEditor.current.pending.banner,0);assert.match(h.scope.wt,/prepared/);});

test('removing banner supersedes pending decoding and clears saved storage reference',async()=>{
 const h=harness();h.values.set('lorefy.identity.v1',JSON.stringify({bannerStoragePath:'a/banner.jpg'}));
 h.upload('banner');h.read();
 const button=h.nodes(h.tree()).find(n=>n.children.includes('Remove banner'));assert.ok(button);
 button.props.onClick();h.decode();assert.equal(h.scope.wt,'');
 const job=h.save();assert.equal(h.calls[0].body.banner,'');
 h.calls[0].resolve({banner:'',bannerStoragePath:''});await job;
 const saved=JSON.parse(h.values.get('lorefy.identity.v1'));assert.equal(saved.banner,'');assert.equal(saved.bannerStoragePath,'');
});

test('imported banner awaits explicit framing and save never uploads an unconfirmed crop',async()=>{
 const h=harness({manualCrop:true});h.upload('banner');h.read();h.decode();
 assert.equal(h.scope.wt,'banner-original');assert.ok(h.scope.profileEditor.current.pending.banner);
 await h.save();assert.equal(h.calls.length,0);
 h.scope.crop.onApply('data:image/jpeg;base64,user-framed');assert.equal(h.scope.wt,'data:image/jpeg;base64,user-framed');
 const job=h.save();assert.equal(h.calls[0].body.banner,'data:image/jpeg;base64,user-framed');h.calls[0].resolve({});await job;
});
test('cancelled avatar framing preserves the existing photo and releases save',()=>{
 const h=harness({manualCrop:true});h.upload();h.read();h.decode();h.scope.crop.onCancel();
 assert.equal(h.scope.xt,'avatar-original');assert.equal(h.scope.profileEditor.current.pending.avatar,0);
});
test('framing result from a previous account cannot change the current draft',()=>{
 const h=harness({manualCrop:true});h.upload();h.read();h.decode();h.switchAccount();h.writes.length=0;
 h.scope.crop.onApply('data:image/jpeg;base64,old');assert.equal(h.writes.length,0);
});
