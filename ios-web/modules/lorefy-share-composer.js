(function(root,factory){var api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.LorefyShareComposer=api;})(typeof window!=='undefined'?window:globalThis,function(root){
 'use strict';
 var templates=[
  {id:'artwork',ar:'الغلاف',en:'Artwork',icon:'Image'},
  {id:'light',ar:'فاتح',en:'Light',icon:'Sun'},
  {id:'dark',ar:'داكن',en:'Dark',icon:'Moon'},
  {id:'color',ar:'لوني',en:'Color',icon:'Palette'}
 ];
 var aliases={poster:'artwork',spotlight:'artwork',cinema:'artwork',polaroid:'artwork',editorial:'light',ticket:'light',shelf:'light',ink:'light',journal:'light',grid:'dark',night:'dark',moon:'dark',nebula:'dark',gallery:'dark',pixel:'dark',orbit:'dark'};
 var fonts=[
  {id:'app',ar:'خط التطبيق',en:'App font',family:'Lorefy Cairo'},
  {id:'serif',ar:'نسخ',en:'Naskh',family:'Lorefy Naskh'},
  {id:'tajawal',ar:'تجوّل',en:'Tajawal',family:'Lorefy Tajawal'},
  {id:'rubik',ar:'روبيك',en:'Rubik',family:'Lorefy Rubik'},
  {id:'kufi',ar:'كوفي',en:'Kufi',family:'Lorefy Kufi'}
 ];
 var sizes={story:[1080,1920],portrait:[1080,1350],square:[1080,1080]},active=null;
 var kinds=['work','review','ranking','top','list','quote','post','recap'];
 var templatePalettes={
  artwork:{background:'#2c2c2e',bottom:'#0b0b0c',accent:'#ffd479',ink:'#ffffff'},
  light:{background:'#f5f5f7',bottom:'#e8e8ed',accent:'#a42e61',ink:'#1d1d1f'},
  dark:{background:'#000000',bottom:'#1c1c1e',accent:'#ff8ab3',ink:'#f5f5f7'},
  color:{background:'#a42e61',bottom:'#5e1a38',accent:'#ffffff',ink:'#ffffff'}
 };
 var themes={
  night:{background:'#232521',bottom:'#151814',accent:'#f1c58b',ink:'#f8f0df'},
  dawn:{background:'#fbf2df',bottom:'#ecdfc7',accent:'#933828',ink:'#251e1b'}
 };
 // The frames picked per kind live in lorefy-share-frames.js; the four templates above serve every kind.
 function framesFor(model){return root.LorefyShareFrames?root.LorefyShareFrames.forKind(model.kind):[];}
 function frameOf(id){return root.LorefyShareFrames?root.LorefyShareFrames.find(id):null;}
 function choicesFor(model){
  var choices=framesFor(model).concat(templates);
  if(['top','list','ranking'].includes(model.kind)&&model.subject!=='authors'&&model.items?.length>1&&frameOf('compare'))choices.splice(1,0,frameOf('compare'));
  return choices;
 }
 function fitTemplate(model,s){if(!choicesFor(model).some(function(t){return t.id===s.template;}))s.template='artwork';return s;}
 function basePalette(id){return templatePalettes[id]||templatePalettes.light;}
 function exportFont(id){var f=fonts.find(function(v){return v.id===id;})||fonts[0];return '"'+f.family+'", '+(id==='serif'?'Georgia, serif':'Arial, sans-serif');}
 async function loadFonts(doc,font,en){
  if(!doc.fonts)return;
  var family=exportFont(font).split(',')[0],sample='Lorefy قراءة';
  var loads=[doc.fonts.load('500 32px '+family,sample),doc.fonts.load('700 64px '+family,sample)];
  if(!en){
   loads.push(doc.fonts.load('700 64px "Lorefy Digits"','٠١٢٣٤٥٦٧٨٩٫'));
   if(font==='app')loads.push(doc.fonts.load('700 90px "Lorefy Naskh"',sample));
  }
  await Promise.all(loads);
 }
 // toBlob waits for a quiet moment, and an animated app never leaves one: 4 to 13 seconds per picture on an Android phone.
 function pngFile(canvas,name){
  var bytes=Uint8Array.from(root.atob(canvas.toDataURL('image/png').split(',')[1]||''),function(letter){return letter.charCodeAt(0);});
  if(!bytes.length)throw Error('Empty image');
  return new root.File([bytes],name,{type:'image/png'});
 }
 function clean(value,max){return String(value==null?'':value).trim().slice(0,max||500);}
 function media(value){value=String(value||'').trim();return /^data:image\//i.test(value)?value.length<=16*1024*1024?value:'':clean(value,5000);}
 function color(value,fallback){return /^#[0-9a-f]{6}$/i.test(value||'')?value.toLowerCase():fallback;}
 function normalize(input){
  input=input||{};
  var profile=input.profile||{},kind=kinds.includes(input.kind)?input.kind:'list';
  return {
   kind:kind,subject:['works','characters','authors','year','month'].includes(input.subject)?input.subject:kind==='ranking'?'characters':'works',
   label:clean(input.label,40),heading:clean(input.heading,80),title:clean(input.title,300),subtitle:clean(input.subtitle,500),text:clean(input.text,4000).replace(/^—$/,''),
   rating:typeof input.rating==='number'&&Number.isFinite(input.rating)&&input.rating>=0&&input.rating<=5?input.rating:null,
   profile:{name:clean(profile.name,120),handle:clean(profile.handle||profile.username,80).replace(/^@/,''),avatar:media(profile.avatar)},
   items:(Array.isArray(input.items)?input.items:[]).filter(Boolean).map(function(item,index){
    return {id:clean(item.id??index),name:clean(item.name||item.title,300),detail:clean(item.detail||item.subtitle,300),
     image:media(item.image||item.img||item.src),rank:Number.isSafeInteger(item.rank)&&item.rank>0?item.rank:index+1};
   }),
   stats:kind==='recap'&&Array.isArray(input.stats)?input.stats.slice(0,4):[],
   activity:kind==='recap'&&Array.isArray(input.activity)?input.activity.slice(0,31):[],
   activityLabel:kind==='recap'?clean(input.activityLabel,100):'',
   facts:kind==='recap'&&Array.isArray(input.facts)?input.facts.slice(0,3):[],taste:kind==='recap'?clean(input.taste,80):''
  };
 }
 function settings(value){
  value=value||{};
  var template=Object.hasOwn(aliases,value.template)?aliases[value.template]:value.template;
  var theme=['print','night','dawn','app','custom'].includes(value.theme)?value.theme:value.followTheme===false?'custom':'print';
  if(!templates.some(function(t){return t.id===template;})&&!frameOf(template))template='artwork';
  var base=basePalette(template);
  return {template:template,
   format:Object.hasOwn(sizes,value.format)?value.format:'portrait',theme:theme,followTheme:theme==='app',gradient:value.gradient!==false,
   background:color(value.background,base.background),bottom:color(value.bottom,base.bottom),accent:color(value.accent,base.accent),ink:color(value.ink,base.ink),
   showProfile:value.showProfile!==false,showRating:value.showRating!==false,showText:value.showText!==false,
   font:fonts.some(function(f){return f.id===value.font;})?value.font:'app',designVersion:'lorefy-apple-v1'};
 }
 function visualStyle(value){
  var s=settings(value),out={};
  ['template','format','font','theme','gradient','background','bottom','accent','ink'].forEach(function(key){out[key]=s[key];});
  return out;
 }
 function palette(s,theme){
  if(s.theme==='app'){
   theme=theme||{};
   var base=basePalette(s.template);
   return {background:color(theme.background,base.background),bottom:color(theme.bottom,base.bottom),accent:color(theme.accent,base.accent),ink:color(theme.ink,base.ink)};
  }
  if(s.theme==='custom')return {background:s.background,bottom:s.bottom,accent:s.accent,ink:s.ink};
  var preset=Object.assign({},themes[s.theme]||basePalette(s.template));
  // A print frame keeps its paper colour, while ratings follow the reader's current theme.
  if(s.theme==='print')preset.rating=color(theme?.rating||theme?.accent,'#6031bf');
  return preset;
 }
 function kindLabel(model,en){
  if(model.label)return model.label;
  var key=model.kind==='top'?model.subject:model.kind==='recap'?(model.subject==='month'?'month':'year'):model.kind;
  var labels={work:['سجل القراءة','Reading log'],review:['مراجعة','Review'],list:['قائمة أعمال','Reading list'],
   ranking:['ترتيب الشخصيات','Character ranking'],works:['أفضل الأعمال','Top works'],characters:['أفضل الشخصيات','Top characters'],
   authors:['أفضل المؤلفين','Top authors'],quote:['اقتباس','Quote'],post:['منشور','Post'],
   year:['ملخص السنة','Year in reading'],month:['ملخص الشهر','Month in reading']};
  return (labels[key]||labels.works)[en?1:0];
 }
 function single(model){return ['work','review','quote','post'].includes(model.kind);}
 // Each style keeps one layout family so the choice changes the composition, not only the paint.
 var layouts={artwork:'hero',light:'rows',dark:'grid',color:'rows'};
 function capacity(model,s){
  if(s.template==='compare')return Math.max(1,model.items.length);
  if(single(model))return 1;
  if(frameOf(s.template))return root.LorefyShareFrames.capacity(model);
  // A square recap has no room for covers, so it is always one page.
  if(model.kind==='recap')return s.format==='square'?Math.max(1,model.items.length):6;
  return layouts[s.template]==='hero'&&s.format==='square'?7:10;
 }
 function pageCount(model,s){return Math.max(1,Math.ceil(model.items.length/capacity(model,s)));}
 function box(x,y,w,h){return {x:x,y:y,w:w,h:h};}
 function headPlan(p,model,s){
  // A long title gets a two-line slot; the painter shrinks within whichever slot it gets.
  var tall=p.height===1920,y=p.pad,head={},title=model.title||'',one=tall?84:72,two=tall?60:52;
  if(model.title){head.eyebrow=box(72,y,936,40);y+=52;}
  var h=title.length*one*.52>936?Math.round(two*2.3):Math.round(one*1.2);
  head.title=box(72,y,936,h);y+=h+8;
  if(model.subtitle){head.subtitle=box(72,y,936,44);y+=52;}
  if(s.showText&&model.text){head.copy=box(72,y,936,80);y+=88;}
  p.head=head;
  return y+(tall?40:28);
 }
 function rowsPlan(p,items,area,big){
  var n=items.length;
  if(!n)return;
  var cols=n>=4&&area.h/n<118?2:1,rows=Math.ceil(n/cols),gap=cols>1?36:0;
  var cw=(area.w-gap*(cols-1))/cols,rh=Math.min(area.h/rows,cols>1?230:200);
  items.forEach(function(item,i){
   var col=Math.floor(i/rows),row=i%rows,x=area.x+col*(cw+gap),y=area.y+row*rh;
   var tw=Math.min(Math.round((rh-20)*2/3),Math.round(cw*.2)),th=Math.round(tw*1.5);
   var rankW=p.ranked?Math.round(big?Math.min(cw*.28,rh*.95):Math.max(48,rh*(cols>1?.3:.44))):0,gutter=rankW?14:0;
   var ix=x+rankW+gutter,cx=ix+tw+22;
   p.items.push({item:item,kind:'row',first:row===0,cell:box(x,y,cw,rh),rank:box(x,y+10,rankW,rh-20),
    image:box(ix,y+(rh-th)/2,tw,th),caption:box(cx,y+10,x+cw-cx,rh-20)});
  });
 }
 function gridPlan(p,items,area){
  var n=items.length,gap=20,cap=62,best=null;
  if(!n)return;
  for(var cols=1;cols<=5;cols++){
   var rows=Math.ceil(n/cols),cw=(area.w-gap*(cols-1))/cols,ch=(area.h-gap*(rows-1))/rows;
   var w=Math.min(cw,(ch-cap)/1.5);
   if(w>0&&(!best||w>=best.w))best={cols:cols,rows:rows,w:Math.floor(w)};
  }
  if(!best)return;
  var h=Math.round(best.w*1.5),block=best.rows*(h+cap)+(best.rows-1)*gap,top=area.y+Math.max(0,(area.h-block)/2);
  items.forEach(function(item,i){
   var row=Math.floor(i/best.cols),col=i%best.cols,inRow=Math.min(best.cols,n-row*best.cols);
   var x=area.x+(area.w-inRow*best.w-(inRow-1)*gap)/2+col*(best.w+gap),y=top+row*(h+cap+gap);
   p.items.push({item:item,kind:'tile',image:box(x,y,best.w,h),caption:box(x,y+h+8,best.w,cap-8)});
  });
 }
 function heroPlan(p,items,area){
  if(!items.length)return;
  if(items.length===1){
   var h=Math.min(area.h-140,900),w=Math.round(h/1.5);
   p.items.push({item:items[0],kind:'solo',image:box(72+(936-w)/2,area.y,w,w*1.5),caption:box(72,area.y+w*1.5+32,936,area.h-w*1.5-32)});
   return;
  }
  var heroW=p.height===1920?340:p.height===1350?250:210,heroH=heroW*1.5;
  p.items.push({item:items[0],kind:'hero',image:box(72,area.y,heroW,heroH),caption:box(72+heroW+40,area.y,936-heroW-40,heroH)});
  rowsPlan(p,items.slice(1),box(72,area.y+heroH+40,936,area.h-heroH-40),false);
 }
 function singlePlan(p,model,s,items){
  var W=1080,H=p.height,tall=H===1920,top=p.pad+64,bottom=p.footerY-16,hasArt=!!items.length,im,cap;
  if(model.kind==='quote'){
   var tw=tall?150:120,th=tw*1.5,quoteTop=top+(tall?40:12);
   im=hasArt?box(72,bottom-th,tw,th):box(72,bottom,0,0);
   cap=box(72,quoteTop,936,(hasArt?bottom-th-40:bottom-120)-quoteTop);
  }else if(!hasArt){
   im=box(72,top,0,0);cap=box(72,top,936,bottom-top);
  }else if(H===1080){
   im=box(72,top,360,540);cap=box(480,top,528,bottom-top);
  }else{
   var copy=(s.showText&&model.text)?(tall?620:470):(tall?440:340);
   var ih=Math.min(tall?810:600,bottom-top-copy-40),iw=Math.round(ih*2/3);
   im=box((W-iw)/2,top,iw,ih);cap=box(72,top+ih+40,936,bottom-top-ih-40);
  }
  p.image=im;p.caption=cap;p.centered=model.kind!=='quote'&&hasArt&&H!==1080;
  if(hasArt)p.items.push({item:items[0],kind:'single',image:im,caption:cap});
  return p;
 }
 function recapPlan(p,model,items){
  var H=p.height,tall=H===1920,square=H===1080,gap=tall?32:20,y=p.pad+56,n=model.stats.length;
  var r={title:box(72,y,936,tall?168:square?112:140),stats:[],chart:null};
  y+=r.title.h+(tall?40:24);
  if(n){var lead=tall?300:square?150:200;r.stats[0]=box(72,y,936,lead);y+=lead+gap;}
  if(n>1){
   var th=tall?240:square?150:180,cols=n-1,cw=(936-20*(cols-1))/cols;
   for(var i=1;i<n;i++)r.stats[i]=box(72+(i-1)*(cw+20),y,cw,th);
   y+=th+gap;
  }
  var list=square?[]:items.slice(0,6),cw2=(936-20*5)/6,ch=list.length?Math.round(cw2*1.5):0;
  var chartBottom=p.footerY-8-(ch?ch+gap:0),left=72+(936-list.length*cw2-Math.max(0,list.length-1)*20)/2;
  r.chart=box(72,y,936,Math.max(0,chartBottom-y));
  list.forEach(function(item,i){var b=box(left+i*(cw2+20),chartBottom+gap,cw2,ch);p.items.push({item:item,kind:'cover',image:b,caption:b});});
  p.recap=r;
 }
 function plan(model,s,page){
  var W=1080,H=sizes[s.format][1],count=pageCount(model,s),take=capacity(model,s),tall=H===1920;
  page=Math.max(0,Math.min(count-1,Math.floor(Number(page)||0)));
  var items=model.items.slice(page*take,(page+1)*take);
  if(s.template==='compare')items=(model.pair||[0,1]).map(function(i){return model.items[i];});
  var p={width:W,height:H,pad:tall?96:72,footerY:H-(tall?150:124),page:page,pages:count,start:page*take,end:page*take+items.length,
   items:[],style:s.template,ranked:model.kind!=='list'};
  if(frameOf(s.template)){
   p.items=(model.kind==='recap'?items.slice(0,3):items).map(function(item){return {item:item,kind:'frame'};});
   return p;
  }
  if(single(model))return singlePlan(p,model,s,items);
  if(model.kind==='recap'){recapPlan(p,model,items);return p;}
  var top=headPlan(p,model,s),area=box(72,top,936,p.footerY-8-top),layout=layouts[s.template];
  if(layout==='grid')gridPlan(p,items,area);
  else if(layout==='hero')heroPlan(p,items,area);
  else rowsPlan(p,items,area,s.template==='color');
  return p;
 }
 async function loadPage(model,s,page,loader){
  var layout=plan(model,s,page);
  var images=await Promise.all(layout.items.map(function(row){return loader(row.item.image,row.item);}));
  if(layout.items.some(function(row,i){return row.item.image&&!images[i];})){
   var error=new Error(root.document&&root.document.documentElement?.lang!=='en'?'تعذر تحميل بعض الصور. أعد المحاولة.':'Some selected images could not be loaded. Retry.');
   error.code='LOREFY_SHARE_MEDIA_UNAVAILABLE';
   throw error;
  }
  return {plan:layout,images:images};
 }
 function mix(a,b,t){
  return '#'+[1,3,5].map(function(i){
   return Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0');
  }).join('');
 }
 function luminance(hex){
  return [1,3,5].map(function(i){var n=parseInt(hex.slice(i,i+2),16)/255;return n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4);})
   .reduce(function(sum,v,i){return sum+v*[.2126,.7152,.0722][i];},0);
 }
 function contrastInk(wanted,background){
  var a=luminance(wanted),b=luminance(background);
  if((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5)return wanted;
  return b>=.179?'#000000':'#ffffff';
 }
 var sampleCache=new WeakMap();
 function sampleCover(image){
  if(!image||!root.document)return null;
  if(sampleCache.has(image))return sampleCache.get(image);
  var result=null;
  try{
   var probe=root.document.createElement('canvas');probe.width=probe.height=16;
   var ctx=probe.getContext('2d',{willReadFrequently:true});
   if(!ctx||!ctx.getImageData)return null;
   ctx.drawImage(image,0,0,16,16);
   var data=ctx.getImageData(0,0,16,16).data,bins=new Map();
   for(var i=0;i<data.length;i+=4){
    var r=data[i],g=data[i+1],b=data[i+2],max=Math.max(r,g,b),min=Math.min(r,g,b);
    if(data[i+3]<220||max<38||min>220||max-min<24)continue;
    var key=(r>>5)*64+(g>>5)*8+(b>>5),bin=bins.get(key)||[0,0,0,0];
    bin[0]+=r;bin[1]+=g;bin[2]+=b;bin[3]++;bins.set(key,bin);
   }
   var strongest=Array.from(bins.values()).sort(function(a,b){return b[3]-a[3];})[0];
   if(strongest)result='#'+strongest.slice(0,3).map(function(v){return Math.round(v/strongest[3]).toString(16).padStart(2,'0');}).join('');
  }catch(_){/* Use the print palette if pixel sampling is unavailable. */}
  sampleCache.set(image,result);
  return result;
 }
 function ratio(a,b){var x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
 function readable(value,background){
  var target=luminance(background)>.18?'#000000':'#ffffff';
  for(var i=0;i<10&&ratio(value,background)<4.5;i++)value=mix(value,target,.2);
  return ratio(value,background)<4.5?target:value;
 }
 function vivid(hex){
  // Keep the cover's hue at a deep, saturated tone that white type reads on.
  var v=[1,3,5].map(function(i){return parseInt(hex.slice(i,i+2),16)/255;}),max=Math.max.apply(null,v),d=max-Math.min.apply(null,v),h=0;
  if(d<.08)return null;
  h=max===v[0]?((v[1]-v[2])/d+6)%6:max===v[1]?(v[2]-v[0])/d+2:(v[0]-v[1])/d+4;
  var l=.3,chroma=(1-Math.abs(2*l-1))*.62,x=chroma*(1-Math.abs(h%2-1)),m=l-chroma/2;
  var rgb=[[chroma,x,0],[x,chroma,0],[0,chroma,x],[0,x,chroma],[x,0,chroma],[chroma,0,x]][Math.floor(h)%6];
  return '#'+rgb.map(function(n){return Math.round((n+m)*255).toString(16).padStart(2,'0');}).join('');
 }
 function surface(s,colors,loaded){
  var first=loaded.images.find(Boolean)||null,material=loaded.backdrop?'photo':s.theme==='print'?s.template:'flat';
  var photo=loaded.backdrop||(material==='artwork'?first:null),sample=sampleCover(photo||first);
  var c={material:material,photo:photo,bg:colors.background,ink:colors.ink,accent:colors.accent,wash:null};
  if(material==='photo'||material==='artwork'){
   if(sample){c.bg=mix(sample,'#000000',.7);c.accent=mix(sample,'#ffffff',.45);}
   c.ink='#ffffff';
   if(!photo)c.wash=mix(c.bg,'#000000',.55);
  }else if(material==='color'){
   if(sample){c.bg=vivid(sample)||c.bg;c.accent=mix(sample,'#ffffff',.55);}
   c.ink='#ffffff';c.wash=mix(c.bg,'#000000',.42);
  }else if(material==='light'||material==='dark'){
   if(sample)c.accent=sample;
  }else if(s.gradient&&(s.theme==='app'||s.theme==='custom'))c.wash=mix(colors.background,colors.bottom,.35);
  c.ink=contrastInk(c.ink,c.bg);
  c.accent=readable(c.accent,c.bg);
  c.muted=readable(mix(c.ink,c.bg,.42),c.bg);
  c.surface=material==='light'?'#ffffff':mix(c.ink,c.bg,.9);
  c.panel=photo?'rgba(255,255,255,.12)':c.surface;
  c.hair=mix(c.ink,c.bg,.86);c.track=mix(c.ink,c.bg,.8);c.bar=mix(c.accent,c.surface,.5);
  c.placeholder=mix(c.ink,c.bg,.85);
  c.badge=material==='light'?'#ffffff':mix(c.bg,'#000000',.35);c.badgeInk=contrastInk(c.ink,c.badge);
  return c;
 }
 function fill(ctx,r,ink){ctx.fillStyle=ink;ctx.fillRect(r.x,r.y,r.w,r.h);}
 function coverFit(ctx,image,r){
  var w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
  var scale=Math.max(r.w/w,r.h/h),sw=r.w/scale,sh=r.h/scale;
  ctx.drawImage(image,(w-sw)/2,(h-sh)/2,sw,sh,r.x,r.y,r.w,r.h);
 }
 function segment(value,locale){
  if(typeof Intl.Segmenter==='function'){
   try{return Array.from(new Intl.Segmenter(locale,{granularity:'grapheme'}).segment(value),function(part){return part.segment;});}catch(_){}
  }
  return Array.from(value);
 }
 function direction(value,fallback){
  var first=value.match(/\p{L}/u);
  return first?/[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(first[0])?'rtl':'ltr':fallback;
 }
 function layout(ctx,raw,r,size,font,weight,limit,flow){
  var value=clean(raw,4000);
  if(!value||r.w<=0||r.h<size)return null;
  flow=flow||direction(value,'ltr');
  ctx.direction=flow;ctx.textBaseline='alphabetic';
  ctx.font=(weight||500)+' '+size+'px '+font;
  // Shrink before splitting a word mid-glyph; long romanized titles read badly when broken.
  var widest=Math.max.apply(null,value.split(/\s+/).map(function(word){return ctx.measureText(word).width;}));
  if(widest>r.w&&size>22){size=Math.max(22,Math.floor(size*r.w/widest));ctx.font=(weight||500)+' '+size+'px '+font;}
  var stride=Math.round(size*1.23),max=Math.min(limit||Infinity,1+Math.floor((r.h-size)/stride));
  var lines=[],line='';
  function push(){lines.push(line);line='';}
  for(var word of value.split(/\s+/)){
   if(line&&ctx.measureText(line+' '+word).width>r.w)push();
   if(lines.length>=max)break;
   if(ctx.measureText(word).width>r.w){
    for(var glyph of segment(word,flow==='rtl'?'ar':'en')){
     if(line&&ctx.measureText(line+glyph).width>r.w)push();
     if(lines.length>=max)break;
     line+=glyph;
    }
   }else line+=(line?' ':'')+word;
   if(lines.length>=max)break;
  }
  if(line)push();
  var truncated=lines.length===max&&lines.join(' ').replace(/\s/g,'')!==value.replace(/\s/g,'');
  if(truncated){
   var tail=segment(lines[max-1],flow==='rtl'?'ar':'en');
   while(tail.length&&ctx.measureText(tail.join('')+'…').width>r.w)tail.pop();
   lines[max-1]=tail.join('')+'…';
  }
  return {lines:lines,truncated:truncated,size:size,stride:stride,flow:flow,height:lines.length?size+(lines.length-1)*stride:0};
 }
 function text(ctx,raw,r,size,ink,align,font,weight,limit,flow,onLayout){
  var t=layout(ctx,raw,r,size,font,weight,limit,flow);
  if(!t)return 0;
  if(onLayout)onLayout(t);
  ctx.fillStyle=ink;ctx.textAlign=align;ctx.direction=t.flow;ctx.font=(weight||500)+' '+t.size+'px '+font;
  var x=align==='right'?r.x+r.w:align==='center'?r.x+r.w/2:r.x;
  t.lines.forEach(function(part,i){ctx.fillText(part,x,r.y+t.size+i*t.stride);});
  return t.height;
 }
 function mirror(r,en,side){
  return !en&&side?box(1080-r.x-r.w,r.y,r.w,r.h):r;
 }
 function round(ctx,r,radius){
  radius=Math.max(0,Math.min(radius,r.w/2,r.h/2));
  ctx.beginPath();ctx.moveTo(r.x+radius,r.y);
  ctx.arcTo(r.x+r.w,r.y,r.x+r.w,r.y+r.h,radius);ctx.arcTo(r.x+r.w,r.y+r.h,r.x,r.y+r.h,radius);
  ctx.arcTo(r.x,r.y+r.h,r.x,r.y,radius);ctx.arcTo(r.x,r.y,r.x+r.w,r.y,radius);ctx.closePath();
 }
 function shade(ctx,W,H,stops){
  var g=ctx.createLinearGradient&&ctx.createLinearGradient(0,0,0,H);
  if(!g||!g.addColorStop)return;
  stops.forEach(function(stop){g.addColorStop(stop[0],stop[1]);});
  fill(ctx,box(0,0,W,H),g);
 }
 function soften(ctx,image,W,H){
  // A tiny copy scaled up is a blur every WebView supports; the filter only smooths it further.
  var doc=root.document;
  if(!doc||!doc.createElement)return false;
  try{
   var small=doc.createElement('canvas');small.width=40;small.height=Math.round(40*H/W);
   var k=small.getContext&&small.getContext('2d');
   if(!k)return false;
   coverFit(k,image,box(0,0,small.width,small.height));
   ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   if('filter' in ctx)ctx.filter='blur(36px)';
   ctx.drawImage(small,-90,-90,W+180,H+180);
   ctx.restore();
   return true;
  }catch(_){return false;}
 }
 // Keep the chosen cover page. Continue from its last painted grapheme.
 function reviewRemainder(raw,caption,plan){
  var printed=plan.lines.join('').replace(/…$/,'').replace(/\s/g,'');
  var prefix=String(raw).split(caption)[0].replace(/\s/g,'');
  var take=printed.slice(prefix.length);
  if(!caption.replace(/\s/g,'').startsWith(take))return caption;
  var end=0,n=0;
  for(var ch of caption){
   if(n>=take.length)break;
   end+=ch.length;if(!/\s/.test(ch))n+=ch.length;
  }
  return caption.slice(end).trimStart();
 }
 function reviewSeries(canvas,model,s,loaded,colors,en,index){
  var ctx=canvas.getContext('2d'),H=canvas.height,W=canvas.width,scale=(H-64)/H,left=(W-W*scale)/2;
  var font=(en?'':'"Lorefy Digits", ')+exportFont(s.font),ink=contrastInk(colors.ink,colors.background);
  var rest=loaded.remaining||model.text,parts=[],area=box(82,208,916,H-348),size=H>1500?50:42;
  while(rest){
   var t=layout(ctx,rest,area,size,font,500);
   if(!t)throw Error('No space for review');
   parts.push(t);
   var next=t.truncated?reviewRemainder(rest,rest,t):'';
   if(next===rest)throw Error('No progress fitting review');
   rest=next;
  }
  var total=parts.length+1;
  index=Math.min(index,total-1);
  if(!index){
   ctx.drawImage(canvas,0,0,W,H,left,0,W*scale,H-64);
   fill(ctx,box(0,0,left,H),colors.background);fill(ctx,box(W-left,0,left,H),colors.background);
  }else{
   fill(ctx,box(0,0,W,H),colors.background);
   text(ctx,model.title,box(82,60,916,64),46,ink,en?'left':'right',font,700,1);
   fill(ctx,box(82,155,916,2),mix(ink,colors.background,.7));
   var pageText=parts[index-1];
   ctx.font='500 '+pageText.size+'px '+font;ctx.fillStyle=ink;ctx.direction=pageText.flow;
   ctx.textAlign=pageText.flow==='rtl'?'right':'left';
   pageText.lines.forEach(function(line,i){ctx.fillText(line,pageText.flow==='rtl'?998:82,area.y+pageText.size+i*pageText.stride);});
  }
  fill(ctx,box(0,H-64,W,64),colors.background);
  text(ctx,'Lorefy   ·   '+(index+1)+' / '+total,box(60,H-52,960,40),26,ink,'center',font,600,1,'ltr');
  return total;
 }
 // Reuse the exact paths registered for Lorefy's rating control. Clip the vane itself
 // for quarter scores, from the reading edge of the exported image.
 var quill;
 function paintRating(ctx,x,cy,size,ink,paper,part,rtl){
  if(!quill){
   var paths=root.lucide?.icons?.Feather?.[2];
   if(!paths||typeof root.Path2D!=='function')return;
   quill=paths.map(function(path){return new root.Path2D(path[1].d);});
  }
  ctx.save();ctx.translate(x,cy-size/2);ctx.scale(size/24,size/24);
  ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=1.8;ctx.strokeStyle=ctx.fillStyle=ink;
  if(part<1){
   ctx.save();ctx.globalAlpha*=.42;ctx.stroke(quill[0]);ctx.stroke(quill[2]);ctx.restore();
   ctx.beginPath();ctx.rect(rtl?24*(1-part):0,0,24*part,24);ctx.clip();
  }
  if(part>0){
   ctx.fill(quill[0]);ctx.stroke(quill[0]);ctx.stroke(quill[2]);
   ctx.strokeStyle=mix(ink,paper,.78);ctx.lineWidth=1.35;ctx.stroke(quill[1]);
  }
  ctx.restore();
 }
 function draw(ctx,model,s,loaded,colors,language){
  // Observe the actual paragraph the chosen template paints, including quoted reviews.
  var watchText=!!(single(model)&&s.showText&&model.text);
  loaded.textClipped=watchText;loaded.remaining='';
  function drawText(context,raw,r,size,ink,align,font,weight,limit,flow){
   var caption=watchText&&String(raw).includes(model.text);
   return text(context,raw,r,size,ink,align,font,weight,limit,flow,caption?function(t){
    loaded.textClipped=t.truncated;
    if(t.truncated&&model.kind==='review')loaded.remaining=reviewRemainder(raw,model.text,t);
   }:null);
  }
  var p=loaded.plan,W=p.width,H=p.height,en=language==='en',align=en?'left':'right',tall=H===1920;
  var font=(en?'':'"Lorefy Digits", ')+exportFont(s.font);
  var num=new Intl.NumberFormat(en?'en':'ar-u-nu-arab',{maximumFractionDigits:2});
  var range=p.pages>1?num.format(p.start+1)+'–'+num.format(p.end)+(en?' of ':' من ')+num.format(model.items.length):'';
  if(frameOf(s.template)){
   // Range labels belong to the exported page, even with the profile hidden.
   // Leave the frame its own area so the count never covers its artwork.
   var framed=range?Object.assign({},loaded,{plan:Object.assign({},p,{height:H-68})}):loaded;
   root.LorefyShareFrames.paint(ctx,{model:model,settings:s,loaded:framed,colors:colors,en:en,font:font,
    tools:{paintRating:paintRating,readable:readable,clean:clean,text:drawText,layout:layout,direction:direction,segment:segment,round:round,soften:soften,mix:mix,luminance:luminance,contrastInk:contrastInk,sampleCover:sampleCover,kindLabel:kindLabel}});
   if(range){
    fill(ctx,box(0,H-68,W,68),colors.background);
    text(ctx,range,box(72,H-52,W-144,42),28,contrastInk(colors.ink,colors.background),'center',font,600,1,en?'ltr':'rtl');
   }
   return;
  }
  var c=surface(s,colors,loaded);
  var label=kindLabel(model,en),title=model.title||label;
  function M(r){return mirror(r,en,true);}
  function type(raw,r,size,o){
   o=o||{};
   return drawText(ctx,raw,r,size,o.ink||c.ink,o.align||align,o.font||font,o.weight,o.lines,o.flow);
  }
  function display(raw,r,size,o){
   o=o||{};
   var f=o.font||font,alignment=o.align||align,weight=o.weight||700;
   ctx.direction=o.flow||direction(raw,en?'ltr':'rtl');
   ctx.textAlign=alignment;ctx.textBaseline='alphabetic';
   ctx.font=weight+' '+size+'px '+f;
   var measured=ctx.measureText(raw);
   var scale=Math.min(1,r.w/Math.max(1,measured.width),r.h/((measured.actualBoundingBoxAscent||size*.72)+(measured.actualBoundingBoxDescent||0)));
   size=Math.max(18,Math.floor(size*scale));
   ctx.font=weight+' '+size+'px '+f;
   measured=ctx.measureText(raw);
   var ascent=measured.actualBoundingBoxAscent||size*.72,descent=measured.actualBoundingBoxDescent||0;
   ctx.fillStyle=o.ink||c.ink;
   ctx.fillText(raw,alignment==='right'?r.x+r.w:alignment==='center'?r.x+r.w/2:r.x,r.y+(r.h+ascent-descent)/2);
  }
  function headline(raw,r,max,o){
   // One line at display size when it fits, otherwise two lines that share the same slot.
   o=Object.assign({weight:700},o);
   var size=Math.min(max,Math.floor(r.h/1.2));
   ctx.font=o.weight+' '+size+'px '+font;
   if(ctx.measureText(raw).width>r.w&&r.h>=size*1.6)return type(raw,r,Math.floor(r.h/2.25),{weight:o.weight,lines:2,align:o.align,ink:o.ink});
   display(raw,r,size,o);
  }
  function panel(r,radius,style){ctx.save();round(ctx,r,radius);ctx.fillStyle=style;ctx.fill();ctx.restore();}
  function natural(raw){return direction(clean(raw,4000),en?'ltr':'rtl')==='rtl'?'right':'left';}
  function ratingText(){return num.format(model.rating)+(en?' / ':'‎ / ‎')+num.format(5);}
  function art(logical,image,placeholder){
   var r=M(logical);
   if(r.w<=0||r.h<=0)return;
   var radius=Math.max(8,Math.round(r.w*.045)),light=c.material==='light';
   ctx.save();
   ctx.shadowColor=light?'rgba(0,0,0,.18)':'rgba(0,0,0,.5)';
   ctx.shadowBlur=Math.round(Math.min(56,r.w*.16));ctx.shadowOffsetY=Math.round(Math.min(22,r.w*.05));
   panel(r,radius,image?'#000000':c.placeholder);
   ctx.restore();
   ctx.save();round(ctx,r,radius);ctx.clip();
   if(image)coverFit(ctx,image,r);
   else{
    var glyph=segment(clean(placeholder,80),'ar').find(function(char){return /[\p{L}\p{N}]/u.test(char);});
    if(glyph&&r.w>=40)display(glyph,box(r.x,r.y+r.h*.3,r.w,r.h*.4),Math.round(r.w*.42),{align:'center',ink:c.muted});
   }
   ctx.restore();
   ctx.save();round(ctx,r,radius);ctx.lineWidth=2;ctx.strokeStyle=light?'rgba(0,0,0,.07)':'rgba(255,255,255,.10)';ctx.stroke();ctx.restore();
  }
  function names(item,r,size,alignment){
   size=Math.max(22,size);
   var detail=item.detail?Math.max(22,Math.round(size*.72)):0;
   var detailH=detail?Math.round(detail*1.3)+6:0;
   var t=layout(ctx,item.name||'',r,size,font,700,r.h-detailH>=size*2.3?2:1),nameH=t?t.height:0;
   var total=nameH+detailH;
   var y=r.y+Math.max(0,(r.h-total)/2);
   if(t)type(item.name,box(r.x,y,r.w,nameH+4),size,{weight:700,lines:2,align:alignment});
   if(detail)type(item.detail,box(r.x,y+nameH+6,r.w,Math.round(detail*1.3)+4),detail,{ink:c.muted,lines:1,align:alignment});
  }
  function row(entry,i){
   var cell=M(entry.cell),big=s.template==='color'&&s.theme==='print';
   if(!entry.first)fill(ctx,box(cell.x,cell.y,cell.w,2),c.hair);
   if(p.ranked)display(num.format(entry.item.rank),M(entry.rank),big?Math.round(entry.rank.h*.8):Math.min(56,Math.round(entry.rank.h*.42)),
    {align:'center',ink:big?c.ink:c.accent,flow:'ltr',weight:800});
   art(entry.image,loaded.images[i],entry.item.name);
   names(entry.item,M(entry.caption),Math.min(entry.cell.w>600?40:32,Math.floor(entry.caption.h*.3)),align);
  }
  function tile(entry,i){
   var im=M(entry.image);
   art(entry.image,loaded.images[i],entry.item.name);
   if(p.ranked){
    var d=Math.round(Math.max(44,Math.min(60,im.w*.24))),x=en?im.x+12:im.x+im.w-12-d;
    panel(box(x,im.y+12,d,d),d/2,c.badge);
    display(num.format(entry.item.rank),box(x+4,im.y+12,d-8,d),Math.round(d*.5),{align:'center',ink:c.badgeInk,flow:'ltr'});
   }
   type(entry.item.name,M(entry.caption),Math.min(26,Math.floor(entry.caption.h/2.3)),{align:'center',weight:600,lines:2});
  }
  function hero(entry,i){
   art(entry.image,loaded.images[i],entry.item.name);
   var r=M(entry.caption),y=r.y+4,stop=r.y+r.h,rankH=tall?160:112;
   if(p.ranked){display(num.format(entry.item.rank),box(r.x,y,r.w,rankH),tall?180:128,{ink:c.accent,flow:'ltr',weight:800});y+=rankH+14;}
   y+=type(entry.item.name,box(r.x,y,r.w,stop-y),tall?56:44,{weight:700,lines:4})+12;
   if(entry.item.detail)type(entry.item.detail,box(r.x,y,r.w,stop-y),28,{ink:c.muted,lines:2});
  }
  function solo(entry,i){
   art(entry.image,loaded.images[i],entry.item.name);
   var r=entry.caption,y=r.y+type(entry.item.name,r,tall?56:46,{weight:700,lines:2,align:'center'})+10;
   if(entry.item.detail)type(entry.item.detail,box(r.x,y,r.w,r.y+r.h-y),28,{ink:c.muted,lines:1,align:'center'});
  }
  function meter(r,y,alignment,ink){
   var size=42,gap=5,w=5*size+4*gap,x=alignment==='center'?r.x+(r.w-w)/2:alignment==='right'?r.x+r.w-w:r.x;
   for(var k=0;k<5;k++){
    var part=Math.max(0,Math.min(1,model.rating-k)),sx=x+(en?k:4-k)*(size+gap);
    paintRating(ctx,sx,y+size/2,size,ink,c.bg,part,!en);
   }
  }
  function note(value,r,paint){
   var inset=tall?36:30,size=tall?34:30,inner=box(r.x+inset,r.y+inset,r.w-2*inset,r.h-2*inset);
   if(!p.items.length){
    // Give a short text-only post the space normally occupied by cover art.
    for(var trySize=tall?54:46;trySize>size;trySize-=4){
     var fit=layout(ctx,value,inner,trySize,font,400);
     if(fit&&!fit.truncated){size=trySize;break;}
    }
   }
   var t=layout(ctx,value,inner,size,font,400);
   if(!t)return 0;
   var h=t.height+2*inset+Math.round(t.size*.3);
   if(paint){
    panel(box(r.x,r.y,r.w,h),tall?32:26,c.panel);
    type(value,box(inner.x,inner.y,inner.w,t.height+4),size,{weight:400,align:natural(value)});
   }
   return h;
  }
  function caption(r,a,paint){
   // Measured once without paint so a short review can sit centred under its cover.
   var y=r.y,stop=r.y+r.h;
   function run(raw,b,size,o){
    if(paint)return type(raw,b,size,o);
    var t=layout(ctx,raw,b,size,font,o.weight,o.lines,o.flow);
    return t?t.height:0;
   }
   y+=run(title,box(r.x,y,r.w,stop-y),tall?66:H===1350?56:52,{weight:700,lines:r.w>600?2:3,align:a})+14;
   if(model.subtitle)y+=run(model.subtitle,box(r.x,y,r.w,stop-y),30,{ink:c.muted,lines:2,align:a})+22;
   if(s.showRating&&model.rating!==null){
    var size=tall?92:H===1350?76:68,scoreH=Math.round(size*.78);
    if(paint){
     var ratingInk=readable(colors.rating||colors.accent,c.bg);
     display(ratingText(),box(r.x,y+8,r.w,scoreH),size,{weight:800,ink:ratingInk,flow:'ltr',align:a});
     meter(r,y+8+scoreH+12,a,ratingInk);
    }
    y+=8+scoreH+12+42+16;
   }
   if(s.showText&&model.text&&stop-y>=110)y+=note(model.text,box(r.x,y,r.w,stop-y),paint);
   return y;
  }
  function drawSingle(){
   var centered=p.centered||!p.items.length&&model.kind!=='quote',a=centered?'center':align,r=centered?p.caption:M(p.caption);
   type(label,M(box(72,p.pad,936,40)),30,{weight:700,ink:c.accent,lines:1,align:a});
   if(model.kind==='quote'){
    if(p.items.length)art(p.image,loaded.images[0],title);
    return quote();
   }
   var dy=centered?Math.round(Math.max(0,r.y+r.h-caption(r,a,false))/2):0;
   if(p.items.length)art(box(p.image.x,p.image.y+dy,p.image.w,p.image.h),loaded.images[0],title);
   caption(box(r.x,r.y+dy,r.w,r.h-dy),a,true);
  }
  function quote(){
   var r=M(p.caption),mark=tall?200:150,area=box(r.x,r.y+mark*.7,r.w,r.h-mark*.7),size=tall?64:H===1350?54:48;
   if(s.showText&&model.text){
    var t=layout(ctx,model.text,area,size,font,700);
    if(t){
     var offset=Math.max(0,(area.h-t.height)/2);
     display('“',box(r.x,r.y+offset,r.w,mark*.6),mark,{align:'center',ink:c.accent,flow:'ltr',weight:800});
     type(model.text,box(area.x,area.y+offset,area.w,t.height+4),size,{weight:700,align:'center'});
    }
   }
   if(p.items.length){
    var im=M(p.image),w=936-im.w-28;
    type(title,box(en?im.x+im.w+28:72,im.y+im.h/2-40,w,90),34,{weight:700,lines:2});
   }else type(title,box(72,p.footerY-116,936,90),34,{weight:700,lines:2,align:'center'});
  }
  function chart(b){
   var bars=model.activity.slice();
   while(bars.length&&!Number.isFinite(bars[bars.length-1]))bars.pop();
   if(!bars.length||b.h<120)return;
   var inset=tall?30:24,finite=bars.filter(Number.isFinite),maximum=Math.max(1,...finite);
   panel(M(b),tall?30:24,c.panel);
   type(model.activityLabel,M(box(b.x+inset,b.y+inset-4,b.w-2*inset,40)),tall?28:24,{weight:700,lines:1});
   var plot=box(b.x+inset,b.y+inset+52,b.w-2*inset,b.h-2*inset-52-34),pitch=plot.w/bars.length,base=plot.y+plot.h,barW=Math.min(60,Math.max(4,pitch*.62));
   if(!finite.some(function(value){return value>0;})){
    display(en?'No activity recorded for this period':'لا نشاط مسجّل لهذه الفترة',M(plot),26,{align:'center',ink:c.muted});return;
   }
   bars.forEach(function(value,i){
    var x=M(box(plot.x+i*pitch+(pitch-barW)/2,0,barW,0)).x;
    if(!Number.isFinite(value))return;
    var h=Math.max(6,plot.h*value/maximum);
    panel(box(x,base-h,barW,h),Math.min(barW/2,10),value===maximum?c.accent:c.bar);
    if(bars.length<=14||i===0||i===bars.length-1||(i+1)%5===0)display(num.format(i+1),box(x+barW/2-24,base+8,48,26),22,{align:'center',ink:c.muted,flow:'ltr',weight:600});
   });
  }
  function recap(){
   var r=p.recap;
   type(label,M(box(72,p.pad,936,44)),32,{weight:700,ink:c.accent,lines:1});
   display(title,M(r.title),r.title.h,{weight:800});
   model.stats.forEach(function(entry,i){
    var b=r.stats[i];
    if(!b||!entry)return;
    var value=typeof entry.value==='number'?num.format(entry.value):clean(entry.value,80);
    if(i===0){
     display(value,M(box(b.x,b.y,b.w,b.h*.74)),Math.round(b.h*.9),{ink:c.accent,flow:'ltr',weight:800});
     type(entry.label,M(box(b.x,b.y+b.h*.76,b.w,b.h*.24)),tall?36:30,{ink:c.muted,weight:600,lines:1});
     return;
    }
    var inset=tall?28:22;
    panel(M(b),tall?30:24,c.panel);
    display(value,M(box(b.x+inset,b.y+inset,b.w-2*inset,b.h*.42)),Math.round(b.h*.5),{flow:'ltr',weight:800});
    type(entry.label,M(box(b.x+inset,b.y+b.h*.56,b.w-2*inset,b.h*.44-inset/2)),tall?28:24,{ink:c.muted,weight:600,lines:2});
   });
   chart(r.chart);
   p.items.forEach(function(entry,i){art(entry.image,loaded.images[i],entry.item.name);});
  }
  function footer(){
   var y=p.footerY+(tall?44:34);
   if(range)type(range,box(en?W-72-260:72,y+32,260,34),24,{align:en?'right':'left',ink:c.muted,weight:600,lines:1});
   display('Lorefy',box(en?W-72-260:72,y,260,range?32:60),range?30:36,{align:en?'right':'left',flow:'ltr',font:'system-ui, -apple-system, "Segoe UI", Arial, sans-serif',weight:800});
   if(!s.showProfile)return;
   var name=clean(model.profile.name,120),handle=model.profile.handle,avatar=loaded.avatar,x=72+(avatar?76:0),w=600-(avatar?76:0);
   if(avatar){
    var a=M(box(72,y,60,60));
    ctx.save();ctx.beginPath();ctx.arc(a.x+30,a.y+30,30,0,Math.PI*2);ctx.clip();coverFit(ctx,avatar,a);ctx.restore();
   }
   if(name)type(name,M(box(x,y-2,w,34)),28,{weight:700,lines:1});
   if(handle)type('@'+handle,M(box(x,y+(name?34:14),w,30)),24,{ink:c.muted,lines:1,flow:'ltr'});
  }
  fill(ctx,box(0,0,W,H),c.bg);
  if(c.photo&&soften(ctx,c.photo,W,H))shade(ctx,W,H,[[0,'rgba(0,0,0,.34)'],[.5,'rgba(0,0,0,.48)'],[1,'rgba(0,0,0,.82)']]);
  else if(c.wash)shade(ctx,W,H,[[0,c.bg],[1,c.wash]]);
  if(single(model))drawSingle();
  else if(p.recap)recap();
  else{
   var h=p.head;
   if(h.eyebrow)type(label,M(h.eyebrow),30,{weight:700,ink:c.accent,lines:1});
   headline(title,M(h.title),tall?84:72);
   if(h.subtitle)type(model.subtitle,M(h.subtitle),30,{ink:c.muted,lines:1});
   if(h.copy)type(model.text,M(h.copy),28,{ink:c.muted,lines:2});
   p.items.forEach(function(entry,i){({row:row,tile:tile,hero:hero,solo:solo})[entry.kind](entry,i);});
  }
  footer();
 }
 async function buildFile(input,options,loader,name){
  var canvas=await paintOnce(input,options,loader,1);
  return pngFile(canvas,name);
 }
 // A small picture of one frame, for pickers outside this sheet.
 async function thumb(input,options,loader){return (await paintOnce(input,options,loader,.2)).toDataURL();}
 async function paintOnce(input,options,loader,scale){
  // Quick-share and its thumbnails use the same identity preference as the editor.
  var preferences=input.kind==='recap'&&readPreferences(preferenceKey());
  if(preferences&&preferences.showProfile===false)options=Object.assign({},options,{showProfile:false});
  var model=normalize(input),s=fitTemplate(model,settings(options)),doc=root.document,lang=doc.documentElement?.lang==='en'?'en':'ar';
  await loadFonts(doc,s.font,lang==='en');
  var loaded=await loadPage(model,s,0,loader);
  if(s.showProfile&&model.profile.avatar)loaded.avatar=await loader(model.profile.avatar);
  var canvas=doc.createElement('canvas');canvas.width=Math.round(loaded.plan.width*scale);canvas.height=Math.round(loaded.plan.height*scale);
  var context=canvas.getContext('2d');if(scale!==1)context.scale(scale,scale);
  draw(context,model,s,loaded,palette(s,root.getComputedStyle?theme():null),lang);
  return canvas;
 }

 function node(tag,attrs,children){var e=root.document.createElement(tag);Object.keys(attrs||{}).forEach(function(key){if(key==='text')e.textContent=attrs[key];else if(key==='class')e.className=attrs[key];else e.setAttribute(key,attrs[key]);});(children||[]).forEach(function(c){e.appendChild(c);});return e;}
 function icon(name){var nodes=root.lucide&&root.lucide.icons[name]&&root.lucide.icons[name][2],svg=root.document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.8');svg.setAttribute('aria-hidden','true');(nodes||[]).forEach(function(part){var child=root.document.createElementNS('http://www.w3.org/2000/svg',part[0]);Object.keys(part[1]).forEach(function(k){child.setAttribute(k,part[1][k]);});svg.appendChild(child);});return svg;}
 function theme(){
  var app=root.document.querySelector('.lf-app')||root.document.documentElement,style=root.getComputedStyle(app),c=root.document.createElement('canvas');c.width=c.height=1;var ctx=c.getContext('2d',{willReadFrequently:true});
  function read(name,fallback){ctx.clearRect(0,0,1,1);ctx.fillStyle=fallback;ctx.fillStyle=style.getPropertyValue(name).trim()||fallback;ctx.fillRect(0,0,1,1);var p=ctx.getImageData(0,0,1,1).data;return '#'+[p[0],p[1],p[2]].map(function(n){return n.toString(16).padStart(2,'0');}).join('');}
  return {rating:read('--ui-rating','#6031bf'),background:read('--ui-bg','#fff7fa'),bottom:read('--ui-fill-soft','#f4dfe8'),accent:read('--ui-action','#a42e61'),ink:read('--ui-ink','#261d25')};
 }
 function scope(){var b=root.LorefyBackend,ls=root.localStorage;return JSON.stringify([ls.getItem('lorefy.activeUser.v1'),b&&b.user&&b.user.id,b&&b.mode,b&&b._communityEpoch]);}
 function preferenceKey(){
  var backend=root.LorefyBackend,user;
  try{user=root.localStorage.getItem('lorefy.activeUser.v1');}catch(_){}
  return 'lorefy.share.preferences.v1:'+encodeURIComponent(user||backend&&backend.user&&backend.user.id||'device');
 }
 function readPreferences(key){try{return JSON.parse(root.localStorage.getItem(key)||'null');}catch(_){return null;}}
 function currentProfile(){try{var p=JSON.parse(root.localStorage.getItem('lorefy.identity.v1')||'{}');return {name:p.name,handle:p.un,avatar:p.avatar};}catch(_){return {};}}
 function exportMount(doc,opener){
  // Keep a nested export in the active modal, not its inert background sibling.
  var dialog=opener&&opener.closest&&opener.closest('[role="dialog"]');
  return dialog&&dialog.isConnected&&!dialog.closest('[inert]')?dialog:doc.querySelector('.lf-app')||doc.getElementById('screen')||doc.body;
 }
 function open(input){
  if(!root.document)return;
  if(active)active.close();
  var model=normalize(input),en=root.document.documentElement.lang==='en',owner=scope(),backend=root.LorefyBackend,client=backend&&backend.client,prefKey=preferenceKey(),s;
  var saved=readPreferences(prefKey);
  var defaults={template:framesFor(model).length?framesFor(model)[0].id:'artwork',font:model.kind==='quote'?'serif':'app'};
  // A template saved before the frames existed must not hide them.
  var chosen=(model.kind==='recap'&&input.initialTemplate)||saved&&(saved.frames&&saved.frames[model.kind]||!framesFor(model).length&&saved.template);
  s=settings(Object.assign({},defaults,saved,{template:chosen||defaults.template}));
  // A frame saved from another kind of picture does not belong here.
  var offered=choicesFor(model),belongs=offered.some(function(t){return t.id===s.template;});
  if(!belongs)s.template=defaults.template;
  var savedTemplate=belongs&&!!chosen,savedFont=!!(saved&&saved.font);
  var page=0,job=0,file=null,url='',timer=null,busy=false,closed=false,stopAuth=null,cache=new Map(),previous=root.document.activeElement,backdrop=null,photoJob=0,photoBusy=false;
  var heading=model.heading||({work:en?'Share work':'مشاركة العمل',review:en?'Share review':'مشاركة المراجعة',list:en?'Share list':'مشاركة القائمة',ranking:en?'Share ranking':'مشاركة الترتيب',top:en?'Share picks':'مشاركة الاختيارات',quote:en?'Share quote':'مشاركة الاقتباس',post:en?'Share post':'مشاركة المنشور',recap:en?'Share recap':'مشاركة الملخص'})[model.kind];
  var host=exportMount(root.document,previous),overlay=node('div',{class:'lf-export-overlay'}),dialog=node('section',{class:'lf-export-sheet',role:'dialog',tabindex:'-1','aria-modal':'true','aria-label':heading,dir:en?'ltr':'rtl'});
  var close=node('button',{type:'button','aria-label':en?'Close':'إغلاق',title:en?'Close':'إغلاق'},[icon('X')]);
  var inspecting=false,swiped=false,expand=node('button',{type:'button',class:'lf-export-expand'});
  function inspect(on){
   inspecting=on;
   dialog.classList.toggle('is-inspecting',on);
   var label=on?(en?'Reduce preview':'تصغير المعاينة'):(en?'Enlarge preview':'تكبير المعاينة');
   expand.title=label;expand.setAttribute('aria-label',label);
   expand.replaceChildren(icon(on?'Minimize2':'Maximize2'));
   expand.disabled=busy||(!on&&!file);
  }
  function togglePreview(){if(!busy&&(file||inspecting))inspect(!inspecting);}
  inspect(false);
  expand.addEventListener('click',togglePreview);
  var header=node('header',{class:'lf-export-header'},[close,node('h2',{text:heading}),expand]);
  var body=node('div',{class:'lf-export-body'}),preview=node('img',{class:'lf-export-preview',alt:en?'Export preview':'معاينة الصورة الناتجة'}),status=node('p',{class:'lf-export-status',role:'status'}),dimensions=node('bdi',{class:'lf-export-dimensions'});
  var choices=node('div',{class:'lf-export-templates',role:'group','aria-label':en?'Templates':'القوالب'});
  var thumbs=[];offered.forEach(function(t){
   var image=node('img',{alt:''}),tile=node('span',{class:'lf-export-template-art'},[icon(t.icon),image]);
   var label=en?t.en:t.ar;
   var button=node('button',{type:'button','data-export-template':t.id,'aria-pressed':String(s.template===t.id)},[tile,node('span',{text:label})]);
   button.addEventListener('click',function(){if(s.template!==t.id){savedTemplate=true;s.template=t.id;page=0;changed();}});
   thumbs.push({id:t.id,image:image,button:button});choices.appendChild(button);
  });
  function revealFrame(focus){
   var selected=thumbs.find(function(t){return t.id===s.template;});
   if(!selected||!controls||choices.closest('[hidden]'))return;
   if(!focus&&thumbs.indexOf(selected)<3){controls.scrollTop=0;return;}
   if(focus)selected.button.focus({preventScroll:true});
   var tile=selected.button.getBoundingClientRect(),box=controls.getBoundingClientRect();
   if(tile.top<box.top||tile.bottom>box.bottom)controls.scrollTop+=(tile.top+tile.bottom-box.top-box.bottom)/2;
  }
  function moveFrame(delta,focus){
   if(busy||choices.closest('[hidden]'))return;
   var index=thumbs.findIndex(function(t){return t.id===s.template;});
   thumbs[(index+delta+thumbs.length)%thumbs.length].button.click();
   revealFrame(focus);
  }
  choices.addEventListener('keydown',function(e){
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   var i=thumbs.findIndex(function(t){return t.button===e.target;});
   if(i<0)return;
   var delta={ArrowRight:en?1:-1,ArrowLeft:en?-1:1,ArrowUp:-3,ArrowDown:3,Home:-i,End:thumbs.length-1-i}[e.key];
   if(delta===undefined)return;
   e.preventDefault();e.stopPropagation();
   var target=thumbs[i+delta];
   if(target&&!busy){target.button.click();revealFrame(true);}
  });
  var swipe=null;
  preview.addEventListener('click',function(){if(!swiped)togglePreview();});
  preview.draggable=false;
  preview.style.touchAction='pan-y pinch-zoom';
  preview.addEventListener('pointerdown',function(e){
   swipe=null;swiped=false;
   if(inspecting||!e.isPrimary||e.button!==0||busy||choices.closest('[hidden]'))return;
   preview.setPointerCapture(e.pointerId);swipe=e;
  });
  preview.addEventListener('pointercancel',function(){swipe=null;});
  preview.addEventListener('pointerup',function(e){
   var start=swipe;swipe=null;
   if(!start||start.pointerId!==e.pointerId)return;
   var x=e.clientX-start.clientX,y=e.clientY-start.clientY;
   swiped=Math.abs(x)>=12||Math.abs(y)>=12;
   if(Math.abs(x)>=32&&Math.abs(x)>Math.abs(y)*1.5)moveFrame((x<0)===en?1:-1,false);
  });
  var formatChoices=node('div',{class:'lf-export-formats',role:'group','aria-label':en?'Image size':'مقاس الصورة'});
  [['story',en?'Story':'ستوري','9:16'],['portrait',en?'Post':'منشور','4:5'],['square',en?'Square':'مربع','1:1']].forEach(function(v){
   var button=node('button',{type:'button','data-export-format':v[0]},[node('span',{text:v[1]}),node('bdi',{text:v[2]})]);
   button.addEventListener('click',function(){if(s.format!==v[0]){s.format=v[0];page=0;changed();}});formatChoices.appendChild(button);
  });
  var pageLabel=node('bdi',{}),prev=node('button',{type:'button','aria-label':en?'Previous page':'الصفحة السابقة'},[icon(en?'ChevronLeft':'ChevronRight')]),next=node('button',{type:'button','aria-label':en?'Next page':'الصفحة التالية'},[icon(en?'ChevronRight':'ChevronLeft')]),pages=node('div',{class:'lf-export-pages'},[prev,pageLabel,next]);prev.addEventListener('click',function(){page--;changed(true);});next.addEventListener('click',function(){page++;changed(true);});
  var controls=node('div',{class:'lf-export-controls'}),title=node('input',{type:'text',dir:'auto',maxlength:'300','aria-label':en?'Image title':'عنوان الصورة'});title.value=model.title;title.addEventListener('input',function(){model.title=title.value;changed();});
  function field(label,input){return node('label',{class:'lf-export-field'},[node('span',{text:label}),input]);}
  function toggle(label,value,update){var box=node('input',{type:'checkbox',role:'switch'});box.checked=value;box.addEventListener('change',function(){update(box.checked);changed();});return node('label',{class:'lf-export-toggle'},[node('span',{text:label}),box]);}
  var colors=theme(),colorFields=[],themeChoices=node('div',{class:'lf-export-themes',role:'group','aria-label':en?'Colors':'الألوان'});
  [['print',en?'Template':'ألوان القالب'],['night',en?'Night':'ليل'],['dawn',en?'Dawn':'فجر'],['app',en?'App':'التطبيق'],['custom',en?'Custom':'مخصص']].forEach(function(v){
   var button=node('button',{type:'button','data-export-theme':v[0]},[node('i',{'aria-hidden':'true'}),node('span',{text:v[1]})]);
   button.addEventListener('click',function(){if(s.theme===v[0])return;if(v[0]==='custom')Object.assign(s,palette(s,colors));s.theme=v[0];changed();});
   themeChoices.appendChild(button);
  });
  // Editing a color switches to custom, starting from the palette on screen.
  var swatches=node('div',{class:'lf-export-colors'});
  [['background',en?'Background':'الخلفية'],['bottom',en?'Gradient':'التدرج'],['accent',en?'Accent':'اللون البارز'],['ink',en?'Text':'النص']].forEach(function(pair){var colorInput=node('input',{type:'color','aria-label':pair[1]});colorFields.push({key:pair[0],input:colorInput});colorInput.addEventListener('input',function(){if(s.theme!=='custom')Object.assign(s,palette(s,colors));s.theme='custom';s[pair[0]]=colorInput.value;changed();});swatches.appendChild(node('label',{},[node('span',{text:pair[1]}),colorInput]));});
  var fontChoices=node('div',{class:'lf-export-fonts',role:'group','aria-label':en?'Fonts':'الخطوط'});
  fonts.forEach(function(f){
   var sample=node('span',{class:'lf-export-font-sample',text:en?'Aa':'أب','aria-hidden':'true'});
   sample.style.fontFamily=exportFont(f.id);
   var button=node('button',{type:'button','data-export-font':f.id},[sample,node('span',{text:en?f.en:f.ar})]);
   button.addEventListener('click',function(){if(s.font!==f.id){savedFont=true;s.font=f.id;changed();}});fontChoices.appendChild(button);
  });
  var photo=node('input',{type:'file',accept:'image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif',hidden:''});
  var photoButton=node('button',{type:'button',class:'lf-export-photo'},[icon('ImagePlus'),node('span',{text:en?'Choose background photo':'اختيار صورة للخلفية'})]);
  var removePhoto=node('button',{type:'button',class:'lf-export-remove','aria-label':en?'Remove photo':'إزالة الصورة',title:en?'Remove photo':'إزالة الصورة',hidden:''},[icon('Trash2')]);
  var photoMessage=node('p',{role:'status',class:'lf-export-photo-note',hidden:''});
  function showPhoto(){photoButton.lastChild.textContent=backdrop?(en?'Change photo':'تغيير الصورة'):(en?'Choose background photo':'اختيار صورة للخلفية');removePhoto.hidden=!backdrop;}
  photoButton.addEventListener('click',function(){photo.click();});
  removePhoto.addEventListener('click',function(){photoJob++;photoBusy=false;backdrop=null;showPhoto();photoMessage.hidden=true;photoButton.focus();changed();});
  photo.addEventListener('change',async function(){
   var picked=photo.files[0];photo.value='';if(!picked)return;
   photoMessage.hidden=true;
   var request=++photoJob,source='',local=new root.Image(),compression=root.LorefyImageUpload;
   function valid(){return current()&&request===photoJob;}
   photoBusy=true;lock();
   try{
    var prepared=await compression.prepare(picked,'backdrop',{isCurrent:valid});
    if(!valid())return;
    source=root.URL.createObjectURL(prepared);
    local.src=source;await local.decode();
    if(!valid())return;
    backdrop=local;showPhoto();changed();
   }catch(error){
    if(valid()){photoMessage.textContent=compression?compression.text(error,en?'en':'ar'):(en?'Could not prepare the image.':'تعذّر تجهيز الصورة.');photoMessage.hidden=false;}
   }finally{if(source)root.URL.revokeObjectURL(source);if(valid()){photoBusy=false;lock();}}
  });
  var gradientToggle=toggle(en?'Gradient background':'خلفية متدرجة',s.gradient,function(v){s.gradient=v;});
  var look=[themeChoices,swatches,gradientToggle,node('div',{class:'lf-export-photo-row'},[photo,photoButton,removePhoto]),photoMessage];
  function clearPrivatePreviews(){
   preview.removeAttribute('src');
   thumbs.forEach(function(t){t.image.removeAttribute('src');t.image.parentNode.classList.remove('has-image');});
  }
  var content=[field(en?'Title':'العنوان',title),node('p',{class:'lf-export-label',text:en?'Font':'الخط'}),fontChoices,toggle(en?'Reader identity':'هوية القارئ',s.showProfile,function(v){s.showProfile=v;if(!v)clearPrivatePreviews();})];
  if(single(model)||model.text){
   if(model.rating!==null)content.push(toggle(en?'Rating':'التقييم',s.showRating,function(v){s.showRating=v;}));
   var caption=node('textarea',{rows:'3',dir:'auto',maxlength:'4000','aria-label':en?'Image text':'نص الصورة'}),captionField=field(en?'Text':'النص',caption);
   caption.value=model.text;captionField.hidden=!s.showText;
   caption.addEventListener('input',function(){model.text=caption.value;changed();});
   content.push(toggle(en?'Show text':'إظهار النص',s.showText,function(v){s.showText=v;if(!v)clearPrivatePreviews();captionField.hidden=!v;}),captionField);
  }
  // Persist design tokens only. A saved look cannot bring back text, photos or identity.
  var styleKey=prefKey+':style:'+model.kind,storedStyle=readPreferences(styleKey);
  var pin=node('button',{type:'button',class:'lf-export-pin'},[icon('BookmarkPlus'),node('span')]);
  var applyStyle=node('button',{type:'button',text:en?'My preset':'قالبي'});
  var forget=node('button',{type:'button','aria-label':en?'Delete preset':'حذف قالبي'},[icon('Trash2')]);
  var presetNote=node('small',{role:'status'});
  var presets=node('div',{class:'lf-export-presets'},[pin,applyStyle,forget,presetNote]);
  function presetState(message){
   pin.lastChild.textContent=storedStyle?(en?'Update preset':'تحديث قالبي'):(en?'Save as preset':'حفظ كقالب');
   applyStyle.hidden=forget.hidden=!storedStyle;
   presetNote.textContent=message||'';
  }
  presetState();
  pin.addEventListener('click',function(){
   if(!current()||busy)return;
   try{
    var style=visualStyle(s);
    root.localStorage.setItem(styleKey,JSON.stringify(style));storedStyle=style;
    presetState(backdrop?(en?'Saved without the photo':'حُفظ التصميم دون الصورة الشخصية'):(en?'Saved on this device':'حُفظ على هذا الجهاز'));
   }catch(_){presetState(en?'Could not save preset':'تعذر حفظ القالب');}
  });
  applyStyle.addEventListener('click',function(){
   if(!current()||busy||!storedStyle)return;
   if(!offered.some(function(t){return t.id===storedStyle.template;})){presetState(en?'Choose two entries first':'اختر عنصرين أولًا');return;}
   s=settings(Object.assign({},s,visualStyle(storedStyle)));
   savedTemplate=savedFont=true;page=0;
   gradientToggle.querySelector('input').checked=s.gradient;
   presetState();changed();revealFrame(false);
  });
  forget.addEventListener('click',function(){
   if(!current()||busy)return;
   try{root.localStorage.removeItem(styleKey);storedStyle=null;presetState();pin.focus();}
   catch(_){presetState(en?'Could not delete preset':'تعذر حذف القالب');}
  });
  var pair=node('div',{class:'lf-export-pair'});pair.hidden=true;
  if(offered.some(function(t){return t.id==='compare';})){
   model.pair=[0,1];
   var selects=model.pair.map(function(index){
    var select=node('select',{'aria-label':index?(en?'Second pick':'الاختيار الثاني'):(en?'First pick':'الاختيار الأول')});
    model.items.forEach(function(item,i){select.appendChild(node('option',{value:String(i),text:(i+1)+' · '+item.name}));});
    select.value=String(index);
    select.addEventListener('change',function(){
     var other=1-index,value=Number(select.value);
     if(value===model.pair[other]){
      model.pair[other]=model.pair[index];selects[other].value=String(model.pair[index]);
     }
     model.pair[index]=value;changed();
    });
    pair.appendChild(select);return select;
   });
  }
  var tablist=node('div',{class:'lf-export-tabs',role:'tablist','aria-label':en?'Image editing':'تعديل الصورة'}),tabs=[];
  function selectTab(index,focus){
   tabs.forEach(function(t,i){t.button.setAttribute('aria-selected',String(i===index));t.button.tabIndex=i===index?0:-1;t.panel.hidden=i!==index;});
   if(focus)tabs[index].button.focus();
   if(index===0&&controls)revealFrame(false);
   if(index===0&&file&&lastRender)drawThumbs(lastRender);
  }
  [[en?'Frame':'الإطار','LayoutTemplate',[pair,presets,choices]],[en?'Colors':'الألوان','Palette',look],[en?'Text':'النص','Type',content]].forEach(function(tab,i){
   var id='lf-export-tab-'+i,panelId=id+'-panel',button=node('button',{type:'button',role:'tab',id:id,'aria-controls':panelId},[icon(tab[1]),node('span',{text:tab[0]})]);
   var panel=node('div',{role:'tabpanel',id:panelId,'aria-labelledby':id,class:'lf-export-panel'},tab[2]);
   button.addEventListener('click',function(){selectTab(i);});tablist.appendChild(button);controls.appendChild(panel);tabs.push({button:button,panel:panel});
  });
  tablist.addEventListener('keydown',function(e){
   var index=tabs.findIndex(function(t){return t.button===e.target;});
   if(index<0)return;
   if(e.key==='Home')index=0;else if(e.key==='End')index=tabs.length-1;
   else if(e.key==='ArrowLeft'||e.key==='ArrowRight')index=(index+tabs.length+((e.key==='ArrowRight')===en?1:-1))%tabs.length;else return;
   e.preventDefault();e.stopPropagation();selectTab(index,true);
  });
  var lastRender=null,thumbJob=-1,seriesLength=1;
  function updatePages(){
   var count=model.kind==='review'?seriesLength:pageCount(model,s);
   page=Math.max(0,Math.min(page,count-1));pages.hidden=count<=1;
   pageLabel.textContent=(page+1)+' / '+count;prev.disabled=page===0;next.disabled=page===count-1;
  }
  selectTab(0);
  var retry=node('button',{type:'button',class:'lf-export-retry',text:en?'Retry':'إعادة المحاولة'});retry.hidden=true;retry.addEventListener('click',function(){cache.clear();changed();});
  var stage=node('div',{class:'lf-export-stage'},[preview,pages]),info=node('div',{class:'lf-export-info'},[dimensions,status,retry]);
  body.appendChild(node('div',{class:'lf-export-workspace'},[stage,formatChoices,info]));body.appendChild(tablist);body.appendChild(controls);
  var post=node('button',{type:'button',class:'lf-export-post','aria-label':en?'Post on Lorefy':'غرّد في لورفاي'},[icon('Feather'),node('span',{text:en?'Post':'غرّد'})]);
  post.addEventListener('click',function(){deliver('post');});
  var save=node('button',{type:'button',class:'lf-export-save'},[icon('Download'),node('span',{text:en?'Save image':'حفظ الصورة'})]),share=node('button',{type:'button',class:'lf-export-share'},[icon('Share2'),node('span',{text:en?'Share':'مشاركة'})]),footer=node('footer',{class:'lf-export-footer'},[save,post,share]);
  dialog.appendChild(header);dialog.appendChild(body);dialog.appendChild(footer);overlay.appendChild(dialog);
  var inert=Array.from(host.children).map(function(n){var value=n.inert;n.inert=true;return {node:n,value:value};});host.appendChild(overlay);
  function current(){try{return !closed&&overlay.isConnected&&scope()===owner&&root.LorefyBackend===backend&&(!backend||backend.client===client);}catch(_){return false;}}
  var initialIdentity=s.showProfile;
  function closeEditor(){
   if(closed)return;
   var refresh=s.showProfile!==initialIdentity&&typeof input.onIdentityChange==='function'&&current();
   closed=true;job++;backdrop=lastRender=null;clearTimeout(timer);if(stopAuth)stopAuth();if(url)root.URL.revokeObjectURL(url);overlay.remove();inert.forEach(function(v){v.node.inert=v.value;});dialog.removeEventListener('keydown',keyboard);cache.clear();if(previous&&previous.isConnected)previous.focus();if(active&&active.close===closeEditor)active=null;
   if(refresh)input.onIdentityChange();
  }
  function keyboard(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(inspecting&&!busy){inspect(false);expand.focus();}else if(!busy)closeEditor();}if(e.key==='Tab'){e.stopPropagation();var list=Array.from(dialog.querySelectorAll('button,input,textarea,select,summary')).filter(function(n){return !n.disabled&&n.tabIndex>=0&&n.getClientRects().length;});var first=list[0],last=list[list.length-1],focused=root.document.activeElement;if(e.shiftKey&&(focused===first||focused===dialog)){e.preventDefault();last.focus();}else if(!e.shiftKey&&focused===last){e.preventDefault();first.focus();}}}
  close.addEventListener('click',function(){if(!busy)closeEditor();});overlay.addEventListener('click',function(e){if(e.target===overlay&&!busy)closeEditor();});dialog.addEventListener('keydown',keyboard);active={close:closeEditor};dialog.focus();revealFrame(false);
  if(backend&&backend.onAuth)stopAuth=backend.onAuth(function(){if(!current())closeEditor();});
  function lock(){post.disabled=save.disabled=share.disabled=busy||photoBusy||!file;close.disabled=busy;expand.disabled=busy||(!inspecting&&!file);prev.disabled=busy||page===0;next.disabled=busy||page>=(model.kind==='review'?seriesLength:pageCount(model,s))-1;[controls,formatChoices].forEach(function(box){box.querySelectorAll('button,input,textarea,select').forEach(function(n){n.disabled=busy;});});}
  async function image(src,item,valid){if(!current()||!valid())return null;if(!src&&input.resolveImage)src=await input.resolveImage(item);if(!current()||!valid()||!src)return null;if(!cache.has(src))cache.set(src,root.LorefyShareStudio.loadImage(src).then(function(value){if(!value)cache.delete(src);return value;}));return cache.get(src);}
  async function drawThumbs(result){
   if(choices.closest('[hidden]')||thumbJob===result.request||result.request!==job)return;
   thumbJob=result.request;
   function valid(){return current()&&result.request===job;}
   for(const t of thumbs){
    if(!valid())return;
    // Many frames: let the phone answer touches between two drawings.
    if(thumbs.length>4)await new Promise(function(next){setTimeout(next,0);});
    if(!valid())return;
    try{
     var ts=settings(Object.assign({},s,{template:t.id})),small=t.id===s.template?result.loaded:await loadPage(model,ts,Math.min(page,pageCount(model,ts)-1),function(src,item){return image(src,item,valid);});
     if(!valid())return;
     small.avatar=result.loaded.avatar;small.backdrop=result.loaded.backdrop;
     var cv=root.document.createElement('canvas');cv.width=216;cv.height=Math.round(small.plan.height*.2);
     var context=cv.getContext('2d');context.scale(.2,.2);draw(context,model,ts,small,palette(ts,result.colors),en?'en':'ar');
     t.image.src=cv.toDataURL();t.image.parentNode&&t.image.parentNode.classList.add('has-image');t.button.removeAttribute('title');
    }catch(_){
     if(!valid())return;
     t.image.removeAttribute('src');t.image.parentNode&&t.image.parentNode.classList.remove('has-image');
     t.button.setAttribute('title',en?'Preview unavailable. Select to retry.':'المعاينة غير متاحة. اختر القالب للمحاولة.');
    }
   }
  }
  async function render(request){
   if(!current()){closeEditor();return;}
   function latest(){return current()&&request===job;}
   function requestImage(src,item){return latest()?image(src,item,latest):Promise.resolve(null);}
   try{
    await loadFonts(root.document,s.font,en);
    if(!latest())return;
    var loaded=await loadPage(model,s,model.kind==='review'?0:page,requestImage);if(!latest())return;
    if(s.showProfile&&model.profile.avatar)loaded.avatar=await requestImage(model.profile.avatar);if(!latest())return;
    loaded.backdrop=backdrop;
    var canvas=root.document.createElement('canvas'),p=loaded.plan,c=palette(s,theme());canvas.width=p.width;canvas.height=p.height;
    draw(canvas.getContext('2d'),model,s,loaded,c,en?'en':'ar');
    if(model.kind==='review'){
     seriesLength=loaded.textClipped?reviewSeries(canvas,model,s,loaded,c,en,page):1;
     updatePages();
    }
    file=pngFile(canvas,'lorefy-'+model.kind+'-'+s.template+'-'+(page+1)+'.png');if(url)root.URL.revokeObjectURL(url);url=root.URL.createObjectURL(file);preview.src=url;
    status.textContent=model.kind==='review'&&seriesLength>1?(en?'Split into '+seriesLength+' images · current page only':'قُسّمت إلى '+seriesLength+' صور · مشاركة الصفحة الحالية'):loaded.textClipped?(en?'Full text does not fit this image':'النص لا يظهر كاملًا في الصورة'):'';retry.hidden=true;lock();
    // The selected image is ready before we paint alternate template previews.
    lastRender={request:request,loaded:loaded,colors:c};
    var result=lastRender;setTimeout(function(){return drawThumbs(result);},0);
   }catch(error){if(current()&&request===job){file=null;if(url){preview.removeAttribute('src');root.URL.revokeObjectURL(url);url='';}status.textContent=en?'Some images could not be prepared. Retry.':'تعذر تجهيز بعض الصور. أعد المحاولة.';retry.hidden=false;}}
   finally{if(current()&&request===job)lock();}
  }
  function changed(){
   var fromPage=arguments[0]===true;
   if(busy)return;if(!current()){closeEditor();return;}s=settings(s);file=null;job++;clearTimeout(timer);status.textContent=en?'Preparing…':'جارٍ التجهيز…';retry.hidden=true;
   pair.hidden=s.template!=='compare';if(!pair.hidden)controls.scrollTop=0;
   thumbs.forEach(function(t){t.button.setAttribute('aria-pressed',String(t.id===s.template));});if(model.kind==='review'&&!fromPage){page=0;seriesLength=1;}updatePages();
   preview.alt=(en?'Export preview · ':'معاينة الصورة · ')+offered.find(function(t){return t.id===s.template;})[en?'en':'ar'];
   dimensions.textContent=sizes[s.format].join(' × ')+' · PNG';
   formatChoices.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.exportFormat===s.format));});
   fontChoices.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.exportFont===s.font));});
   colors=theme();var paletteNow=palette(s,colors);colorFields.forEach(function(f){f.input.value=paletteNow[f.key];});gradientToggle.hidden=s.theme!=='app'&&s.theme!=='custom';swatches.hidden=s.theme!=='custom';
   themeChoices.querySelectorAll('button').forEach(function(b){var id=b.dataset.exportTheme,v=palette(settings(Object.assign({},s,{theme:id})),colors);b.setAttribute('aria-pressed',String(id===s.theme));b.firstChild.style.background='linear-gradient(135deg,'+v.background+' 0 50%,'+v.accent+' 50% 100%)';});
   var stored=Object.assign({},s);
   // Each kind of picture remembers its own frame.
   stored.frames=Object.assign({},saved&&saved.frames);
   if(savedTemplate)stored.frames[model.kind]=s.template;else delete stored.template;
   if(!savedFont)delete stored.font;
   try{root.localStorage.setItem(prefKey,JSON.stringify(stored));}catch(_){}
   lock();
   var request=job;timer=setTimeout(function(){render(request);},100);
  }
  async function deliver(mode){
   if(!current()){closeEditor();return;}
   if(!file||busy)return;
   var exported=file,focusBefore=root.document.activeElement;
   busy=true;lock();
   try{
    if(mode==='post'){
     status.textContent=en?'Preparing post…':'جارٍ تجهيز التغريدة…';
     await root.LorefyCommunity.composeImage(exported,model.title||heading,current,!!input.spoiler,post);
     if(current())status.textContent='';
     return;
    }
    if(mode==='save')await root.LorefyShareStudio.saveFile(exported);
    else await root.LorefyShareStudio.nativeFileShare(exported,model.title,'#Lorefy');
    if(current())status.textContent=en?'Image ready.':'الصورة جاهزة.';
   }catch(e){
    if(current())status.textContent=e&&e.name==='AbortError'?(en?'Sharing cancelled.':'أُلغيت المشاركة.'):(en?'Could not share. Retry.':'تعذرت المشاركة. أعد المحاولة.');
   }finally{
    busy=false;
    if(current()){
     lock();
     // Disabling the pressed action can leave keyboard focus on the document.
     var focused=root.document.activeElement;
     if((focused===root.document.body||focused===root.document.documentElement)&&
        focusBefore&&focusBefore.isConnected&&!focusBefore.disabled&&dialog.contains(focusBefore))focusBefore.focus();
    }else closeEditor();
   }
  }
  save.addEventListener('click',function(){deliver('save');});share.addEventListener('click',function(){deliver('share');});changed();return active;
 }
 return {templates:templates,fonts:fonts,normalize:normalize,settings:settings,visualStyle:visualStyle,reviewRemainder:reviewRemainder,palette:palette,plan:plan,pageCount:pageCount,loadPage:loadPage,draw:draw,buildFile:buildFile,thumb:thumb,choicesFor:choicesFor,pngFile:pngFile,kindLabel:kindLabel,open:open,currentProfile:currentProfile};
});
