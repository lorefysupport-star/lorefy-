(function(root,factory){var api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.LorefyShareComposer=api;})(typeof window!=='undefined'?window:globalThis,function(root){
 'use strict';
 var templates=[
  {id:'spotlight',ar:'اختياراتي',en:'Personal picks',workAr:'بوستر',workEn:'Poster',icon:'Image'},
  {id:'moon',ar:'مكتبة القمر',en:'Moon library',icon:'Moon'},
  {id:'ink',ar:'حبر',en:'Ink wash',icon:'Brush'},
  {id:'nebula',ar:'سديم',en:'Nebula',icon:'Sparkles'},
  {id:'gallery',ar:'معرض',en:'Gallery',icon:'Columns2'},
  {id:'journal',ar:'سجل',en:'Journal',icon:'BookOpen'},
  {id:'cinema',ar:'سينما',en:'Cinema',icon:'Film'},
  {id:'ticket',ar:'تذكرة',en:'Ticket',icon:'Ticket'},
  {id:'polaroid',ar:'بولارويد',en:'Polaroid',icon:'Camera'},
  {id:'pixel',ar:'بكسل',en:'Pixel',icon:'Grid3x3'},
  {id:'orbit',ar:'مدار',en:'Orbit',icon:'Orbit'},
  {id:'shelf',ar:'رف',en:'Shelf',icon:'Library'}
 ];
 var printTemplates={cinema:[2,2,3],ticket:[3,4,5],polaroid:[4,4,6]};
 var extraTemplates={pixel:[6,9,12],orbit:[4,7,10],shelf:[8,12,16]};
 var artTemplates={
  moon:{cap:[4,6,9],colors:{background:'#170c30',bottom:'#2a1257',accent:'#d9ad55',ink:'#fbf3ff'}},
  ink:{cap:[4,6,8],colors:{background:'#f7f1e6',bottom:'#efe4d2',accent:'#5b2a9e',ink:'#1c1030'}},
  nebula:{cap:[4,7,10],colors:{background:'#0e0718',bottom:'#1c0d3a',accent:'#9b5cff',ink:'#f6f0ff'}}
 };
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
  return {kind:['work','review','ranking','top','list'].includes(input.kind)?input.kind:'list',label:clean(input.label,40),heading:clean(input.heading,80),title:clean(input.title,300),subtitle:clean(input.subtitle,500),text:clean(input.text,4000).replace(/^—$/,''),
   rating:typeof input.rating==='number'&&Number.isFinite(input.rating)&&input.rating>=0&&input.rating<=5?input.rating:null,
   profile:{name:clean(profile.name,120),handle:clean(profile.handle||profile.username,80).replace(/^@/,''),avatar:media(profile.avatar)},
   items:(Array.isArray(input.items)?input.items:[]).filter(Boolean).map(function(item,index){return {id:clean(item.id||index),name:clean(item.name||item.title,300),image:media(item.image||item.img||item.src),rank:Number.isSafeInteger(item.rank)&&item.rank>0?item.rank:index+1};})};
 }
 var themes={night:{background:'#0e0718',bottom:'#2a1257',accent:'#7b2fd6',ink:'#f6f0ff'},dawn:{background:'#fbf8ff',bottom:'#ebdfff',accent:'#7b2fd6',ink:'#1c1030'}};
 // theme is a Lorefy palette (night, dawn), the app's colors or custom colors; followTheme mirrors 'app' for older callers.
 function settings(value){value=value||{};var theme=['night','dawn','app','custom'].includes(value.theme)?value.theme:value.followTheme===false?'custom':'night';return {template:templates.some(function(t){return t.id===value.template;})?value.template:'spotlight',format:Object.prototype.hasOwnProperty.call(sizes,value.format)?value.format:'portrait',theme:theme,followTheme:theme==='app',gradient:value.gradient!==false,
  background:color(value.background,'#0e0718'),bottom:color(value.bottom,'#2a1257'),accent:color(value.accent,'#7b2fd6'),ink:color(value.ink,'#f6f0ff'),showProfile:value.showProfile!==false,showRating:value.showRating!==false,showText:value.showText!==false,font:fonts.some(function(f){return f.id===value.font;})?value.font:'app',designVersion:'lorefy-identity-v2'};}
 function preferences(value){var s=settings(value);if(!value||value.designVersion!=='lorefy-identity-v2')s.template='spotlight';return s;}
 function contrast(hex){var c=[1,3,5].map(function(i){var n=parseInt(hex.slice(i,i+2),16)/255;return n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4);});return c[0]*.2126+c[1]*.7152+c[2]*.0722>=.18?'#000000':'#ffffff';}
 function palette(s,theme){theme=theme||{};if(themes[s.theme])return Object.assign({},themes[s.theme]);if(s.theme==='app')return {background:color(theme.background,'#0e0718'),bottom:color(theme.bottom,theme.background||'#2a1257'),accent:color(theme.accent,'#7b2fd6'),ink:color(theme.ink,'#f6f0ff')};return {background:s.background,bottom:s.bottom,accent:s.accent,ink:s.ink};}
 function capacity(model,s){
  if(model.kind==='work'||model.kind==='review')return 1;
  var fixed=printTemplates[s.template]||extraTemplates[s.template]||artTemplates[s.template]&&artTemplates[s.template].cap;
  if(fixed)return fixed[s.format==='square'?0:s.format==='portrait'?1:2];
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
  if(extraTemplates[s.template])return extraPlan(model,s,page,items,count,single);
  if(artTemplates[s.template])return artPlan(model,s,page,items,count,single);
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
   // Pick the column count that gives the largest covers in the available space.
   var ratio=model.kind==='ranking'||model.kind==='top'?1.05:1.4,cols=1,best=-1;
   for(var n=1;n<=5;n++){var r=Math.ceil(items.length/n),size=Math.min((space-(r-1)*28)/r-68,(936-(n-1)*26)/n*ratio);if(size>best+1){best=size;cols=n;}}
   var nrows=Math.ceil(items.length/cols),cw=(936-(cols-1)*26)/cols,ch=(space-(nrows-1)*28)/Math.max(nrows,1);
   items.forEach(function(item,i){var h=Math.min(ch-68,cw*ratio),w=Math.min(cw,h/ratio),x=72+i%cols*(cw+26)+(cw-w)/2,y=top+Math.floor(i/cols)*(ch+28);add(item,{x:x,y:y,w:w,h:h},{x:72+i%cols*(cw+26),y:y+h+14,w:cw,h:52});});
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
 // Pixel: covers as pixel art. Orbit: a cover moon, or a constellation of circles. Shelf: covers standing on shelves.
 function extraPlan(model,s,page,items,count,single){
  var W=1080,H=sizes[s.format][1],style=s.template,rows=[],p={style:style,width:W,height:H,page:page,pages:count,single:single,items:rows};
  if(single){
   var end=H-118,image,y,h,w;p.footerY=end;
   if(style==='pixel'){h=Math.min(1050,end-540);w=Math.round(h*2/3);image={x:(W-w)/2,y:176,w:w,h:h};y=image.y+h+64;}
   else if(style==='orbit'){h=Math.min(680,end-580);image={x:(W-h)/2,y:190,w:h,h:h};y=image.y+h+80;}
   else{h=Math.min(860,end-540);w=Math.round(h*.68);image={x:(W-w)/2,y:150,w:w,h:h};p.shelf=image.y+h;y=p.shelf+112;}
   p.heading={x:64,y:y,w:952,h:116};p.caption={x:96,y:y+120,w:888,h:end-y-136};
   if(items[0])rows.push({item:items[0],image:image,caption:p.caption});
   return p;
  }
  var top=250,end=H-150,avail=end-24-top;p.footerY=end;
  if(style==='pixel'){
   var nr=Math.max(1,Math.ceil(items.length/3)),cellH=(avail-(nr-1)*30)/nr,cw=(952-56)/3,ph=Math.min(cellH-52,cw*1.45),pw=ph/1.45;
   items.forEach(function(item,i){var c=i%3,x=64+c*(cw+28),y=top+Math.floor(i/3)*(cellH+30);rows.push({item:item,image:{x:x+(cw-pw)/2,y:y,w:pw,h:ph},caption:{x:x,y:y+ph+10,w:cw,h:38}});});
  }else if(style==='orbit'){
   var dh=Math.min(300,avail*.32),rowsTop=top+dh+60,orbitRows=Math.max(1,Math.ceil((items.length-1)/3)),rowH=(end-24-rowsTop)/orbitRows,d=Math.min(220,rowH-92);
   items.forEach(function(item,i){
    var k=i-1,c=k%3,image=i?{x:[220,540,860][c]-d/2,y:rowsTop+Math.floor(k/3)*rowH+(c===1?36:0),w:d,h:d}:{x:540-dh/2,y:top,w:dh,h:dh},cw=i?300:600;
    rows.push({item:item,image:image,hero:!i,caption:{x:540-cw/2+(i?[-320,0,320][c]:0),y:image.y+image.h+12,w:cw,h:40}});
   });
  }else{
   var shelves=Math.max(1,Math.ceil(items.length/4)),shelfH=avail/shelves,sw=(952-72)/4,ratio=model.kind==='list'?1.45:1.2,bh=Math.min(sw*ratio,shelfH-78);
   p.shelves=[];
   items.forEach(function(item,i){
    var c=i%4,r=Math.floor(i/4),base=top+r*shelfH+shelfH-60,f=[1,.9,.96,.86][(i+r)%4],hh=bh*f,ww=hh/ratio,x=64+c*(sw+24);
    if(!c)p.shelves.push(base);
    rows.push({item:item,image:{x:x+(sw-ww)/2,y:base-hh,w:ww,h:hh},caption:{x:x,y:base+18,w:sw,h:36}});
   });
  }
  return p;
 }
 async function loadPage(model,s,page,loader){
  var layout=plan(model,s,page),images=await Promise.all(layout.items.map(function(row){return loader(row.item.image,row.item);}));
  if(images.some(function(image){return !image;})){var error=new Error('Some selected images could not be loaded.');error.code='LOREFY_SHARE_MEDIA_UNAVAILABLE';throw error;}
  // The painting is decoration: without it the template falls back to its gradient.
  var art=artTemplates[s.template]?await loader('launch/share/'+s.template+'.webp'):null;
  return {plan:layout,images:images,art:art};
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
 // Lorefy identity: the pixel feather, its sparkle and a violet glow, drawn in the frame's palette.
 function mix(a,b,t){return '#'+[1,3,5].map(function(i){var x=parseInt(a.slice(i,i+2),16),y=parseInt(b.slice(i,i+2),16);return Math.round(x+(y-x)*t).toString(16).padStart(2,'0');}).join('');}
 function dark(c){return contrast(c.background)==='#ffffff';}
 function glow(c){return dark(c)?mix(c.accent,'#ffffff',.42):c.accent;}
 function plume(c){return dark(c)?['#ffffff',glow(c)]:[mix(c.accent,'#ffffff',.55),c.accent];}
 function rates(c){return plume(c).concat(alpha(c.ink,.17));}
 // Cells of the brand feather on a 14-cell grid: a thin quill, a vane widest past the middle, violet along the shaft.
 var featherCells=(function(n){
  var cells=[],dx=.72,dy=-.77,len=Math.sqrt(dx*dx+dy*dy);
  for(var j=0;j<n;j++)for(var i=0;i<n;i++){
   var px=(i+.5)/n-.1,py=(j+.5)/n-.9,t=(px*dx+py*dy)/(len*len),side=(px*dy-py*dx)/len,d=Math.abs(side);
   var hw=t<.18?.04:.21*Math.pow(Math.sin(Math.PI*Math.min(1,(t-.12)/.9)),.7);
   if(t<0||t>1.02||d>hw+.012)continue;
   cells.push({x:i,y:j,k:Math.min(1,(t<.3?(.3-t)*3.2:0)+Math.max(0,1-d/Math.max(hw,.05))*.5+(side<0?.3:0))});
  }
  return cells;
 })(14);
 function feather(ctx,x,y,size,hi,lo){var u=size/14;featherCells.forEach(function(p){ctx.fillStyle=hi===lo?hi:mix(hi,lo,p.k);rect(ctx,{x:x+p.x*u+u*.1,y:y+p.y*u+u*.1,w:u*.8,h:u*.8},u*.24);ctx.fill();});}
 function sparkle(ctx,x,y,r,fill){ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.quadraticCurveTo(x,y,x,y+r);ctx.quadraticCurveTo(x,y,x-r,y);ctx.quadraticCurveTo(x,y,x,y-r);ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
 function mark(ctx,x,y,size,c){var f=plume(c);feather(ctx,x,y,size,f[0],f[1]);sparkle(ctx,x+size*.98,y+size*.22,size*.14,f[1]);sparkle(ctx,x+size*1.12,y+size*.07,size*.05,f[1]);}
 function wordmark(ctx,x,y,h,c,align){var size=Math.round(h*.6);ctx.font='700 '+size+'px Arial';var tw=ctx.measureText('Lorefy').width,w=h*1.32+tw,left=align==='right'?x-w:x;mark(ctx,left,y,h,c);text(ctx,'Lorefy',{x:left+h*1.32,y:y+(h-size*1.2)/2,w:tw+6,h:size*1.4},size,c.ink,'left','Arial',700);return w;}
 function pill(ctx,label,x,y,h,c,align,font){
  var size=Math.round(h*.44),g=glow(c);ctx.font='700 '+size+'px '+font;var w=ctx.measureText(label).width+h*1.25,left=align==='right'?x-w:align==='center'?x-w/2:x;
  rect(ctx,{x:left,y:y,w:w,h:h},h/2);ctx.fillStyle=alpha(g,.14);ctx.fill();ctx.strokeStyle=alpha(g,.5);ctx.lineWidth=2;ctx.stroke();
  sparkle(ctx,left+h*.46,y+h/2,h*.19,g);text(ctx,label,{x:left+h*.82,y:y+(h-size*1.31)/2,w:w-h*.95,h:size*1.4},size,c.ink,'left',font,700);
 }
 function kindLabel(model,en){return model.label?model.label:model.kind==='review'?(en?'REVIEW':'مراجعة'):model.kind==='work'?(en?'READING LOG':'سجل القراءة'):model.kind==='list'?(en?'READING LIST':'قائمة أعمال'):(en?'CHARACTERS':'شخصيات');}
 function header(ctx,label,c,font,W){wordmark(ctx,64,44,54,c,'left');pill(ctx,label,W-64,47,48,c,'right',font);}
 // Ratings are five pixel feathers, filled from the reading side, then the number.
 function featherRating(ctx,x,y,size,rating,colors,rtl){
  var step=size*1.16;
  for(var i=0;i<5;i++){
   var fx=x+(rtl?4-i:i)*step,fill=Math.max(0,Math.min(1,rating-i));
   feather(ctx,fx,y,size,colors[2],colors[2]);
   if(fill>0){ctx.save();ctx.beginPath();ctx.rect(rtl?fx+size*(1-fill):fx,y,size*fill,size);ctx.clip();feather(ctx,fx,y,size,colors[0],colors[1]);ctx.restore();}
  }
 }
 function ratingLine(ctx,rating,r,size,align,rtl,ink,colors){
  var score=String(rating)+' / 5',ts,tw,fw,gap,total;
  function measure(){ts=Math.round(size*.8);ctx.font='700 '+ts+'px Arial';tw=ctx.measureText(score).width;fw=size*5.64;gap=size*.45;total=fw+gap+tw;}
  measure();if(total>r.w){size*=r.w/total;measure();}
  var left=align==='center'?r.x+(r.w-total)/2:align==='right'?r.x+r.w-total:r.x;
  featherRating(ctx,rtl?left+tw+gap:left,r.y,size,rating,colors,rtl);
  text(ctx,score,{x:rtl?left:left+fw+gap,y:r.y+(size-ts*1.22)/2,w:tw+6,h:ts*1.4},ts,ink,'left','Arial',700);
 }
 function pixelRule(ctx,x,y,w,c,strength){var g=glow(c),n=Math.floor(w/16);for(var i=0;i<n;i++){var k=1-Math.abs(i/Math.max(1,n-1)*2-1);ctx.fillStyle=alpha(g,(.08+k*.42)*strength);rect(ctx,{x:x+i*16+4,y:y-4,w:8,h:8},2);ctx.fill();}}
 function dotGrid(ctx,r,c){ctx.fillStyle=alpha(c.ink,.12);for(var y=r.y;y<=r.y+r.h;y+=40)for(var x=r.x;x<=r.x+r.w;x+=40)ctx.fillRect(x-2,y-2,4,4);}
 function dotField(ctx,r,c){var g=glow(c);for(var y=r.y+12;y<r.y+r.h;y+=28)for(var x=r.x+12;x<r.x+r.w;x+=28){var k=1-Math.hypot((r.x+r.w-x)/r.w,(y-r.y)/r.h);if(k>0){ctx.fillStyle=alpha(g,k*.34);rect(ctx,{x:x-6,y:y-6,w:12,h:12},3);ctx.fill();}}}
 function tape(ctx,x,y,w,h,angle,c){ctx.save();ctx.translate(x+w/2,y+h/2);ctx.rotate(angle);ctx.fillStyle=alpha(glow(c),.45);ctx.fillRect(-w/2,-h/2,w,h);ctx.restore();}
 function stitch(ctx,r,radius,color){ctx.save();rect(ctx,r,radius);ctx.setLineDash([1,15]);ctx.lineCap='round';ctx.lineWidth=6;ctx.strokeStyle=color;ctx.stroke();ctx.restore();}
 function pixelFrame(ctx,r,c){
  var g=glow(c),pad=26,step=22,x0=r.x-pad,y0=r.y-pad,w=r.w+pad*2,h=r.h+pad*2;
  function cell(x,y,k){ctx.fillStyle=alpha(g,k);rect(ctx,{x:x-5,y:y-5,w:10,h:10},3);ctx.fill();}
  for(var x=0;x<=w;x+=step){cell(x0+x,y0,.15+.55*(1-x/w));cell(x0+x,y0+h,.08+.3*(1-x/w));}
  for(var y=step;y<h;y+=step){cell(x0,y0+y,.15+.55*(1-y/h));cell(x0+w,y0+y,.08+.3*(1-y/h));}
 }
 function barcode(ctx,r,color){var bars=[3,1,2,1,3,2,1,1,3,1,2,3,1,2,1,3,1,1,2,3],u=r.w/bars.reduce(function(a,b){return a+b+1;},0),x=r.x;bars.forEach(function(b,i){ctx.fillStyle=alpha(color,i%3?.85:.5);rect(ctx,{x:x,y:r.y,w:b*u,h:r.h},Math.min(3,b*u/2));ctx.fill();x+=(b+1)*u;});}
 function aura(ctx,W,H,c){
  var g=glow(c),halo=ctx.createRadialGradient(W*.9,H*.04,0,W*.9,H*.04,W*.85);
  halo.addColorStop(0,alpha(c.accent,dark(c)?.46:.16));halo.addColorStop(1,alpha(c.accent,0));ctx.fillStyle=halo;ctx.fillRect(0,0,W,H);
  [[.034,.2,13],[.966,.37,9],[.03,.63,9],[.968,.81,12]].forEach(function(v){sparkle(ctx,W*v[0],H*v[1],v[2],alpha(g,.6));});
 }
 function cover(ctx,img,r,c,radius){
  radius=radius===undefined?16:radius;
  ctx.save();ctx.shadowColor=alpha(c.accent,dark(c)?.75:.32);ctx.shadowBlur=64;ctx.shadowOffsetY=12;panel(ctx,r,c.background,null,radius);ctx.restore();
  paintImage(ctx,img,r,radius);rect(ctx,r,radius);ctx.strokeStyle=alpha(glow(c),.55);ctx.lineWidth=3;ctx.stroke();
 }
 function filmFrame(ctx,img,r,c){
  paintImage(ctx,img,r,0);
  var rail=Math.round(r.w*.057),hole=rail*.46,count=Math.max(1,Math.floor(r.h/56)),light=alpha(mix(glow(c),'#ffffff',.55),.9);
  ctx.fillStyle='#0b0612e8';ctx.fillRect(r.x,r.y,rail,r.h);ctx.fillRect(r.x+r.w-rail,r.y,rail,r.h);
  for(var i=0;i<count;i++){var y=r.y+(i+.5)*r.h/count-hole/2;[r.x+(rail-hole)/2,r.x+r.w-(rail+hole)/2].forEach(function(x){panel(ctx,{x:x,y:y,w:hole,h:hole},light,null,hole*.26);});}
 }
 // A ticket tear: a row of pixel squares with round notches in the page colour.
 function perforation(ctx,x,y,w,h,c,notch){
  ctx.save();ctx.strokeStyle=alpha(glow(c),.6);ctx.lineWidth=7;ctx.setLineDash([7,9]);
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y+h);ctx.stroke();ctx.restore();
  [[x,y],[x+w,y+h]].forEach(function(point){ctx.beginPath();ctx.arc(point[0],point[1],15,0,Math.PI*2);ctx.fillStyle=notch;ctx.fill();});
 }
 function instantPrint(ctx,row,art,c,caption,sticker){
  var f=row.frame,x=f.x+f.w/2,y=f.y+f.h/2,paper=mix('#ffffff',c.accent,.07);
  ctx.save();ctx.translate(x,y);ctx.rotate(row.tilt);ctx.translate(-x,-y);
  ctx.save();ctx.shadowColor=dark(c)?alpha(c.accent,.5):'#0000003a';ctx.shadowBlur=34;ctx.shadowOffsetY=12;
  panel(ctx,f,paper,null,6);ctx.restore();
  paintImage(ctx,art,row.image,0);
  tape(ctx,x-f.w*.16,f.y-f.w*.035,f.w*.32,f.w*.08,.03,c);
  if(sticker){var g=glow(c),r=f.w*.075;sparkle(ctx,f.x+f.w-r*.4,f.y+r*1.2,r*1.3,'#ffffff');sparkle(ctx,f.x+f.w-r*.4,f.y+r*1.2,r,g);}
  caption('#1c1030',{background:paper,bottom:paper,accent:c.accent,ink:'#1c1030'});ctx.restore();
 }
 function drawPrint(ctx,model,s,loaded,c,en,font){
  var p=loaded.plan,style=p.style,align=en?'left':'right',ink=c.ink,a=c.accent,g=glow(c),W=p.width,H=p.height,rtl=!en;
  var label=kindLabel(model,en),lead=p.items[0],art=loaded.images[0],rated=s.showRating&&model.rating!==null;
  var title=model.title||(en?'My reading':'قراءتي');
  function surface(y){return s.gradient?mix(c.background,c.bottom,Math.max(0,Math.min(1,y/H))):c.background;}
  function paper(y){return mix(surface(y),a,dark(c)?.13:.06);}
  if(p.single&&style==='cinema'){
   var y=p.score.y;
   if(lead){
    var im=lead.image,from=im.y+im.h*.6;filmFrame(ctx,art,im,c);
    var fade=ctx.createLinearGradient(0,from,0,im.y+im.h);fade.addColorStop(0,alpha(surface(im.h),0));fade.addColorStop(1,surface(im.h));ctx.fillStyle=fade;ctx.fillRect(0,from,W,im.y+im.h-from+1);
   }
   pill(ctx,label,64,y+6,50,c,'left',font);
   if(rated)ratingLine(ctx,model.rating,{x:p.score.x,y:y+12,w:p.score.w,h:38},38,'right',rtl,ink,rates(c));
   fit(ctx,title,p.heading,65,36,ink,align,font,700);
  }else if(p.single&&style==='ticket'){
   var stub=p.stub,f=p.frame,on=contrast(a);
   header(ctx,label,c,font,W);
   ctx.save();ctx.shadowColor=alpha(a,dark(c)?.5:.22);ctx.shadowBlur=56;ctx.shadowOffsetY=10;panel(ctx,f,paper(f.y+f.h/2),null,28);ctx.restore();
   stitch(ctx,{x:f.x+18,y:f.y+18,w:f.w-36,h:stub.y-f.y-36},16,alpha(g,.45));
   panel(ctx,stub,a,null,26);ctx.fillStyle=a;ctx.fillRect(stub.x,stub.y,stub.w,26);
   perforation(ctx,stub.x,stub.y,stub.w,0,c,surface(stub.y));
   if(rated){
    // The stub mirrors in Arabic: label and feathers start on the reading side, the score ends it.
    text(ctx,en?'READER RATING':'تقييم القارئ',{x:rtl?W-570:100,y:stub.y+30,w:470,h:42},28,on,rtl?'right':'left',font,700);
    featherRating(ctx,rtl?W-100-40*5.64:100,stub.y+80,40,model.rating,[on,mix(on,a,.3),alpha(on,.3)],rtl);
    text(ctx,String(model.rating)+' / 5',rtl?{x:W-p.score.x-p.score.w,y:p.score.y,w:p.score.w,h:p.score.h}:p.score,66,on,rtl?'left':'right','Arial',700);
   }else{
    text(ctx,model.subtitle,{x:100,y:stub.y+51,w:600,h:54},33,on,align,font,700);
    barcode(ctx,{x:752,y:stub.y+44,w:228,h:72},on);
   }
   if(lead)cover(ctx,art,lead.image,c,12);
   fit(ctx,title,p.heading,60,34,ink,align,font,700);
  }else if(p.single){
   pill(ctx,label,W/2,50,48,c,'center',font);
   var onPaperRating=function(ink2,pc){if(rated)ratingLine(ctx,model.rating,{x:p.score.x,y:p.score.y+13,w:p.score.w,h:30},30,'right',rtl,ink2,rates(pc));};
   if(lead)instantPrint(ctx,lead,art,c,function(ink2,pc){wordmark(ctx,lead.image.x,p.score.y+6,42,pc,'left');onPaperRating(ink2,pc);},true);
   else onPaperRating(ink,c);
   fit(ctx,title,p.heading,61,36,ink,'center',font,700);
  }else{
   header(ctx,label,c,font,W);
   fit(ctx,title,{x:64,y:112,w:952,h:84},50,32,ink,align,font,700);
   text(ctx,model.subtitle,{x:64,y:196,w:952,h:36},24,alpha(ink,.72),align,font,600);
   p.items.forEach(function(row,i){
    var rank=String(row.item.rank).padStart(2,'0'),r=row.caption;
    if(style==='cinema'){
     filmFrame(ctx,loaded.images[i],row.image,c);
     text(ctx,rank,{x:64,y:r.y,w:72,h:r.h},28,g,'left','Arial',700);
     text(ctx,row.item.name,r,28,ink,align,font,700);
    }else if(style==='ticket'){
     var f=row.frame,edge=850;
     panel(ctx,f,paper(f.y),null,18);
     ctx.save();rect(ctx,f,18);ctx.clip();ctx.fillStyle=a;ctx.fillRect(edge,f.y,f.x+f.w-edge,f.h);ctx.restore();
     perforation(ctx,edge,f.y,0,f.h,c,surface(f.y+f.h/2));
     paintImage(ctx,loaded.images[i],row.image,8);
     text(ctx,row.item.name,r,36,ink,align,font,700);
     text(ctx,rank,{x:edge+14,y:f.y+(f.h-69)/2,w:136,h:69},50,contrast(a),'center','Arial',700);
    }else instantPrint(ctx,row,loaded.images[i],c,function(onPaper,pc){
     text(ctx,rank,{x:r.x,y:r.y,w:38,h:r.h},20,pc.accent,'left','Arial',700);
     text(ctx,row.item.name,{x:r.x+47,y:r.y,w:r.w-47,h:r.h},23,onPaper,align,font,700);
    },false);
   });
  }
  if(p.single){
   var cap=p.caption,cy=cap.y,flow=style==='polaroid'?'center':align;
   if(model.subtitle&&(style!=='ticket'||rated)){text(ctx,model.subtitle,{x:cap.x,y:cy,w:cap.w,h:39},27,alpha(ink,.72),flow,font,700);cy+=43;}
   if(s.showText)text(ctx,model.text,{x:cap.x,y:cy,w:cap.w,h:cap.y+cap.h-cy},style==='ticket'?33:38,ink,flow,font);
  }
  drawFooter(ctx,model,s,loaded,c,font,p.single&&style==='cinema');
 }
 // Pixel-art copy of a cover: drawn small, enlarged without smoothing, cut into rounded cells.
 function pixelImage(ctx,img,r,cols){
  var u=r.w/cols,lines=Math.floor(r.h/u),small=root.document&&root.document.createElement('canvas');
  ctx.save();ctx.beginPath();
  for(var j=0;j<lines;j++)for(var i=0;i<cols;i++){var x=r.x+i*u+u*.07,y=r.y+j*u+u*.07;if(ctx.roundRect)ctx.roundRect(x,y,u*.86,u*.86,u*.22);else ctx.rect(x,y,u*.86,u*.86);}
  ctx.clip();
  if(small&&small.getContext){small.width=cols;small.height=lines;paintImage(small.getContext('2d'),img,{x:0,y:0,w:cols,h:lines},0);ctx.imageSmoothingEnabled=false;ctx.drawImage(small,r.x,r.y,cols*u,lines*u);}
  else paintImage(ctx,img,r,0);
  ctx.restore();
 }
 function orb(ctx,img,r,c,strong){
  var cx=r.x+r.w/2,cy=r.y+r.h/2,R=r.w/2;
  ctx.save();ctx.shadowColor=alpha(c.accent,dark(c)?.8:.35);ctx.shadowBlur=strong?80:44;ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.fillStyle=c.background;ctx.fill();ctx.restore();
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.clip();paintImage(ctx,img,r,0);ctx.restore();
  ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.strokeStyle=alpha(glow(c),.75);ctx.lineWidth=strong?5:3;ctx.stroke();
 }
 function plank(ctx,x,y,w,c){
  var g=glow(c),wood=ctx.createLinearGradient(0,y,0,y+14);wood.addColorStop(0,alpha(g,.85));wood.addColorStop(1,alpha(g,.22));
  panel(ctx,{x:x,y:y,w:w,h:14},wood,null,7);
  ctx.save();ctx.shadowColor=alpha(c.accent,.9);ctx.shadowBlur=30;ctx.fillStyle=alpha(g,.5);ctx.fillRect(x+20,y,w-40,3);ctx.restore();
 }
 function chip(ctx,label,x,y,size,c){panel(ctx,{x:x,y:y,w:size,h:size},c.accent,null,size*.26);text(ctx,label,{x:x,y:y+size*.2,w:size,h:size*.7},Math.round(size*.46),contrast(c.accent),'center','Arial',700);}
 // Painted templates: backgrounds painted by an image model (launch/share/<id>.webp), drawn under code-made layouts.
 // Each keeps its own palette so the text stays readable on its painting.
 function artPlan(model,s,page,items,count,single){
  var W=1080,H=sizes[s.format][1],style=s.template,story=s.format==='story',square=s.format==='square',rows=[],p={style:style,width:W,height:H,page:page,pages:count,single:single,items:rows},ih,iw,image,heading,caption;
  if(single){
   var end=H-118;p.footerY=end;
   if(square){
    ih=style==='nebula'?560:640;iw=Math.round(ih*2/3);var right=style!=='ink',tx=right?64:120+iw,tw=W-184-iw;
    image={x:right?W-64-iw:64,y:style==='nebula'?200:150,w:iw,h:ih};heading={x:tx,y:170,w:tw,h:200};caption={x:tx,y:390,w:tw,h:0};
   }else if(style==='ink'){
    heading={x:72,y:130,w:936,h:story?250:150};ih=story?760:450;iw=Math.round(ih*2/3);
    image={x:(W-iw)/2,y:heading.y+heading.h+36,w:iw,h:ih};caption={x:96,y:image.y+ih+44,w:888,h:0};
   }else{
    ih=style==='moon'?(story?860:500):(story?800:470);iw=Math.round(ih*2/3);
    image={x:(W-iw)/2,y:style==='moon'?150:200,w:iw,h:ih};heading={x:72,y:image.y+ih+(style==='moon'?70:56),w:936,h:story?150:110};caption={x:96,y:heading.y+heading.h+8,w:888,h:0};
   }
   caption.h=end-caption.y-20;p.heading=heading;p.caption=caption;
   if(items[0])rows.push({item:items[0],image:image,caption:caption});
   return p;
  }
  var top=square?236:260,end=H-150;p.footerY=end;
  if(style==='ink'){
   var cols=items.length>5?2:1,per=Math.ceil(items.length/cols)||1,colW=(952-(cols-1)*40)/cols,rowH=(end-24-top)/per,th=Math.min(rowH-24,cols>1?200:230),tw2=th*.7;
   items.forEach(function(item,i){var x=64+Math.floor(i/per)*(colW+40),y=top+i%per*rowH+(rowH-th)/2;rows.push({item:item,image:{x:x+16,y:y,w:tw2,h:th},caption:{x:x+44+tw2,y:y+th*.42,w:colW-44-tw2,h:th*.5}});});
   return p;
  }
  var rest=items,gap=style==='moon'?36:12;
  if(style==='nebula'&&items.length>1){
   var hh=Math.min(square?250:story?420:300,(end-top)*.36),hw=hh/1.4;
   rows.push({item:items[0],hero:true,image:{x:(W-hw)/2,y:top+10,w:hw,h:hh},caption:{x:240,y:top+hh+26,w:600,h:44}});
   top+=hh+80;rest=items.slice(1);
  }
  var space=end-24-top,ratio=1.42,cols2=1,best=-1;
  for(var n=1;n<=4;n++){var r=Math.ceil(rest.length/n)||1,size=Math.min((space-(r-1)*28)/r-56-gap,(952-(n-1)*28)/n*ratio);if(size>best+1){best=size;cols2=n;}}
  var nr=Math.ceil(rest.length/cols2)||1,cw=(952-(cols2-1)*28)/cols2,ch=(space-(nr-1)*28)/nr;
  rest.forEach(function(item,i){var h=Math.min(ch-56-gap,cw*ratio,style==='nebula'?300:520),w=h/ratio,x=64+i%cols2*(cw+28),y=top+Math.floor(i/cols2)*(ch+28)+(style==='nebula'?12:0);rows.push({item:item,image:{x:x+(cw-w)/2,y:y,w:w,h:h},caption:{x:x,y:y+h+gap,w:cw,h:44}});});
  return p;
 }
 function archPath(ctx,r){var R=r.w/2;ctx.beginPath();ctx.moveTo(r.x,r.y+r.h);ctx.lineTo(r.x,r.y+R);ctx.arc(r.x+R,r.y+R,R,Math.PI,0);ctx.lineTo(r.x+r.w,r.y+r.h);ctx.closePath();}
 function archCover(ctx,img,r,c){
  var g=glow(c),o={x:r.x-14,y:r.y-14,w:r.w+28,h:r.h+28};
  ctx.save();ctx.shadowColor=alpha(c.accent,.55);ctx.shadowBlur=60;archPath(ctx,r);ctx.fillStyle=c.background;ctx.fill();ctx.restore();
  ctx.save();archPath(ctx,r);ctx.clip();paintImage(ctx,img,r,0);ctx.restore();
  archPath(ctx,r);ctx.strokeStyle=g;ctx.lineWidth=4;ctx.stroke();archPath(ctx,o);ctx.strokeStyle=alpha(g,.45);ctx.lineWidth=2;ctx.stroke();
  sparkle(ctx,r.x+r.w/2,r.y-14,Math.max(8,r.w*.05),g);
 }
 function inkCover(ctx,img,r,c,tilt){
  var x=r.x+r.w/2,y=r.y+r.h/2,pad=Math.max(8,r.w*.04);
  ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.translate(-x,-y);
  ctx.save();ctx.shadowColor='#1c103040';ctx.shadowBlur=30;ctx.shadowOffsetY=12;panel(ctx,{x:r.x-pad,y:r.y-pad,w:r.w+pad*2,h:r.h+pad*2},'#fffdf8',null,4);ctx.restore();
  paintImage(ctx,img,r,2);ctx.restore();
 }
 function glass(ctx,r,c,radius){
  rect(ctx,r,radius);ctx.fillStyle=alpha('#ffffff',.07);ctx.fill();
  var edge=ctx.createLinearGradient(r.x,r.y,r.x+r.w,r.y+r.h);edge.addColorStop(0,alpha(glow(c),.75));edge.addColorStop(1,alpha(glow(c),.12));ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.stroke();
 }
 function glassCover(ctx,img,r,c,strong){
  var pad=Math.max(10,r.w*.05),f={x:r.x-pad,y:r.y-pad,w:r.w+pad*2,h:r.h+pad*2},g=glow(c);
  ctx.save();ctx.shadowColor=alpha(c.accent,.8);ctx.shadowBlur=strong?90:50;panel(ctx,f,alpha(c.background,.6),null,pad*1.6);ctx.restore();
  glass(ctx,f,c,pad*1.6);paintImage(ctx,img,r,pad*.8);
  // Pixel stars: the brand's square cells next to soft sparkles.
  sparkle(ctx,f.x+f.w*.92,f.y-f.h*.03,Math.max(8,f.w*.06),g);ctx.fillStyle=alpha('#ffffff',.85);var u=Math.max(5,f.w*.03);ctx.fillRect(f.x+f.w+u,f.y+f.h*.1,u,u);ctx.fillRect(f.x-u*2,f.y+f.h*.86,u,u);
 }
 function seal(ctx,label,x,y,R,c){ctx.save();ctx.translate(x,y);ctx.rotate(-.12);ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.fillStyle=alpha(c.accent,.92);ctx.fill();ctx.beginPath();ctx.arc(0,0,R*.82,0,Math.PI*2);ctx.strokeStyle=c.background;ctx.lineWidth=3;ctx.stroke();text(ctx,label,{x:-R,y:-R*.42,w:R*2,h:R},Math.round(R*.62),c.background,'center','Arial',700);ctx.restore();}
 function medal(ctx,label,x,y,d,c){ctx.beginPath();ctx.arc(x,y,d/2,0,Math.PI*2);ctx.fillStyle=c.accent;ctx.fill();ctx.strokeStyle=c.background;ctx.lineWidth=4;ctx.stroke();text(ctx,label,{x:x-d/2,y:y-d*.34,w:d,h:d*.8},Math.round(d*.46),contrast(c.accent),'center','Arial',700);}
 function ornament(ctx,cx,y,w,c){var g=glow(c);ctx.fillStyle=alpha(g,.7);ctx.fillRect(cx-w/2,y-1,w/2-18,2);ctx.fillRect(cx+18,y-1,w/2-18,2);ctx.save();ctx.translate(cx,y);ctx.rotate(Math.PI/4);ctx.fillStyle=g;ctx.fillRect(-7,-7,14,14);ctx.restore();}
 function brush(ctx,x,y,w,c){ctx.save();ctx.lineCap='round';ctx.strokeStyle=alpha(c.accent,.85);ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(x,y+3);ctx.quadraticCurveTo(x+w*.5,y-6,x+w,y);ctx.stroke();ctx.globalAlpha=.5;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x+w*.15,y+12);ctx.quadraticCurveTo(x+w*.6,y+5,x+w*.9,y+10);ctx.stroke();ctx.restore();}
 function drawArt(ctx,model,s,loaded,c,en,font){
  var p=loaded.plan,style=p.style,W=p.width,H=p.height,ink=c.ink,g=glow(c),align=en?'left':'right',rated=s.showRating&&model.rating!==null,title=model.title||(en?'My reading':'قراءتي');
  // A veil keeps the painting calm under text and darkest behind the footer.
  var veil=ctx.createLinearGradient(0,0,0,H);veil.addColorStop(0,alpha(c.background,.12));veil.addColorStop(.5,alpha(c.background,style==='ink'?.3:.42));veil.addColorStop(1,alpha(c.background,.78));ctx.fillStyle=veil;ctx.fillRect(0,0,W,H);
  header(ctx,kindLabel(model,en),c,font,W);
  if(p.single){
   var row=p.items[0],im=row&&row.image,art=loaded.images[0],h=p.heading,r=p.caption,side=s.format==='square',ta=side?align:'center',cx=side?(align==='left'?h.x+120:h.x+h.w-120):W/2;
   if(style==='nebula')glass(ctx,{x:Math.min(h.x,r.x)-28,y:h.y-30,w:Math.max(h.w,r.w)+56,h:r.y+r.h-h.y+44},c,36);
   if(im&&art){
    if(style==='moon')archCover(ctx,art,im,c);
    else if(style==='ink')inkCover(ctx,art,im,c,side?.035:-.03);
    else glassCover(ctx,art,im,c,true);
   }
   if(style==='moon')ornament(ctx,cx,h.y-30,side?220:360,c);
   var big=style==='ink'?(s.format==='story'?96:s.format==='portrait'?76:62):s.format==='story'?62:54;
   fit(ctx,title,h,big,34,ink,ta,font,700);
   var y=r.y,end=r.y+r.h;
   if(rated){
    ratingLine(ctx,model.rating,{x:r.x,y:y+4,w:r.w,h:46},46,ta,!en,ink,rates(c));y+=72;
    if(style==='ink'&&im)seal(ctx,String(model.rating),im.x+im.w-6,im.y+26,side?50:60,c);
   }
   if(model.subtitle&&y+40<end){text(ctx,model.subtitle,{x:r.x,y:y,w:r.w,h:38},25,alpha(ink,.72),ta,font,600);y+=46;}
   if(s.showText&&model.text&&y+40<end){
    if(style==='moon'){text(ctx,'“',{x:r.x,y:y-14,w:r.w,h:100},100,alpha(g,.85),ta,'Georgia, serif',700);y+=58;}
    else if(style==='ink'){brush(ctx,side?(align==='left'?r.x:r.x+r.w-140):W/2-70,y+8,140,c);y+=36;}
    else{pixelRule(ctx,side?r.x:W/2-120,y+8,240,c,.9);y+=30;}
    text(ctx,model.text,{x:r.x,y:y,w:r.w,h:end-y},(style==='ink'?34:32)+(s.format==='story'?6:0),ink,ta,font);
   }
  }else{
   fit(ctx,title,{x:64,y:112,w:952,h:84},style==='ink'?64:50,32,ink,align,font,700);
   text(ctx,model.subtitle,{x:64,y:196,w:952,h:36},24,alpha(ink,.72),align,font,600);
   p.items.forEach(function(row,i){
    var im=row.image,art=loaded.images[i],rank=String(row.item.rank),cap=row.caption;
    if(style==='moon'){archCover(ctx,art,im,c);medal(ctx,rank,im.x+im.w/2,im.y+im.h,Math.min(52,im.w*.32),c);text(ctx,row.item.name,{x:cap.x,y:cap.y+6,w:cap.w,h:cap.h},24,ink,'center',font,600);}
    else if(style==='ink'){inkCover(ctx,art,im,c,i%2?.035:-.035);text(ctx,rank.padStart(2,'0'),{x:cap.x,y:im.y+im.h*.04,w:cap.w,h:im.h*.38},Math.round(im.h*.28),alpha(c.accent,.6),'left','Georgia, serif',700);brush(ctx,cap.x,im.y+im.h*.39,Math.min(90,cap.w),c);fit(ctx,row.item.name,{x:cap.x,y:cap.y+8,w:cap.w,h:cap.h-8},34,22,ink,'left',font,700);}
    else{glassCover(ctx,art,im,c,row.hero);chip(ctx,rank,im.x-12,im.y-12,row.hero?54:40,c);text(ctx,row.item.name,cap,row.hero?30:23,ink,'center',font,row.hero?700:600);}
   });
  }
  drawFooter(ctx,model,s,loaded,c,font);
 }
 function drawExtra(ctx,model,s,loaded,c,en,font){
  var p=loaded.plan,style=p.style,W=p.width,ink=c.ink,g=glow(c),align=en?'left':'right',rated=s.showRating&&model.rating!==null;
  var title=model.title||(en?'My reading':'قراءتي');
  function surface(y){return s.gradient?mix(c.background,c.bottom,Math.max(0,Math.min(1,y/p.height))):c.background;}
  if(p.single){
   var row=p.items[0],im=row&&row.image,art=loaded.images[0];
   if(im&&style==='pixel'){
    var f={x:im.x-30,y:im.y-30,w:im.w+60,h:im.h+60};
    ctx.save();ctx.shadowColor=alpha(c.accent,dark(c)?.7:.3);ctx.shadowBlur=70;panel(ctx,f,alpha(c.accent,.2),null,56);ctx.restore();
    rect(ctx,f,56);ctx.strokeStyle=alpha(g,.65);ctx.lineWidth=4;ctx.stroke();
    pixelImage(ctx,art,im,36);
    sparkle(ctx,f.x+f.w-6,f.y+18,30,g);sparkle(ctx,f.x+f.w+30,f.y-6,10,g);
   }else if(im&&style==='orbit'){
    var cx=im.x+im.w/2,cy=im.y+im.h/2,R=im.w/2,ring=R+46,halo=ctx.createRadialGradient(cx,cy,R*.6,cx,cy,R*1.9);
    halo.addColorStop(0,alpha(c.accent,dark(c)?.55:.25));halo.addColorStop(1,alpha(c.accent,0));ctx.fillStyle=halo;ctx.fillRect(0,0,W,p.footerY);
    ctx.save();ctx.setLineDash([2,16]);ctx.lineCap='round';ctx.lineWidth=6;ctx.strokeStyle=alpha(g,.55);ctx.beginPath();ctx.arc(cx,cy,ring,0,Math.PI*2);ctx.stroke();ctx.restore();
    orb(ctx,art,im,c,true);
    [[-.75,16,g],[2.3,9,ink]].forEach(function(v){ctx.beginPath();ctx.arc(cx+ring*Math.cos(v[0]),cy+ring*Math.sin(v[0]),v[1],0,Math.PI*2);ctx.fillStyle=v[2];ctx.fill();});
    sparkle(ctx,cx+ring*Math.cos(.8),cy+ring*Math.sin(.8),20,g);
   }else if(im){
    var base=p.shelf,cone=ctx.createLinearGradient(0,0,0,base);
    cone.addColorStop(0,alpha(g,.34));cone.addColorStop(1,alpha(g,.04));ctx.fillStyle=cone;
    ctx.beginPath();ctx.moveTo(W/2-70,0);ctx.lineTo(W/2+70,0);ctx.lineTo(im.x+im.w+150,base);ctx.lineTo(im.x-150,base);ctx.closePath();ctx.fill();
    // Reflection: the cover mirrored under the shelf, fading into the page.
    ctx.save();ctx.beginPath();ctx.rect(im.x,base+16,im.w,90);ctx.clip();ctx.translate(0,base*2+32);ctx.scale(1,-1);ctx.globalAlpha=.3;paintImage(ctx,art,im,6);ctx.restore();
    var fade=ctx.createLinearGradient(0,base+16,0,base+106);fade.addColorStop(0,alpha(surface(base),.2));fade.addColorStop(1,surface(base+106));ctx.fillStyle=fade;ctx.fillRect(im.x,base+16,im.w,90);
    cover(ctx,art,im,c,6);plank(ctx,im.x-150,base,im.w+300,c);
   }
   header(ctx,kindLabel(model,en),c,font,W);
   fit(ctx,title,p.heading,60,34,ink,'center',font,700);
   var r=p.caption,y=r.y;
   if(rated){ratingLine(ctx,model.rating,{x:r.x,y:y+4,w:r.w,h:44},44,'center',!en,ink,rates(c));y+=68;}
   if(model.subtitle){text(ctx,model.subtitle,{x:r.x,y:y,w:r.w,h:38},25,alpha(ink,.72),'center',font,600);y+=42;}
   if(s.showText)text(ctx,model.text,{x:r.x,y:y,w:r.w,h:r.y+r.h-y},34,ink,'center',font);
  }else{
   header(ctx,kindLabel(model,en),c,font,W);
   fit(ctx,title,{x:64,y:112,w:952,h:84},50,32,ink,align,font,700);
   text(ctx,model.subtitle,{x:64,y:196,w:952,h:36},24,alpha(ink,.72),align,font,600);
   if(style==='orbit'&&p.items.length>1){
    ctx.save();ctx.setLineDash([3,12]);ctx.lineCap='round';ctx.lineWidth=4;ctx.strokeStyle=alpha(g,.5);ctx.beginPath();
    p.items.forEach(function(row,i){var x=row.image.x+row.image.w/2,y=row.image.y+row.image.h/2;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.stroke();ctx.restore();
   }
   if(style==='shelf')p.shelves.forEach(function(base){plank(ctx,64,base,952,c);});
   p.items.forEach(function(row,i){
    var im=row.image,art=loaded.images[i],rank=String(row.item.rank);
    if(style==='pixel'){pixelImage(ctx,art,im,16);chip(ctx,rank,im.x-10,im.y-10,46,c);}
    else if(style==='orbit'){orb(ctx,art,im,c,row.hero);var size=row.hero?56:44;chip(ctx,rank,im.x+im.w*.85-size/2,im.y+im.h*.15-size/2,size,c);}
    else{cover(ctx,art,im,c,6);chip(ctx,rank,im.x-8,im.y-8,40,c);}
    text(ctx,row.item.name,row.caption,row.hero?30:23,ink,'center',font,row.hero?700:600);
   });
  }
  drawFooter(ctx,model,s,loaded,c,font);
 }
 function drawFeature(ctx,model,s,loaded,c,en,font){
  var p=loaded.plan,W=p.width,h=p.heading,r=p.caption,spot=s.template==='spotlight',journal=s.template==='journal';
  var align=spot?'center':en?'left':'right',ink=c.ink,g=glow(c),art=loaded.images[0],image=p.items[0]&&p.items[0].image;
  var title=model.title||(en?'My reading':'قراءتي'),rated=s.showRating&&model.rating!==null;
  if(journal)dotGrid(ctx,{x:64,y:150,w:W-128,h:p.footerY-180},c);
  if(art&&image){
   if(spot&&!loaded.backdrop){
    ctx.save();ctx.globalAlpha=.26;paintImage(ctx,art,{x:0,y:0,w:W,h:p.height},0);ctx.restore();
    var fade=ctx.createLinearGradient(0,0,0,p.height);
    fade.addColorStop(0,alpha(c.background,.6));fade.addColorStop(.5,alpha(c.background,.8));fade.addColorStop(1,s.gradient?c.bottom:c.background);
    ctx.fillStyle=fade;ctx.fillRect(0,0,W,p.height);
   }
   if(spot){
    var cx=image.x+image.w/2,cy=image.y+image.h/2,halo=ctx.createRadialGradient(cx,cy,image.w*.2,cx,cy,image.w*1.3);
    halo.addColorStop(0,alpha(c.accent,dark(c)?.6:.28));halo.addColorStop(1,alpha(c.accent,0));ctx.fillStyle=halo;ctx.fillRect(0,0,W,p.footerY);
   }else if(!journal)pixelFrame(ctx,image,c);
   cover(ctx,art,image,c,spot?20:16);
   if(spot){sparkle(ctx,image.x+image.w+4,image.y+30,30,g);sparkle(ctx,image.x+image.w+46,image.y,11,g);sparkle(ctx,image.x-6,image.y+image.h-60,18,alpha(g,.85));}
   if(journal){tape(ctx,image.x+image.w-92,image.y-14,132,42,.52,c);tape(ctx,image.x-40,image.y+image.h-30,132,42,.52,c);}
  }
  header(ctx,kindLabel(model,en),c,font,W);
  fit(ctx,title,{x:h.x,y:h.y,w:h.w,h:spot?103:h.h},spot?53:54,34,ink,align,font,700);
  var y=r.y;
  if(rated){var size=spot?46:journal?60:52;ratingLine(ctx,model.rating,{x:r.x,y:y+(spot?10:6),w:r.w,h:size},size,align,!en,ink,rates(c));y+=(spot?68:journal?108:92)+14;}
  if(model.subtitle&&y+44<p.footerY-18){text(ctx,model.subtitle,{x:r.x,y:y,w:r.w,h:38},25,alpha(ink,.72),align,font,600);y+=44;}
  if(s.showText&&model.text){
   if(!spot){for(var k=0;k<3;k++){ctx.fillStyle=alpha(g,.9-k*.3);rect(ctx,{x:en?r.x+k*18:r.x+r.w-12-k*18,y:y+2,w:12,h:12},3);ctx.fill();}y+=30;}
   text(ctx,model.text,{x:r.x,y:y,w:r.w,h:Math.min(r.y+r.h,p.footerY-16)-y},spot?32:35,ink,align,font);
  }
  drawFooter(ctx,model,s,loaded,c,font);
 }
 function drawFooter(ctx,model,s,loaded,c,font,brand){
  var p=loaded.plan,ink=c.ink,y=p.footerY;
  pixelRule(ctx,64,y,952,c,1);
  if(s.showProfile){
   if(loaded.avatar){ctx.save();ctx.beginPath();ctx.arc(96,y+54,31,0,Math.PI*2);ctx.clip();paintImage(ctx,loaded.avatar,{x:65,y:y+23,w:62,h:62});ctx.restore();ctx.beginPath();ctx.arc(96,y+54,35,0,Math.PI*2);ctx.strokeStyle=glow(c);ctx.lineWidth=3;ctx.stroke();}
   var start=loaded.avatar?152:64;
   text(ctx,model.profile.name,{x:start,y:y+(model.profile.handle?22:34),w:600,h:40},27,ink,'left',font,700);
   text(ctx,model.profile.handle?'@'+model.profile.handle:'',{x:start,y:y+61,w:600,h:34},22,alpha(ink,.65),'left','Arial');
  }
  if(p.pages>1)text(ctx,(p.page+1)+' / '+p.pages,{x:786,y:y+36,w:230,h:48},26,ink,'right','Arial',700);
  else if(brand)wordmark(ctx,1016,y+30,46,c,'right');
 }
 function drawPicks(ctx,model,s,loaded,c,en,font){
  var p=loaded.plan,ink=c.ink,a=c.accent,g=glow(c);
  wordmark(ctx,70,50,52,c,'left');
  fit(ctx,model.title||(en?'My picks':'اختياراتي'),{x:330,y:50,w:680,h:60},38,28,ink,'right',font,700);
  if(model.subtitle)text(ctx,model.subtitle,{x:280,y:112,w:730,h:38},22,alpha(ink,.7),'right',font);
  if(p.items.length){
   var hr=p.hero,wash=ctx.createLinearGradient(hr.x,hr.y,hr.x+hr.w,hr.y+hr.h);
   wash.addColorStop(0,alpha(a,dark(c)?.34:.14));wash.addColorStop(1,alpha(a,.04));
   ctx.save();rect(ctx,hr,26);ctx.clip();ctx.fillStyle=wash;ctx.fillRect(hr.x,hr.y,hr.w,hr.h);dotField(ctx,{x:hr.x+hr.w-320,y:hr.y,w:320,h:hr.h},c);ctx.restore();
   rect(ctx,hr,26);ctx.strokeStyle=alpha(g,.4);ctx.lineWidth=2;ctx.stroke();
  }
  p.items.forEach(function(row,i){
   cover(ctx,loaded.images[i],row.image,c,row.role==='hero'?14:12);
   var number=String(row.item.rank).padStart(2,'0');
   if(row.role==='hero'){
    sparkle(ctx,row.image.x+row.image.w+4,row.image.y+16,20,g);
    text(ctx,number,{x:470,y:p.hero.y+p.hero.h*.23,w:490,h:65},p.hero.h<250?38:52,g,'left','Arial',700);
    fit(ctx,row.item.name,row.caption,p.hero.h<250?34:44,26,ink,'left',font,700);
    text(ctx,row.item.rank===1?(en?'My first pick':'اختياري الأول'):(en?'Selected pick':'من اختياراتي'),{x:470,y:p.hero.y+p.hero.h*.76,w:490,h:48},p.hero.h<250?24:30,alpha(ink,.68),'left',font);
   }else{
    var chip={x:row.image.x-14,y:row.image.y-10,w:58,h:42};panel(ctx,chip,a,null,10);
    text(ctx,number,{x:chip.x,y:chip.y+5,w:chip.w,h:36},24,contrast(a),'center','Arial',700);
    text(ctx,row.item.name,row.caption,24,ink,'center',font,600);
   }
  });
  if(!p.items.length)text(ctx,en?'No selections yet':'لا توجد اختيارات بعد',{x:70,y:230,w:940,h:70},32,alpha(ink,.7),'center',font);
  pixelRule(ctx,70,p.footerY,940,c,1);
  if(s.showProfile){
   text(ctx,model.profile.name||'Lorefy',{x:70,y:p.footerY+14,w:620,h:40},26,ink,'left',font,600);
   text(ctx,model.profile.handle?'@'+model.profile.handle:'',{x:70,y:p.footerY+52,w:620,h:35},21,alpha(ink,.68),'left','Arial');
  }
  var count=model.items.length+' '+(en?(model.kind==='list'?'works':'characters'):(model.kind==='list'?'أعمال':'شخصيات'));
  text(ctx,p.pages>1?(p.page+1)+' / '+p.pages+' · '+count:count,{x:700,y:p.footerY+29,w:310,h:44},21,alpha(ink,.7),'right',font);
 }
 function draw(ctx,model,s,loaded,colors,language){
  var painted=artTemplates[loaded.plan.style];if(painted)colors=painted.colors;
  var p=loaded.plan,W=p.width,H=p.height,en=language==='en',font=exportFont(s.font),c=colors,a=c.accent,b=c.background,ink=c.ink,g=glow(c);
  ctx.letterSpacing='0px';ctx.fillStyle=b;if(s.gradient){var wash=ctx.createLinearGradient(0,0,0,H);wash.addColorStop(0,b);wash.addColorStop(1,c.bottom);ctx.fillStyle=wash;}ctx.fillRect(0,0,W,H);
  if(loaded.backdrop){
   paintImage(ctx,loaded.backdrop,{x:0,y:0,w:W,h:H},0);
   var shade=ctx.createLinearGradient(0,0,0,H);shade.addColorStop(0,alpha(b,.86));shade.addColorStop(.45,alpha(b,.8));shade.addColorStop(1,alpha(b,.91));ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
  }else if(painted&&loaded.art)paintImage(ctx,loaded.art,{x:0,y:0,w:W,h:H},0);
  if(painted)return drawArt(ctx,model,s,loaded,c,en,font);
  aura(ctx,W,H,c);
  if(printTemplates[p.style])return drawPrint(ctx,model,s,loaded,c,en,font);
  if(extraTemplates[p.style])return drawExtra(ctx,model,s,loaded,c,en,font);
  if(p.single)return drawFeature(ctx,model,s,loaded,c,en,font);
  if(p.style==='personal-picks')return drawPicks(ctx,model,s,loaded,c,en,font);
  var journal=s.template==='journal',align=en?'left':'right';
  if(journal)dotGrid(ctx,{x:64,y:320,w:W-128,h:p.footerY-340},c);
  header(ctx,kindLabel(model,en),c,font,W);
  fit(ctx,model.title||({work:en?'My reading':'قراءتي',review:en?'My review':'مراجعتي',ranking:en?'Character ranking':'ترتيب الشخصيات',top:en?'My top picks':'اختياراتي',list:en?'My list':'قائمتي'})[model.kind],{x:64,y:128,w:952,h:140},journal?50:54,34,ink,align,font,700);
  text(ctx,model.subtitle,{x:64,y:272,w:952,h:42},24,alpha(ink,.72),align,font);
  p.items.forEach(function(row,i){
   var r=row.image;cover(ctx,loaded.images[i],r,c,journal?10:14);
   if(journal){
    text(ctx,String(row.item.rank).padStart(2,'0'),{x:56,y:r.y+8,w:80,h:60},42,g,'center','Arial',700);
    text(ctx,row.item.name,row.caption,34,ink,'left',font,600);
    pixelRule(ctx,72,row.caption.y+row.caption.h+8,936,c,.45);
   }else{
    var chip={x:r.x-10,y:r.y-10,w:52,h:52};panel(ctx,chip,a,null,14);
    text(ctx,String(row.item.rank),{x:chip.x,y:chip.y+8,w:chip.w,h:40},25,contrast(a),'center','Arial',700);
    text(ctx,row.item.name,row.caption,24,ink,'center',font,600);
   }
  });
  drawFooter(ctx,model,s,loaded,c,font);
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
  var heading=model.heading||({work:en?'Share work':'مشاركة العمل',review:en?'Share review':'مشاركة المراجعة',list:en?'Share list':'مشاركة القائمة',ranking:en?'Share ranking':'مشاركة الترتيب',top:en?'Share picks':'مشاركة الاختيارات'})[model.kind];
  var host=exportMount(root.document,previous),overlay=node('div',{class:'lf-export-overlay'}),dialog=node('section',{class:'lf-export-sheet',role:'dialog',tabindex:'-1','aria-modal':'true','aria-label':heading,dir:en?'ltr':'rtl'});
  var close=node('button',{type:'button','aria-label':en?'Close':'إغلاق',title:en?'Close':'إغلاق'},[icon('X')]);
  var header=node('header',{class:'lf-export-header'},[node('h2',{text:heading}),close]);
  var body=node('div',{class:'lf-export-body'}),preview=node('img',{class:'lf-export-preview',alt:en?'Export preview':'معاينة الصورة الناتجة'}),status=node('p',{class:'lf-export-status',role:'status'}),dimensions=node('bdi',{class:'lf-export-dimensions'});
  var choices=node('div',{class:'lf-export-templates',role:'group','aria-label':en?'Templates':'القوالب'}),single=model.kind==='work'||model.kind==='review';
  var thumbs=[];templates.forEach(function(t){
   var image=node('img',{alt:''}),tile=node('span',{class:'lf-export-template-art'},[icon(t.icon),image]);
   var label=en?(single&&t.workEn||t.en):(single&&t.workAr||t.ar);
   var button=node('button',{type:'button','data-export-template':t.id,'aria-pressed':String(s.template===t.id)},[tile,node('span',{text:label})]);
   button.addEventListener('click',function(){if(s.template!==t.id){s.template=t.id;page=0;changed();}});
   thumbs.push({id:t.id,image:image,button:button});choices.appendChild(button);
  });
  var formatChoices=node('div',{class:'lf-export-formats',role:'group','aria-label':en?'Image size':'مقاس الصورة'});
  [['story',en?'Story':'ستوري','9:16'],['portrait',en?'Post':'منشور','4:5'],['square',en?'Square':'مربع','1:1']].forEach(function(v){
   var button=node('button',{type:'button','data-export-format':v[0]},[node('span',{text:v[1]}),node('bdi',{text:v[2]})]);
   button.addEventListener('click',function(){if(s.format!==v[0]){s.format=v[0];page=0;changed();}});formatChoices.appendChild(button);
  });
  var pageLabel=node('bdi',{}),prev=node('button',{type:'button','aria-label':en?'Previous page':'الصفحة السابقة'},[icon(en?'ChevronLeft':'ChevronRight')]),next=node('button',{type:'button','aria-label':en?'Next page':'الصفحة التالية'},[icon(en?'ChevronRight':'ChevronLeft')]),pages=node('div',{class:'lf-export-pages'},[prev,pageLabel,next]);prev.addEventListener('click',function(){page--;changed();});next.addEventListener('click',function(){page++;changed();});
  var controls=node('div',{class:'lf-export-controls'}),title=node('input',{type:'text',dir:'auto',maxlength:'300','aria-label':en?'Image title':'عنوان الصورة'});title.value=model.title;title.addEventListener('input',function(){model.title=title.value;changed();});
  function field(label,input){return node('label',{class:'lf-export-field'},[node('span',{text:label}),input]);}
  function toggle(label,value,update){var box=node('input',{type:'checkbox',role:'switch'});box.checked=value;box.addEventListener('change',function(){update(box.checked);changed();});return node('label',{class:'lf-export-toggle'},[node('span',{text:label}),box]);}
  var colors=theme(),colorFields=[],themeChoices=node('div',{class:'lf-export-themes',role:'group','aria-label':en?'Colors':'الألوان'});
  [['night',en?'Night':'ليل'],['dawn',en?'Dawn':'فجر'],['app',en?'App':'التطبيق'],['custom',en?'Custom':'مخصص']].forEach(function(v){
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
  // Painted templates keep their own colors, so only the photo backdrop applies to them.
  var gradientToggle=toggle(en?'Gradient background':'خلفية متدرجة',s.gradient,function(v){s.gradient=v;}),paintedNote=node('p',{class:'lf-export-label',text:en?'This design uses the colors of its painting. You can still choose a background photo.':'هذا التصميم يستخدم ألوان لوحته. يمكنك اختيار صورة للخلفية.'});
  var look=[paintedNote,themeChoices,swatches,gradientToggle,node('div',{class:'lf-export-photo-row'},[photo,photoButton,removePhoto]),photoMessage];
  var content=[field(en?'Title':'العنوان',title),node('p',{class:'lf-export-label',text:en?'Font':'الخط'}),fontChoices,toggle(en?'Reader identity':'هوية القارئ',s.showProfile,function(v){s.showProfile=v;})];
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
  [[en?'Frame':'الإطار','LayoutTemplate',[choices]],[en?'Colors':'الألوان','Palette',look],[en?'Text':'النص','Type',content]].forEach(function(tab,i){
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
  body.appendChild(node('div',{class:'lf-export-workspace'},[stage,formatChoices,info]));body.appendChild(tablist);body.appendChild(controls);
  var save=node('button',{type:'button',class:'lf-export-save'},[icon('Download'),node('span',{text:en?'Save image':'حفظ الصورة'})]),share=node('button',{type:'button',class:'lf-export-share'},[icon('Share2'),node('span',{text:en?'Share':'مشاركة'})]),footer=node('footer',{class:'lf-export-footer'},[save,share]);
  dialog.appendChild(header);dialog.appendChild(body);dialog.appendChild(footer);overlay.appendChild(dialog);
  var inert=Array.from(host.children).map(function(n){var value=n.inert;n.inert=true;return {node:n,value:value};});host.appendChild(overlay);
  function current(){try{return !closed&&overlay.isConnected&&scope()===owner&&root.LorefyBackend===backend&&(!backend||backend.client===client);}catch(_){return false;}}
  function closeEditor(){if(closed)return;closed=true;job++;backdrop=lastRender=null;clearTimeout(timer);if(stopAuth)stopAuth();if(url)root.URL.revokeObjectURL(url);overlay.remove();inert.forEach(function(v){v.node.inert=v.value;});dialog.removeEventListener('keydown',keyboard);cache.clear();if(previous&&previous.isConnected)previous.focus();if(active&&active.close===closeEditor)active=null;}
  function keyboard(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!busy)closeEditor();}if(e.key==='Tab'){e.stopPropagation();var list=Array.from(dialog.querySelectorAll('button,input,textarea,summary')).filter(function(n){return !n.disabled&&n.tabIndex>=0&&n.getClientRects().length;});var first=list[0],last=list[list.length-1],focused=root.document.activeElement;if(e.shiftKey&&(focused===first||focused===dialog)){e.preventDefault();last.focus();}else if(!e.shiftKey&&focused===last){e.preventDefault();first.focus();}}}
  close.addEventListener('click',function(){if(!busy)closeEditor();});overlay.addEventListener('click',function(e){if(e.target===overlay&&!busy)closeEditor();});dialog.addEventListener('keydown',keyboard);active={close:closeEditor};dialog.focus();
  if(backend&&backend.onAuth)stopAuth=backend.onAuth(function(){if(!current())closeEditor();});
  function lock(){save.disabled=share.disabled=busy||photoBusy||!file;close.disabled=busy;prev.disabled=busy||page===0;next.disabled=busy||page>=pageCount(model,s)-1;[controls,formatChoices].forEach(function(box){box.querySelectorAll('button,input,textarea').forEach(function(n){n.disabled=busy;});});}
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
   colors=theme();var paletteNow=palette(s,colors);colorFields.forEach(function(f){f.input.value=paletteNow[f.key];});var painted=!!artTemplates[s.template];paintedNote.hidden=!painted;themeChoices.hidden=gradientToggle.hidden=painted;swatches.hidden=painted||s.theme!=='custom';
   themeChoices.querySelectorAll('button').forEach(function(b){var id=b.dataset.exportTheme,v=palette(settings(Object.assign({},s,{theme:id})),colors);b.setAttribute('aria-pressed',String(id===s.theme));b.firstChild.style.background='linear-gradient(135deg,'+v.background+' 0 50%,'+v.accent+' 50% 100%)';});try{root.localStorage.setItem(prefKey,JSON.stringify(s));}catch(_){}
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
