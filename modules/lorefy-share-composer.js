(function(root,factory){var api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.LorefyShareComposer=api;})(typeof window!=='undefined'?window:globalThis,function(root){
 'use strict';
 var templates=[
  {id:'poster',ar:'ملصق',en:'Poster',icon:'Image'},
  {id:'editorial',ar:'جريدة',en:'Editorial',icon:'BookOpen'},
  {id:'ticket',ar:'تذكرة',en:'Ticket',icon:'Ticket'},
  {id:'shelf',ar:'رف',en:'Shelf',icon:'Library'},
  {id:'grid',ar:'شبكة أغلفة',en:'Cover grid',icon:'Grid3x3'},
  {id:'night',ar:'طبعة ليلية',en:'Night print',icon:'Moon'}
 ];
 var aliases={spotlight:'poster',moon:'night',ink:'editorial',nebula:'night',gallery:'grid',journal:'editorial',cinema:'poster',polaroid:'poster',pixel:'grid',orbit:'grid'};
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
  poster:{background:'#efe3d4',bottom:'#dfc9b5',accent:'#8c3d30',ink:'#271c17'},
  editorial:{background:'#f6edd8',bottom:'#e8dcc0',accent:'#9b352b',ink:'#251d19'},
  ticket:{background:'#ebce8f',bottom:'#dcb570',accent:'#65391e',ink:'#291e18'},
  shelf:{background:'#e7dfcc',bottom:'#cfc0a1',accent:'#3d6355',ink:'#27251d'},
  grid:{background:'#1e2624',bottom:'#151d1b',accent:'#d5bc76',ink:'#f7efdf'},
  night:{background:'#151b21',bottom:'#222e37',accent:'#d2ad82',ink:'#f5efe6'}
 };
 var themes={
  night:{background:'#232521',bottom:'#151814',accent:'#f1c58b',ink:'#f8f0df'},
  dawn:{background:'#fbf2df',bottom:'#ecdfc7',accent:'#933828',ink:'#251e1b'}
 };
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
   activityLabel:kind==='recap'?clean(input.activityLabel,100):''
  };
 }
 function settings(value){
  value=value||{};
  var template=Object.hasOwn(aliases,value.template)?aliases[value.template]:value.template;
  var theme=['print','night','dawn','app','custom'].includes(value.theme)?value.theme:value.followTheme===false?'custom':'print';
  if(!templates.some(function(t){return t.id===template;}))template='poster';
  var base=templatePalettes[template];
  return {template:template,
   format:Object.hasOwn(sizes,value.format)?value.format:'portrait',theme:theme,followTheme:theme==='app',gradient:value.gradient!==false,
   background:color(value.background,base.background),bottom:color(value.bottom,base.bottom),accent:color(value.accent,base.accent),ink:color(value.ink,base.ink),
   showProfile:value.showProfile!==false,showRating:value.showRating!==false,showText:value.showText!==false,
   font:fonts.some(function(f){return f.id===value.font;})?value.font:'app',designVersion:'lorefy-print-v1'};
 }
 function palette(s,theme){
  if(s.theme==='app'){
   theme=theme||{};
   var base=templatePalettes[s.template];
   return {background:color(theme.background,base.background),bottom:color(theme.bottom,base.bottom),accent:color(theme.accent,base.accent),ink:color(theme.ink,base.ink)};
  }
  if(s.theme==='custom')return {background:s.background,bottom:s.bottom,accent:s.accent,ink:s.ink};
  return Object.assign({},themes[s.theme]||templatePalettes[s.template]);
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
 function capacity(model,s){
  if(single(model))return 1;
  if(model.kind==='recap')return 6;
  if(model.kind==='ranking'&&s.template==='editorial')return 5;
  return {poster:10,editorial:10,ticket:5,shelf:10,grid:9,night:6}[s.template];
 }
 function pageCount(model,s){return Math.max(1,Math.ceil(model.items.length/capacity(model,s)));}
 function box(x,y,w,h){return {x:x,y:y,w:w,h:h};}
 function recapPlan(p,model,items,template){
  var width=936,top=151,bottom=p.footerY-25,h=bottom-top,n=model.stats.length,gap=12;
  var stripH=items.length?Math.round(Math.min(263,h*.23)):0;
  var r={stats:[],chart:null,frame:null,stub:null};
  p.recap=r;
  function metrics(start,count,x,y,w,height,cols){
   if(!count)return;
   var cellW=(w-gap*(cols-1))/cols,rows=Math.ceil(count/cols),cellH=(height-gap*(rows-1))/rows;
   for(var i=0;i<count;i++)r.stats[start+i]=box(x+i%cols*(cellW+gap),y+Math.floor(i/cols)*(cellH+gap),cellW,cellH);
  }
  function art(list,x,y,w,height,columns){
   if(!list.length)return;
   var rows=Math.ceil(list.length/columns),cellH=(height-gap*(rows-1))/rows,cellW=(w-gap*(columns-1))/columns;
   list.forEach(function(item,i){
    var left=x+i%columns*(cellW+gap),rowY=y+Math.floor(i/columns)*(cellH+gap);
    p.items.push({item:item,image:box(left,rowY,cellW,cellH-40),caption:box(left,rowY+cellH-40,cellW,40)});
   });
  }
  if(template==='poster'){
   var heroH=h*.56,leadW=items.length?405:0,statsX=72+(leadW?leadW+gap:0),statsW=1008-statsX;
   if(items.length)art(items.slice(0,1),72,top,leadW,heroH,1);
   metrics(0,Math.min(1,n),statsX,top,statsW,heroH*.52,1);
   metrics(1,Math.max(0,n-1),statsX,top+heroH*.52+gap,statsW,heroH*.48-gap,items.length?1:Math.min(3,Math.max(1,n-1)));
   var posters=items.slice(1),miniH=posters.length?Math.round(stripH*.64):0;
   art(posters,72,top+heroH+gap,width,miniH,Math.max(1,posters.length));
   var plotY=top+heroH+miniH+(miniH?2:1)*gap;
   r.chart=box(72,plotY,width,bottom-plotY);
  }else if(template==='editorial'){
   var headlines=h*.45,secondary=n>2?h*.12:0;
   metrics(0,Math.min(2,n),72,top,width,headlines,1);
   metrics(2,Math.max(0,n-2),72,top+headlines+gap,width,secondary,Math.max(1,n-2));
   var artY=top+headlines+secondary+(secondary?2:1)*gap;
   art(items,72,artY,width,stripH,Math.max(1,items.length));
   var plotY=artY+(stripH?stripH+gap:0);
   r.chart=box(72,plotY,width,bottom-plotY);
  }else if(template==='ticket'){
   r.frame=box(54,top,972,h);
   r.stub=box(784,top,242,h);
   var heroH=h*.34,plotY=top+heroH+17;
   metrics(0,Math.min(1,n),88,top+23,660,heroH-23,1);
   metrics(1,Math.max(0,n-1),802,top+83,206,h-150,1);
   art(items,88,bottom-stripH-19,660,stripH,Math.max(1,items.length));
   r.chart=box(88,plotY,660,bottom-plotY-(stripH?stripH+29:22));
  }else if(template==='shelf'){
   var ledge=h*.38,artY=top+ledge+18;
   metrics(0,Math.min(1,n),72,top,width,ledge*.61,1);
   metrics(1,Math.max(0,n-1),72,top+ledge*.61+gap,width,ledge*.39-gap,Math.min(3,Math.max(1,n-1)));
   var booksH=stripH?stripH*1.15:0;
   art(items,72,artY,width,booksH,Math.max(1,items.length));
   var plotY=artY+(booksH?booksH+22:0);
   r.chart=box(72,plotY,width,bottom-plotY);
  }else if(template==='grid'){
   var tileH=h-stripH-(stripH?gap:0);
   metrics(0,n,72,top,508,tileH,2);
   r.chart=box(592,top,416,tileH);
   art(items,72,bottom-stripH,width,stripH,Math.max(1,items.length));
  }else{
   var leadH=h*.27,bodyY=top+leadH+gap;
   metrics(0,Math.min(1,n),72,top,width,leadH,1);
   var statW=n>1?320:0;
   metrics(1,Math.max(0,n-1),72,bodyY,statW,bottom-bodyY,1);
   var nextX=72+(statW?statW+gap:0),nextW=1008-nextX,nightArt=stripH?Math.min(h*.34,stripH*1.4):0;
   art(items,nextX,bodyY,nextW,nightArt,Math.min(3,Math.max(1,items.length)));
   var plotY=bodyY+(nightArt?nightArt+gap:0);
   r.chart=box(nextX,plotY,nextW,bottom-plotY);
  }
 }
 function plan(model,s,page){
  var W=1080,H=sizes[s.format][1],count=pageCount(model,s),take=capacity(model,s);
  page=Math.max(0,Math.min(count-1,Math.floor(Number(page)||0)));
  var items=model.items.slice(page*take,(page+1)*take),template=s.template,footerY=H-116;
  var p={width:W,height:H,footerY:footerY,page:page,pages:count,start:page*take,end:page*take+items.length,items:[],style:template};
  if(single(model)){
   // The main text block and the art occupy separate areas, even with long titles.
   var isQuote=model.kind==='quote',hasArt=!!items.length;
   var poster=hasArt&&!isQuote&&template==='poster';
   var tall=H===1920,top=tall?150:130,im,caption;
   if(template==='ticket'){
    p.ticket=box(54,143,972,footerY-165);
    p.stub=box(784,143,242,p.ticket.h);
    var ticketBody=box(88,174,660,p.ticket.h-62);
    if(isQuote){
     im=box(88,footerY-179,86,129);
     caption=box(88,240,660,footerY-443);
    }else if(hasArt&&H>1080){
     var frameH=ticketBody.h-((model.text&&s.showText)?324:240);
     im=box(88,174,660,frameH);
     caption=box(88,im.y+im.h+25,660,ticketBody.y+ticketBody.h-im.y-im.h-25);
    }else if(hasArt){
     im=box(88,204,340,510);
     caption=box(450,202,298,footerY-259);
    }else{
     im=box(88,174,0,0);
     caption=box(88,216,660,footerY-282);
    }
    if(!isQuote&&s.showRating&&model.rating!==null)p.score=box(p.stub.x+21,p.stub.y+p.stub.h*.43,p.stub.w-42,98);
   }else if(isQuote){
    var qSize=tall?210:150,quoteMargin=template==='editorial'?95:template==='night'?76:110;
    var quoteTop=template==='editorial'?352:top+(template==='poster'?140:115);
    im=box(72,footerY-qSize-30,qSize*2/3,qSize);
    caption=box(quoteMargin,quoteTop,W-quoteMargin*2,footerY-185-quoteTop);
   }else if(poster&&H>1080){
    var copyH=(s.showText&&model.text?353:265)+(model.subtitle?44:0);
    var imageH=footerY-158-copyH;
    im=box(73,134,934,imageH);
    caption=box(92,im.y+im.h+24,896,copyH-12);
   }else if(poster){
    im=box(72,143,527,footerY-174);
    caption=box(627,175,381,footerY-204);
   }else if(hasArt&&template==='editorial'){
    var editTop=326,editHeight=footerY-editTop-28;
    im=box(72,editTop,348,editHeight);
    caption=box(454,editTop+24,554,editHeight-48);
   }else if(hasArt&&template==='shelf'){
    var shelfTop=184,deck=footerY-55;
    im=box(72,shelfTop,380,deck-shelfTop-10);
    caption=box(612,shelfTop+36,396,deck-shelfTop-63);
    p.binding=box(452,shelfTop,134,im.h);
    p.deck=deck;
   }else if(hasArt&&template==='grid'){
    var mosaicTop=137,mosaicH=footerY-mosaicTop-30;
    im=box(72,mosaicTop,482,mosaicH);
    caption=box(566,mosaicTop,442,mosaicH);
   }else if(hasArt){
    var nightTop=158,nightH=footerY-nightTop-32;
    im=box(72,nightTop,540,nightH);
    caption=box(628,nightTop,380,nightH);
   }else{
    im=box(72,top,0,0);
    caption=box(72,top+105,936,footerY-top-165);
   }
   p.caption=caption;p.image=im;
   if(hasArt)p.items.push({item:items[0],image:im,caption:caption});
   return p;
  }
  var hasCopy=s.showText&&!!model.text;
  var start=(model.subtitle?344:302)+(hasCopy?76:0),end=footerY-42;
  if(model.kind==='recap'){
   recapPlan(p,model,items,template);
   return p;
  }
  if(template==='editorial'){
   start=335+(model.subtitle?45:0)+(hasCopy?76:0);
   var columns=items.length>5?2:1,rows=Math.ceil(items.length/columns);
   var columnGap=36,colW=(936-columnGap*(columns-1))/columns,rowH=(end-start)/Math.max(1,rows);
   if(columns===2)p.columnRule=box(538,start,4,end-start);
   items.forEach(function(item,i){
    var x=72+Math.floor(i/rows)*(colW+columnGap),y=start+i%rows*rowH;
    var rankSize=H===1920?132:H===1350?96:74,rankW=columns===2?(H===1920?133:96):184;
    var imH=Math.min(rowH-22,columns===2?Math.min(164,rowH*.9):540),imW=Math.min(columns===2?110:300,imH*2/3);
    p.items.push({item:item,image:box(x+colW-imW,y+(rowH-imH)/2,imW,imH),
     caption:box(x+rankW+10,y+9,colW-rankW-imW-24,rowH-18),
     rule:box(x,y,colW,rowH),rankSize:rankSize,rankW:rankW});
   });
   return p;
  }
  if(template==='ticket'){
   var ticketGap=14,pitch=(end-start+28)/Math.max(1,items.length);
   items.forEach(function(item,i){
    var y=start+i*pitch,h=pitch-ticketGap,artW=Math.min(354,(h-20)*.85);
    p.items.push({item:item,ticket:box(54,y,972,h),stub:box(784,y,242,h),
     image:box(78,y+10,artW,h-20),caption:box(102+artW,y+12,652-artW,h-24)});
   });
   return p;
  }
  if(template==='grid'&&items.length){
   var gridColumns=Math.min(items.length,items.length<=4&&H===1920?2:3);
   var gridRows=Math.ceil(items.length/gridColumns);
   var gridTop=(model.title?185:126)+(model.subtitle?42:0)+(hasCopy?69:0),gridGap=12;
   var gridHeight=(end+26-gridTop-(gridRows-1)*gridGap)/gridRows;
   var tileH=gridHeight-46,tileW=(936-(gridColumns-1)*gridGap)/gridColumns;
   items.forEach(function(item,i){
    var column=i%gridColumns,row=Math.floor(i/gridColumns),rowCount=Math.min(gridColumns,items.length-row*gridColumns);
    var x=(W-rowCount*tileW-(rowCount-1)*gridGap)/2+column*(tileW+gridGap);
    var y=gridTop+row*(gridHeight+gridGap);
    p.items.push({item:item,image:box(x,y,tileW,tileH),caption:box(x,y+tileH,tileW,46)});
   });
   return p;
  }
  if(template==='shelf'){
   var perRow=items.length>5?Math.ceil(items.length/2):Math.max(1,items.length);
   var shelfRows=Math.max(1,Math.ceil(items.length/perRow)),pitch=(end-start+14)/shelfRows;
   for(var row=0;row<shelfRows;row++){
    var books=items.slice(row*perRow,(row+1)*perRow),weights=[1,.68,.87,.76,.97];
    var widthUnit=Math.min(246,(924-Math.max(0,books.length-1)*5)/weights.slice(0,books.length).reduce(function(sum,v){return sum+v;},0));
    var widths=books.map(function(_,i){return Math.floor(weights[(i+row)%books.length]*widthUnit);});
    var total=widths.reduce(function(sum,v){return sum+v;},0)+Math.max(0,books.length-1)*5;
    var x=(W-total)/2,floor=Math.round(start+(row+1)*pitch-18);
    books.forEach(function(item,i){
     var spineH=Math.round(Math.min(pitch-40,books.length===1?940:pitch)*[1,.94,.98,.91,.96][(i+row)%5]);
     var spine=box(x,floor-spineH,widths[i],spineH);
     p.items.push({item:item,image:spine,caption:spine,floor:floor});
     x+=widths[i]+5;
    });
   }
   return p;
  }
  if(template==='poster'&&items.length){
   start=264+(model.subtitle?45:0)+(hasCopy?76:0);
   var rest=items.slice(1),gap=9;
   var tileW=Math.min(223,(936-gap*(rest.length-1))/Math.max(1,rest.length));
   var tileH=rest.length?Math.min(H===1080?135:210,tileW*1.5):0;
   var footer=end+20,stripY=footer-tileH-55;
   var heroW=H===1920?642:590,heroH=(rest.length?stripY-24:footer)-start;
   p.items.push({item:items[0],image:box(72,start,heroW,heroH),
    caption:box(72+heroW,start,936-heroW,heroH),lead:true});
   var stripX=(W-rest.length*tileW-(rest.length-1)*gap)/2;
   rest.forEach(function(item,i){
    var x=stripX+i*(tileW+gap);
    p.items.push({item:item,image:box(x,stripY,tileW,tileH),caption:box(x,stripY+tileH,tileW,55)});
   });
   return p;
  }
  if(template==='night'&&items.length){
   start=253+(model.subtitle?44:0)+(hasCopy?76:0);
   var gap=14,columns=(items.length===6||(H!==1920&&items.length>3))?2:1;
   var rows=Math.ceil(items.length/columns),pitch=(end+28-start+gap)/rows;
   items.forEach(function(item,i){
    var row=Math.floor(i/columns),y=start+row*pitch,h=pitch-gap;
    var columnsInRow=Math.min(columns,items.length-row*columns);
    var cellW=(936-(columnsInRow-1)*gap)/columnsInRow,x=72+i%columns*(cellW+gap);
    var artW=Math.min(cellW*.44,h*.94),rankH=Math.min(h*.49,H===1920?200:145);
    p.items.push({item:item,image:box(x,y,artW,h),panel:box(x+artW,y,cellW-artW,h),
     rankBox:box(x+artW+20,y+11,cellW-artW-40,rankH),
     caption:box(x+artW+20,y+rankH+16,cellW-artW-40,h-rankH-26)});
   });
  }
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
 function surface(s,colors,loaded){
  var c=Object.assign({},colors);
  if(s.theme==='print'&&(s.template==='poster'||s.template==='night')){
   var coverColor=sampleCover(loaded.images.find(Boolean));
   if(coverColor){
    var night=s.template==='night';
    c.background=mix(night?'#111518':'#281b16',coverColor,night?.28:.59);
    c.accent=mix('#f4e6c5',coverColor,night?.34:.10);
    if(!night)c.ink='#fff6e7';
   }
  }
  c.ink=contrastInk(c.ink,c.background);
  c.highlight=contrastInk(c.accent,c.background);
  c.rule=mix(c.ink,c.background,.69);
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
 function text(ctx,raw,r,size,ink,align,font,weight,limit,flow){
  var value=clean(raw,4000);
  if(!value||r.w<=0||r.h<size)return 0;
  flow=flow||direction(value,'ltr');
  ctx.direction=flow;ctx.textBaseline='alphabetic';ctx.textAlign=align;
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
  if(lines.length===max&&lines.join(' ').replace(/\s/g,'')!==value.replace(/\s/g,'')){
   var tail=segment(lines[max-1],flow==='rtl'?'ar':'en');
   while(tail.length&&ctx.measureText(tail.join('')+'…').width>r.w)tail.pop();
   lines[max-1]=tail.join('')+'…';
  }
  ctx.fillStyle=ink;
  var x=align==='right'?r.x+r.w:align==='center'?r.x+r.w/2:r.x;
  lines.forEach(function(part,i){ctx.fillText(part,x,r.y+size+i*stride);});
  return lines.length?size+(lines.length-1)*stride:0;
 }
 function printCover(ctx,image,r,c,placeholder,font,lead){
  if(lead)fill(ctx,box(r.x-7,r.y-7,r.w+14,r.h+14),c.ink);
  if(image){coverFit(ctx,image,r);return;}
  fill(ctx,r,mix(c.ink,c.background,.85));
  var glyph=segment(clean(placeholder,80),'ar').find(function(char){return /[\p{L}\p{N}]/u.test(char);});
  if(glyph&&r.w>=45)text(ctx,glyph,box(r.x,r.y+r.h*.28,r.w,r.h*.6),Math.min(84,Math.max(28,Math.floor(r.w*.46))),c.ink,'center',font,700,1);
 }
 function mirror(r,en,side){
  return !en&&side?box(1080-r.x-r.w,r.y,r.w,r.h):r;
 }
 function draw(ctx,model,s,loaded,colors,language){
  var p=loaded.plan,W=p.width,H=p.height,en=language==='en',align=en?'left':'right';
  var c=surface(s,colors,loaded),digits=en?'':'"Lorefy Digits", ',font=digits+exportFont(s.font);
  var num=new Intl.NumberFormat(en?'en':'ar-u-nu-arab',{maximumFractionDigits:2});
  var title=model.title||kindLabel(model,en),label=kindLabel(model,en);
  function rule(x,y,w,color){fill(ctx,box(x,y,w,2),color||c.rule);}
  function type(raw,r,size,options){
   options=options||{};
   return text(ctx,raw,r,size,options.ink||c.ink,options.align||align,options.font||font,options.weight,options.lines,options.flow);
  }
  function display(raw,r,size,options){
   options=options||{};
   var f=options.font||font,alignment=options.align||align,weight=options.weight||700;
   ctx.direction=options.flow||direction(raw,en?'ltr':'rtl');
   ctx.textAlign=alignment;ctx.textBaseline='alphabetic';
   ctx.font=weight+' '+size+'px '+f;
   var measured=ctx.measureText(raw);
   var scale=Math.min(1,r.w/Math.max(1,measured.width),r.h/((measured.actualBoundingBoxAscent||size*.72)+(measured.actualBoundingBoxDescent||0)));
   size=Math.max(22,Math.floor(size*scale));
   ctx.font=weight+' '+size+'px '+f;
   measured=ctx.measureText(raw);
   var ascent=measured.actualBoundingBoxAscent||size*.72,descent=measured.actualBoundingBoxDescent||0;
   var x=alignment==='right'?r.x+r.w:alignment==='center'?r.x+r.w/2:r.x;
   var y=r.y+(r.h+ascent-descent)/2;
   ctx.fillStyle=options.ink||c.ink;
   if(options.outline){
    ctx.strokeStyle=options.outline;ctx.lineWidth=Math.max(2,size*.024);ctx.lineJoin='round';
    ctx.strokeText(raw,x,y);
   }else ctx.fillText(raw,x,y);
  }
  function cover(row,i,lead){
   var r=mirror(row.image,en,true),image=loaded.images[i];
   printCover(ctx,image,r,c,row.item.name||title,font,lead);
   if(s.template==='night'&&image){
    ctx.save();
    ctx.globalCompositeOperation='saturation';
    fill(ctx,r,'#000000');
    ctx.globalCompositeOperation='multiply';
    fill(ctx,r,mix(c.accent,'#b9c4cb',.33));
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=.14;
    fill(ctx,r,c.background);
    ctx.restore();
   }
  }
  function ratingText(){
   var slash=en?' / ':'\u200e / \u200e';
   return num.format(model.rating)+slash+num.format(5);
  }
  function ticketStock(frame,stub){
   var r=mirror(frame,en,true),u=mirror(stub,en,true),x=r.x,y=r.y,right=x+r.w,bottom=y+r.h;
   var seam=en?u.x:u.x+u.w,notch=18;
   var stock=mix(c.background,c.ink,.10);
   ctx.beginPath();
   ctx.moveTo(x+notch,y);
   ctx.lineTo(seam-notch,y);ctx.quadraticCurveTo(seam,y+30,seam+notch,y);
   ctx.lineTo(right-notch,y);ctx.quadraticCurveTo(right-notch,y+notch,right,y+notch);
   ctx.lineTo(right,bottom-notch);ctx.quadraticCurveTo(right-notch,bottom-notch,right-notch,bottom);
   ctx.lineTo(seam+notch,bottom);ctx.quadraticCurveTo(seam,bottom-30,seam-notch,bottom);
   ctx.lineTo(x+notch,bottom);ctx.quadraticCurveTo(x+notch,bottom-notch,x,bottom-notch);
   ctx.lineTo(x,y+notch);ctx.quadraticCurveTo(x+notch,y+notch,x+notch,y);
   ctx.closePath();ctx.fillStyle=stock;ctx.fill();
   ctx.strokeStyle=c.highlight;ctx.lineWidth=3;ctx.stroke();
   for(var py=y+22;py<bottom-22;py+=15)fill(ctx,box(seam-1,py,3,7),c.highlight);
   return u;
  }
  function admit(stub,index,mark,score){
   var x=stub.x+15,w=stub.w-30,y=stub.y,h=stub.h;
   display(en?'ADMIT ONE':'تذكرة دخول',box(x,y+18,w,32),29,{align:'center',ink:c.highlight});
   if(mark)display(mark,box(x,y+42,w,h-75),Math.min(124,h*.51),{align:'center',ink:c.highlight,flow:'ltr'});
   if(score)display(ratingText(),mirror(score,en,true),62,{align:'center',ink:c.highlight,flow:'ltr'});
   var serial=String(index).padStart(6,'0');
   if(!en)serial=serial.replace(/[0-9]/g,function(digit){return num.format(Number(digit));});
   rule(x,y+h-44,w,c.highlight);
   display('№ '+serial,box(x,y+h-40,w,30),24,{align:'center',flow:'ltr'});
  }
  fill(ctx,box(0,0,W,H),c.background);
  if(s.gradient&&(s.theme==='app'||s.theme==='custom')){
   var wash=ctx.createLinearGradient(0,0,0,H);
   wash.addColorStop(0,c.background);wash.addColorStop(1,mix(c.background,c.bottom,.18));
   fill(ctx,box(0,0,W,H),wash);
  }
  if(loaded.backdrop){
   ctx.save();ctx.globalAlpha=.14;coverFit(ctx,loaded.backdrop,box(0,0,W,H));ctx.restore();
  }
  var editorial=s.template==='editorial'&&model.kind!=='recap';
  var grid=s.template==='grid'&&model.kind!=='recap',gridList=grid&&!single(model);
  var night=s.template==='night'&&model.kind!=='recap';
  var newsFont=s.font==='app'?(en?'Georgia, serif':digits+exportFont('serif')):font;
  if(p.recap){
   recapHeader();
  }else if(editorial){
   fill(ctx,box(72,48,936,8),c.ink);
   type(label,box(72,66,530,42),30,{weight:700,ink:c.highlight,lines:1});
   var date=new Intl.DateTimeFormat(en?'en':'ar-u-nu-arab',{month:'short',year:'numeric'}).format(new Date());
   display((en?'ISSUE · ':'عدد · ')+date,mirror(box(628,65,380,34),en,true),26,{align:en?'right':'left',font:font});
   rule(72,112,936,c.ink);
   var wrapSize=H===1920?76:66;
   ctx.font='700 '+wrapSize+'px '+newsFont;
   if(ctx.measureText(title).width>928)type(title,box(76,121,928,177),wrapSize,{font:newsFont,weight:700,lines:2});
   else display(title,box(76,123,928,171),H===1920?128:106,{font:newsFont});
   fill(ctx,box(72,304,936,7),c.highlight);
  }else if(grid){
   var year=new Intl.DateTimeFormat(en?'en':'ar-u-nu-arab',{year:'numeric'}).format(new Date());
   var yearBox=mirror(box(733,45,275,53),en,true);
   display(year,yearBox,64,{align:en?'right':'left',ink:c.highlight,flow:'ltr'});
   type(label,mirror(box(72,49,588,40),en,true),28,{weight:700,lines:1});
   if(gridList&&model.items.length){
    var count=num.format(model.items.length);
    var countLabel=model.kind==='list'?(en?count+' works':count+' أعمال'):(en?'Top '+count:'أفضل '+count);
    display(countLabel,mirror(box(454,47,247,46),en,true),40,{align:en?'right':'left',ink:c.highlight});
   }
   rule(72,108,936,c.highlight);
  }else if(night){
   var bannerH=single(model)?76:model.title?174:120;
   fill(ctx,box(72,43,936,bannerH),mix(c.ink,c.background,.85));
   type(label,box(91,53,898,43),29,{weight:700,ink:c.highlight,lines:1});
   if(!single(model)&&model.title)display(title,box(91,104,898,97),91);
   fill(ctx,box(72,43+bannerH,936,8),c.highlight);
  }else{
   rule(72,58,936,c.highlight);
   type(label,box(72,69,936,48),26,{ink:c.highlight,weight:700,lines:1});
  }
  if(single(model)&&p.ticket){
   var stub=ticketStock(p.ticket,p.stub),panel=mirror(p.caption,en,true);
   admit(stub,model.items[0]?.rank||1,'',p.score);
   if(p.items.length)cover(p.items[0],0,false);
   if(model.kind==='quote'){
    if(s.showText)type(model.text,panel,H===1920?84:64,{weight:700});
    type(title,mirror(box(200,p.footerY-143,548,83),en,true),36,{weight:700,lines:2});
   }else{
    drawCopy(panel,H===1920?82:65,p.score);
   }
  }else if(single(model)){
   var r=mirror(p.caption,en,model.kind!=='quote'),image=mirror(p.image,en,model.kind!=='quote');
   if(model.kind==='quote'){
    var quoteSize=H===1920?86:72;
    if(s.showText)type(model.text,r,quoteSize,{weight:700});
    var workX=p.items.length?image.w+112:72,workW=W-workX-72;
    rule(workX,p.footerY-147,workW);
    type(title,box(workX,p.footerY-128,workW,104),42,{weight:700,lines:2});
    if(p.items.length)printCover(ctx,loaded.images[0],image,c,title,font,false);
   }else{
    if(p.items.length){
     cover(p.items[0],0,s.template==='poster');
     if(p.binding){
      spine(mirror(p.binding,en,true),title,loaded.images[0],0);
      plank(p.deck);
     }
    }
    if(s.template==='poster'){
     fill(ctx,r,c.background);
     drawCopy(r,H===1920?96:H===1350?76:70,false);
    }else if((grid||night)&&p.items.length){
     fill(ctx,r,mix(c.ink,c.background,.88));
     var inset=24;
     drawCopy(box(r.x+inset,r.y+inset,r.w-2*inset,r.h-2*inset),H===1920?80:66,false);
    }else drawCopy(r,H===1920?72:64,false);
   }
  }else if(p.recap){
   drawRecap();
  }else{
   var headingSize=H===1920?76:64;
   if(gridList&&model.title)display(title,box(72,119,936,54),55);
   else if(!editorial&&!gridList&&!night)type(title,box(72,112,936,170),headingSize,s.template==='shelf'?{font:newsFont,align:'center',weight:700,lines:2}:{weight:700,lines:2});
   var subtitleY=gridList?(model.title?176:117):editorial?312:s.template==='poster'||night?230:264;
   if(model.subtitle)type(model.subtitle,box(72,subtitleY,936,50),30,{lines:1});
   if(s.showText&&model.text)type(model.text,box(72,model.subtitle?subtitleY+40:gridList||night?subtitleY:editorial?312:s.template==='poster'?240:271,936,76),30,{lines:2});
   if(p.columnRule)fill(ctx,p.columnRule,c.ink);
   if(s.template==='shelf')drawSpines();
   else p.items.forEach(drawRow);
  }
  rule(72,p.footerY,936);
  type('Lorefy',box(72,p.footerY+18,215,48),28,{align:'left',weight:700,lines:1,font:'Arial'});
  if(p.pages>1){
   var range=num.format(p.start+1)+'–'+num.format(p.end)+(en?' of ':' من ')+num.format(model.items.length);
   type(range,box(290,p.footerY+20,320,48),26,{align:'center',lines:1,flow:en?'ltr':'rtl'});
  }
  if(s.showProfile){
   var readerW=loaded.avatar?348:396;
   var reader=clean(model.profile.name,120),handle=model.profile.handle;
   if(loaded.avatar)coverFit(ctx,loaded.avatar,box(960,p.footerY+18,48,48));
   type(reader,box(612,p.footerY+12,readerW,28),25,{align:'right',lines:1,weight:700});
   if(handle)type('@'+handle,box(612,p.footerY+(reader?42:18),readerW,30),24,{align:'right',lines:1,flow:'ltr',font:'Arial'});
  }
  function drawCopy(r,titleSize,separateScore){
   var y=r.y,stop=r.y+r.h;
   if(!editorial)y+=type(title,box(r.x,y,r.w,stop-y),titleSize,{weight:700,lines:r.w>800?(H===1920?3:2):(H===1920?4:3)})+14;
   if(model.subtitle)y+=type(model.subtitle,box(r.x,y,r.w,stop-y),30,{lines:2})+14;
   if(!separateScore&&s.showRating&&model.rating!==null){
    rule(r.x,y+4,Math.min(r.w,180),c.highlight);y+=12;
    var scoreSize=s.template==='poster'?78:58;
    y+=type(ratingText(),box(r.x,y,r.w,stop-y),scoreSize,{ink:c.highlight,weight:700,flow:'ltr',lines:1})+19;
   }
   if(s.showText)type(model.text,box(r.x,y,r.w,stop-y),model.kind==='post'?42:34);
  }
  function drawRow(row,i){
   var r=mirror(row.caption,en,true),image=mirror(row.image,en,true),rank=num.format(row.item.rank);
   if(editorial){
    var column=mirror(row.rule,en,true);
    rule(column.x,column.y,column.w,c.ink);
    rule(column.x,column.y+column.h-4,column.w);
    var rankLane=mirror(box(row.rule.x,row.rule.y+5,row.rankW,row.rule.h-10),en,true);
    display(rank,rankLane,row.rankSize,{font:newsFont,align:'center',ink:c.highlight,flow:'ltr'});
    cover(row,i,false);
    var size=r.w>350?52:H===1920?39:34;
    var detailHeight=row.item.detail?30:0;
    var nameTop=r.y+Math.max(0,(r.h-size*2.23-detailHeight)/2);
    var used=type(row.item.name,box(r.x,nameTop,r.w,Math.min(r.h,size*2.23+2)),size,{font:newsFont,weight:700,lines:2});
    if(detailHeight&&nameTop+used+detailHeight+4<=r.y+r.h)type(row.item.detail,box(r.x,nameTop+used+4,r.w,detailHeight),24,{lines:1});
    return;
   }
   if(row.ticket){
    admit(ticketStock(row.ticket,row.stub),p.start+i+1,rank);
    cover(row,i,false);
    var cellH=row.item.detail?Math.min(90,r.h-29):r.h;
    var cellY=r.y+(r.h-cellH-(row.item.detail?28:0))/2;
    var titleSize=Math.min(58,Math.floor(cellH/2.23));
    type(row.item.name,box(r.x,cellY,r.w,cellH),titleSize,{weight:700,lines:2});
    if(row.item.detail)type(row.item.detail,box(r.x,cellY+cellH,r.w,28),24,{lines:1});
    return;
   }
   if(row.rankBox){
    cover(row,i,false);
    var panel=mirror(row.panel,en,true),rankBox=mirror(row.rankBox,en,true);
    fill(ctx,panel,mix(c.ink,c.background,.88));
    display(rank,rankBox,H===1920?208:158,{align:align,outline:c.highlight,flow:'ltr'});
    rule(r.x,r.y-3,r.w,c.highlight);
    var size=Math.min(r.w>300?55:40,Math.floor(r.h/2.23)),height=Math.min(r.h,size*2.23+2);
    var nameH=type(row.item.name,box(r.x,r.y+3,r.w,height),size,{weight:700,lines:2});
    if(row.item.detail)type(row.item.detail,box(r.x,r.y+nameH+11,r.w,r.h-nameH-11),25,{lines:1});
    return;
   }
   cover(row,i,row.lead);
   if(row.lead){
    fill(ctx,r,mix(c.ink,c.background,.86));
    var inset=25,y=r.y+r.h*.14,nameY=y+Math.min(155,r.h*.33);
    display(rank,box(r.x+inset,y,r.w-2*inset,Math.min(146,r.h*.30)),H===1920?162:114,{ink:c.highlight,align:'center',flow:'ltr'});
    rule(r.x+inset,nameY,r.w-2*inset,c.highlight);
    var titleW=r.w-2*inset;
    var used=type(row.item.name,box(r.x+inset,nameY+17,titleW,r.y+r.h-nameY-30),H===1920?54:42,{weight:700,lines:4});
    if(row.item.detail)type(row.item.detail,box(r.x+inset,nameY+29+used,titleW,43),26,{lines:1});
    return;
   }
   if(model.kind!=='list'){
    var sx=en?image.x:image.x+image.w-51;
    fill(ctx,box(sx,image.y,51,43),c.background);
    type(rank,box(sx,image.y+1,51,34),26,{align:'center',weight:700,ink:c.highlight,lines:1});
   }
   if(grid||s.template==='poster')fill(ctx,r,c.background);
   type(row.item.name,r,s.template==='poster'?24:30,{align:'center',lines:s.template==='poster'?2:1,weight:700});
  }
  function drawSpines(){
   var planks=new Set();
   p.items.forEach(function(row,i){
    spine(mirror(row.image,en,true),row.item.name,loaded.images[i],i,model.kind==='list'?null:row.item.rank);
    planks.add(row.floor);
   });
   planks.forEach(plank);
  }
  function plank(y){
   fill(ctx,box(57,y,966,9),mix(c.accent,'#aa7144',.66));
   fill(ctx,box(57,y+9,966,18),mix(c.accent,'#533820',.76));
   fill(ctx,box(72,y+27,936,5),c.rule);
  }
  function spine(r,name,image,i,rank){
   var inks=['#3d5146','#8c483b','#dbc8a2','#405469','#886c47','#d9c8ac'];
   var ink=inks[i%inks.length],sample=sampleCover(image);
   if(sample&&s.theme==='print')ink=mix(ink,sample,.24);
   else if(s.theme!=='print')ink=mix(ink,c.accent,.37);
   var edge=mix(ink,'#000000',.18),light=mix(ink,'#ffffff',.12);
   var binding=ctx.createLinearGradient(r.x,0,r.x+r.w,0);
   binding.addColorStop(0,edge);binding.addColorStop(.08,light);binding.addColorStop(.23,ink);
   binding.addColorStop(.90,ink);binding.addColorStop(1,edge);
   var lettering=contrastInk('#fff0d4',ink),cap=Math.min(29,r.h*.075);
   fill(ctx,r,binding);
   fill(ctx,box(r.x,r.y+5,r.w,cap),edge);
   fill(ctx,box(r.x,r.y+cap+10,r.w,2),light);
   fill(ctx,box(r.x,r.y+r.h-cap-12,r.w,2),light);
   fill(ctx,box(r.x,r.y+r.h-cap-5,r.w,cap),edge);
   var tail=rank==null?0:43;
   ctx.save();
   ctx.translate(r.x+r.w/2,r.y+r.h-cap-16-tail);
   ctx.rotate(-Math.PI/2);
   var size=Math.min(57,Math.round(r.w*.50)),width=r.h-2*cap-32-tail;
   type(name,box(0,-size*.69,width,size+4),size,{font:newsFont,align:'center',ink:lettering,weight:700,lines:1});
   ctx.restore();
   if(rank!=null)display(num.format(rank),box(r.x+8,r.y+r.h-cap-58,r.w-16,36),29,{align:'center',ink:lettering,flow:'ltr'});
  }
  function recapHeader(){
   var darkBand=s.template==='editorial'||s.template==='grid'||s.template==='night';
   var headerColor=darkBand?mix(c.ink,c.background,luminance(c.background)>.35?.13:.88):c.background;
   var ink=contrastInk(c.ink,headerColor);
   if(darkBand)fill(ctx,box(72,42,936,91),headerColor);
   else fill(ctx,box(72,43,936,7),c.highlight);
   var heading=mirror(box(90,55,390,65),en,true),period=mirror(box(486,53,504,69),en,true);
   type(label,heading,36,{weight:700,ink:ink,lines:1,font:newsFont});
   display(title,period,70,{align:en?'right':'left',ink:ink,font:newsFont});
   fill(ctx,box(72,132,936,4),c.highlight);
  }
  function drawRecap(){
   var layout=p.recap,template=s.template;
   var stock=layout.frame?mix(c.background,c.ink,.10):c.background;
   var red=luminance(stock)>.33?'#a52a1f':'#ff8471';
   red=contrastInk(s.theme==='print'?red:c.accent,stock);
   if(layout.frame){
    var stub=ticketStock(layout.frame,layout.stub);
    admit(stub,1,'',null);
   }
   layout.stats.forEach(function(logical,i){
    var entry=model.stats[i];
    if(!entry)return;
    var cell=mirror(logical,en,true),hero=i===0||(template==='editorial'&&i===1);
    var background=stock;
    if(template==='grid'||template==='night'||template==='poster'){
     background=mix(c.ink,stock,hero?.86:.93);
     fill(ctx,cell,background);
    }
    var color=contrastInk(red,background),ink=contrastInk(c.ink,background);
    fill(ctx,box(cell.x,cell.y,cell.w,hero?5:2),hero?color:c.rule);
    var value=typeof entry.value==='number'?num.format(entry.value):clean(entry.value,80);
    var size=hero?Math.min(280,logical.h*1.05):Math.min(130,logical.h*.86);
    var inset=logical.w>350?20:10;
    var numberW=(logical.w-2*inset)*(logical.w>350?.54:.43);
    var number=mirror(box(logical.x+inset,logical.y+9,numberW,logical.h-16),en,true);
    var unit=mirror(box(logical.x+inset+numberW+8,logical.y+9,logical.w-2*inset-numberW-8,logical.h-16),en,true);
    display(value,number,size,{ink:color,font:newsFont,flow:'ltr',align:en?'right':'left'});
    var unitSize=hero?(logical.w>600?53:38):28;
    if(logical.w>350)display(clean(entry.label,100),unit,unitSize,{ink:ink,font:newsFont});
    else{
     var units=box(unit.x,unit.y+(unit.h-59)/2,unit.w,59);
     type(entry.label,units,25,{weight:700,ink:ink,lines:2,font:newsFont});
    }
   });
   p.items.forEach(function(row,i){
    var r=mirror(row.image,en,true),caption=mirror(row.caption,en,true);
    if(template==='shelf'){
     spine(box(r.x+2,r.y,r.w-4,r.h+28),row.item.name,loaded.images[i],i);
    }else{
     cover(row,i,false);
     fill(ctx,caption,stock);
     type(row.item.name,box(caption.x+2,caption.y,caption.w-4,caption.h),24,{lines:1,align:'center',weight:700});
    }
   });
   if(template==='shelf'&&p.items.length)plank(p.items[0].caption.y+28);
   var chart=mirror(layout.chart,en,true),bars=model.activity,maximum=Math.max(1,...bars.filter(Number.isFinite));
   if(!bars.length)return;
   var chartStock=template==='grid'||template==='night'?mix(c.ink,stock,.93):stock;
   fill(ctx,chart,chartStock);
   var chartInk=contrastInk(c.ink,chartStock),chartRed=contrastInk(red,chartStock);
   fill(ctx,box(chart.x,chart.y,chart.w,4),chartRed);
   type(model.activityLabel,box(chart.x+9,chart.y+9,chart.w-18,36),27,{ink:chartInk,weight:700,lines:1});
   var plot=box(layout.chart.x+14,chart.y+55,chart.w-28,chart.h-91);
   var plotX=mirror(plot,en,true).x,pitch=plot.w/bars.length,base=plot.y+plot.h;
   [.0,.5,1].forEach(function(level){rule(plotX,base-plot.h*level,plot.w,mix(chartInk,chartStock,.73));});
   bars.forEach(function(value,i){
    if(!Number.isFinite(value))return;
    var h=Math.max(2,plot.h*value/maximum),gutter=Math.min(8,pitch*.27);
    var column=mirror(box(plot.x+i*pitch+gutter/2,base-h,pitch-gutter,h),en,true);
    fill(ctx,column,value===maximum||template==='editorial'?chartRed:mix(chartRed,chartInk,.43));
    if((bars.length<=12&&pitch>=25)||i%5===0){
     display(num.format(i+1),box(column.x+column.w/2-18,base+5,36,24),22,{align:'center',ink:chartInk,flow:'ltr'});
    }
   });
  }
 }
 async function buildFile(input,options,loader,name){
  var model=normalize(input),s=settings(options),doc=root.document,lang=doc.documentElement?.lang==='en'?'en':'ar';
  await loadFonts(doc,s.font,lang==='en');
  var loaded=await loadPage(model,s,0,loader);
  if(s.showProfile&&model.profile.avatar)loaded.avatar=await loader(model.profile.avatar);
  var canvas=doc.createElement('canvas');canvas.width=loaded.plan.width;canvas.height=loaded.plan.height;
  draw(canvas.getContext('2d'),model,s,loaded,palette(s),lang);
  var blob=await new Promise(function(resolve,reject){canvas.toBlob(function(value){if(value)resolve(value);else reject(Error('Empty image'));},'image/png');});
  return new root.File([blob],name,{type:'image/png'});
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
  var saved;
  try{saved=JSON.parse(root.localStorage.getItem(prefKey)||'null');}catch(_){}
  var defaults={template:{ranking:'editorial',list:'shelf',review:'ticket',quote:'editorial',post:'editorial',recap:'editorial'}[model.kind]||(model.subject==='authors'?'editorial':'poster'),font:model.kind==='quote'?'serif':'app'};
  s=settings(Object.assign(defaults,saved));
  var savedTemplate=!!(saved&&saved.template),savedFont=!!(saved&&saved.font);
  var page=0,job=0,file=null,url='',timer=null,busy=false,closed=false,stopAuth=null,cache=new Map(),previous=root.document.activeElement,backdrop=null,photoJob=0,photoBusy=false;
  var heading=model.heading||({work:en?'Share work':'مشاركة العمل',review:en?'Share review':'مشاركة المراجعة',list:en?'Share list':'مشاركة القائمة',ranking:en?'Share ranking':'مشاركة الترتيب',top:en?'Share picks':'مشاركة الاختيارات',quote:en?'Share quote':'مشاركة الاقتباس',post:en?'Share post':'مشاركة المنشور',recap:en?'Share recap':'مشاركة الملخص'})[model.kind];
  var host=exportMount(root.document,previous),overlay=node('div',{class:'lf-export-overlay'}),dialog=node('section',{class:'lf-export-sheet',role:'dialog',tabindex:'-1','aria-modal':'true','aria-label':heading,dir:en?'ltr':'rtl'});
  var close=node('button',{type:'button','aria-label':en?'Close':'إغلاق',title:en?'Close':'إغلاق'},[icon('X')]);
  var header=node('header',{class:'lf-export-header'},[node('h2',{text:heading}),close]);
  var body=node('div',{class:'lf-export-body'}),preview=node('img',{class:'lf-export-preview',alt:en?'Export preview':'معاينة الصورة الناتجة'}),status=node('p',{class:'lf-export-status',role:'status'}),dimensions=node('bdi',{class:'lf-export-dimensions'});
  var choices=node('div',{class:'lf-export-templates',role:'group','aria-label':en?'Templates':'القوالب'});
  var thumbs=[];templates.forEach(function(t){
   var image=node('img',{alt:''}),tile=node('span',{class:'lf-export-template-art'},[icon(t.icon),image]);
   var label=en?t.en:t.ar;
   var button=node('button',{type:'button','data-export-template':t.id,'aria-pressed':String(s.template===t.id)},[tile,node('span',{text:label})]);
   button.addEventListener('click',function(){if(s.template!==t.id){savedTemplate=true;s.template=t.id;page=0;changed();}});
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
  var content=[field(en?'Title':'العنوان',title),node('p',{class:'lf-export-label',text:en?'Font':'الخط'}),fontChoices,toggle(en?'Reader identity':'هوية القارئ',s.showProfile,function(v){s.showProfile=v;})];
  if(single(model)||model.text){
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
    await loadFonts(root.document,s.font,en);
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
   colors=theme();var paletteNow=palette(s,colors);colorFields.forEach(function(f){f.input.value=paletteNow[f.key];});gradientToggle.hidden=s.theme!=='app'&&s.theme!=='custom';swatches.hidden=s.theme!=='custom';
   themeChoices.querySelectorAll('button').forEach(function(b){var id=b.dataset.exportTheme,v=palette(settings(Object.assign({},s,{theme:id})),colors);b.setAttribute('aria-pressed',String(id===s.theme));b.firstChild.style.background='linear-gradient(135deg,'+v.background+' 0 50%,'+v.accent+' 50% 100%)';});
   var stored=Object.assign({},s);
   if(!savedTemplate)delete stored.template;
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
 return {templates:templates,fonts:fonts,normalize:normalize,settings:settings,palette:palette,plan:plan,pageCount:pageCount,loadPage:loadPage,draw:draw,buildFile:buildFile,kindLabel:kindLabel,open:open,currentProfile:currentProfile};
});
