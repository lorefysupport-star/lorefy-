(function(root,factory){var api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.LorefyShareComposer=api;})(typeof window!=='undefined'?window:globalThis,function(root){
 'use strict';
 var templates=[
  {id:'spotlight',ar:'اختياراتي',en:'Personal picks',workAr:'بوستر',workEn:'Poster',icon:'Image'},
  {id:'gallery',ar:'معرض',en:'Gallery',icon:'Columns2'},
  {id:'journal',ar:'سجل',en:'Journal',icon:'BookOpen'},
  {id:'cinema',ar:'سينما',en:'Cinema',icon:'Film'},
  {id:'ticket',ar:'تذكرة',en:'Ticket',icon:'Ticket'},
  {id:'polaroid',ar:'بولارويد',en:'Polaroid',icon:'Camera'}
 ];
 var printTemplates={cinema:[2,2,3],ticket:[3,4,5],polaroid:[4,4,6]};
 var fonts=[
  {id:'app',ar:'خط التطبيق',en:'App font',family:'Lorefy Cairo'},
  {id:'serif',ar:'نسخ',en:'Naskh',family:'Lorefy Naskh'},
  {id:'tajawal',ar:'تجوّل',en:'Tajawal',family:'Lorefy Tajawal'},
  {id:'rubik',ar:'روبيك',en:'Rubik',family:'Lorefy Rubik'},
  {id:'kufi',ar:'كوفي',en:'Kufi',family:'Lorefy Kufi'}
 ];
 function exportFont(id){var f=fonts.find(function(v){return v.id===id;})||fonts[0];return '"'+f.family+'", '+(id==='serif'?'Georgia, serif':'Arial, sans-serif');}
 var sizes={story:[1080,1920],portrait:[1080,1350],square:[1080,1080]},active=null;
 function clean(value,max){return String(value==null?'':value).trim().slice(0,max||500);}
 function media(value){value=String(value||'').trim();return /^data:image\//i.test(value)?value.length<=16*1024*1024?value:'':clean(value,5000);}
 function color(value,fallback){return /^#[0-9a-f]{6}$/i.test(value||'')?value.toLowerCase():fallback;}
 function normalize(input){
  input=input||{};var profile=input.profile||{};
  return {kind:['work','review','ranking','top','list'].includes(input.kind)?input.kind:'list',title:clean(input.title,300),subtitle:clean(input.subtitle,500),text:clean(input.text,4000).replace(/^—$/,''),
   rating:typeof input.rating==='number'&&Number.isFinite(input.rating)&&input.rating>=0&&input.rating<=5?input.rating:null,
   profile:{name:clean(profile.name,120),handle:clean(profile.handle||profile.username,80).replace(/^@/,''),avatar:media(profile.avatar)},
   items:(Array.isArray(input.items)?input.items:[]).filter(Boolean).map(function(item,index){return {id:clean(item.id||index),name:clean(item.name||item.title,300),image:media(item.image||item.img||item.src),rank:Number.isSafeInteger(item.rank)&&item.rank>0?item.rank:index+1};})};
 }
 function settings(value){value=value||{};return {template:templates.some(function(t){return t.id===value.template;})?value.template:'spotlight',format:Object.prototype.hasOwnProperty.call(sizes,value.format)?value.format:'portrait',followTheme:value.followTheme!==false,gradient:value.gradient!==false,
  background:color(value.background,'#f9f5f7'),bottom:color(value.bottom,'#eee0e8'),accent:color(value.accent,'#a42e61'),ink:color(value.ink,'#261d25'),showProfile:value.showProfile!==false,showRating:value.showRating!==false,showText:value.showText!==false,font:fonts.some(function(f){return f.id===value.font;})?value.font:'app',designVersion:'personal-picks-v1'};}
 function preferences(value){var s=settings(value);if(!value||value.designVersion!=='personal-picks-v1')s.template='spotlight';return s;}
 function contrast(hex){var c=[1,3,5].map(function(i){var n=parseInt(hex.slice(i,i+2),16)/255;return n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4);});return c[0]*.2126+c[1]*.7152+c[2]*.0722>=.18?'#000000':'#ffffff';}
 function palette(s,theme){theme=theme||{};return {background:s.followTheme?color(theme.background,'#f9f5f7'):s.background,bottom:s.followTheme?color(theme.bottom,theme.background||'#eee0e8'):s.bottom,accent:s.followTheme?color(theme.accent,'#a42e61'):s.accent,ink:s.followTheme?color(theme.ink,'#261d25'):s.ink};}
 function capacity(model,s){
  if(model.kind==='work'||model.kind==='review')return 1;
  if(printTemplates[s.template])return printTemplates[s.template][s.format==='square'?0:s.format==='portrait'?1:2];
  return s.template==='journal'?(s.format==='square'?4:6):s.template==='gallery'?(s.format==='square'?6:10):10;
 }
 function pageCount(model,s){return Math.max(1,Math.ceil(model.items.length/capacity(model,s)));}
 function picksPlan(model,s,page,items,count){
  var W=sizes[s.format][0],H=sizes[s.format][1],compact=s.format==='square',heroH=compact?230:s.format==='story'?400:310;
  var hero={x:70,y:model.subtitle?166:130,w:940,h:heroH},rows=[],footerY=H-100;
  if(items[0]){
   var imageH=Math.min(320,heroH-28),imageW=Math.min(240,imageH*(model.kind==='list'?.67:.8));
   rows.push({item:items[0],role:'hero',image:{x:180,y:hero.y+(heroH-imageH)/2,w:imageW,h:imageH},caption:{x:470,y:hero.y+heroH*.42,w:490,h:heroH*.32}});
  }
  var rest=items.slice(1),columns=Math.min(3,Math.max(1,rest.length)),nrows=Math.max(1,Math.ceil(rest.length/columns)),gap=compact?18:26,top=hero.y+hero.h+(compact?28:32),cw=(940-(columns-1)*32)/columns,ch=(footerY-28-top-(nrows-1)*gap)/nrows;
  rest.forEach(function(item,i){
   var ratio=model.kind==='list'?1.42:1,h=Math.min(260,cw-40,ch-24),w=h/ratio,x=70+(i%columns)*(cw+32)+(cw-w)/2,y=top+Math.floor(i/columns)*(ch+gap);
   rows.push({item:item,role:'pick',image:{x:x,y:y,w:w,h:h},caption:{x:70+(i%columns)*(cw+32),y:y+h+8,w:cw,h:36}});
  });
  return {style:'personal-picks',width:W,height:H,items:rows,hero:hero,footerY:footerY,page:page,pages:count,single:false};
 }
 function plan(model,s,page){
  var size=sizes[s.format],W=size[0],H=size[1],count=pageCount(model,s);page=Math.max(0,Math.min(count-1,Number(page)||0));
  var take=capacity(model,s),items=model.items.slice(page*take,(page+1)*take),top=330,bottom=H-190,space=bottom-top,rows=[];
  var single=model.kind==='work'||model.kind==='review';
  function add(item,image,caption){rows.push({item:item,image:image,caption:caption});}
  if(printTemplates[s.template])return printPlan(s,page,items,count,single);
  if(single){
   var footerY=H-118,showCopy=s.showText&&model.text,hasCopy=showCopy&&showCopy.length>55;
   var hasScore=s.showRating&&model.rating!==null;
   var image,caption,heading;
   if(s.template==='spotlight'){
   var h=Math.min(1130,footerY-130-160-(hasScore?84:0)-(model.subtitle?44:0)-(showCopy?(hasCopy?145:58):0));
    var w=h*2/3;
    image={x:(W-w)/2,y:114,w:w,h:h};heading={x:64,y:114+h+30,w:952,h:138};
    caption={x:96,y:heading.y+108,w:888,h:footerY-heading.y-122};
   }else if(s.template==='gallery'){
    var h=Math.min(1110,(footerY-138)*.92),w=Math.min(504,h*2/3);
    image={x:64,y:(footerY-h+116)/2,w:w,h:h};
    var x=image.x+w+48,y=Math.max(156,footerY*(hasCopy?.26:.35));
    heading={x:x,y:y,w:W-64-x,h:175};
    caption={x:x,y:y+175,w:heading.w,h:footerY-y-208};
   }else{
    var h=Math.min(960,footerY-318-(hasCopy?76:0)),w=Math.min(484,h*2/3);
    image={x:W-64-w,y:254,w:w,h:h};heading={x:64,y:118,w:952,h:122};
    var y=image.y;
    caption={x:64,y:y,w:image.x-112,h:footerY-y-26};
   }
   if(items[0])add(items[0],image,caption);
   return {width:W,height:H,items:rows,footerY:footerY,page:page,pages:count,single:true,heading:heading,caption:caption};
  }else if(s.template==='journal'){
   var rowH=space/Math.max(items.length,1);
   items.forEach(function(item,i){var h=Math.min(156,rowH-24),w=h*.72;add(item,{x:142,y:top+i*rowH,w:w,h:h},{x:142+w+30,y:top+i*rowH+12,w:W-214-w-30,h:h-12});});
  }else if(s.template==='gallery'){
   var cols=items.length>6?5:Math.min(3,Math.max(1,items.length)),nrows=Math.ceil(items.length/cols),cw=(936-(cols-1)*26)/cols,ch=(space-(nrows-1)*28)/Math.max(nrows,1);
   items.forEach(function(item,i){var h=Math.min(ch-68,cw*(model.kind==='ranking'||model.kind==='top'?1.05:1.4)),w=Math.min(cw,h/(model.kind==='ranking'||model.kind==='top'?1.05:1.4)),x=72+i%cols*(cw+26)+(cw-w)/2,y=top+Math.floor(i/cols)*(ch+28);add(item,{x:x,y:y,w:w,h:h},{x:72+i%cols*(cw+26),y:y+h+14,w:cw,h:52});});
  }else return picksPlan(model,s,page,items,count);
  return {width:W,height:H,items:rows,footerY:H-150,page:page,pages:count,single:single};
 }
 function printPlan(s,page,items,count,single){
  var W=1080,H=sizes[s.format][1],end=H-118,style=s.template,rows=[];
  var p={style:style,width:W,height:H,footerY:end,page:page,pages:count,single:single,items:rows};
  if(single){
   var image,frame,tilt=0;
   if(style==='cinema'){
    var height=Math.round(end*.54);
    image={x:0,y:0,w:W,h:height};
    p.heading={x:64,y:height+113,w:952,h:126};p.score={x:664,y:height+28,w:352,h:62};
    p.caption={x:64,y:p.heading.y+124,w:952,h:end-p.heading.y-148};
   }else if(style==='ticket'){
    p.stub={x:56,y:end-150,w:968,h:150};
    frame={x:56,y:138,w:968,h:end-138};
    var h=Math.min(p.stub.y-208,830),w=Math.min(414,h*2/3);
    image={x:88,y:176,w:w,h:h};
    var x=image.x+image.w+40;
    p.heading={x:x,y:198,w:992-x,h:180};
    p.caption={x:x,y:378,w:992-x,h:p.stub.y-404};
    p.score={x:608,y:p.stub.y+38,w:364,h:98};p.frame=frame;
   }else{
    var d=Math.min(750,Math.round((end-300)*.67)),x=(W-d)/2,fy=122+Math.max(0,Math.round((end-1250)*.27));
    frame={x:x-32,y:fy,w:d+64,h:d+113};
    image={x:x,y:fy+32,w:d,h:d};tilt=-.067;
    p.heading={x:74,y:frame.y+frame.h+42,w:932,h:120};
    p.caption={x:74,y:p.heading.y+117,w:932,h:end-p.heading.y-133};
    p.score={x:image.x+image.w-232,y:image.y+image.h+21,w:232,h:55};
   }
   if(items[0])rows.push({item:items[0],image:image,caption:p.caption,frame:frame,tilt:tilt});
   return p;
  }
  var top=238,gap=22,n=items.length,columns=style==='polaroid'&&n>1?2:1,lines=Math.max(1,Math.ceil(n/columns)),cell=(end-top-24-(lines-1)*gap)/lines;
  items.forEach(function(item,i){
   var y=top+Math.floor(i/columns)*(cell+gap),image,caption,frame,tilt=0;
   if(style==='cinema'){
    image={x:64,y:y,w:952,h:cell-58};caption={x:148,y:y+cell-49,w:856,h:42};
   }else if(style==='ticket'){
    var h=Math.min(246,cell-26),w=Math.round(h*.68);
    frame={x:64,y:y,w:952,h:cell};
    image={x:82,y:y+(cell-h)/2,w:w,h:h};
    caption={x:image.x+w+34,y:y+(cell-64)/2,w:812-image.x-w-34,h:64};
   }else{
    var d=Math.min(354,cell-93),cx=columns===1?540:i%2===0?295:785,fy=y+(cell-d-66)/2;
    frame={x:cx-d/2-15,y:fy,w:d+30,h:d+66};
    image={x:cx-d/2,y:fy+15,w:d,h:d};
    caption={x:frame.x+14,y:fy+d+27,w:frame.w-28,h:34};tilt=i%2===0?-.04:.04;
   }
   rows.push({item:item,image:image,caption:caption,frame:frame,tilt:tilt});
  });
  return p;
 }
 async function loadPage(model,s,page,loader){
  var layout=plan(model,s,page),images=await Promise.all(layout.items.map(function(row){return loader(row.item.image,row.item);}));
  if(images.some(function(image){return !image;})){var error=new Error('Some selected images could not be loaded.');error.code='LOREFY_SHARE_MEDIA_UNAVAILABLE';throw error;}
  return {plan:layout,images:images};
 }
 function rect(ctx,r,radius){
  ctx.beginPath();
  if(ctx.roundRect)return ctx.roundRect(r.x,r.y,r.w,r.h,radius||0);
  var x=r.x,y=r.y,w=r.w,h=r.h,n=Math.min(radius||0,w/2,h/2);
  if(!n)return ctx.rect(x,y,w,h);
  ctx.moveTo(x+n,y);ctx.arcTo(x+w,y,x+w,y+h,n);ctx.arcTo(x+w,y+h,x,y+h,n);
  ctx.arcTo(x,y+h,x,y,n);ctx.arcTo(x,y,x+w,y,n);ctx.closePath();
 }
 function alpha(hex,n){return hex+Math.round(n*255).toString(16).padStart(2,'0');}
 function wrap(ctx,raw,w){
  var lines=[],line='';
  for(const word of raw.split(/\s+/)){
   if(ctx.measureText(line+(line?' ':'')+word).width<=w){line+=(line?' ':'')+word;continue;}
   if(line){lines.push(line);line='';}
   for(const ch of Array.from(word)){if(ctx.measureText(line+ch).width>w){lines.push(line);line=ch;}else line+=ch;}
  }
  if(line)lines.push(line);
  return lines;
 }
 // Titles shrink to fit their box (down to min) before the last line is cut.
 function fit(ctx,value,r,size,min,ink,align,font,weight){
  var raw=clean(value,4000);if(!raw||r.h<=0||r.w<=0)return;
  for(;size>min;size-=2){ctx.font=(weight||500)+' '+size+'px '+font;if(wrap(ctx,raw,r.w).length*size*1.31<=r.h)break;}
  text(ctx,raw,r,size,ink,align,font,weight);
 }
 function text(ctx,value,r,size,ink,align,font,weight){
  var raw=clean(value,4000);if(!raw||r.h<=0||r.w<=0)return;
  ctx.fillStyle=ink;ctx.font=(weight||500)+' '+size+'px '+font;ctx.direction=/[\u0600-\u06ff]/.test(raw)?'rtl':'ltr';ctx.textAlign=align||'left';ctx.textBaseline='top';
  var lh=size*1.31,max=Math.max(1,Math.floor(r.h/lh)),lines=wrap(ctx,raw,r.w);
  if(lines.length>max){lines=lines.slice(0,max);var last=lines[max-1];while(last&&ctx.measureText(last+'…').width>r.w)last=last.slice(0,-1);lines[max-1]=last+'…';}
  lines.forEach(function(line,i){ctx.fillText(line,align==='center'?r.x+r.w/2:align==='right'?r.x+r.w:r.x,r.y+i*lh);});
 }
 function paintImage(ctx,image,r,radius){ctx.save();rect(ctx,r,radius===undefined?12:radius);ctx.clip();var scale=Math.max(r.w/image.naturalWidth,r.h/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale;ctx.drawImage(image,r.x+(r.w-w)/2,r.y+(r.h-h)/2,w,h);ctx.restore();}
 function panel(ctx,r,fill,edge,radius){rect(ctx,r,radius);ctx.fillStyle=fill;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.stroke();}}
 function cover(ctx,img,r,ink){
  ctx.save();ctx.shadowColor=alpha(ink,.26);ctx.shadowBlur=36;ctx.shadowOffsetY=12;
  panel(ctx,r,alpha(ink,.14),null,16);ctx.restore();
  paintImage(ctx,img,r,16);rect(ctx,r,16);ctx.strokeStyle='#ffffff32';ctx.lineWidth=2;ctx.stroke();
 }
 function filmFrame(ctx,img,r){
  paintImage(ctx,img,r,0);
  var rail=Math.round(r.w*.057);
  ctx.fillStyle='#0c0e12df';ctx.fillRect(r.x,r.y,rail,r.h);ctx.fillRect(r.x+r.w-rail,r.y,rail,r.h);
  var hole=rail*.40,count=Math.max(1,Math.floor(r.h/63));
  for(var i=0;i<count;i++){
   var y=r.y+(i+.5)*r.h/count-12;
   [r.x+(rail-hole)/2,r.x+r.w-(rail+hole)/2].forEach(function(x){panel(ctx,{x:x,y:y,w:hole,h:24},'#f7f7f1c4',null,4);});
  }
 }
 function perforation(ctx,x,y,w,h,c){
  ctx.save();
  ctx.strokeStyle=alpha(c.ink,.44);ctx.lineWidth=2;ctx.setLineDash([7,9]);
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y+h);ctx.stroke();ctx.restore();
  [[x,y],[x+w,y+h]].forEach(function(point){
   ctx.beginPath();ctx.arc(point[0],point[1],13,0,Math.PI*2);ctx.fillStyle=c.background;ctx.fill();
  });
 }
 function instantPrint(ctx,row,art,c,caption){
  var f=row.frame,x=f.x+f.w/2,y=f.y+f.h/2;
  var paper='#'+[1,3,5].map(function(i){return Math.round(209+parseInt(c.accent.slice(i,i+2),16)*.18).toString(16).padStart(2,'0');}).join('');
  ctx.save();ctx.translate(x,y);ctx.rotate(row.tilt);ctx.translate(-x,-y);
  ctx.save();ctx.shadowColor='#0000004a';ctx.shadowBlur=26;ctx.shadowOffsetY=12;
  panel(ctx,f,paper,alpha('#000000',.13),5);ctx.restore();
  paintImage(ctx,art,row.image,0);caption('#151515');ctx.restore();
 }
 function drawPrint(ctx,model,s,loaded,c,en,font){
  var p=loaded.plan,style=p.style,align=en?'left':'right',ink=c.ink,a=c.accent;
  var label=model.kind==='review'?(en?'REVIEW':'مراجعة'):model.kind==='work'?(en?'READING LOG':'سجل القراءة'):model.kind==='list'?(en?'READING LIST':'قائمة أعمال'):(en?'CHARACTERS':'شخصيات');
  var lead=p.items[0],art=loaded.images[0],score=s.showRating&&model.rating!==null?String(model.rating)+' / 5':'';
  var title=model.title||(en?'My reading':'قراءتي');
  if(p.single&&style==='cinema'){
   var y=p.score.y;
   if(lead)filmFrame(ctx,art,lead.image);
   ctx.fillStyle=a;ctx.fillRect(64,y+3,10,52);
   text(ctx,label,{x:93,y:y+11,w:467,h:48},33,ink,'left',font,700);
   if(score)text(ctx,score,p.score,46,ink,'right','Arial',700);
   fit(ctx,title,p.heading,65,36,ink,align,font,700);
  }else if(p.single&&style==='ticket'){
   var stub=p.stub,f=p.frame;
   panel(ctx,f,s.gradient?c.bottom:c.background,alpha(ink,.22),26);
   panel(ctx,stub,a,null,22);
   ctx.fillStyle=a;ctx.fillRect(stub.x,stub.y,stub.w,22);
   perforation(ctx,stub.x,stub.y,stub.w,0,c);
   var on=contrast(a);
   text(ctx,score?(en?'READER RATING':'تقييم القارئ'):model.subtitle,{x:102,y:stub.y+51,w:score?437:870,h:54},33,on,score?'left':align,font,700);
   if(score)text(ctx,score,p.score,66,on,'right','Arial',700);
   if(lead)paintImage(ctx,art,lead.image,10);
   text(ctx,'Lorefy',{x:56,y:50,w:360,h:58},38,ink,'left','Arial',700);
   text(ctx,label,{x:568,y:56,w:456,h:42},27,ink,'right',font,700);
   fit(ctx,title,p.heading,60,34,ink,align,font,700);
  }else if(p.single){
   if(lead)instantPrint(ctx,lead,art,c,function(onPaper){
    var r=lead.image;
    text(ctx,'Lorefy',{x:r.x,y:p.score.y+4,w:r.w-240,h:50},31,onPaper,'left','Arial',700);
    if(score)text(ctx,score,p.score,38,onPaper,'right','Arial',700);
   });
   else if(score)text(ctx,score,p.score,38,ink,'right','Arial',700);
   text(ctx,label,{x:74,y:56,w:932,h:44},27,ink,'center',font,700);
   fit(ctx,title,p.heading,61,36,ink,'center',font,700);
  }else{
   text(ctx,'Lorefy',{x:64,y:44,w:380,h:58},36,ink,'left','Arial',700);
   text(ctx,label,{x:590,y:50,w:426,h:40},26,ink,'right',font,700);
   fit(ctx,title,{x:64,y:106,w:952,h:90},52,32,ink,align,font,700);
   text(ctx,model.subtitle,{x:64,y:196,w:952,h:36},24,ink,align,font,600);
   p.items.forEach(function(row,i){
    var rank=String(row.item.rank).padStart(2,'0'),r=row.caption;
    if(style==='cinema'){
     filmFrame(ctx,loaded.images[i],row.image);
     text(ctx,rank,{x:64,y:r.y,w:65,h:r.h},27,ink,'left','Arial',700);
     text(ctx,row.item.name,r,28,ink,align,font,700);
    }else if(style==='ticket'){
     var f=row.frame,edge=850;
     panel(ctx,f,s.gradient?c.bottom:c.background,alpha(ink,.24),17);
     perforation(ctx,edge,f.y,0,f.h,c);
     paintImage(ctx,loaded.images[i],row.image,8);
     text(ctx,row.item.name,r,36,ink,align,font,700);
     text(ctx,rank,{x:edge+14,y:f.y+(f.h-69)/2,w:136,h:69},50,ink,'center','Arial',700);
    }else instantPrint(ctx,row,loaded.images[i],c,function(onPaper){
     text(ctx,rank,{x:r.x,y:r.y,w:38,h:r.h},20,onPaper,'left','Arial',700);
     text(ctx,row.item.name,{x:r.x+47,y:r.y,w:r.w-47,h:r.h},23,onPaper,align,font,700);
    });
   });
  }
  if(p.single){
   var r=p.caption,y=r.y,flow=style==='polaroid'?'center':align;
   if(model.subtitle&&(style!=='ticket'||score)){text(ctx,model.subtitle,{x:r.x,y:y,w:r.w,h:39},27,ink,flow,font,700);y+=43;}
   if(s.showText)text(ctx,model.text,{x:r.x,y:y,w:r.w,h:r.y+r.h-y},style==='ticket'?33:38,ink,flow,font);
  }
  drawFooter(ctx,model,s,loaded,c,font,p.single&&style==='cinema');
 }
 function drawFeature(ctx,model,s,loaded,c,en,font){
  var p=loaded.plan,W=p.width,h=p.heading,r=p.caption,spot=s.template==='spotlight',journal=s.template==='journal';
  var align=spot?'center':en?'left':'right',ink=c.ink,a=c.accent,art=loaded.images[0],image=p.items[0]&&p.items[0].image;
  var title=model.title||(en?'My reading':'قراءتي'),hasScore=s.showRating&&model.rating!==null;
  if(art&&image){
   if(spot&&!loaded.backdrop){
    ctx.save();ctx.globalAlpha=.26;paintImage(ctx,art,{x:0,y:0,w:W,h:p.height},0);ctx.restore();
    var fade=ctx.createLinearGradient(0,0,0,p.height);
    fade.addColorStop(0,alpha(c.background,.56));fade.addColorStop(.50,alpha(c.background,.78));fade.addColorStop(1,s.gradient?c.bottom:c.background);
    ctx.fillStyle=fade;ctx.fillRect(0,0,W,p.height);
   }
   if(!spot){
    var artHeight=Math.min(p.footerY-image.y-16,image.h+32);
    panel(ctx,{x:image.x-16,y:image.y-16,w:image.w+32,h:artHeight+16},alpha(a,.12),alpha(ink,.10),30);
   }
   cover(ctx,art,image,ink);
  }
  var label=model.kind==='review'?(en?'REVIEW':'مراجعة'):(en?'READING LOG':'سجل القراءة');
  text(ctx,'Lorefy',{x:64,y:45,w:360,h:55},34,ink,'left','Arial',700);
  text(ctx,label,{x:574,y:49,w:442,h:42},25,ink,'right',font,700);
  if(journal){ctx.fillStyle=alpha(ink,.20);ctx.fillRect(64,101,952,2);}
  var titleBox={x:h.x,y:h.y,w:h.w,h:spot?103:h.h};
  fit(ctx,title,titleBox,spot?53:54,34,ink,align,font,700);
  var y=r.y;
  if(hasScore){
   var score=String(model.rating)+' / 5',face=journal?88:spot?48:72,bar=face+20;
   if(spot){var badge={x:416,y:y-3,w:248,h:bar};panel(ctx,badge,a,null,bar/2);text(ctx,score,{x:badge.x,y:y+3,w:badge.w,h:bar},face,contrast(a),'center','Arial',700);}
   else text(ctx,score,{x:r.x,y:y,w:r.w,h:bar},face,ink,align,'Arial',700);
   y+=bar+14;
  }
  if(model.subtitle&&y+44<p.footerY-18){text(ctx,model.subtitle,{x:r.x,y:y,w:r.w,h:38},25,ink,align,font,600);y+=44;}
  if(s.showText&&model.text){
   if(journal){ctx.fillStyle=a;ctx.fillRect(en?r.x:r.x+r.w-54,y,54,4);y+=20;}
   text(ctx,model.text,{x:r.x,y:y,w:r.w,h:Math.min(r.y+r.h,p.footerY-16)-y},spot?32:35,ink,align,font);
  }
  drawFooter(ctx,model,s,loaded,c,font);
 }
 function drawFooter(ctx,model,s,loaded,colors,font,brand){
  var p=loaded.plan,ink=colors.ink;
  ctx.fillStyle=alpha(ink,.17);ctx.fillRect(64,p.footerY,952,2);
  if(s.showProfile){
   if(loaded.avatar){ctx.save();ctx.beginPath();ctx.arc(96,p.footerY+54,31,0,Math.PI*2);ctx.clip();paintImage(ctx,loaded.avatar,{x:65,y:p.footerY+23,w:62,h:62});ctx.restore();}
   var start=loaded.avatar?148:64;
   text(ctx,model.profile.name,{x:start,y:p.footerY+(model.profile.handle?22:34),w:620,h:40},27,ink,'left',font,700);
   text(ctx,model.profile.handle?'@'+model.profile.handle:'',{x:start,y:p.footerY+61,w:620,h:34},22,ink,'left','Arial');
  }
  text(ctx,p.pages>1?(p.page+1)+' / '+p.pages:brand?'LOREFY':'',{x:786,y:p.footerY+36,w:230,h:48},26,ink,'right','Arial',700);
 }
 function drawPicks(ctx,model,s,loaded,colors,en,font){
  var p=loaded.plan,ink=colors.ink,a=colors.accent,b=colors.background;
  text(ctx,'Lorefy',{x:70,y:52,w:170,h:52},34,ink,'left','Arial',700);
  text(ctx,model.title||(en?'My picks':'اختياراتي'),{x:280,y:50,w:730,h:60},38,ink,'right',font,700);
  if(model.subtitle)text(ctx,model.subtitle,{x:280,y:110,w:730,h:38},22,alpha(ink,.7),'right',font);
  if(p.items.length){ctx.fillStyle=alpha(a,.045);rect(ctx,p.hero,14);ctx.fill();}
  p.items.forEach(function(row,i){
   paintImage(ctx,loaded.images[i],row.image);
   var number=String(row.item.rank).padStart(2,'0');
   if(row.role==='hero'){
    text(ctx,number,{x:470,y:p.hero.y+p.hero.h*.23,w:490,h:65},p.hero.h<250?38:52,a,'left','Arial',700);
    text(ctx,row.item.name,row.caption,row.item.name.length>28?30:p.hero.h<250?34:44,ink,'left',font,700);
    text(ctx,row.item.rank===1?(en?'My first pick':'اختياري الأول'):(en?'Selected pick':'من اختياراتي'),{x:470,y:p.hero.y+p.hero.h*.76,w:490,h:48},p.hero.h<250?24:30,alpha(ink,.68),'left',font);
   }else{
    var label={x:row.image.x-14,y:row.image.y-2,w:60,h:40};ctx.fillStyle=b;rect(ctx,label,8);ctx.fill();
    text(ctx,number,{x:label.x,y:label.y+3,w:label.w,h:36},26,a,'center','Arial',700);
    text(ctx,row.item.name,row.caption,24,ink,'center',font,600);
   }
  });
  if(!p.items.length)text(ctx,en?'No selections yet':'لا توجد اختيارات بعد',{x:70,y:230,w:940,h:70},32,alpha(ink,.7),'center',font);
  ctx.fillStyle=alpha(ink,.14);ctx.fillRect(70,p.footerY,940,1);
  if(s.showProfile){
   text(ctx,model.profile.name||'Lorefy',{x:70,y:p.footerY+12,w:620,h:40},26,ink,'left',font,600);
   text(ctx,model.profile.handle?'@'+model.profile.handle:'',{x:70,y:p.footerY+50,w:620,h:35},21,alpha(ink,.68),'left','Arial');
  }
  var count=model.items.length+' '+(en?(model.kind==='list'?'works':'characters'):(model.kind==='list'?'أعمال':'شخصيات'));
  text(ctx,p.pages>1?(p.page+1)+' / '+p.pages+' · '+count:count,{x:700,y:p.footerY+29,w:310,h:44},21,alpha(ink,.7),'right',font);
 }
 function draw(ctx,model,s,loaded,colors,language){
  var p=loaded.plan,W=p.width,H=p.height,en=language==='en',font=exportFont(s.font),a=colors.accent,b=colors.background,ink=colors.ink;
  ctx.letterSpacing='0px';ctx.fillStyle=b;if(s.gradient){var wash=ctx.createLinearGradient(0,0,W,H);wash.addColorStop(0,b);wash.addColorStop(1,colors.bottom);ctx.fillStyle=wash;}ctx.fillRect(0,0,W,H);
  if(loaded.backdrop){
   paintImage(ctx,loaded.backdrop,{x:0,y:0,w:W,h:H},0);
   var shade=ctx.createLinearGradient(0,0,0,H);shade.addColorStop(0,alpha(b,.86));shade.addColorStop(.45,alpha(b,.80));shade.addColorStop(1,alpha(b,.91));ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
  }
  if(printTemplates[p.style])return drawPrint(ctx,model,s,loaded,colors,en,font);
  if(p.single)return drawFeature(ctx,model,s,loaded,colors,en,font);
  if(p.style==='personal-picks')return drawPicks(ctx,model,s,loaded,colors,en,font);
  if(s.template==='gallery'){ctx.strokeStyle=alpha(ink,.18);ctx.lineWidth=2;ctx.strokeRect(40,40,W-80,H-80);}
  if(s.template==='journal'){ctx.fillStyle=a;ctx.fillRect(72,64,8,72);}
  text(ctx,'Lorefy',{x:s.template==='journal'?102:72,y:68,w:380,h:58},34,ink,'left','Arial',700);
  text(ctx,model.title||({work:en?'My reading':'قراءتي',review:en?'My review':'مراجعتي',ranking:en?'Character ranking':'ترتيب الشخصيات',top:en?'My top picks':'اختياراتي',list:en?'My list':'قائمتي'})[model.kind],{x:72,y:148,w:936,h:130},s.template==='journal'?50:54,ink,en?'left':'right',font,700);
  text(ctx,model.subtitle,{x:72,y:278,w:936,h:42},24,alpha(ink,.72),en?'left':'right',font);
  p.items.forEach(function(row,i){
   var r=row.image;cover(ctx,loaded.images[i],r,ink);
    var rank=s.template==='journal'?{x:72,y:r.y+12,w:56,h:54}:{x:r.x+10,y:r.y+10,w:48,h:48};
    ctx.fillStyle=a;rect(ctx,rank,24);ctx.fill();text(ctx,String(row.item.rank),{x:rank.x,y:rank.y+5,w:rank.w,h:40},25,contrast(a),'center','Arial',700);
    text(ctx,row.item.name,row.caption,s.template==='journal'?34:24,ink,s.template==='journal'?'left':'center',font,600);
    if(s.template==='journal'){ctx.fillStyle=alpha(ink,.13);ctx.fillRect(72,row.caption.y+row.caption.h+4,936,1);}
  });
  drawFooter(ctx,model,s,loaded,colors,font);
 }
 function node(tag,attrs,children){var e=root.document.createElement(tag);Object.keys(attrs||{}).forEach(function(key){if(key==='text')e.textContent=attrs[key];else if(key==='class')e.className=attrs[key];else e.setAttribute(key,attrs[key]);});(children||[]).forEach(function(c){e.appendChild(c);});return e;}
 function icon(name){var nodes=root.lucide&&root.lucide.icons[name]&&root.lucide.icons[name][2],svg=root.document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.8');svg.setAttribute('aria-hidden','true');(nodes||[]).forEach(function(part){var child=root.document.createElementNS('http://www.w3.org/2000/svg',part[0]);Object.keys(part[1]).forEach(function(k){child.setAttribute(k,part[1][k]);});svg.appendChild(child);});return svg;}
 function theme(){
  var app=root.document.querySelector('.lf-app')||root.document.documentElement,style=root.getComputedStyle(app),c=root.document.createElement('canvas');c.width=c.height=1;var ctx=c.getContext('2d',{willReadFrequently:true});
  function read(name,fallback){ctx.clearRect(0,0,1,1);ctx.fillStyle=fallback;ctx.fillStyle=style.getPropertyValue(name).trim()||fallback;ctx.fillRect(0,0,1,1);var p=ctx.getImageData(0,0,1,1).data;return '#'+[p[0],p[1],p[2]].map(function(n){return n.toString(16).padStart(2,'0');}).join('');}
  return {background:read('--ui-bg','#fff7fa'),bottom:read('--ui-fill-soft','#f4dfe8'),accent:read('--ui-action','#a42e61'),ink:read('--ui-ink','#261d25')};
 }
 function scope(){var b=root.LorefyBackend,ls=root.localStorage;return JSON.stringify([ls.getItem('lorefy.activeUser.v1'),b&&b.user&&b.user.id,b&&b.mode,b&&b._communityEpoch]);}
 function currentProfile(){try{var p=JSON.parse(root.localStorage.getItem('lorefy.identity.v1')||'{}');return {name:p.name,handle:p.un,avatar:p.avatar};}catch(_){return {};}}
 function exportMount(doc,opener){
  // Keep a nested export in the active modal, not its inert background sibling.
  var dialog=opener&&opener.closest&&opener.closest('[role="dialog"]');
  return dialog&&dialog.isConnected&&!dialog.closest('[inert]')?dialog:doc.querySelector('.lf-app')||doc.getElementById('screen')||doc.body;
 }
 function open(input){
  if(!root.document)return;
  if(active)active.close();
  var model=normalize(input),en=root.document.documentElement.lang==='en',owner=scope(),backend=root.LorefyBackend,client=backend&&backend.client,prefKey='lorefy.share.preferences.v1:'+encodeURIComponent(root.localStorage.getItem('lorefy.activeUser.v1')||backend&&backend.user&&backend.user.id||'device'),s;
  try{s=preferences(JSON.parse(root.localStorage.getItem(prefKey)||'null'));}catch(_){s=settings();}
  var page=0,job=0,file=null,url='',timer=null,busy=false,closed=false,stopAuth=null,cache=new Map(),previous=root.document.activeElement,backdrop=null,photoJob=0,photoBusy=false;
  var host=exportMount(root.document,previous),overlay=node('div',{class:'lf-export-overlay'}),dialog=node('section',{class:'lf-export-sheet',role:'dialog',tabindex:'-1','aria-modal':'true','aria-label':en?'Share image':'مشاركة كصورة',dir:en?'ltr':'rtl'});
  var close=node('button',{type:'button','aria-label':en?'Close':'إغلاق',title:en?'Close':'إغلاق'},[icon('X')]);
  var header=node('header',{class:'lf-export-header'},[node('h2',{text:en?'Share image':'مشاركة كصورة'}),close]);
  var body=node('div',{class:'lf-export-body'}),preview=node('img',{class:'lf-export-preview',alt:en?'Export preview':'معاينة الصورة الناتجة'}),status=node('p',{class:'lf-export-status',role:'status'}),dimensions=node('bdi',{class:'lf-export-dimensions'});
  var choices=node('div',{class:'lf-export-templates',role:'group','aria-label':en?'Templates':'القوالب'}),single=model.kind==='work'||model.kind==='review';
  var thumbs=[];templates.forEach(function(t){
   var image=node('img',{alt:''}),tile=node('span',{class:'lf-export-template-art'},[icon(t.icon),image]);
   var label=en?(single&&t.workEn||t.en):(single&&t.workAr||t.ar);
   var button=node('button',{type:'button','data-export-template':t.id,'aria-pressed':String(s.template===t.id)},[tile,node('span',{text:label})]);
   button.addEventListener('click',function(){if(s.template!==t.id){s.template=t.id;page=0;changed();}});
   thumbs.push({id:t.id,image:image,button:button});choices.appendChild(button);
  });
  var formatChoices=node('div',{class:'lf-export-options',role:'group','aria-label':en?'Image size':'مقاس الصورة'});
  [['story',en?'Story':'ستوري','9:16'],['portrait',en?'Post':'منشور','4:5'],['square',en?'Square':'مربع','1:1']].forEach(function(v){
   var button=node('button',{type:'button','data-export-format':v[0]},[node('i',{'data-ratio':v[0],'aria-hidden':'true'}),node('span',{text:v[1]}),node('bdi',{text:v[2]})]);
   button.addEventListener('click',function(){if(s.format!==v[0]){s.format=v[0];page=0;changed();}});formatChoices.appendChild(button);
  });
  var pageLabel=node('bdi',{}),prev=node('button',{type:'button','aria-label':en?'Previous page':'الصفحة السابقة'},[icon(en?'ChevronLeft':'ChevronRight')]),next=node('button',{type:'button','aria-label':en?'Next page':'الصفحة التالية'},[icon(en?'ChevronRight':'ChevronLeft')]),pages=node('div',{class:'lf-export-pages'},[prev,pageLabel,next]);prev.addEventListener('click',function(){page--;changed();});next.addEventListener('click',function(){page++;changed();});
  var controls=node('div',{class:'lf-export-controls'}),title=node('input',{type:'text',dir:'auto',maxlength:'300','aria-label':en?'Image title':'عنوان الصورة'});title.value=model.title;title.addEventListener('input',function(){model.title=title.value;changed();});
  function field(label,input){return node('label',{class:'lf-export-field'},[node('span',{text:label}),input]);}
  function toggle(label,value,update){var box=node('input',{type:'checkbox',role:'switch'});box.checked=value;box.addEventListener('change',function(){update(box.checked);changed();});return node('label',{class:'lf-export-toggle'},[node('span',{text:label}),box]);}
  var follow=toggle(en?'Use app colors':'ألوان التطبيق',s.followTheme,function(v){s.followTheme=v;});
  var swatches=node('div',{class:'lf-export-colors'}),colors=theme(),colorFields=[];
  [['background',en?'Background':'الخلفية'],['bottom',en?'Gradient':'التدرج'],['accent',en?'Accent':'اللون البارز'],['ink',en?'Text':'النص']].forEach(function(pair){var colorInput=node('input',{type:'color','aria-label':pair[1]});colorInput.value=s.followTheme?colors[pair[0]]:s[pair[0]];colorFields.push({key:pair[0],input:colorInput});colorInput.addEventListener('input',function(){if(s.followTheme){s.background=colors.background;s.bottom=colors.bottom;s.accent=colors.accent;s.ink=colors.ink;}s.followTheme=false;s[pair[0]]=colorInput.value;follow.querySelector('input').checked=false;changed();});swatches.appendChild(node('label',{},[node('span',{text:pair[1]}),colorInput]));});
  var fontChoices=node('div',{class:'lf-export-fonts',role:'group','aria-label':en?'Fonts':'الخطوط'});
  fonts.forEach(function(f){
   var sample=node('span',{class:'lf-export-font-sample',text:en?'Aa':'أب','aria-hidden':'true'});
   sample.style.fontFamily=exportFont(f.id);
   var button=node('button',{type:'button','data-export-font':f.id},[sample,node('span',{text:en?f.en:f.ar})]);
   button.addEventListener('click',function(){if(s.font!==f.id){s.font=f.id;changed();}});fontChoices.appendChild(button);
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
  var custom=node('details',{class:'lf-export-custom'},[node('summary',{text:en?'Customize colors':'تخصيص الألوان'}),swatches]);
  var look=[node('div',{class:'lf-export-photo-row'},[photo,photoButton,removePhoto]),photoMessage,follow,toggle(en?'Gradient background':'خلفية متدرجة',s.gradient,function(v){s.gradient=v;}),custom];
  var content=[field(en?'Title':'العنوان',title),toggle(en?'Reader identity':'هوية القارئ',s.showProfile,function(v){s.showProfile=v;})];
  if(single){
   if(model.rating!==null)content.push(toggle(en?'Rating':'التقييم',s.showRating,function(v){s.showRating=v;}));
   var caption=node('textarea',{rows:'3',dir:'auto',maxlength:'4000','aria-label':en?'Image text':'نص الصورة'}),captionField=field(en?'Text':'النص',caption);
   caption.value=model.text;captionField.hidden=!s.showText;
   caption.addEventListener('input',function(){model.text=caption.value;changed();});
   content.push(toggle(en?'Show text':'إظهار النص',s.showText,function(v){s.showText=v;captionField.hidden=!v;}),captionField);
  }
  var tablist=node('div',{class:'lf-export-tabs',role:'tablist','aria-label':en?'Image editing':'تعديل الصورة'}),tabs=[];
  function selectTab(index,focus){
   tabs.forEach(function(t,i){t.button.setAttribute('aria-selected',String(i===index));t.button.tabIndex=i===index?0:-1;t.panel.hidden=i!==index;});
   if(focus)tabs[index].button.focus();
   if(index===0&&file&&lastRender)drawThumbs(lastRender);
  }
  [[en?'Style':'القالب','LayoutTemplate',[choices]],[en?'Size':'المقاس','Ratio',[formatChoices]],[en?'Font':'الخط','Type',[fontChoices]],
   [en?'Look':'المظهر','Palette',look],[en?'Content':'المحتوى','SlidersHorizontal',content]].forEach(function(tab,i){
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
  var lastRender=null,thumbJob=-1;
  selectTab(0);
  var retry=node('button',{type:'button',class:'lf-export-retry',text:en?'Retry':'إعادة المحاولة'});retry.hidden=true;retry.addEventListener('click',function(){cache.clear();changed();});
  var stage=node('div',{class:'lf-export-stage'},[preview,pages]),info=node('div',{class:'lf-export-info'},[dimensions,status,retry]);
  body.appendChild(node('div',{class:'lf-export-workspace'},[stage,info]));body.appendChild(tablist);body.appendChild(controls);
  var save=node('button',{type:'button',class:'lf-export-save'},[icon('Download'),node('span',{text:en?'Save image':'حفظ الصورة'})]),share=node('button',{type:'button',class:'lf-export-share'},[icon('Share2'),node('span',{text:en?'Share':'مشاركة'})]),footer=node('footer',{class:'lf-export-footer'},[save,share]);
  dialog.appendChild(header);dialog.appendChild(body);dialog.appendChild(footer);overlay.appendChild(dialog);
  var inert=Array.from(host.children).map(function(n){var value=n.inert;n.inert=true;return {node:n,value:value};});host.appendChild(overlay);
  function current(){try{return !closed&&overlay.isConnected&&scope()===owner&&root.LorefyBackend===backend&&(!backend||backend.client===client);}catch(_){return false;}}
  function closeEditor(){if(closed)return;closed=true;job++;backdrop=lastRender=null;clearTimeout(timer);if(stopAuth)stopAuth();if(url)root.URL.revokeObjectURL(url);overlay.remove();inert.forEach(function(v){v.node.inert=v.value;});dialog.removeEventListener('keydown',keyboard);cache.clear();if(previous&&previous.isConnected)previous.focus();if(active&&active.close===closeEditor)active=null;}
  function keyboard(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!busy)closeEditor();}if(e.key==='Tab'){e.stopPropagation();var list=Array.from(dialog.querySelectorAll('button,input,textarea,summary')).filter(function(n){return !n.disabled&&n.tabIndex>=0&&n.getClientRects().length;});var first=list[0],last=list[list.length-1],focused=root.document.activeElement;if(e.shiftKey&&(focused===first||focused===dialog)){e.preventDefault();last.focus();}else if(!e.shiftKey&&focused===last){e.preventDefault();first.focus();}}}
  close.addEventListener('click',function(){if(!busy)closeEditor();});overlay.addEventListener('click',function(e){if(e.target===overlay&&!busy)closeEditor();});dialog.addEventListener('keydown',keyboard);active={close:closeEditor};dialog.focus();
  if(backend&&backend.onAuth)stopAuth=backend.onAuth(function(){if(!current())closeEditor();});
  function lock(){save.disabled=share.disabled=busy||photoBusy||!file;close.disabled=busy;prev.disabled=busy||page===0;next.disabled=busy||page>=pageCount(model,s)-1;controls.querySelectorAll('button,input,textarea').forEach(function(n){n.disabled=busy;});}
  async function image(src,item,valid){if(!current()||!valid())return null;if(!src&&input.resolveImage)src=await input.resolveImage(item);if(!current()||!valid()||!src)return null;if(!cache.has(src))cache.set(src,root.LorefyShareStudio.loadImage(src).then(function(value){if(!value)cache.delete(src);return value;}));return cache.get(src);}
  async function drawThumbs(result){
   if(choices.closest('[hidden]')||thumbJob===result.request||result.request!==job)return;
   thumbJob=result.request;
   function valid(){return current()&&result.request===job;}
   for(const t of thumbs){
    if(!valid())return;
    try{
     var ts=settings(Object.assign({},s,{template:t.id})),small=t.id===s.template?result.loaded:await loadPage(model,ts,Math.min(page,pageCount(model,ts)-1),function(src,item){return image(src,item,valid);});
     if(!valid())return;
     small.avatar=result.loaded.avatar;small.backdrop=result.loaded.backdrop;
     var cv=root.document.createElement('canvas');cv.width=216;cv.height=Math.round(small.plan.height*.2);
     var context=cv.getContext('2d');context.scale(.2,.2);draw(context,model,ts,small,result.colors,en?'en':'ar');
     t.image.src=cv.toDataURL();t.button.removeAttribute('title');
    }catch(_){
     if(!valid())return;
     t.image.removeAttribute('src');
     t.button.setAttribute('title',en?'Preview unavailable. Select to retry.':'المعاينة غير متاحة. اختر القالب للمحاولة.');
    }
   }
  }
  async function render(request){
   if(!current()){closeEditor();return;}
   function latest(){return current()&&request===job;}
   function requestImage(src,item){return latest()?image(src,item,latest):Promise.resolve(null);}
   try{
    var family=exportFont(s.font).split(',')[0],sample='Lorefy قراءة';
    if(root.document.fonts){
     await Promise.all([root.document.fonts.load('500 32px '+family,sample),root.document.fonts.load('700 42px '+family,sample)]);
    }
    if(!latest())return;
    var loaded=await loadPage(model,s,page,requestImage);if(!latest())return;
    if(s.showProfile&&model.profile.avatar)loaded.avatar=await requestImage(model.profile.avatar);if(!latest())return;
    loaded.backdrop=backdrop;
    var canvas=root.document.createElement('canvas'),p=loaded.plan,c=palette(s,theme());canvas.width=p.width;canvas.height=p.height;
    draw(canvas.getContext('2d'),model,s,loaded,c,en?'en':'ar');
    var blob=await new Promise(function(resolve,reject){canvas.toBlob(function(b){if(b)resolve(b);else reject(Error('Empty image'));},'image/png');});
    if(!current()||request!==job)return;
    file=new root.File([blob],'lorefy-'+model.kind+'-'+s.template+'-'+(page+1)+'.png',{type:'image/png'});if(url)root.URL.revokeObjectURL(url);url=root.URL.createObjectURL(blob);preview.src=url;
    status.textContent='';retry.hidden=true;lock();
    // The selected image is ready before we paint alternate template previews.
    lastRender={request:request,loaded:loaded,colors:c};
    var result=lastRender;setTimeout(function(){return drawThumbs(result);},0);
   }catch(error){if(current()&&request===job){file=null;status.textContent=en?'Some images could not be prepared. Retry.':'تعذر تجهيز بعض الصور. أعد المحاولة.';retry.hidden=false;}}
   finally{if(current()&&request===job)lock();}
  }
  function changed(){
   if(busy)return;if(!current()){closeEditor();return;}s=settings(s);file=null;job++;clearTimeout(timer);status.textContent=en?'Preparing…':'جارٍ التجهيز…';retry.hidden=true;
   thumbs.forEach(function(t){t.button.setAttribute('aria-pressed',String(t.id===s.template));});var count=pageCount(model,s);page=Math.max(0,Math.min(page,count-1));pages.hidden=count<=1;pageLabel.textContent=(page+1)+' / '+count;prev.disabled=page===0;next.disabled=page===count-1;
   dimensions.textContent=sizes[s.format].join(' × ')+' · PNG';
   formatChoices.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.exportFormat===s.format));});
   fontChoices.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.exportFont===s.font));});
   colors=theme();var paletteNow=palette(s,colors);colorFields.forEach(function(f){f.input.value=paletteNow[f.key];});try{root.localStorage.setItem(prefKey,JSON.stringify(s));}catch(_){}
   lock();
   var request=job;timer=setTimeout(function(){render(request);},100);
  }
  async function deliver(mode){
   if(!current()){closeEditor();return;}
   if(!file||busy)return;
   var exported=file,focusBefore=root.document.activeElement;
   busy=true;lock();
   try{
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
 return {templates:templates,fonts:fonts,normalize:normalize,settings:settings,palette:palette,plan:plan,pageCount:pageCount,loadPage:loadPage,draw:draw,open:open,currentProfile:currentProfile};
});
