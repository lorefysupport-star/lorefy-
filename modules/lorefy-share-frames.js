/* The share frames the owner picked: 15 for rankings and lists, 9 for reviews and works, 3 for the recap.
   Each frame is drawn in its own small unit space and mirrored for Arabic. Used by lorefy-share-composer.js. */
(function(root,factory){var api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.LorefyShareFrames=api;})(typeof window!=='undefined'?window:globalThis,function(root){
 'use strict';
 var SYSTEM='system-ui, -apple-system, "SF Pro Text", "Segoe UI", Roboto, Arial, sans-serif';
 var FEATHER='M21 3C16 3.2 11.4 5.2 8.6 8.3 6.3 10.9 5.7 14 6.6 17.4c2.3.6 4.4.4 6.3-.6l-.7-1.7c1.7 0 3.3-.6 4.7-1.9l-.9-1.5C18.9 10.5 20.6 7.5 21 3z';
 var GOLD=['#f7d774','#c8921f'],SILVER=['#c3ccd6','#7f8b98'],BRONZE=['#dba077','#9c5a33'],PLAIN=['#8e8e93','#5b5b60'];
 var LIGHT={dark:false,ink:'#111114',muted:'#6e6e76',panel:'#ffffff',line:'#d9dbe1',accent:'#f5a623'};
 var DARK={dark:true,ink:'#ffffff',muted:'#b4b8c2',panel:'rgba(255,255,255,.13)',line:'rgba(255,255,255,.22)',accent:'#f7b733'};
 var LABELS={characters:['الشخصيات','Characters'],works:['الأعمال','Works'],authors:['المؤلفون','Authors'],list:['قائمة','List'],review:['مراجعة','Review'],work:['بطاقة عمل','Work']};
 // Arabic counts 3 to 10 with the plural and more than 10 with the singular.
 var COUNTS={characters:['شخصيات','شخصية','Character','Characters'],works:['أعمال','عملًا','Work','Works'],authors:['مؤلفين','مؤلفًا','Author','Authors']};
 function limit(v,a,b){return Math.max(a,Math.min(b,v));}
 function medalColors(i){return [GOLD,SILVER,BRONZE][i]||PLAIN;}

 // A review that numbers its picks ("1.Tenma / 2.Johan") gets them as chips, like the owner's chosen frames.
 function tagsOf(value){
  var found=[],pattern=/(?:^|[\s\/،,;|(])[0-9٠-٩]{1,2}\s*[.)\-]\s*([^\/\n،,;|0-9٠-٩]{2,60})/g,match;
  while((match=pattern.exec(value)))match[1].split('=').forEach(function(part){
   part=part.trim().replace(/[\s.:()\-]+$/,'');
   if(part.length>1&&part.length<=28&&part.split(/\s+/).length<=4&&!found.includes(part))found.push(part);
  });
  return found.length>1?found.slice(0,6):[];
 }

 function kit(ctx,env,width,height){
  var T=env.tools,model=env.model,s=env.settings,loaded=env.loaded,en=env.en,S=1080/width;
  var flat=s.theme!=='print'?env.colors:null,font=s.font==='app'?SYSTEM:env.font,images=loaded.images;
  var locale=en?'en':'ar-u-nu-arab',num=new Intl.NumberFormat(locale,{maximumFractionDigits:2}),pad=new Intl.NumberFormat(locale,{minimumIntegerDigits:en?2:1,useGrouping:false});
  var covers=model.subject!=='characters'||model.kind==='review'||model.kind==='work'||model.kind==='recap';
  var k={W:width,H:height,en:en,model:model,s:s,n:loaded.plan.items.length,c:LIGHT,
   items:loaded.plan.items.map(function(entry){return entry.item;}),ranked:loaded.plan.ranked,covers:covers,cover:images[0]||null,flat:flat};
  k.t=function(ar,english){return en?english:ar;};
  k.num=function(v){return num.format(v);};
  var group=LABELS[model.kind==='list'?'list':model.kind==='review'||model.kind==='work'?model.kind:model.subject]||LABELS.works;
  k.label=group[en?1:0];
  k.title=model.title||T.kindLabel(model,en);
  k.total=model.items.length;
  var noun=COUNTS[model.kind==='list'?'works':model.subject]||COUNTS.works;
  k.count=num.format(k.total)+(en?' '+noun[k.total===1?2:3]:k.total>10?' '+noun[1]:k.total>2?' '+noun[0]:'');
  k.topLabel=k.ranked?k.t('أفضل ','Top ')+num.format(k.total):en?k.count:k.total>2?k.count:'العدد '+k.count;
  k.year=new Date().getFullYear();
  function X(x,w){return en?x:width-x-w;}
  function R(x,y,w,h){return {x:X(x,w)*S,y:y*S,w:w*S,h:h*S};}
  function side(align){return align==='center'?'center':(align==='end')===en?'right':'left';}

  k.gradient=function(stops,diagonal){
   var g=ctx.createLinearGradient(diagonal?(en?0:1080):0,0,diagonal?(en?1080:0):0,height*S);
   stops.forEach(function(color,i){g.addColorStop(i/(stops.length-1),color);});
   return g;
  };
  // Every frame starts here: the reader's own colours win over the printed ones.
  k.ground=function(tone,paint){
   k.c=tone;
   if(flat){
    var bottom=s.gradient&&(s.theme==='app'||s.theme==='custom')?flat.bottom:flat.background,ink=T.contrastInk(flat.ink,flat.background),dark=T.luminance(flat.background)<.35;
    k.c={dark:dark,ink:ink,muted:T.mix(ink,flat.background,.38),panel:dark?'rgba(255,255,255,.12)':'rgba(255,255,255,.72)',line:T.mix(ink,flat.background,.82),accent:flat.accent};
    ctx.fillStyle=k.gradient([flat.background,bottom]);ctx.fillRect(0,0,1080,height*S);
    return;
   }
   if(Array.isArray(paint)){ctx.fillStyle=k.gradient(paint);ctx.fillRect(0,0,1080,height*S);}
   else paint();
  };
  k.mesh=function(base,blobs){
   ctx.fillStyle=base;ctx.fillRect(0,0,1080,height*S);
   blobs.forEach(function(b){
    var x=X(b[0]*width,0)*S,y=b[1]*height*S,r=b[2]*1080,g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,b[3]);g.addColorStop(1,b[3].slice(0,7)+'00');ctx.fillStyle=g;ctx.fillRect(0,0,1080,height*S);
   });
  };
  k.blur=function(image,veil,fallback){
   if(!image||!T.soften(ctx,image,1080,height*S)){k.mesh(fallback[0],fallback[1]);if(!image)return;}
   ctx.fillStyle=Array.isArray(veil)?k.gradient(veil):veil;ctx.fillRect(0,0,1080,height*S);
  };
  k.box=function(x,y,w,h,r,o){
   o=o||{};var b=R(x,y,w,h);ctx.save();T.round(ctx,b,(r||0)*S);
   if(o.shadow){ctx.shadowColor=o.shadow[2];ctx.shadowBlur=o.shadow[0]*S;ctx.shadowOffsetY=o.shadow[1]*S;}
   if(o.fill){
    var fill=o.fill;
    if(Array.isArray(fill)){fill=ctx.createLinearGradient(b.x,b.y,o.across?b.x+b.w:b.x,o.across?b.y:b.y+b.h);o.fill.forEach(function(color,i){fill.addColorStop(i/(o.fill.length-1),color);});}
    ctx.fillStyle=fill;ctx.fill();
   }
   ctx.shadowColor='transparent';
   if(o.line){ctx.lineWidth=(o.lw||1)*S;ctx.strokeStyle=o.line;ctx.stroke();}
   ctx.restore();
  };
  // The white tile and the glass tile every frame is built from.
  k.tile=function(x,y,w,h,r,o){
   var soft=k.c.dark?null:[9,3,'rgba(20,24,40,.10)'];
   k.box(x,y,w,h,r,Object.assign({fill:k.c.panel,line:k.c.dark?k.c.line:'rgba(20,24,40,.05)',shadow:soft},o));
  };
  k.hair=function(x,y,w,ink,dash){
   var b=R(x,y,w,0);ctx.save();ctx.strokeStyle=ink||k.c.line;ctx.lineWidth=1.1*S;
   if(dash)ctx.setLineDash([5*S,4*S]);
   ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x+b.w,b.y);ctx.stroke();ctx.restore();
  };
  k.rule=function(x,y,h,ink){var b=R(x,y,0,h);ctx.save();ctx.strokeStyle=ink||k.c.line;ctx.lineWidth=1.1*S;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x,b.y+b.h);ctx.stroke();ctx.restore();};
  function setFont(size,o){ctx.font=(o.weight||500)+' '+size+'px '+(o.font||font);}
  k.width=function(raw,size,o){setFont(size*S,o||{});return ctx.measureText(String(raw)).width/S;};
  // One line, centred on cy. Shrinks a little before it is cut.
  k.line=function(raw,x,cy,w,size,o){
   o=o||{};var value=T.clean(raw,300).replace(/\s+/g,' ');
   if(!value||w<=0)return 0;
   if(o.upper&&en)value=value.toUpperCase();
   var px=size*S,room=w*S;
   ctx.direction=o.flow||T.direction(value,en?'ltr':'rtl');ctx.textBaseline='alphabetic';setFont(px,o);
   var wide=ctx.measureText(value).width;
   if(wide>room){
    px*=Math.max(o.min||.74,room/wide);setFont(px,o);
    if(ctx.measureText(value).width>room+1){
     var parts=T.segment(value,en?'en':'ar');
     while(parts.length&&ctx.measureText(parts.join('')+'…').width>room)parts.pop();
     value=parts.join('').trim()+'…';
    }
   }
   var align=side(o.align),b=R(x,0,w,0);
   ctx.textAlign=align;ctx.fillStyle=!o.ink?k.c.ink:flat&&!k.c.dark&&/^rgba\(2\d\d,/.test(o.ink)?k.c.muted:o.ink;
   ctx.fillText(value,align==='right'?b.x+b.w:align==='center'?b.x+b.w/2:b.x,cy*S+px*.35);
   return ctx.measureText(value).width/S;
  };
  k.para=function(raw,x,y,w,h,size,o){
   o=o||{};var align=o.align==='natural'?(T.direction(T.clean(raw,4000),en?'ltr':'rtl')==='rtl'?'right':'left'):side(o.align);
   return T.text(ctx,raw,R(x,y,w,h),size*S,o.ink||k.c.ink,align,o.font||font,o.weight||400,o.lines,o.flow)/S;
  };
  // Largest size that shows the whole text; the smallest one cuts with an ellipsis.
  k.fit=function(raw,w,h,max,min,o){
   o=o||{};var size=max,plan=null;
   for(;;size-=.5){
    plan=T.layout(ctx,raw,R(0,0,w,h),size*S,o.font||font,o.weight||400,o.lines,o.flow);
    if(size<=min||(plan&&plan.lines.length&&!plan.truncated))break;
   }
   return {size:size,height:plan?plan.height/S*1.04:0};
  };
  function place(image,b,focus){
   var w=image.naturalWidth||image.width,h=image.naturalHeight||image.height,scale=Math.max(b.w/w,b.h/h),sw=b.w/scale,sh=b.h/scale;
   ctx.drawImage(image,(w-sw)/2,(h-sh)*focus,sw,sh,b.x,b.y,b.w,b.h);
  }
  // Book covers keep their own shape inside a square slot; faces fill it.
  k.slot=function(x,y,w,h,o){
   if(covers&&!(o&&o.crop)&&w/h>.72){var narrow=h*2/3;return {x:o&&o.start?x:o&&o.end?x+w-narrow:x+(w-narrow)/2,y:y,w:narrow,h:h};}
   return {x:x,y:y,w:w,h:h};
  };
  k.pic=function(i,x,y,w,h,r,o){
   o=o||{};var q=k.slot(x,y,w,h,o),round=o.circle?(covers?Math.min(q.w,q.h)*.14:q.w/2):r||0,b=R(q.x,q.y,q.w,q.h),image=images[i];
   if(o.shadow||o.ring)k.box(q.x-(o.ring?o.ring[0]:0),q.y-(o.ring?o.ring[0]:0),q.w+(o.ring?o.ring[0]*2:0),q.h+(o.ring?o.ring[0]*2:0),round+(o.ring?o.ring[0]:0),{fill:o.ring?o.ring[1]:'#ffffff',shadow:o.shadow});
   ctx.save();T.round(ctx,b,round*S);ctx.clip();
   if(image)place(image,b,covers?.3:limit(.14+(q.w/q.h-1)*.6,.14,.32));
   else{
    ctx.fillStyle=k.c.dark?'#3a3d46':'#dcdfe6';ctx.fillRect(b.x,b.y,b.w,b.h);
    var name=k.items[i]&&k.items[i].name||k.title,glyph=T.segment(T.clean(name,80),'ar').find(function(ch){return /[\p{L}\p{N}]/u.test(ch);});
    if(glyph)k.line(glyph,q.x,q.y+q.h/2,q.w,Math.min(q.w,q.h)*.42,{align:'center',weight:700,ink:k.c.dark?'#c9cdd6':'#7b818d'});
   }
   ctx.restore();
   return q;
  };
  k.turn=function(cx,cy,degrees,paint){
   var x=X(cx,0)*S,y=cy*S;ctx.save();ctx.translate(x,y);ctx.rotate((en?1:-1)*degrees*Math.PI/180);ctx.translate(-x,-y);paint();ctx.restore();
  };
  k.clip=function(x,y,w,h,r,paint){ctx.save();T.round(ctx,R(x,y,w,h),r*S);ctx.clip();paint();ctx.restore();};
  k.disc=function(cx,cy,r,o){k.box(cx-r,cy-r,r*2,r*2,r,o);};
  k.arc=function(cx,cy,r,from,to,lw,ink){
   var x=X(cx,0)*S;ctx.save();ctx.lineWidth=lw*S;ctx.lineCap='round';
   if(Array.isArray(ink)){var g=ctx.createLinearGradient(x-r*S,(cy+r)*S,x+r*S,(cy-r)*S);g.addColorStop(0,ink[0]);g.addColorStop(1,ink[1]);ctx.strokeStyle=g;}else ctx.strokeStyle=ink;
   ctx.beginPath();ctx.arc(x,cy*S,r*S,from*Math.PI/180,to*Math.PI/180);ctx.stroke();ctx.restore();
  };
  k.feather=function(x,cy,size,ink){
   if(typeof root.Path2D!=='function')return;
   var b=R(x,cy-size/2,size,size);ctx.save();ctx.translate(b.x,b.y);ctx.scale(size*S/21,size*S/21);ctx.translate(-1.6,-2);
   ctx.fillStyle=ctx.strokeStyle=ink||k.c.ink;ctx.fill(new root.Path2D(FEATHER));ctx.lineWidth=1.6;ctx.lineCap='round';ctx.stroke(new root.Path2D('M6.6 17.4 2.8 21.2'));ctx.restore();
  };
  k.icon=function(name,x,cy,size,ink,fill){
   var nodes=root.lucide&&root.lucide.icons&&root.lucide.icons[name]&&root.lucide.icons[name][2],b=R(x,cy-size/2,size,size);
   if(!nodes||typeof root.Path2D!=='function')return;
   ctx.save();ctx.translate(b.x,b.y);ctx.scale(size*S/24,size*S/24);ctx.lineWidth=2;ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle=ctx.fillStyle=ink;
   nodes.forEach(function(node){
    var a=node[1],p=new root.Path2D(node[0]==='path'?a.d:undefined);
    if(node[0]==='circle')p.arc(+a.cx,+a.cy,+a.r,0,Math.PI*2);
    if(node[0]==='rect')p.rect(+a.x,+a.y,+a.width,+a.height);
    if(node[0]==='line'){p.moveTo(+a.x1,+a.y1);p.lineTo(+a.x2,+a.y2);}
    if(node[0]==='polygon'||node[0]==='polyline')p.addPath(new root.Path2D('M'+a.points+(node[0]==='polygon'?'z':'')));
    ctx.stroke(p);if(fill)ctx.fill(p);
   });
   ctx.restore();
  };
  // "Lorefy", with the feather and an optional grey note after it. With end, x is the far edge.
  k.brand=function(x,cy,size,o){
   o=o||{};var mark=o.mark===false?0:size*1.25,gap=mark?size*.34:0,word=o.word||'Lorefy',w=k.width(word,size,{weight:o.weight||700,font:SYSTEM}),note=o.note?' • '+(en&&o.upper!==false?o.note.toUpperCase():o.note):'',small=size*(o.small||.8),nw=note?k.width(note,small,{})+2:0,total=mark+gap+w+nw;
   if(o.end)x-=total;else if(o.center)x-=total/2;
   if(mark)k.feather(x,cy,mark,o.featherInk||o.ink);
   k.line(word,x+mark+gap,cy,w+2,size,{weight:o.weight||700,font:SYSTEM,ink:o.ink,flow:'ltr'});
   if(note)k.line(note.trim(),x+mark+gap+w+size*.3,cy,nw,small,{ink:o.noteInk||k.c.muted});
   return total;
  };
  k.pill=function(x,cy,raw,o){
   o=o||{};var size=o.size||14,text=(o.dot?'• ':'')+(o.upper&&en?String(raw).toUpperCase():raw),inset=o.pad||size*.78,w=Math.min(o.max||999,k.width(text,size,{weight:o.weight||500})+inset*2),h=o.h||size*2;
   if(o.end)x-=w;
   k.box(x,cy-h/2,w,h,o.r==null?h/2:o.r,{fill:o.fill===undefined?(k.c.dark?'rgba(255,255,255,.14)':'rgba(120,125,140,.12)'):o.fill,line:o.line===undefined?(k.c.dark?'rgba(255,255,255,.28)':'rgba(120,125,140,.45)'):o.line});
   k.line(text,x+inset*.5,cy,w-inset,size,{align:'center',weight:o.weight||500,ink:o.ink||k.c.ink});
   return w;
  };
  k.chips=function(list,x,y,w,o){
   var size=o.size,h=o.h||size*2,gap=o.gap||size*.6,rows=[[]],used=0;
   list.forEach(function(raw){
    var cw=Math.min(w,k.width(raw,size,{weight:o.weight||500})+size*1.6);
    if(used&&used+cw>w){rows.push([]);used=0;}
    rows[rows.length-1].push([raw,cw]);used+=cw+gap;
   });
   rows=rows.filter(function(row){return row.length;}).slice(0,o.rows||3);
   if(o.paint!==false)rows.forEach(function(row,r){
    var total=row.reduce(function(sum,chip){return sum+chip[1]+gap;},-gap),cx=o.center?x+(w-total)/2:x;
    row.forEach(function(chip){
     k.box(cx,y+r*(h+gap),chip[1],h,h/2,{fill:o.fill===undefined?(k.c.dark?'rgba(255,255,255,.12)':'rgba(120,125,140,.16)'):o.fill,line:o.line||null,shadow:o.shadow});
     k.line(chip[0],cx+size*.5,y+r*(h+gap)+h/2,chip[1]-size,size,{align:'center',weight:o.weight||500,ink:o.ink});cx+=chip[1]+gap;
    });
   });
   return rows.length?rows.length*(h+gap)-gap:0;
  };
  k.star=function(cx,cy,r,ink){
   var x=X(cx,0)*S,y=cy*S;ctx.save();ctx.beginPath();
   for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,d=(i%2?r*.46:r)*S;ctx[i?'lineTo':'moveTo'](x+Math.cos(a)*d,y+Math.sin(a)*d);}
   ctx.closePath();ctx.fillStyle=ctx.strokeStyle=ink;ctx.lineJoin='round';ctx.lineWidth=r*.28*S;ctx.stroke();ctx.fill();ctx.restore();
  };
  k.rated=function(){return s.showRating&&model.rating!==null;};
  k.score=function(){return num.format(model.rating)+(en?' / ':'‎ / ‎')+num.format(5);};
  // The star and score; a frame decides how it is boxed. Nothing is drawn when the reader hides the rating.
  k.rating=function(x,cy,size,o){
   o=o||{};if(!k.rated())return 0;
   var w=k.width(k.score(),size,{weight:o.weight||600}),star=size*.62,inset=o.bare?0:size*.62,total=star*2+size*.42+w+inset*2,h=o.h||size*1.95;
   if(o.center)x-=total/2;if(o.end)x-=total;
   if(!o.bare)k.box(x,cy-h/2,total,h,o.r==null?h*.28:o.r,{fill:o.fill===undefined?(k.c.dark?'rgba(255,255,255,.16)':'#fdeec4'):o.fill,line:o.line===undefined?(k.c.dark?'rgba(255,255,255,.28)':'#efd596'):o.line});
   k.star(x+inset+star,cy,star*.92,o.star||'#f5a623');
   k.line(k.score(),x+inset+star*2+size*.42,cy,w+2,size,{weight:o.weight||600,flow:'ltr',ink:o.ink||(k.c.dark?'#ffffff':'#8a5a0c')});
   return total;
  };
  k.hasReader=function(){return s.showProfile&&!!(model.profile.name||model.profile.handle);};
  k.avatar=function(x,cy,size,ring){
   var b=R(x,cy-size/2,size,size);
   if(ring)k.disc(x+size/2,cy,size/2+ring[0],{fill:ring[1]});
   ctx.save();T.round(ctx,b,size*S/2);ctx.clip();
   if(loaded.avatar)place(loaded.avatar,b,.3);
   else{ctx.fillStyle=k.c.dark?'#565b67':'#cfd3db';ctx.fillRect(b.x,b.y,b.w,b.h);var glyph=T.segment(T.clean(model.profile.name||model.profile.handle,40),'ar')[0];if(glyph)k.line(glyph,x,cy,size,size*.46,{align:'center',weight:700,ink:k.c.dark?'#ffffff':'#565b67'});}
   ctx.restore();
  };
  k.person=function(x,cy,size,w,o){
   o=o||{};if(!k.hasReader())return;
   var name=model.profile.name,handle=model.profile.handle?'@'+model.profile.handle:'',text=o.text||size*.44,gap=size*.28,tx=o.end?x-w:x+size+gap,tw=w-size-gap;
   if(!o.bare)k.avatar(o.end?x-size:x,cy,size,o.ring);else{tx=o.end?x-w:x;tw=w;}
   if(name)k.line(name,tx,handle?cy-text*.62:cy,tw,text,{weight:700,ink:o.ink,align:o.end?'end':'start'});
   if(handle)k.line(handle,tx,name?cy+text*.62:cy,tw,text*.82,{ink:o.muted||k.c.muted,align:o.end?'end':'start',flow:'ltr'});
  };
  // Name and handle side by side; drawn apart so an Arabic name never flips the @.
  k.reader=function(x,cy,w,size,weight){
   var p=model.profile,nw=p.name?Math.min(k.width(p.name,size,{weight:weight}),p.handle?w*.6:w):0;
   if(nw)k.line(p.name,x,cy,nw+1,size,{weight:weight});if(p.handle)k.line('@'+p.handle,x+(nw?nw+7:0),cy,w-(nw?nw+7:0),size*.92,{ink:k.c.muted,flow:'ltr'});
  };
  k.personWidth=function(size,text){
   text=text||size*.44;
   return size*1.28+4+Math.max(k.width(model.profile.name||'',text,{weight:700}),k.width(model.profile.handle?'@'+model.profile.handle:'',text*.82,{}));
  };
  k.rank=function(i){return num.format(k.items[i].rank);};
  k.rank2=function(i){return pad.format(k.items[i].rank);};
  k.place=function(i){return k.items[i].rank-1;};
  // Seal: a scalloped medal. Dot and square: the plainer badges.
  k.medal=function(cx,cy,r,i,shape){
   if(!k.ranked)return;
   var tone=medalColors(k.place(i)),top=k.place(i)<3,x=X(cx,0)*S,y=cy*S;
   if(shape==='seal'&&top){
    var g=ctx.createLinearGradient(x-r*S,y-r*S,x+r*S,y+r*S);g.addColorStop(0,tone[0]);g.addColorStop(1,tone[1]);
    ctx.save();ctx.shadowColor='rgba(0,0,0,.28)';ctx.shadowBlur=4*S;ctx.shadowOffsetY=1.5*S;ctx.beginPath();
    for(var a=0;a<=96;a++){var angle=a/96*Math.PI*2,d=r*S*(1+.055*Math.cos(angle*12));ctx[a?'lineTo':'moveTo'](x+Math.cos(angle)*d,y+Math.sin(angle)*d);}
    ctx.closePath();ctx.fillStyle=g;ctx.fill();ctx.restore();
    k.disc(cx,cy,r*.76,{line:'rgba(255,255,255,.5)',lw:.8});
   }else if(shape==='square')k.box(cx-r,cy-r,r*2,r*2,r*.36,{fill:top?tone:(k.c.dark?'rgba(20,22,30,.62)':'#55565c')});
   else k.disc(cx,cy,r,{fill:shape==='seal'?'#ffffff':tone,shadow:[4,1.5,'rgba(0,0,0,.25)']});
   k.line(k.rank(i),cx-r,cy,r*2,r*1.02,{align:'center',weight:700,flow:'ltr',ink:shape==='seal'&&!top?'#33343a':top?'#211708':'#ffffff'});
  };
  k.barcode=function(x,y,w,h){
   // Decoration only: the bars are drawn from the title and lead nowhere.
   var seed=7,at=0;for(var ch of k.title)seed=(seed*31+ch.codePointAt(0))%2147483647;
   function next(){seed=seed*16807%2147483647;return seed;}
   ctx.save();ctx.fillStyle=k.c.ink;
   while(at<w-5){var bar=1+next()%4*.8,b=R(x+at,y,Math.min(bar,w-at),h);ctx.fillRect(b.x,b.y,b.w,b.h);at+=bar+1.1+next()%3*.8;}
   ctx.restore();
   var code=String(next()).padStart(11,'3').slice(0,11);
   return code;
  };
  k.name=function(i){return k.items[i].name;};
  k.text=s.showText?model.text:'';
  k.tags=k.text&&model.kind==='review'?tagsOf(k.text):[];
  k.tagTitle=/character|شخصي/i.test(k.text)?k.t('أفضل الشخصيات','Top characters'):k.t('أبرز النقاط','Highlights');
  return k;
 }

 /* ── Rankings and lists ── */
 function heading(k,y,size,o){
  // A title that fits stays on one line; otherwise it takes two.
  var x=27,w=o&&o.w||k.W-54;
  if(k.width(k.title,size,{weight:700})<=w*1.12){k.line(k.title,x,y+size*.6,w,size,{weight:700,min:.8});return size*1.3;}
  var f=k.fit(k.title,w,size*2.6,size,size*.6,{weight:700,lines:2});
  k.para(k.title,x,y,w,size*2.7,f.size,{weight:700,lines:2});return f.height+size*.2;
 }
 function foot(k,o){
  o=o||{};var y=k.H-39;k.hair(27,k.H-75,k.W-54);
  k.person(27,y,35,230,{text:16});
  k.brand(k.W-27,y,17.5,{end:true,note:o.note===false?'':k.label,small:.82});
 }
 function bento(k){
  k.ground(LIGHT,['#f3f4f7','#e9eaef']);
  k.brand(27,40,20);k.pill(467,39,k.label,{end:true,dot:true,upper:true,size:13.5,h:28});
  var top=79,bottom=k.H-25,n=k.n,gap=22,many=n>4,more=n>1,reader=k.hasReader(),total=bottom-top-gap*(more?2:1),h3=many?total*.365:more?118:150,rest=total-h3,h1=more?rest*.553:rest,h2=rest-h1,y2=top+h1+gap,y3=bottom-h3;
  function lead(x,w){
   k.tile(x,top,w,h1,22);
   var ih=Math.min(h1-88,more?240:330),iw=Math.min(ih*.935,w-40),iy=top+(h1-ih-62)/2,q=k.pic(0,x+(w-iw)/2,iy,iw,ih,14);
   k.medal(q.x+4,q.y+9,17,0,'seal');
   k.line(k.name(0),x+12,iy+ih+20,w-24,19,{align:'center',weight:700});
   if(k.ranked)k.line(k.t('المركز ','Rank #')+k.rank(0)+(k.place(0)===0?' • '+k.t('اختياري الأول','Top pick'):''),x+12,iy+ih+42,w-24,13.5,{align:'center',ink:k.c.muted,upper:true});
  }
  function title(x,y,w,h){
   k.tile(x,y,w,h,22);
   var f=k.fit(k.title,w-38,h-70,25,15,{weight:700,lines:4});k.para(k.title,x+19,y+20,w-38,h-66,f.size,{weight:700,lines:4});
   k.line(k.topLabel+(k.model.subtitle?' • '+k.model.subtitle:' • '+k.label),x+19,y+h-28,w-38,14.5,{ink:k.c.muted});
  }
  function reader2(x,w){
   k.tile(x,y3,w,h3,22);
   if(h3>190&&w<300){
    if(reader){k.avatar(x+20,y3+50,59,[1.5,'#8f949e']);k.line(k.model.profile.name||'@'+k.model.profile.handle,x+20,y3+100,w-40,20,{weight:700});if(k.model.profile.name&&k.model.profile.handle)k.line('@'+k.model.profile.handle,x+20,y3+124,w-40,16,{ink:k.c.muted,flow:'ltr'});}
    k.hair(x+20,y3+h3-56,w-40);k.brand(x+20,y3+h3-29,17,{note:k.label,small:.74});
   }else{k.person(x+20,y3+h3/2,52,w>300?230:w-30,{text:18});if(w>300||!reader)k.brand(x+w-20,y3+h3/2,17,{end:true,note:w>300?k.label:'',small:.78});}
  }
  if(!more){lead(26,442);if(n){title(26,y3,209,h3);reader2(257,211);}return;}
  lead(26,209);title(257,top,211,h1);
  k.tile(26,y2,442,h2,22);
  var row=Math.min(3,n-1),cell=442/3,ih=h2-60,iw=Math.min(ih*.96,124);
  for(var i=1;i<=row;i++){
   var cx=247+(i-1-(row-1)/2)*(cell-4),iy=y2+(h2-ih-32)/2+1,q=k.pic(i,cx-iw/2,iy,iw,ih,12);
   k.medal(q.x+3,q.y+6,14,i,'seal');k.line(k.name(i),cx-cell/2+4,iy+ih+18,cell-12,15.5,{align:'center',weight:500});
  }
  if(!many)return reader2(26,442);
  k.tile(26,y3,209,h3,22);
  var left=n-4,step=Math.min(40,(h3-26)/Math.max(left,3)),start=y3+(h3-step*left)/2+step/2;
  for(i=4;i<n;i++){
   var cy=start+(i-4)*step;if(k.ranked)k.line(k.rank(i),38,cy,22,14.5,{align:'end',ink:k.c.muted,flow:'ltr'});
   k.pic(i,k.ranked?67:44,cy-12,24,24,5,{});k.line(k.name(i),k.ranked?99:76,cy,k.ranked?128:150,15.5,{});
  }
  reader2(257,211);
 }
 function music(k){
  k.ground(DARK,function(){k.mesh('#1d3f45',[[.05,.05,.75,'#1f5f61ff'],[1,.02,.6,'#4b2733ff'],[.95,.5,.75,'#7d2233ff'],[.05,.95,.7,'#7c2434ff'],[1,1,.7,'#16474fff'],[.45,.62,.35,'#2b2f3acc']]);});
  k.brand(28,40,20);k.pill(459,40,k.label,{end:true,dot:true,upper:true,size:13.5,h:28});
  var n=k.n,rows=Math.ceil(Math.max(0,n-3)/2),from=86,to=k.H-118,avail=to-from;
  var f=limit((avail-92-rows*52)/212,.9,n===1?1.75:n===2?1.3:1.08),step=rows?limit((avail-92-212*f)/rows,48,64):0,y=from+(avail-212*f-92-step*rows)/2;
  function card(i,cx,cy,w,h,turn){
   k.turn(cx,cy,turn,function(){
    var x=cx-w/2,t=cy-h/2,pad=14*f,ih=h-60*f,q;
    k.box(x,t,w,h,16*f,{fill:k.flat?k.c.panel:['rgba(255,255,255,.30)','rgba(255,255,255,.17)'],line:'rgba(255,255,255,.34)',shadow:[18,8,'rgba(0,0,0,.28)']});
    q=k.pic(i,x+pad,t+pad,w-pad*2,ih,10*f);k.medal(x+pad+1,t+pad,(i?17:21)*f,i,'seal');
    k.line(k.name(i),x+6,t+h-25*f,w-12,(i?16:17)*Math.min(f,1.2),{align:'center',weight:600});
   });
  }
  var shift=n===2?62*f:0,mid=y+106*f;
  if(n>2)card(2,243+138*f,mid+17*f,132*f,176*f,6);
  if(n>1)card(1,243+shift-138*f,mid+17*f,132*f,176*f,-6);
  if(n)card(0,243+shift,mid,157*f,208*f,0);
  k.line(k.title,27,y+212*f+42,432,27,{align:'center',weight:700,min:.6});
  for(var i=3;i<n;i++){
   var col=(i-3)%2,last=i===n-1&&!col,x=col?247:28,cy=y+212*f+92+Math.floor((i-3)/2)*step+20;
   if(last&&n===4)x=137;
   k.box(x,cy-21,211,42,21,{fill:k.c.panel,line:k.c.line});
   if(k.ranked)k.line(k.rank(i),x+8,cy,24,15.5,{align:'center',ink:k.c.muted,flow:'ltr'});
   k.pic(i,x+(k.ranked?36:14),cy-13,26,26,5);k.line(k.name(i),x+(k.ranked?70:50),cy,k.ranked?130:150,16.5,{weight:500});
  }
  k.box(28,k.H-94,430,69,34,{fill:k.c.panel,line:k.c.line});
  k.person(43,k.H-59,42,230,{text:18});k.brand(438,k.H-59,20,{end:true});
 }
 function notched(k,y){
  // The ticket's two side cuts and the perforation between them.
  [0,k.W].forEach(function(x){k.disc(x,y,17,{fill:k.edge,line:k.c.dark?'rgba(255,255,255,.2)':'#c9cdd5'});});
  k.hair(22,y,k.W-44,k.c.dark?k.c.line:'#a9adb6',true);
 }
 function stub(k,y,number){
  var code=k.barcode(27,y+35,220,44);k.line(code+' '+number,27,y+93,222,15.5,{font:'ui-monospace, Menlo, Consolas, "Courier New", monospace',flow:'ltr'});
  k.box(405,y+35,62,62,14,{fill:'#0c0c0e'});k.feather(419,y+66,34,'#ffffff');
 }
 function passNumber(k,value){return k.t('رقم ','No. ')+k.num(value)+'-'+(k.en?k.year:new Intl.NumberFormat('ar-u-nu-arab',{useGrouping:false}).format(k.year));}
 function wallet(k){
  k.ground(LIGHT,['#ffffff','#fbfcfd']);
  var n=k.n,edge=k.H-126,number=passNumber(k,k.total);
  k.brand(27,40,25);k.line((k.ranked?k.t('تذكرة الأفضل','Top picks pass'):k.t('تذكرة القائمة','List pass'))+' • '+number,200,40,266,17,{align:'end',ink:k.c.muted,upper:true});k.hair(27,80,440);
  var ih=n>1?118:170,q=n?k.pic(0,467-112*(ih/118),107,112*(ih/118),ih,12,{end:true}):null;
  if(q)k.medal(q.x+4,q.y+8,17,0,'seal');
  var f=k.fit(k.title,q?q.x-50:440,ih-(k.model.subtitle?22:0),33,18,{weight:700,lines:3}),th=f.height+(k.model.subtitle?26:0),ty=107+(ih-th)/2;
  k.para(k.title,27,ty,q?q.x-50:440,ih,f.size,{weight:700,lines:3});
  if(k.model.subtitle)k.line(k.model.subtitle,27,ty+f.height+14,q?q.x-50:440,16,{ink:k.c.muted});
  var top=107+ih+24,bottom=edge-35,cols=n>5?2:1,rows=Math.ceil(n/cols),head=86,h=Math.min(bottom-top,head+rows*76);
  k.box(27,top,440,h,14,{fill:k.flat?k.c.panel:'#ffffff',line:k.c.dark?k.c.line:'#c3c7d0',lw:1.3});
  k.hair(27,top+head,440,k.c.dark?k.c.line:'#c3c7d0');if(k.hasReader())k.rule(247,top,head,k.c.dark?k.c.line:'#c3c7d0');
  k.line(k.t('العدد','Total:'),47,top+29,180,15.5,{ink:k.c.muted,upper:true});k.line(k.count,47,top+55,185,20,{weight:700,upper:true});
  if(k.hasReader()){k.line(k.t('القارئ','Reader:'),267,top+29,180,15.5,{ink:k.c.muted,upper:true});k.reader(267,top+55,188,19,700);}
  var step=(h-head-6)/rows,size=Math.min(44,step*.56);
  k.items.forEach(function(item,i){
   var col=cols>1?i%2:0,row=Math.floor(i/cols),x=cols>1&&col?257:47,w=cols>1?(col?194:196):400,cy=top+head+3+step*(row+.5);
   if(row<rows-1&&!col)k.hair(47,top+head+3+step*(row+1),400,k.c.dark?k.c.line:'#d7dae1');
   if(k.ranked)k.line(k.rank(i),x-3,cy,22,16,{align:'center',ink:k.c.muted,flow:'ltr'});
   k.pic(i,x+(k.ranked?21:0),cy-size/2,size,size,5);k.line(item.name,x+(k.ranked?30:9)+size,cy,w-size-(k.ranked?30:9),16.5,{weight:500});
  });
  notched(k,edge);stub(k,edge,k.en?'NO. '+k.total+'-'+k.year:number);
 }
 function grid(k,dark){
  if(dark)k.ground(DARK,function(){k.mesh('#14233b',[[.1,0,.8,'#1c3a5cff'],[.85,.22,.75,'#8a5a33ff'],[.2,.3,.5,'#2d5a78cc'],[.95,.68,.75,'#6d2440ff'],[.2,1,.9,'#0f1d35ff']]);});
  else k.ground(LIGHT,['#ffffff','#f5f6fa']);
  var n=k.n,y;
  if(dark){k.box(21,21,374,50,13,{fill:k.c.panel,line:k.c.line});k.brand(35,46,17);k.pill(382,46,k.label,{end:true,dot:true,upper:true,size:11.5,h:24});k.line(k.title,21,106,374,25,{align:'center',weight:700,min:.6});y=139;}
  else{k.brand(22,32,17,{featherInk:'#7d828c'});k.pill(395,32,k.label,{end:true,dot:true,upper:true,size:11.5,h:24,line:null});k.line(k.title,21,80,374,25,{align:'center',weight:700,min:.6});y=113;}
  var bottom=k.H-(dark?78:63)-14,rows=Math.ceil(Math.max(0,n-1)/3),gap=13,avail=bottom-y,h1=rows?Math.max(avail*(rows===3?.268:.42),140):avail,h=rows?(avail-h1-gap*rows)/rows:0;
  if(rows&&h>190){h=190;h1=Math.min(avail-(h+gap)*rows,360);}
  function tile(i,x,t,w,th,size){
   k.tile(x,t,w,th,12);
   var ih=th-(size>13?38:35),iw=Math.min(ih,w-(i?24:80)),q=k.pic(i,x+(w-iw)/2,t+9,iw,ih,7),r=i?11:12;
   k.medal(q.x+q.w-r+3,q.y+r-3,r,i,'square');k.line(k.name(i),x+6,t+th-(size>13?15:14),w-12,size,{align:'center',weight:600});
  }
  if(n)tile(0,21,y,374,h1,14.5);
  for(var i=1;i<n;i++){
   var row=Math.floor((i-1)/3),inRow=Math.min(3,n-1-row*3),x=21+((i-1)%3+(3-inRow)/2)*129;
   tile(i,x,y+h1+gap+row*(h+gap),116,h,13);
  }
  if(dark){k.box(21,k.H-78,374,58,15,{fill:k.c.panel,line:k.c.line});k.person(35,k.H-49,36,210,{text:15.5});k.brand(381,k.H-49,17,{end:true});}
  else{k.hair(21,k.H-63,374,k.c.line,true);k.person(21,k.H-32,28,200,{text:14.5});k.brand(395,k.H-32,16.5,{end:true,mark:false,note:k.label,small:.84,weight:600});}
 }
 function editorial(k){grid(k,false);}
 function night(k){grid(k,true);}
 function books(k){
  k.ground(DARK,function(){k.mesh('#3a3350',[[.2,.18,.6,'#a0624cff'],[.95,.2,.7,'#c27a45ff'],[.5,0,.7,'#564a66ff'],[.1,.42,.5,'#c98a52cc'],[.9,.5,.5,'#a25a45cc'],[.5,.75,.9,'#2b3350ff'],[.5,1,.8,'#18233dff']]);});
  var n=k.n;k.brand(208,32,17,{center:true,note:k.label,small:.86,noteInk:'rgba(255,255,255,.72)'});k.hair(26,58,364);
  k.line(k.title,21,94,374,25,{align:'center',weight:700,min:.6});
  var rows=Math.max(0,n-3),foot=58,sheet=rows?limit(rows*43+foot+30,0,395):foot+14,top=k.H-20-sheet,avail=top-132,f=limit((avail-24)/184,.95,n===1?2:n===2?1.25:1.1),y=124+(avail-184*f)/2;
  function face(i,cx,w,h,dy){
   var tone=medalColors(k.place(i)),q=k.slot(cx-w/2,y+dy,w,h);
   k.box(q.x-4,q.y-4,q.w+8,q.h+8,13,{fill:k.ranked?tone:['#ffffff','#dfe3ea'],shadow:[14,6,'rgba(0,0,0,.35)']});
   k.pic(i,cx-w/2,y+dy,w,h,10);k.medal(cx,q.y+q.h+3,i?13:14,i,'dot');k.line(k.name(i),cx-(i?52:63*f),q.y+q.h+29,i?104:126*f,15.5,{align:'center',weight:500});
  }
  var shift=n===2?60*f:0;
  if(n>1)face(1,208+shift-134*f,92*f,104*f,28*f);if(n>2)face(2,208+134*f,92*f,104*f,28*f);if(n)face(0,208+shift,124*f,146*f,0);
  var light=k.flat?k.c:LIGHT,was=k.c;k.box(20,top,376,sheet,20,{fill:k.flat?k.c.panel:['rgba(250,250,253,.93)','rgba(236,238,245,.93)'],shadow:k.flat?null:[16,6,'rgba(0,0,0,.2)']});k.c=light;
  var step=rows?(sheet-foot-22)/rows:0,size=Math.min(34,step*.68);
  for(var i=3;i<n;i++){
   var cy=top+16+step*(i-3+.5);if(k.ranked)k.line(k.rank(i),36,cy,26,16,{align:'center',ink:k.c.muted,flow:'ltr'});
   k.pic(i,66,cy-size/2,size,size,5);k.line(k.name(i),76+size,cy,375-76-size,16.5,{weight:500});if(i<n-1)k.hair(76+size,cy+step/2,375-76-size,k.flat?k.c.line:'#cfd3dc');
  }
  if(rows)k.hair(41,k.H-20-foot,334,k.flat?k.c.line:'#cfd3dc');
  var fy=k.H-20-foot/2-(rows?0:7);k.brand(41,fy,16.5,{note:k.label,small:.84});k.person(375,fy,27,150,{end:true,text:14});k.c=was;
 }
 function neon(k){
  k.ground(DARK,['#0b0b0d','#060607']);
  var n=k.n;k.brand(27,39,19,{word:'LOREFY',note:k.topLabel,small:.94});k.pill(467,39,k.label,{end:true,dot:true,upper:true,size:13.5,h:28});k.hair(27,71,440,'rgba(255,255,255,.2)');
  var y=92+heading(k,92,32)+16,end=k.H-88,rest=Math.max(0,n-3),cols=rest>4?2:rest>1?2:1,rows=Math.ceil(rest/cols),avail=end-y,list=rows?limit(avail*.34,rows*34,rows*44):0,two=n>1,h1=two?(avail-list-(rows?28:0)-16)*.53:Math.min(avail,380),h2=two?avail-list-(rows?28:0)-16-h1:0;
  if(n){
   k.box(27,y,440,h1,13,{fill:k.flat?k.c.panel:['#232428','#1b1c1f'],line:'rgba(255,255,255,.16)'});
   var r=Math.min(h1/2-17,n===1?120:76),cx=467-r-24,cy=y+h1/2;
   if(k.covers)k.pic(0,467-18-(h1-28)*.67,y+14,(h1-28)*.67,h1-28,9,{crop:true});
   else{k.arc(cx,cy,r,0,360,r*.17,'rgba(255,255,255,.12)');k.arc(cx,cy,r,-90,205,r*.17,['#ff2d6f','#ff8a2b']);k.pic(0,cx-r*.8,cy-r*.8,r*1.6,r*1.6,0,{circle:true});}
   var tx=44,tw=(k.covers?467-32-(h1-28)*.67:cx-r-24)-tx;
   if(k.ranked)k.line(k.rank2(0),tx,y+h1-52,100,36,{weight:700,ink:k.flat?k.c.accent:'#ff4d5e',flow:'ltr'});
   k.line(k.name(0)+(k.ranked&&k.place(0)===0?' • '+k.t('الأول','Top pick'):''),tx,y+h1-22,tw,15.5,{ink:k.flat?k.c.ink:'#c9cbd2',upper:true,min:.62});
  }
  for(var i=1;i<Math.min(n,3);i++){
   var w=n===2?440:212,x=i===2?255:27,t=y+h1+16,tone=i===1?['#8f9dab','#2c3036','#1e2024']:['#d98243','#3d2a1e','#2a1e18'];
   k.box(x,t,w,h2,13,{fill:k.flat?k.c.panel:[tone[1],tone[2]],line:tone[0],lw:1.5,shadow:k.flat?null:[10,0,tone[0]+'66']});
   var ih=Math.min(h2-44,w*.48),iw=Math.min(ih,w*.45);k.pic(i,x+w-13-iw,t+12,iw,ih,8,{end:true});
   if(k.ranked)k.line(k.rank2(i),x+15,t+h2-46,70,26,{weight:700,ink:i===1?'#a9b8c6':'#f0964f',flow:'ltr'});k.line(k.name(i),x+15,t+h2-20,w-28,17,{weight:600});
  }
  var ly=y+h1+16+h2+26,step=rows?list/rows:0;
  for(i=3;i<n;i++){
   var col=(i-3)%cols,lx=col?258:27,c=ly+(Math.floor((i-3)/cols)+.5)*step,size=Math.min(32,step*.78);
   if(k.ranked)k.line(k.rank2(i),lx,c,24,16,{ink:k.c.muted,flow:'ltr'});k.pic(i,lx+(k.ranked?28:0),c-size/2,size,size,5);k.line(k.name(i),lx+(k.ranked?37:9)+size,c,cols>1?208-size-(k.ranked?37:9):380,17,{});
  }
  foot(k);
 }
 function gallery(k){
  k.ground(DARK,function(){k.mesh('#7a4ea8',[[0,0,.85,'#5546b8ff'],[.95,.12,.6,'#ef8a6bff'],[0,.45,.7,'#4a86c8ff'],[1,.5,.6,'#8b4fb0ff'],[.55,.92,.6,'#d24d80ff'],[1,1,.7,'#f0875fff'],[0,1,.55,'#5a3fb0ff']]);});
  var n=k.n;k.brand(27,39,18.5,{word:'Lorefy / '+k.label,weight:600});k.pill(459,39,k.topLabel,{end:true,size:13.5,h:27});
  var y=84+heading(k,84,30,{w:432})+8,chips=[k.model.subtitle,k.ranked?k.t('قائمة مرتبة','Ranked list'):k.t('قائمة مختارة','Curated list')].filter(Boolean);
  y+=k.chips(chips,27,y,432,{size:13.5,h:26,gap:9,rows:1,line:'rgba(255,255,255,.34)'})+24;
  var end=k.H-88,rest=Math.max(0,n-3),avail=end-y,top=Math.min(3,n),w=top===1?250:top===2?208:135,h1=rest?limit(avail-rest*41-24,150,w*1.45):Math.min(avail,w*1.3),step=rest?Math.min(58,(avail-h1-22)/rest):0;
  if(!rest)y+=(avail-h1)/2;
  for(var i=0;i<top;i++){
   var x=243-(top*w+(top-1)*14)/2+i*(w+14),q;k.box(x,y,w,h1,13,{fill:'rgba(255,255,255,.22)',line:'rgba(255,255,255,.55)'});
   k.pic(i,x+7,y+7,w-14,h1-44,8,{crop:!k.covers||h1/w>1.2});
   if(k.ranked){k.box(x+7,y+7,30,27,7,{fill:['#f4bf42','#c4cfda','#c98f5e'][k.place(i)]||'#ffffff'});k.line(k.rank2(i),x+7,y+20.5,30,15.5,{align:'center',weight:700,ink:'#2a2118',flow:'ltr'});}
   k.line(k.name(i),x+10,y+h1-18,w-20,15.5,{weight:600});
  }
  for(i=3;i<n;i++){
   var cy=y+h1+22+(i-3+.5)*step,hh=Math.min(46,step-7),left=k.ranked?55:27;if(k.ranked)k.line(k.rank2(i),27,cy,24,15.5,{ink:'rgba(255,255,255,.8)',flow:'ltr'});
   k.box(left,cy-hh/2,459-left,hh,8,{fill:'rgba(255,255,255,.16)',line:'rgba(255,255,255,.34)'});k.pic(i,left+4,cy-hh/2+3,hh-6,hh-6,6);k.line(k.name(i),left+hh+6,cy,390-hh,16.5,{weight:500});
  }
  foot(k,{note:false});
 }
 function minimal(k){
  k.ground(LIGHT,['#f7f7f9','#f1f2f4']);
  var n=k.n,hues=['#5a5fc7','#e8833a','#e8833a','#5a5fc7','#d6337c','#d6337c','#5a5fc7','#c9307f','#e5484d'];
  k.brand(28,39,25);k.line('// '+k.topLabel+' • '+passNumber(k,k.total),190,39,277,16.5,{align:'end',ink:k.c.muted,upper:true});k.hair(27,76,440);
  var y=98+heading(k,98,30)+6;
  if(k.ranked&&n){k.line(k.t('الترتيب: ','Rankings: ')+k.rank2(0)+'—'+k.rank2(n-1),27,y+10,440,15.5,{ink:k.c.muted,upper:true});y+=34;}
  var end=k.H-84,rows=Math.ceil(Math.max(0,n-1)/3),avail=end-y,gap=14,h=rows?Math.min(n<5?210:170,(avail-gap*rows)*(rows===3?.257:.34)):0,h1=rows?avail-(h+gap)*rows:Math.min(avail,330);
  h1=Math.min(h1,n===1?400:n<5?330:280);
  if(n){
   k.tile(27,y,440,h1,13);var ih=h1-20,iw=Math.min(ih,n===1?280:230);k.pic(0,457-iw,y+10,iw,ih,9,{end:true});
   if(k.ranked){k.box(43,y+18,37,28,8,{fill:['#ff4d4f','#e8306b']});k.line(k.rank2(0),43,y+32,37,17,{align:'center',weight:700,ink:'#ffffff',flow:'ltr'});}
   var tw=414-iw-16;k.line(k.name(0),43,y+Math.max(66,h1-50),tw,20,{weight:700,upper:true,min:.6});
   if(k.ranked)k.line(k.t('المركز ','Rank #')+k.rank(0)+(k.place(0)===0?' • '+k.t('اختياري الأول','Top pick'):''),43,y+Math.max(90,h1-25),tw,14.5,{ink:k.c.muted,upper:true});
  }
  for(var i=1;i<n;i++){
   var col=(i-1)%3,x=27+col*151,t=y+h1+gap+Math.floor((i-1)/3)*(h+gap),size=Math.min(h-40,92);k.tile(x,t,138,h,11);
   if(k.ranked)k.line(k.rank2(i),x+11,t+20,44,16.5,{weight:700,ink:k.flat?k.c.accent:hues[i-1],flow:'ltr'});
   k.pic(i,x+129-size,t+9,size,size,7,{end:true});k.line(k.name(i),x+11,t+h-18,118,15,{weight:500});
  }
  k.hair(27,k.H-66,440);k.line('LOREFY'+(k.hasReader()&&k.model.profile.handle?'  //  @'+k.model.profile.handle:''),27,k.H-34,250,14.5,{ink:k.c.muted,flow:'ltr'});k.person(467,k.H-34,30,190,{end:true,text:15.5});
 }
 function barHead(k){k.brand(28,40,20);var w=k.width('Lorefy',20,{weight:700})+42;k.line('•',28+w-4,40,12,20,{weight:700});k.line(k.title,28+w+12,40,k.W-67-w,20,{weight:700,min:.5});k.hair(27,75,k.W-54);}
 function pyramid(k){
  k.ground(LIGHT,['#f4f3ee','#eeede6']);barHead(k);
  var n=k.n,sizes=[],left=n;for(var r=1;left>0;r++){sizes.push(Math.min(r,left));left-=r;}
  var weights=[163,127,113,101].slice(0,sizes.length),sum=weights.reduce(function(a,b){return a+b;},0),gap=14,top=96,avail=k.H-88-top-gap*(sizes.length-1),unit=Math.min(avail/sum,2.1),widths=[206,146,138,100],y=top+(avail-unit*sum)/2,i=0;
  sizes.forEach(function(count,row){
   var h=weights[row]*unit,w=Math.min(widths[row]*Math.max(1,Math.min(unit,1.7)),(440-13*(count-1))/count,row?220:400);
   for(var c=0;c<count;c++,i++){
    var x=247-(count*w+(count-1)*13)/2+c*(w+13),name=row>2?14:row?14.5:16;k.tile(x,y,w,h,9);
    k.pic(i,x+5,y+5,w-10,h-(row?32:38),6);
    if(k.ranked){var b=row?21:27;k.box(x+10,y+10,b*1.12,b,6,{fill:i<3?[['#e3a93c','#d39326'],['#d5d9de','#b9c0c8'],['#d9743f','#c25f2c']][i]:'rgba(235,236,238,.92)'});k.line(k.rank2(i),x+10,y+10+b/2,b*1.12,row?13:15,{align:'center',weight:600,ink:i===2?'#ffffff':'#2b2620',flow:'ltr'});}
    var mark=i===0&&k.ranked&&k.place(0)===0?' • '+k.t('الأول','TOP PICK'):'',nw=mark?k.width(mark,name*.92,{weight:600}):0,own=Math.min(k.width(k.name(i),name,{weight:600}),w-14-nw),sx=x+(w-own-nw)/2;
    k.line(k.name(i),sx,y+h-(row?14:17),own+1,name,{weight:600});if(mark)k.line(mark.trim(),sx+own+4,y+h-17,nw,name*.92,{weight:600,ink:k.flat?k.c.accent:'#c25f2c'});
   }
   y+=h+gap;
  });
  foot(k);
 }
 function bars(k){
  k.ground(DARK,['#0d111b','#0a0d15']);barHead(k);
  var n=k.n,top=98,avail=k.H-86-top,step=Math.min(avail/Math.max(n,1),86),h=step*.82,y=top+(avail-step*n)/2;
  k.items.forEach(function(item,i){
   var t=y+i*step,cy=t+h/2,w=k.ranked?432*(1-.545*Math.pow(i/Math.max(9,n-1),.8)):432,place=k.place(i),tone=place===0?['#6b5220','#4d3c1b','#f3c24e']:place===2?['#4f3a30','#3a2e2a','#c98f68']:['#3b4250','#2a303c','#667084'],size=h*.7;
   if(!k.ranked)tone=['#3b4250','#2a303c','#667084'];
   k.box(27,t,432,h,9,{fill:k.flat?'rgba(128,128,128,.14)':'#171b25'});k.box(27,t,w,h,9,{fill:k.flat?k.c.panel:[tone[0],tone[1]],line:tone[2],lw:1.5,shadow:place===0&&k.ranked?[9,0,'rgba(243,194,78,.5)']:null});
   if(k.ranked)k.line(k.rank2(i),38,cy,28,17,{ink:k.flat?k.c.muted:place===0?'#f3c24e':place===2?'#e0a27a':k.c.muted,flow:'ltr',align:'center'});
   var x=k.ranked?73:40;k.pic(i,x,cy-size/2,size,size,0,{circle:true});
   var nx=x+size+11,mark=place===0&&k.ranked?' • '+k.t('الأول','TOP PICK'):'',room=(k.ranked?Math.max(w,300):432)+27-nx-12,mw=mark?k.width(mark,15.5,{weight:600}):0,own=Math.min(k.width(item.name,17.5,{weight:500}),room-mw);
   k.line(item.name,nx,cy,own+1,17.5,{weight:500});if(mark)k.line(mark.trim(),nx+own+5,cy,mw,15.5,{weight:600,ink:k.flat?k.c.accent:'#f3c24e'});
  });
  foot(k,{note:false});
 }
 function mosaic(k){
  k.ground(LIGHT,['#ffffff','#ffffff']);barHead(k);
  var n=k.n,top=101,bottom=k.H-99,gap=13,rows=n>6?3:n>3?2:1,weights=[286,136,100].slice(0,rows),sum=weights.reduce(function(a,b){return a+b;},0),unit=(bottom-top-gap*(rows-1))/sum;
  function cell(i,x,y,w,h,size){
   k.pic(i,x,y,w,h,12,{crop:true});
   k.clip(x,y,w,h,12,function(){k.box(x,y+h*.45,w,h*.56,0,{fill:['rgba(0,0,0,0)','rgba(0,0,0,.72)']});});
   var big=size>20,ny=y+h-(big?20:13);if(k.ranked)k.line(k.rank2(i),x+(big?13:10),ny-(big?30:20),80,size,{weight:big?700:600,ink:big?'#f5b93c':'#ffffff',flow:'ltr'});
   var mark=i===0&&k.ranked&&k.place(0)===0?' • '+k.t('الأول','TOP PICK'):'',fs=big?17.5:14.5,mw=mark?k.width(mark,fs*.92,{weight:600}):0,own=Math.min(k.width(k.name(i),fs,{weight:600}),w-22-mw);
   k.line(k.name(i),x+(big?13:10),ny,own+1,fs,{weight:600,ink:'#ffffff'});if(mark)k.line(mark.trim(),x+18+own,ny,mw,fs*.92,{weight:600,ink:'#f5b93c'});
  }
  var h=286*unit,y=top;
  if(n===1)cell(0,27,y,440,h,30);
  else if(n===2){cell(0,27,y,289,h,30);cell(1,329,y,138,h,16);}
  else if(n){cell(0,27,y,289,h,30);cell(1,329,y,138,(h-gap)/2,16);cell(2,329,y+(h+gap)/2,138,(h-gap)/2,16);}
  function row(from,to,height){var count=to-from,w=(440-gap*(count-1))/count;for(var i=from;i<to;i++)cell(i,27+(i-from)*(w+gap),y,w,height,16);}
  y+=h+gap;if(n>3)row(3,Math.min(6,n),136*unit);
  y+=136*unit+gap;if(n>6)row(6,Math.min(10,n),100*unit);
  foot(k);
 }
 function slices(k){
  k.ground(DARK,['#10141d','#0b0e15']);
  var n=k.n;k.brand(27,39,20,{note:k.topLabel,small:.9});k.hair(27,71,440);
  var y=98+heading(k,98,30)+8,first=Math.min(4,n),rest=n-first,rows=Math.ceil(rest/2),end=k.H-99,avail=end-y,step=rows?55:0,h=avail-(rows?rows*step+16:0),gap=5.5,w=first?(440-gap*(first-1))/first:0;
  if(rows&&h>370){step=limit((avail-370-16)/rows,55,68);h=avail-rows*step-16;}
  for(var i=0;i<first;i++){
   (function(x,i){
    k.pic(i,x,y,w,h,12,{crop:true});k.clip(x,y,w,h,12,function(){k.box(x,y+h*.45,w,h*.56,0,{fill:['rgba(8,10,18,0)','rgba(8,10,18,.9)']});});k.box(x,y,w,h,12,{line:'rgba(255,255,255,.3)'});
    var f=k.fit(k.name(i),w-20,42,17,12.5,{weight:600,lines:2}),ty=y+h-14-f.height;
    k.para(k.name(i),x+11,ty,w-18,46,f.size,{weight:600,lines:2,ink:'#ffffff'});
    if(k.ranked)k.line(k.rank2(i),x+11,ty-15,60,26,{weight:700,flow:'ltr',ink:['#f0bd45','#b9c6d4','#e0945c'][k.place(i)]||'#a9b6c8'});
   })(27+i*(w+gap),i);
  }
  for(i=first;i<n;i++){
   var col=(i-first)%2,x=col?252:27,cy=y+h+16+Math.floor((i-first)/2)*step+step/2,hh=Math.min(50,step-11);
   k.box(x,cy-hh/2,215,hh,9,{fill:k.flat?k.c.panel:'#1f2430'});if(k.ranked)k.line((k.en?'#':'')+k.rank(i),x+8,cy,30,15.5,{align:'center',ink:k.c.muted,flow:'ltr'});
   k.pic(i,x+(k.ranked?39:10),cy-16,32,32,0,{circle:true});k.line(k.name(i),x+(k.ranked?79:50),cy,k.ranked?128:155,16,{weight:500});
  }
  foot(k);
 }
 function timeline(k){
  k.ground(LIGHT,['#f8f7f2','#f3f2ec']);
  var n=k.n;k.brand(27,39,18.5,{word:'Lorefy / '+k.label,weight:600,featherInk:'#857763'});if(k.model.subtitle)k.pill(459,39,k.model.subtitle,{end:true,size:13.5,h:28,max:170,ink:k.c.muted});k.hair(27,71,432);
  var y=98+heading(k,98,30,{w:432})+14,end=k.H-90,rest=n-1,avail=end-y,big=limit(43+(avail-480)/10,40,n===1?120:58),step=rest?Math.min(62,(avail-big*2-34)/rest):0,r=limit(step*.6,23,33),axis=243,line=k.flat?k.c.line:'#cfcbbf',start=y+big;
  if(!rest)start=y+avail/2-30;else start+=Math.max(0,(avail-big*2-20-step*rest)/2-14);
  if(rest>0)k.rule(axis,start,big+20+step*(rest-.5),line);
  if(n){
   k.disc(axis,start,big+4,{fill:k.ranked?['#f0c75e','#c99a2e']:line,shadow:[10,4,'rgba(60,50,20,.2)']});k.disc(axis,start,big+1.5,{fill:'#ffffff'});
   if(k.covers){k.disc(axis,start,big-1,{fill:'#e9e6dc'});k.pic(0,axis-big*.75,start-big*.78,big*1.5,big*1.56,5);}else k.pic(0,axis-big+1,start-big+1,big*2-2,big*2-2,0,{circle:true});
   var tx=axis+big+14,tw=467-tx;
   if(k.ranked){k.box(tx,start-32,34,25,7,{fill:['#eac25a','#d9aa3a']});k.line(k.rank2(0),tx,start-19.5,34,16,{align:'center',weight:700,ink:'#3a2a05',flow:'ltr'});}
   k.line(k.name(0),tx,start+7,tw,17.5,{weight:700,min:.62});if(k.ranked)k.line(k.t('المركز ','Rank #')+k.rank(0),tx,start+28,tw,15.5,{ink:k.c.muted});
  }
  for(var i=1;i<n;i++){
   var cy=start+big+20+(i-.5)*step,left=i%2===1,cx=left?axis-r-20:axis+r+20,ring=k.ranked&&k.place(i)===1?'#a9b7c6':k.ranked&&k.place(i)===2?'#cf8d55':line;
   k.hair(left?cx:axis,cy,Math.abs(cx-axis),line);k.disc(axis,cy,5,{fill:ring});
   k.disc(cx,cy,r+3,{fill:ring});k.disc(cx,cy,r+1.6,{fill:'#ffffff'});if(k.covers){k.disc(cx,cy,r,{fill:'#e9e6dc'});k.pic(i,cx-r*.75,cy-r*.8,r*1.5,r*1.6,3);}else k.pic(i,cx-r,cy-r,r*2,r*2,0,{circle:true});
   var w=left?cx-r-12-27:459-cx-r-12,x=left?27:cx+r+12;
   if(k.ranked)k.line(k.rank2(i),x,cy-10,w,16.5,{weight:700,align:left?'end':'start',flow:'ltr'});k.line(k.name(i),x,cy+(k.ranked?10:0),w,16,{align:left?'end':'start'});
  }
  foot(k,{note:false});
 }
 function orbit(k){
  k.ground(LIGHT,function(){k.mesh('#e9f0f9',[[.2,0,.8,'#e3eefaff'],[1,.6,.7,'#e2e4f7ff'],[.2,1,.8,'#e4e0f5ff'],[.5,.35,.5,'#f4f8fdff']]);});
  var n=k.n;k.brand(28,39,25);k.line('// '+k.topLabel+' • '+passNumber(k,k.total),190,39,277,16.5,{align:'end',ink:k.c.muted,upper:true});k.hair(27,76,440,k.flat?k.c.line:'#c5cfdd');
  k.line(k.title,27,120,440,29,{align:'center',weight:700,min:.6});
  var ringed=Math.min(4,Math.max(0,n-1)),tail=Math.max(0,n-5),end=k.H-84,panel=tail?112:0,avail=end-148-panel-(tail?18:0),natural=ringed?380:250,f=limit(avail/natural,.94,ringed?1.25:1.8),y=148+(avail-natural*f)/2,r=72*f,cy=y+14+r,white=k.flat?k.c.panel:'#ffffff';
  function face(i,cx,cy2,rad,size,shape){
   var ring=!k.ranked?'#ffffff':k.place(i)===1?'#a9b4bf':k.place(i)===2?'#cf8d55':'#c9d1dc';
   k.disc(cx,cy2,rad+4,{fill:i?ring:'#dfe6ee',shadow:[9,3,'rgba(50,70,110,.2)']});k.disc(cx,cy2,rad+2.4,{fill:'#ffffff'});
   if(k.covers){k.disc(cx,cy2,rad,{fill:'#e4eaf2'});k.pic(i,cx-rad*.75,cy2-rad*.8,rad*1.5,rad*1.6,rad*.1);}else k.pic(i,cx-rad,cy2-rad,rad*2,rad*2,0,{circle:true});
   if(k.ranked){var bw=i?size*1.9:37,bh=i?size*1.25:27;k.box(cx-bw/2,cy2+rad-bh*.55,bw,bh,bh*.32,{fill:i===0?['#efc65c','#dfa93a']:k.place(i)===2?'#d3935f':'#c3ccd6'});k.line(i?(k.en?'#':'')+k.rank(i):k.rank2(i),cx-bw/2,cy2+rad-bh*.05,bw,i?size*.95:17,{align:'center',weight:700,ink:'#2a2417',flow:'ltr'});}
  }
  var spots=ringed===4?[[81,168],[189,206],[304,206],[412,168]]:ringed===3?[[95,172],[247,212],[399,172]]:ringed===2?[[135,185],[359,185]]:[[247,206]],small=36*Math.min(f,1.15);
  if(ringed>1){var mid=247,R=330;k.arc(mid,cy+205*f-R,R,14,166,1.3,k.flat?k.c.line:'#b9c6d6');}
  if(n){face(0,247,cy,r,17);k.line(k.name(0),60,cy+r+34,374,18.5,{align:'center',weight:700,upper:true});if(k.ranked&&k.place(0)===0)k.line(k.t('اختياري الأول','Top pick'),60,cy+r+55,374,15,{align:'center',ink:k.c.muted,upper:true});}
  for(var i=1;i<=ringed;i++){
   var p=spots[i-1],py=cy+p[1]*f;face(i,p[0],py,small,14.5);
   var f2=k.fit(k.name(i),108,36,15.5,12.5,{lines:2});k.para(k.name(i),p[0]-54,py+small+15,108,40,f2.size,{align:'center',lines:2,weight:500});
  }
  if(tail){
   var t=end-panel;k.box(27,t,440,panel,11,{fill:k.flat?white:'rgba(255,255,255,.55)',line:k.flat?k.c.line:'#ffffff',lw:1.5,shadow:[8,3,'rgba(50,70,110,.12)']});
   for(i=5;i<n;i++){var cx=247+(i-5-(tail-1)/2)*84;face(i,cx,t+39,24,12.5);var g=k.fit(k.name(i),80,32,14,11,{lines:2});k.para(k.name(i),cx-40,t+73,80,36,g.size,{align:'center',lines:2,weight:500});}
  }
  k.hair(27,k.H-66,440,k.flat?k.c.line:'#c5cfdd');k.brand(27,k.H-34,17.5,{mark:false,weight:600});k.person(467,k.H-34,31,220,{end:true,text:15.5});
 }

 /* ── Reviews and works ── */
 function reviewNote(k){return k.model.subtitle;}
 function reviewBento(k){
  k.ground(LIGHT,['#f1f1f5','#e9eaef']);
  var has=!!k.text,tags=k.tags.length,gap=22,bottom=k.H-25,total=bottom-25,h3=tags?limit(62+tags*38,200,total*.36):118,room=total-h3-gap*(has?2:1),f=has?k.fit(k.text,394,room-250-62,20,13):null,h2=has?limit(f.height+84,120,room-200):0,h1=Math.min(room-h2,318),wide=!has,y=25;
  if(has)h2=room-h1;else h1=room;
  // Without words the cover takes the whole tile and the title sits on its own row.
  if(wide){h1=room-190;k.pic(0,26,y,442,h1,22,{shadow:[12,5,'rgba(20,24,40,.2)']});k.tile(26,y+h1+gap,442,168,22);y+=h1+gap;h1=168;}
  else{k.box(26,y,211,h1,22,{fill:'#ffffff',shadow:[9,3,'rgba(20,24,40,.10)']});k.pic(0,26,y,211,h1,22,{crop:true});k.tile(258,y,210,h1,22);}
  var x=wide?32:258,w=wide?430:210;
  var t=k.fit(k.title,w-36,h1-110,27,16,{weight:700,lines:3});k.para(k.title,x+18,y+22,w-34,h1-96,t.size,{weight:700,lines:3});
  if(reviewNote(k))k.para(reviewNote(k),x+18,y+30+t.height,w-34,46,16.5,{ink:k.c.muted,lines:2});
  k.rating(x+18,y+h1-38,20,{h:37});
  if(has){
   var q=y+h1+gap;k.tile(26,q,442,h2,22);k.line('“',50,q+53,60,76,{weight:800,ink:k.c.dark?k.c.muted:'#8b909b',flow:'ltr',font:'Georgia, "Times New Roman", serif'});
   var g=k.fit(k.text,394,h2-84,h2>230?27:21,13);k.para(k.text,50,q+66+Math.max(0,(h2-84-g.height)/2),394,h2-78,g.size,{align:'natural'});
  }
  var b=bottom-h3;
  if(tags){
   k.tile(26,b,209,h3,22);k.line(k.tagTitle,44,b+29,175,16.5,{weight:700});
   k.chips(k.tags,44,b+51,175,{size:15,h:29,gap:8,rows:Math.max(1,Math.floor((h3-58)/37)),fill:'rgba(255,255,255,.4)',line:k.c.dark?k.c.line:'#b9bdc7'});
   k.tile(257,b,211,h3,22);
   if(k.hasReader()){k.avatar(277,b+50,59,[1.5,'#8f949e']);k.line(k.model.profile.name||'@'+k.model.profile.handle,277,b+100,172,19,{weight:700});if(k.model.profile.name&&k.model.profile.handle)k.line('@'+k.model.profile.handle,277,b+123,172,16.5,{ink:k.c.muted,flow:'ltr'});}
   k.hair(277,b+h3-56,172);k.brand(277,b+h3-29,17.5,{note:k.label,small:.86});
  }else{k.tile(26,b,442,h3,22);k.person(46,b+h3/2,56,230,{text:19});k.brand(448,b+h3/2,17.5,{end:true,note:k.label,small:.86});}
 }
 function lyric(k){
  k.ground(DARK,function(){k.blur(k.cover,'rgba(62,62,66,.56)',['#55565b',[[.2,.2,.7,'#6f7480ff'],[.9,.8,.7,'#3d4250ff']]]);});
  k.brand(28,41,20);k.line('• '+k.label,300,41,157,17,{align:'end',ink:'rgba(255,255,255,.86)',upper:true});k.hair(28,64,429,'rgba(255,255,255,.4)');
  var bottom=k.H-26-70,tags=k.tags.length?k.chips(k.tags,28,0,430,{size:16,h:36,gap:10,rows:2,paint:false}):0,end=(k.hasReader()?bottom-22:k.H-34)-(tags?tags+22:0),top=96,room=end-top,art=k.text?limit(room-30-Math.max(130,k.fit(k.text,382,room-230,21,14).height+48),150,300):Math.min(room,430),iw=art*2/3;
  var y=k.text?top:top+(room-art)/2;
  k.turn(28+iw/2+10,y+art/2,-2.2,function(){k.box(31,y+5,iw,art,10,{fill:'#d8dade',shadow:[16,8,'rgba(0,0,0,.4)']});k.box(35,y+2,iw,art,10,{fill:'#f3f4f6'});k.pic(0,40,y,iw,art,10,{crop:true});});
  var x=iw+66,w=457-x,t=k.fit(k.title,w,art*.5,34,17,{weight:700,lines:4}),note=reviewNote(k)?30:0,rate=k.rated()?48:0,ty=y+(art-t.height-note-rate)/2;
  k.para(k.title,x,ty,w,art*.55,t.size,{weight:700,lines:4});if(note)k.line(reviewNote(k),x,ty+t.height+18,w,16.5,{ink:'rgba(255,255,255,.8)'});k.rating(x,ty+t.height+note+31,20,{h:37});
  if(k.text){
   var qy=y+art+30,qh=end-qy,g=k.fit(k.text,382,qh-44,22,13),used=Math.min(qh,g.height+48);k.box(28,qy,429,used,22,{fill:'rgba(255,255,255,.2)',line:'rgba(255,255,255,.36)',shadow:[14,6,'rgba(0,0,0,.16)']});
   k.para(k.text,52,qy+22,382,qh-34,g.size,{align:'natural'});if(tags)k.chips(k.tags,28,qy+used+22,430,{size:16,h:36,gap:10,rows:2,fill:'rgba(255,255,255,.24)',line:'rgba(255,255,255,.36)'});
  }
  if(k.hasReader()){var pw=Math.min(300,k.personWidth(42,18)+34);k.box(28,bottom,pw,70,35,{fill:'rgba(255,255,255,.2)',line:'rgba(255,255,255,.36)'});k.person(43,bottom+35,42,pw-28,{text:18,muted:'rgba(255,255,255,.82)'});}
 }
 function reviewWallet(k){
  k.ground(LIGHT,['#ffffff','#f9fafc']);
  var edge=k.H-126,number=k.rated()?passNumber(k,Math.round(k.model.rating*10)):k.num(k.year).replace(/[,٬]/g,'');
  k.brand(27,40,25);k.line((k.model.kind==='work'?k.t('تذكرة عمل','Work pass'):k.t('تذكرة مراجعة','Review pass'))+' • '+number,200,40,266,17,{align:'end',ink:k.c.muted,upper:true});k.hair(27,80,440);
  var tags=k.tags.length,cellLine=k.c.dark?k.c.line:'#c3c7d0',text=k.text?k.fit(k.text,402,k.H-126-32-107-150-24-86-60-(tags?104:0),18.5,13):null,head=k.rated()||k.hasReader()?86:0,body=text?text.height+58:0,tail=tags?104:0,table=head+body+tail,ih=limit(edge-34-107-24-table,150,k.text?260:380),iw=ih*.74,top=107+ih+24;
  k.box(27,107,iw,ih,12,{fill:'#ffffff',shadow:[14,6,'rgba(20,24,40,.2)']});k.pic(0,27,107,iw,ih,12,{crop:true});
  var x=27+iw+26,w=467-x,t=k.fit(k.title,w,ih*.5,31,17,{weight:700,lines:4}),note=reviewNote(k)?28:0,rate=k.rated()?46:0,ty=107+(ih-t.height-note-rate)/2;
  k.para(k.title,x,ty,w,ih*.55,t.size,{weight:700,lines:4});if(note)k.line(reviewNote(k),x,ty+t.height+17,w,17,{ink:k.c.muted});k.rating(x,ty+t.height+note+30,20,{h:37});
  var h=table;
  if(!h){notched(k,edge);stub(k,edge,k.en?'NO. '+(k.rated()?Math.round(k.model.rating*10)+'-':'')+k.year:number);return;}
  if(text)body=Math.max(body,edge-34-top-head-tail),h=head+body+tail;
  k.box(27,top,440,h,14,{fill:k.flat?k.c.panel:'#ffffff',line:cellLine,lw:1.3});
  if(head){
   var both=k.rated()&&k.hasReader(),rx=both?267:47;if(both)k.rule(247,top,head,cellLine);
   if(k.rated()){k.line(k.t('التقييم','Score'),47,top+29,180,15.5,{ink:k.c.muted,upper:true});k.line(k.score(),47,top+55,180,19.5,{weight:500,flow:'ltr'});}
   if(k.hasReader()){k.line(k.model.kind==='work'?k.t('القارئ','Reader'):k.t('القارئ','Reviewer'),rx,top+29,180,15.5,{ink:k.c.muted,upper:true});k.reader(rx,top+55,both?188:400,19,500);}
  }
  if(text){if(head)k.hair(27,top+head,440,cellLine);k.line(k.model.kind==='work'?k.t('نبذة','About'):k.t('المراجعة','Review'),47,top+head+27,400,15.5,{ink:k.c.muted,upper:true});var g=k.fit(k.text,402,body-56,body>170?24:20,13);k.para(k.text,47,top+head+42,402,body-48,g.size,{align:'natural'});}
  if(tags){k.hair(27,top+h-tail,440,cellLine);k.line(k.tagTitle,47,top+h-tail+29,400,15.5,{ink:k.c.muted,upper:true});var names=k.tags.join(k.t('، ',', ')),z=k.fit(names,402,52,18.5,13,{lines:2});k.para(names,47,top+h-tail+42,402,56,z.size,{lines:2,align:'natural'});}
  notched(k,edge);stub(k,edge,k.en?'NO. '+(k.rated()?Math.round(k.model.rating*10)+'-':'')+k.year:number);
 }
 // The stacked review: cover, title, score, words. Measured first so a long review takes room from the cover.
 function stack(k,o){
  var w=o.w,x=(k.W-w)/2,note=reviewNote(k)?o.note:0,rate=k.rated()?o.rate:0,tags=k.tags.length&&o.chips?k.chips(k.tags,x,0,w,Object.assign({paint:false},o.chips)):0,t=k.fit(k.title,w,o.title*2.5,o.title,o.title*.6,{weight:700,lines:2});
  var fixed=t.height+o.title*.35+note+rate+(tags?tags+o.gap:0)+o.gap,room=o.bottom-o.top-fixed,text=k.text?k.fit(k.text,w-(o.inset||0)*2,room-o.min,o.size,o.size*.66):null,th=text?text.height+(o.inset||0)*2+o.gap:0,art=limit(room-th,o.min,o.max),spare=Math.max(0,o.bottom-o.top-fixed-th-art);
  return {x:x,w:w,y:o.top+spare/2,art:art,title:t,note:note,rate:rate,tags:tags,text:text,th:th};
 }
 function coverAt(k,y,h,o){
  o=o||{};var w=h*(o.ratio||.683),x=(k.W-w)/2;
  if(o.glass)k.box(x-o.glass,y-o.glass,w+o.glass*2,h+o.glass*2,o.glass*1.4,{fill:'rgba(255,255,255,.2)',line:'rgba(255,255,255,.4)',shadow:[o.glass*2,o.glass,'rgba(0,0,0,.3)']});
  k.box(x,y,w,h,o.r||6,{fill:'#ffffff',shadow:[o.blur||16,(o.blur||16)*.45,o.glass?'rgba(0,0,0,.2)':'rgba(0,0,0,.34)']});k.pic(0,x,y,w,h,o.r||6,{crop:true});
  if(o.spine)k.box(x+w-o.spine*1.6,y,o.spine*.5,h,0,{fill:['rgba(0,0,0,.14)','rgba(255,255,255,.2)'],across:true});
 }
 function reviewEditorial(k){
  k.ground(LIGHT,['#ffffff','#f5f6fa']);
  k.brand(22,32,17,{featherInk:'#7d828c'});k.pill(395,32,k.label,{end:true,dot:true,upper:true,size:11.5,h:23,line:null});
  var chips={size:14,h:26,gap:9,rows:2,center:true,line:null},p=stack(k,{w:356,top:62,bottom:k.H-(k.hasReader()?92:24),title:26,note:24,rate:38,gap:13,size:16,min:130,max:400,chips:chips});
  coverAt(k,p.y,p.art);var y=p.y+p.art+20;
  k.para(k.title,p.x,y,p.w,70,p.title.size,{weight:700,lines:2,align:'center'});y+=p.title.height+6;
  if(p.note){k.line(reviewNote(k),p.x,y+10,p.w,14,{align:'center',ink:k.c.muted});y+=p.note;}
  if(p.rate){k.rating(208,y+18,14.5,{center:true,h:26,r:13,line:null});y+=p.rate;}
  if(p.text){k.para(k.text,p.x,y+3,p.w,p.text.height+30,p.text.size,{align:'center'});y+=p.text.height+16;}
  if(p.tags)k.chips(k.tags,p.x,y,p.w,chips);
  if(k.hasReader()){k.tile(21,k.H-78,374,58,12);k.person(34,k.H-49,37,300,{text:15.5});}
 }
 function reviewNight(k){
  k.ground(DARK,function(){k.blur(k.cover,['rgba(40,46,70,.50)','rgba(24,28,50,.72)','rgba(16,22,42,.94)'],['#1b2440',[[.2,.1,.8,'#3c4a70ff'],[1,.6,.7,'#6d2440ff']]]);if(!k.flat)k.mesh('rgba(0,0,0,0)',[[1,.66,.6,'#8a2940aa']]);});
  var chips={size:13.5,h:26,gap:9,rows:2,line:'rgba(255,255,255,.34)'},p=stack(k,{w:342,top:46,bottom:k.H-(k.hasReader()?134:74),title:26,note:24,rate:40,gap:14,size:15.5,min:130,max:400,chips:chips});
  coverAt(k,p.y,p.art,{glass:12});var y=p.y+p.art+30;
  k.para(k.title,p.x,y,p.w,70,p.title.size,{weight:700,lines:2,align:'center'});y+=p.title.height+6;
  if(p.note){k.line(reviewNote(k),p.x,y+10,p.w,14,{align:'center',ink:'rgba(255,255,255,.72)'});y+=p.note;}
  if(p.rate){k.rating(208,y+17,14.5,{center:true,h:26,r:13,ink:k.c.dark?'#ffc04d':null});y+=p.rate;}
  if(p.text){k.box(24,y,368,p.text.height+28+(p.tags?p.tags+12:0),15,{fill:'rgba(255,255,255,.13)',line:'rgba(255,255,255,.3)'});k.para(k.text,p.x,y+12,p.w,p.text.height+30,p.text.size,{align:'natural'});if(p.tags)k.chips(k.tags,p.x,y+p.text.height+24,p.w,chips);}
  if(k.hasReader()){k.box(24,k.H-79,368,59,15,{fill:'rgba(255,255,255,.13)',line:'rgba(255,255,255,.3)'});k.person(37,k.H-49.5,37,300,{text:15.5});}
 }
 function reviewBooks(k){
  k.ground(DARK,function(){k.mesh('#2c3a5c',[[0,0,.6,'#111a33ff'],[.95,.06,.6,'#e8dcc8ff'],[0,.55,.6,'#48618fff'],[1,.5,.55,'#c4454dff'],[.2,1,.8,'#1d2c50ff'],[1,1,.6,'#6b2c48ff']]);});
  var foot=58,chips={size:15,h:29,gap:8,rows:3},w=335,tags=k.tags.length?k.chips(k.tags,0,0,w,Object.assign({paint:false},chips)):0,t=k.fit(k.title,k.rated()?240:w,54,23,15,{weight:700,lines:2}),text=k.text?k.fit(k.text,w,k.H-240-t.height-foot-tags-70,16,11):null,note=reviewNote(k)?22:0;
  var sheet=20+t.height+note+(text?text.height+18:0)+(tags?tags+16:0)+16+foot,top=k.H-20-sheet,art=limit(top-90,130,390),light=k.flat?k.c:LIGHT;
  coverAt(k,(top-art)/2+2,art);
  k.box(20,top,376,sheet,18,{fill:k.flat?k.c.panel:['rgba(236,236,244,.95)','rgba(226,224,234,.95)'],shadow:[16,6,'rgba(0,0,0,.22)']});k.c=light;
  var y=top+18;k.para(k.title,41,y,k.rated()?240:w,60,t.size,{weight:700,lines:2});k.rating(375,top+35,14.5,{end:true,h:27,r:6,fill:'#b08a3e',line:null,ink:'#ffffff',star:'#ffd05c'});y+=t.height+8;
  if(note){k.line(reviewNote(k),41,y+8,w,14,{ink:k.c.muted});y+=note;}
  if(text){k.para(k.text,41,y,w,text.height+20,text.size,{align:'natural'});y+=text.height+18;}
  if(tags)k.chips(k.tags,41,y,w,Object.assign({fill:k.c.dark?undefined:'rgba(255,255,255,.62)'},chips));
  k.hair(41,k.H-20-foot,w,k.flat?k.c.line:'#c3c3cf');k.brand(41,k.H-49,16.5,{note:k.label,small:.84});k.person(375,k.H-49,27,150,{end:true,text:14});
 }
 function reviewGlass(k){
  k.ground(Object.assign({},LIGHT,{panel:'rgba(246,248,253,.74)'}),function(){k.blur(k.cover,'rgba(226,230,238,.46)',['#dfe4ee',[[.1,.1,.7,'#c2d3eaff'],[1,.7,.7,'#d9d1e8ff']]]);});
  var glass={fill:k.flat?k.c.panel:['rgba(250,251,255,.80)','rgba(232,237,248,.70)'],line:'rgba(255,255,255,.95)',lw:3,shadow:[34,14,'rgba(30,50,90,.16)']};
  var bw=k.width('Lorefy',62,{weight:700})+k.width(k.en?k.label.toUpperCase():k.label,44,{})+82+190,bx=(1125-bw)/2;
  k.box(bx,64,bw,126,63,glass);k.brand(bx+48,127,60,{weight:700});k.line(k.label,bx+bw-48-k.width(k.en?k.label.toUpperCase():k.label,44,{})-4,127,k.width(k.en?k.label.toUpperCase():k.label,44,{})+8,44,{ink:k.c.muted,upper:true});k.rule(bx+bw-48-k.width(k.en?k.label.toUpperCase():k.label,44,{})-38,95,62,'#b4bac6');
  var chips={size:45,h:90,gap:24,rows:2},tags=k.tags.length?k.chips(k.tags,63,0,1000,Object.assign({paint:false},chips)):0,bottom=k.H-(k.hasReader()?290:90),art=k.text?limit(bottom-330-(tags?tags+52:0)-100-k.fit(k.text,900,900,52,32).height-100,380,620):760,iw=art*.685,total=art+(k.text?98:0);
  var text=k.text?k.fit(k.text,900,bottom-290-total-(tags?tags+52:0)-100,52,30):null,block=total+(text?text.height+104:0)+(tags?tags+52:0),y=250+Math.max(0,(bottom-250-block)/2);
  k.box(63,y,iw,art,26,{fill:'#ffffff',shadow:[46,20,'rgba(30,50,90,.28)']});k.pic(0,63,y,iw,art,26,{crop:true});
  var x=63+iw+64,w=1062-x,ink=k.flat?k.c.ink:'#14161c',t=k.fit(k.title,w,art*.5,68,34,{weight:700,lines:4}),note=reviewNote(k)?66:0,rate=k.rated()?112:0,ty=y+(art-t.height-note-rate)/2;
  k.para(k.title,x,ty,w,art*.55,t.size,{weight:700,lines:4,ink:ink});if(note)k.line(reviewNote(k),x,ty+t.height+42,w,38,{ink:k.flat?k.c.muted:'#4a5160'});k.rating(x,ty+t.height+note+74,48,Object.assign({h:92,ink:k.flat?k.c.ink:'#3f4a5c',star:'#b8860b'},{fill:'rgba(250,251,255,.66)',line:'rgba(255,255,255,.95)'}));
  y+=total;
  if(text){k.box(63,y,1000,text.height+104,50,glass);k.para(k.text,113,y+46,900,text.height+60,text.size,{align:'natural'});y+=text.height+104+52;if(tags)k.chips(k.tags,63,y,1000,Object.assign({fill:glass.fill===k.c.panel?k.c.panel:'rgba(246,249,255,.74)',line:'rgba(255,255,255,.95)',shadow:[20,8,'rgba(30,50,90,.12)']},chips));}
  if(k.hasReader()){var pw=Math.min(900,k.personWidth(102,48)+78);k.box((1125-pw)/2,k.H-232,pw,168,84,glass);k.person((1125-pw)/2+34,k.H-148,102,pw-64,{text:48});}
 }
 function reviewStory(k){
  k.ground(DARK,function(){k.mesh('#0b1d3d',[[.5,.3,.72,'#1b5286ff'],[0,.62,.5,'#0a1a38ff'],[1,.62,.5,'#0a1a38ff']]);});
  var foot=230,w=998,t=k.fit(k.title+(reviewNote(k)?' • '+reviewNote(k):''),w,150,60,36,{weight:700,lines:2}),text=k.text?k.fit('“'+k.text+'”',w,k.H-foot-820-t.height-200,50,30):null,sheet=70+t.height+(k.rated()?88:24)+(text?text.height+60:0)+foot,top=k.H-sheet,art=limit(top-110-70-110-230,300,780),y=180+Math.max(0,(top-180-art-230)/2);
  k.line(k.t('قصة اليوم','Story of the day')+' • '+k.label,63,126,w,44,{align:'center',ink:k.flat?k.c.muted:'rgba(214,224,240,.78)',upper:true});
  coverAt(k,y,art,{r:22,blur:60,spine:12});
  var ts=k.fit(k.title,860,82,74,40,{weight:700,lines:1}),tw=Math.min(860,k.width(k.title,ts.size,{weight:700})),bx=(1125-tw-100)/2,cy=y+art+92;k.feather(bx,cy,76);k.line(k.title,bx+100,cy,tw+6,ts.size,{weight:700});
  if(reviewNote(k))k.line(reviewNote(k),63,cy+80,w,44,{align:'center',ink:k.flat?k.c.muted:'rgba(214,224,240,.78)'});
  k.box(0,top,1125,sheet+70,64,{fill:k.flat?k.c.panel:'#ffffff'});if(!k.flat)k.c=LIGHT;
  var sy=top+66;k.para(k.title+(reviewNote(k)?' • '+reviewNote(k):''),63,sy,w,170,t.size,{weight:700,lines:2});sy+=t.height+18;
  if(k.rated()){k.rating(63,sy+38,48,{bare:true,weight:500,ink:k.flat?k.c.ink:'#6b6b73'});sy+=88;}else sy+=24;
  if(text)k.para('“'+k.text+'”',63,sy+10,w,text.height+50,text.size,{align:'natural'});
  k.hair(63,k.H-220,w);k.person(63,k.H-116,98,560,{text:48});
  var label='Lorefy • '+(k.en?k.label.toUpperCase():k.label),pw=k.width(label,42,{weight:600})+74;k.box(1062-pw,k.H-164,pw,94,47,{fill:k.flat?k.c.accent:'#0a7cff'});k.line(label,1062-pw+20,k.H-117,pw-40,42,{align:'center',weight:600,ink:k.flat?k.onAccent:'#ffffff'});
 }
 function spotlight(k){
  k.ground(DARK,function(){k.mesh('#0a0b0f',[[.5,.3,.62,'#26376cff'],[.5,1,.6,'#101116ff']]);});
  k.brand(64,99,60,{note:k.label,small:.74});
  var chips={size:42,h:74,gap:22,rows:2,center:true,fill:'rgba(255,255,255,.03)',line:'rgba(255,255,255,.38)'},inset=43,w=998,tags=k.tags.length?k.chips(k.tags,64+inset,0,w-inset*2,Object.assign({paint:false},chips)):0,reader=k.hasReader(),bottom=k.H-(reader?212:150),row=k.rated()?106:0,t=k.fit(k.title,w,150,72,40,{weight:700,lines:2}),note=reviewNote(k)?66:0,fixed=row+t.height+note+70,room=bottom-210-fixed-(tags?tags+38:0),text=k.text?k.fit(k.text,w-inset*2,room-320-60-100,50,28):null,box=text?text.height+92+(tags?tags+38:0):0,art=limit(bottom-210-fixed-box-60,320,760),y=210+Math.max(0,(bottom-210-fixed-box-art-60)/2);
  coverAt(k,y,art,{r:20,blur:56,spine:12});y+=art+60;
  if(row){k.rating(562.5,y+60,38,{center:true,h:66,r:20,fill:'rgba(255,255,255,.04)',line:'rgba(255,255,255,.36)',ink:k.c.dark?'#f7b733':null,weight:500});y+=row;}
  k.para(k.title,64,y+14,w,170,t.size,{weight:700,lines:2,align:'center'});y+=t.height+22;
  if(note){k.line(reviewNote(k),64,y+32,w,42,{align:'center',ink:k.c.muted});y+=note;}
  if(text){y+=36;k.box(64,y,w,box,48,{fill:k.flat?k.c.panel:'rgba(255,255,255,.1)',line:'rgba(255,255,255,.22)',lw:4});k.para(k.text,64+inset,y+42,w-inset*2,text.height+60,text.size,{align:'natural'});if(tags)k.chips(k.tags,64+inset,y+text.height+82,w-inset*2,chips);}
  k.person(62,k.H-112,96,640,{text:45});k.brand(1062,k.H-112,50,{end:true,mark:false});
 }

 /* ── Recap ── */
 function recapParts(k){
  var m=k.model,lead=m.stats[0]||{value:0,label:''},facts=(m.facts.length?m.facts:m.stats.slice(1)).filter(Boolean).slice(0,3),finite=m.activity.filter(Number.isFinite),peak=finite.length?Math.max.apply(null,finite):0,at=peak>0?m.activity.indexOf(peak):-1,year=m.subject==='year'||(m.subject!=='month'&&m.activity.length===12);
  function month(i,style){return new Intl.DateTimeFormat(k.en?'en':'ar',{month:style,timeZone:'UTC'}).format(new Date(Date.UTC(2026,i,15)));}
  function value(v){return typeof v==='number'?k.num(v):String(v==null?'':v);}
  function fact(f){return (f.about?'≈ ':'')+value(f.value);}
  var label=String(lead.label||'').trim();
  return {value:value(lead.value),label:k.en?label.charAt(0).toLowerCase()+label.slice(1)+' in '+k.title:label+' في '+k.title,facts:facts.map(function(f){return {value:fact(f),label:f.label,short:f.short,icon:f.icon};}),
   peak:peak,at:at,year:year,busiest:at<0?'':k.t('الأكثر: ','Busiest: ')+(year?month(at,'long'):k.t('يوم ','day ')+k.num(at+1)),tick:function(i){return year||i===0||(i+1)%5===0?k.num(i+1):'';},
   head:'LOREFY • '+k.t('الملخص','RECAP')+' '+k.title+(k.hasReader()&&m.profile.name?' • '+m.profile.name:'')};
 }
 function months(k,p,x,y,w,h,fat){
  var list=k.model.activity.slice();
  while(list.length&&!Number.isFinite(list[list.length-1]))list.pop();
  var pitch=w/Math.max(1,list.length),bw=Math.min(26,pitch*(p.year?fat:.66));
  if(!p.peak){
   k.line(k.t('لا نشاط مسجّل لهذه الفترة','No activity recorded for this period'),x,y+h/2,w,16,{align:'center'});
   return;
  }
  // A null slot is outside the recorded period. Only a real zero earns a marker.
  var highlight=k.c.dark?'#ffcd70':'#995307';
  k.hair(x,y+h+1,w,k.c.line);
  list.forEach(function(v,i){
   if(!Number.isFinite(v))return;
   var hot=i===p.at,bx=x+i*pitch+(pitch-bw)/2,bh=v>0?Math.max(4,h*v/p.peak):2;
   k.box(bx,y+h-bh,bw,bh,Math.min(bh,bw)/2,{fill:hot?highlight:v>0?k.c.ink:k.c.muted});
   var tick=list.length<=14||i===list.length-1?k.num(i+1):p.tick(i);
   if(tick)k.line(tick,bx-8,y+h+14,bw+16,p.year?14:13,{align:'center',weight:hot?700:500,ink:k.c.ink});
  });
 }
 function order(n){return n===3?[1,2,0]:n===2?[1,0]:[0];}
 function lock(k){
  k.ground(DARK,function(){k.mesh('#23405f',[[.3,0,.8,'#2f5377ff'],[.9,.3,.6,'#33557aff'],[.5,.46,.35,'#15263fff'],[.5,.72,.6,'#3f5a78ff'],[.5,1.05,.7,'#0b1730ff']]);});
  var p=recapParts(k),n=Math.min(3,k.n),spare=k.H-746,y=46+spare*.12;k.icon('Lock',235,y,25,'rgba(255,255,255,.75)');
  k.line(p.head,27,y+45,440,17.5,{align:'center',ink:'rgba(225,234,246,.8)',weight:500});k.line(p.value,27,y+113+spare*.04,440,n?98:112,{align:'center',weight:700,flow:'ltr'});k.line(p.label,27,y+181+spare*.07,440,23,{align:'center'});
  y+=219+spare*.16;var fw=(420-15*(p.facts.length-1))/Math.max(1,p.facts.length),fh=70+spare*.1;
  p.facts.forEach(function(f,i){
   var x=37+i*(fw+15),iw=f.icon?26:0,vw=Math.min(k.width(f.value,23,{weight:700}),fw-iw-12),sx=x+(fw-vw-iw)/2;k.box(x,y,fw,fh,12,{fill:'rgba(255,255,255,.17)'});
   if(iw)k.icon(f.icon,sx,y+fh*.36,21,'rgba(255,255,255,.92)');k.line(f.value,sx+iw,y+fh*.36,vw+1,23,{weight:700,flow:'ltr'});k.line(f.label,x+5,y+fh*.71,fw-10,15.5,{align:'center',ink:'rgba(225,234,246,.82)'});
  });
  y+=fh+44;var end=k.H-46,avail=end-y-(n?10:0),h1=n?avail*.54:0,h2=avail-h1;
  function notice(t,h,icon,tint,title,note){
   k.box(26,t,446,h,17,{fill:k.flat?k.c.panel:'rgba(255,255,255,.2)',line:'rgba(255,255,255,.3)',shadow:[14,6,'rgba(0,0,0,.2)']});k.box(40,t+12,26,26,7,{fill:tint});k.icon(icon,44.5,t+25,17,'#ffffff',icon==='Star');
   var tw=k.width(title,17.5,{weight:700});k.line(title,74,t+25,Math.min(tw+2,320),17.5,{weight:700});if(note)k.line('• '+note,78+tw,t+25,330-tw,17,{});k.line(k.t('الآن','now'),410,t+25,46,14.5,{align:'end',ink:'rgba(225,234,246,.7)'});
  }
  k.clip(0,end+.5,k.W,60,0,function(){[18,9].forEach(function(d){k.box(26+d,end-30,446-d*2,30+d,17,{fill:k.flat?k.c.panel:'rgba(120,140,165,.35)'});});});
  if(n){
   notice(y,h1,'Star','#f5a623',k.t('أعلى تقييماتي','My Highest Rated'));var ch=h1-64,cw=ch*.68,cg=103+spare*.12;
   for(var i=0;i<n;i++){var cx=249+(i-(n-1)/2)*cg;k.pic(i,cx-cw/2,y+46,cw,ch,6,{crop:true,shadow:[8,4,'rgba(0,0,0,.3)']});k.medal(cx+cw/2-3,y+46+ch-7,13,i,'dot');}
   y+=h1+10;
  }
  notice(y,h2,'CalendarDays','#1c1c20',p.year?k.t('شهر بشهر','Month by Month'):k.t('يوم بيوم','Day by Day'),p.busiest);
  var taste=k.model.taste?26:4;months(k,p,40,y+48,418,h2-48-28-taste,.72);
  if(k.model.taste)k.line(k.t('ذوقي: ','My taste: ')+k.model.taste,40,y+h2-21,418,16,{align:'center',ink:'rgba(235,241,250,.9)'});
 }
 function memories(k){
  k.ground(LIGHT,['#f6f4ee','#f2f0e9']);
  var p=recapParts(k),n=Math.min(3,k.n),spare=k.H-746,serif=k.en?'ui-serif, "New York", Georgia, "Times New Roman", serif':'"Lorefy Naskh", Georgia, serif',paper=k.flat?k.c.panel:'#faf9f5',edge=k.flat?k.c.line:'#d8d4c9';
  k.line(p.head,27,39,446,18.5,{align:'center',weight:600});k.hair(29,62,442,edge);
  var y=108+spare*.1;k.line(k.title+': '+(p.year?k.t('سنة من القصص','A Year of Stories'):k.t('شهر من القصص','A Month of Stories')),27,y,446,38,{align:'center',weight:700,font:serif});k.line(p.value+' '+String((k.model.stats[0]||{}).label||''),27,y+37,446,21,{align:'center'});
  var foot=k.H-80,fh=78+spare*.05,ch=n?96+spare*.16:foot-18-14-fh-y-72,cy=foot-18-ch,fy=cy-14-fh,top=y+64,room=fy-26-top,h=Math.min(room,340),off=222-h*.83*.68/2;
  if(n){
   var spots=n===3?[[250,0],[250-off,-4],[250+off,4]]:n===2?[[335,3],[165,-3]]:[[250,0]];
   order(n).forEach(function(i){var c=spots[i],ih=n===3&&i?h*.83:h*(n===2?.92:1),iw=ih*.68,t=top+(room-ih)/2;k.turn(c[0],t+ih/2,c[1],function(){k.box(c[0]-iw/2,t,iw,ih,11,{fill:'#ffffff',shadow:[14,6,'rgba(60,50,30,.26)']});k.pic(i,c[0]-iw/2+6,t+6,iw-12,ih-12,7,{crop:true});});});
  }
  var fw=(448-13*(p.facts.length-1))/Math.max(1,p.facts.length);p.facts.forEach(function(f,i){var x=26+i*(fw+13);k.box(x,fy,fw,fh,11,{fill:paper,line:edge});k.line(f.value,x+8,fy+fh*.37,fw-16,28,{align:'center',weight:700,flow:'ltr'});k.line(f.label,x+6,fy+fh*.72,fw-12,16.5,{align:'center',ink:k.c.muted});});
  k.box(26,cy,448,ch,11,{fill:paper,line:edge});if(p.busiest)k.line(p.busiest,41,cy+22,418,16.5,{align:'end',weight:600});
  months(k,p,38,cy+39,424,ch-39-27,.78);
  k.hair(26,foot,448,edge);var fc=k.H-45;if(k.model.taste)k.pill(26,fc,k.model.taste,{size:16.5,h:35,r:9,fill:paper,line:edge,weight:600,max:230});
  if(k.hasReader()){k.avatar(441,fc,32);k.line(k.model.profile.name||'@'+k.model.profile.handle,260,fc-9,172,16.5,{align:'end',weight:700});k.line('Lorefy • '+k.t('الملخص ','Recap ')+k.title,260,fc+11,172,13.5,{align:'end',ink:k.c.muted});}else k.brand(472,fc,18,{end:true});
 }
 function spatial(k){
  k.ground(DARK,function(){k.mesh('#172036',[[0,.2,.6,'#28606aff'],[.9,.35,.6,'#594879ff'],[.3,0,.7,'#354666ff'],[0,.75,.6,'#25435aff'],[.6,1,.7,'#151c32ff']]);});
  var p=recapParts(k),n=Math.min(3,k.n),spare=k.H-746,glass={fill:k.c.panel,line:'rgba(255,255,255,.55)',shadow:[12,5,'rgba(40,50,70,.16)']},muted='rgba(255,255,255,.94)',dark=k.c.ink;
  function bubble(text,cy,size){var w=Math.min(440,k.width(text,size,{weight:500})+34);k.box(247-w/2,cy-18.5,w,37,18.5,glass);k.line(text,247-w/2+12,cy,w-24,size,{align:'center',weight:500,ink:dark});}
  bubble(p.head.replace('LOREFY','Lorefy'),46,17);var y=126+spare*.16;
  k.line(p.value,27,y,440,88,{align:'center',weight:700,flow:'ltr',ink:k.flat?null:'#f7f9fc'});k.line(p.label,27,y+54,440,22.5,{align:'center',weight:500,ink:k.flat?null:muted});
  if(p.facts.length)bubble(p.facts.map(function(f){return f.short?f.value+' '+f.short:f.label+' '+f.value;}).join(' • '),y+99+spare*.03,16.5);
  var taste=k.model.taste,foot=taste?72:26,ch=132+spare*.14,cy=k.H-foot-(taste?18:0)-ch,top=y+140+spare*.05,room=cy-34-top;
  if(n){
   var h=Math.min(room,330),far=222-h*.86*.62/2,spots=[[247,0],[247-far,.86],[247+far,.86]];if(n===2)spots=[[330,0],[165,0]];
   order(n).forEach(function(i){
    var ih=i&&n===3?h*.86:h*(n===2?.92:1),iw=ih*(i&&n===3?.62:.7),cx=spots[i][0],t=top+(room-ih)/2+(i&&n===3?3:0);
    k.box(cx-iw/2,t,iw,ih,12,{fill:'rgba(255,255,255,.4)',line:'rgba(255,255,255,.75)',shadow:[18,8,'rgba(30,40,60,.3)']});k.pic(i,cx-iw/2+6,t+6,iw-12,ih-12,8,{crop:true});k.medal(cx,t+ih-(i?6:0),i&&n===3?15:18,i,'dot');
   });
  }
  if(!n){ch+=room*.6;cy-=room*.6;}
  k.box(25,cy,442,ch,14,{fill:k.c.panel,line:'rgba(255,255,255,.55)',shadow:[14,6,'rgba(40,50,70,.18)']});if(p.busiest)k.line(p.busiest,45,cy+22,403,16.5,{align:'end',weight:500});
  months(k,p,40,cy+41,412,ch-41-31,.48);
  if(taste){var line=k.t('ذوقي: ','My taste: ')+taste,w=Math.min(420,k.width(line,17.5,{weight:500})+74);k.box(247-w/2,k.H-70,w,44,22,glass);k.box(247-w/2+17,k.H-60,24,24,6,{fill:'#1d1f26'});k.feather(247-w/2+21,k.H-48,16,'#ffffff');k.line(line,247-w/2+50,k.H-48,w-66,17.5,{weight:500,ink:dark});}
 }

 // Recaps share the same figures but each print has its own visual hierarchy.
 function recapFooter(k,p){
  k.hair(30,k.H-82,434,k.c.line);
  k.person(30,k.H-43,34,274,{text:16});
  k.brand(464,k.H-43,19,{end:true});
 }
 function recapFigures(k,p,y){
  var w=436/Math.max(1,p.facts.length);
  p.facts.forEach(function(f,i){
   if(i)k.box(29+w*i,y-10,1,52,0,{fill:k.c.line});
   k.line(f.value,36+i*w,y, w-14,24,{align:'center',weight:700});
   k.line(f.label,36+i*w,y+28,w-14,14,{align:'center',ink:k.c.ink});
  });
 }
 function recapCovers(k,y,h){
  var n=Math.min(3,k.n),w=h*.66;
  for(var i=0;i<n;i++){
   var cx=247+(i-(n-1)/2)*(w+16);
   k.pic(i,cx-w/2,y,w,h,8,{crop:true,shadow:[12,6,'rgba(0,0,0,.25)']});
  }
 }
 function orbitRecap(k){
  k.ground(DARK,['#101825','#07111c','#121427']);
  var p=recapParts(k),list=k.model.activity,cy=k.H*.31,r=Math.min(176,cy-66);
  k.line(k.title,36,45,422,26,{weight:700,align:'center'});
  var count=Math.max(1,list.length),step=360/count;
  k.arc(247,cy,r,0,360,2,k.c.line);
  list.forEach(function(v,i){
   if(!Number.isFinite(v))return;
   var a=-90+i*step+step*.15;
   k.arc(247,cy,r,a,a+step*.7,9,k.c.line);
   if(v>0){
    var color=k.flat?k.c.ink:i===p.at?'#ffc579':i<count/2?'#63e6dc':'#b5a2ff';
    k.arc(247,cy,r-13-(v/p.peak)*16,a,a+step*.7,5+22*v/p.peak,color);
   }
  });
  if(p.at>=0){
   var last=list.length;while(last&&!Number.isFinite(list[last-1]))last--;
   var until=p.year?k.t('الشهر ','Month '):k.t('اليوم ','Day ');
   k.line(until+k.num(last),157,cy+76,180,14,{align:'center',ink:k.c.muted});
  }
  k.line(p.value,128,cy-14,238,76,{weight:700,align:'center',flow:'ltr'});
  k.line(k.model.stats[0]?.label||k.label,128,cy+39,238,19,{align:'center'});
  k.line(p.busiest||k.t('لا نشاط مسجّل لهذه الفترة','No activity recorded for this period'),35,cy+r+33,424,16,{align:'center'});
  var y=cy+r+79,end=k.H-104;
  recapFigures(k,p,k.n?y:(y+end)/2-14);
  if(k.n)recapCovers(k,y+58,Math.min(166,end-y-58));
  recapFooter(k,p);
 }
 function ledgerRecap(k){
  k.ground(LIGHT,['#f8f6ef','#f3eee6']);
  var p=recapParts(k),top=248,y=k.H-220;
  k.line(k.title,32,52,430,33,{weight:700});
  k.hair(32,86,430,k.c.ink);
  k.line(p.value,32,152,430,100,{weight:700,flow:'ltr'});
  k.line(k.model.stats[0]?.label||k.label,34,222,426,21);
  if(k.n)for(var i=0;i<Math.min(3,k.n);i++){
   var h=(y-top-27)/Math.min(3,k.n),cy=top+i*h+h/2,ih=Math.min(144,h-12),iw=ih*.67;
   k.line(k.num(i+1),34,cy,36,23,{ink:k.c.muted});
   k.pic(i,77,cy-ih/2,iw,ih,6,{crop:true});
   k.line(k.name(i),94+iw,cy,365-iw,24,{weight:600});
   if(i+1<Math.min(3,k.n))k.hair(34,cy+h/2,426);
  }
  else months(k,p,38,top+24,418,y-top-71,.6);
  k.hair(32,y-10,430,k.c.ink);recapFigures(k,p,y+25);
  k.line(p.busiest||k.t('لا نشاط مسجّل لهذه الفترة','No activity recorded for this period'),34,y+103,426,16,{align:'center'});
  recapFooter(k,p);
 }
 var seasons={
  'recap-spring':['#eff8ec','#c4e2cb','#bc4971','#ef95a9'],
  'recap-summer':['#fff3cd','#ffd19d','#b9421b','#ff884c'],
  'recap-autumn':['#431f24','#20181d','#ffb56b','#e17551'],
  'recap-winter':['#122b4a','#10182c','#93dbff','#e0f4ff']
 };
 function seasonRecap(k){
  var id=k.s.template,p=recapParts(k),tone=seasons[id],y=k.H*.285,peak=k.H-266;
  k.ground(id==='recap-spring'||id==='recap-summer'?LIGHT:DARK,tone.slice(0,2));
  var a=k.flat?k.c.ink:tone[2],b=k.flat?k.c.line:tone[3];
  k.line(k.title,32,47,430,23,{align:'center',weight:700});
  // Geometric motifs use the selected palette and remain deterministic in thumbnails.
  var cy=(y+72)/2;
  if(id==='recap-spring'){
   for(var i=0;i<8;i++){var angle=i*Math.PI/4;k.disc(247+Math.cos(angle)*34,cy+Math.sin(angle)*34,18,{fill:i%2?a:b});}
   k.disc(247,cy,15,{fill:k.c.ink});
  }else if(id==='recap-summer'){
   k.arc(247,cy+12,46,180,360,13,b);
   for(var j=0;j<4;j++)k.box(175+j*11,cy+14+j*9,144-j*22,4,2,{fill:a});
  }else if(id==='recap-autumn'){
   for(var m=0;m<7;m++)k.box(184+m*19,cy-20-Math.sin(m*.52)*24,15,55+Math.sin(m*.52)*24,7,{fill:m%2?a:b});
  }else{
   for(var l=0;l<6;l++)k.turn(247,cy,l*60,function(){
    k.box(245,cy-54,4,54,2,{fill:a});
    [-1,1].forEach(function(d){k.turn(247,cy-29,42*d,function(){k.box(245,cy-50,4,22,2,{fill:b});});});
   });
   k.disc(247,cy,12,{fill:b});
  }
  k.line(p.value,37,y+38,420,88,{weight:700,align:'center',flow:'ltr'});
  k.line(p.label,32,y+103,430,21,{align:'center'});
  var top=y+140,h=peak-top-15;
  if(k.n){var ch=Math.min(188,h);recapCovers(k,top+(h-ch)/2,ch);}
  else months(k,p,42,top,410,h-25,.58);
  recapFigures(k,p,peak+30);
  k.line(p.busiest||k.t('لا نشاط مسجّل لهذه الفترة','No activity recorded for this period'),30,peak+115,434,17,{align:'center',weight:600});
  recapFooter(k,p);
 }
 // w: the frame's own width in units; h: its height as a card. Stories fill the screen instead.
 function frame(id,ar,en,w,draw){return {id:id,ar:ar,en:en,icon:'LayoutTemplate',w:w,h:w===494||w===486||w===500?w*1.51:w*16/9,draw:draw};}
 function compare(k){
  k.ground(DARK,function(){k.mesh('#0b0e17',[[0,0,.94,'#20585fff'],[1,.84,.95,'#49284fff']]);});
  var mid=k.H/2,faces=k.model.subject==='characters',h=Math.min(faces?204:264,(k.H-260)/2),w=faces?h:h*.68;
  k.line(k.t('أيّهما تختار؟','WHICH WOULD YOU PICK?'),32,49,430,14,{align:'center',weight:600});
  k.line(k.title,36,90,422,27,{align:'center',weight:700});
  for(var i=0;i<2;i++){
   var y=i?mid+24:mid-h-24,x=i?462-w:32,tx=i?32:49+w,tw=413-w;
   k.pic(i,x,y,w,h,faces?32:12,{shadow:[16,6,'rgba(0,0,0,.3)']});
   k.line(i?k.t('ب','B'):k.t('أ','A'),tx,y+h*.25,tw,24,{weight:700,ink:k.flat?k.c.ink:i?'#ffbde2':'#8deee4'});
   var fit=k.fit(k.name(i),tw,h*.52,31,17,{lines:3,weight:700});
   k.para(k.name(i),tx,y+h*.37,tw,h*.54,fit.size,{lines:3,weight:700});
  }
  k.hair(33,mid,165);k.hair(296,mid,165);
  k.line(k.t('أم','OR'),204,mid,86,22,{align:'center',weight:700});
  recapFooter(k);
 }
 var comparison=frame('compare','مقارنة','Compare',494,compare);
 var groups={
  top:[frame('top-bento','لوحة','Widgets',494,bento),frame('top-music','ميوزك','Music',486,music),frame('top-ticket','تذكرة','Ticket',494,wallet),frame('top-editorial','تحريري','Editorial',416,editorial),frame('top-glass','زجاج داكن','Dark glass',416,night),frame('top-books','بوكس','Books',416,books),frame('top-neon','نيون','Neon',494,neon),frame('top-gallery','معرض','Gallery',486,gallery),frame('top-minimal','بسيط','Minimal',494,minimal),frame('top-pyramid','هرم','Pyramid',494,pyramid),frame('top-bars','شرائط','Bars',486,bars),frame('top-mosaic','فسيفساء','Mosaic',494,mosaic),frame('top-slices','شرائح','Slices',494,slices),frame('top-path','مسار','Path',486,timeline),frame('top-orbit','مدار','Orbit',494,orbit)],
  review:[frame('review-bento','لوحة','Widgets',494,reviewBento),frame('review-lyric','ميوزك','Music',486,lyric),frame('review-ticket','تذكرة','Ticket',494,reviewWallet),frame('review-editorial','تحريري','Editorial',416,reviewEditorial),frame('review-glass','زجاج داكن','Dark glass',416,reviewNight),frame('review-books','بوكس','Books',416,reviewBooks),frame('review-clear','زجاج فاتح','Clear glass',1125,reviewGlass),frame('review-story','قصة اليوم','Story',1125,reviewStory),frame('review-spotlight','ضوء','Spotlight',1125,spotlight)],
  recap:[frame('recap-lock','شاشة القفل','Lock screen',494,lock),frame('recap-memories','ذكريات','Memories',500,memories),frame('recap-spatial','زجاج','Glass',494,spatial),
   frame('recap-orbit','مدار','Orbit',494,orbitRecap),
   frame('recap-ledger','الفهرس','Index',494,ledgerRecap),
   frame('recap-spring','ربيع','Spring',494,seasonRecap),
   frame('recap-summer','صيف','Summer',494,seasonRecap),
   frame('recap-autumn','خريف','Autumn',494,seasonRecap),
   frame('recap-winter','شتاء','Winter',494,seasonRecap)]
 };
 function groupOf(kind){return ['top','ranking','list'].includes(kind)?'top':['review','work'].includes(kind)?'review':kind==='recap'?'recap':'';}
 function forKind(kind){return groups[groupOf(kind)]||[];}
 function find(id){if(id==='compare')return comparison;for(var key of Object.keys(groups)){var hit=groups[key].find(function(f){return f.id===id;});if(hit)return hit;}return null;}
 function capacity(model){return groupOf(model.kind)==='top'?10:groupOf(model.kind)==='recap'?Math.max(3,model.items.length):1;}

 function paint(ctx,env){
  var f=find(env.settings.template),T=env.tools,H=env.loaded.plan.height,backdrop=env.loaded.backdrop,full=env.settings.format==='story'&&!backdrop,S=1080/f.w;
  function run(height){
   var k=kit(ctx,env,f.w,height);k.edge=k.flat?T.mix(k.flat.background,k.flat.ink,.16):backdrop?T.mix(T.sampleCover(backdrop)||'#5a5d66','#000000',.3):'#e3e7ed';k.onAccent=T.contrastInk('#ffffff',env.colors.accent);f.draw(k);
  }
  if(full){run(H/S);return;}
  // Other sizes show the whole frame as a card on a quiet ground, the way the designs were presented.
  if(backdrop&&T.soften(ctx,backdrop,1080,H)){ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(0,0,1080,H);}
  else{
   var flat=env.settings.theme!=='print'?env.colors:null,g=ctx.createLinearGradient(0,0,1080,H);g.addColorStop(0,flat?T.mix(flat.background,flat.ink,.07):'#fafbfc');g.addColorStop(1,flat?T.mix(flat.background,flat.ink,.16):'#e2e6ec');ctx.fillStyle=g;ctx.fillRect(0,0,1080,H);
  }
  var height=f.h*S,margin=H>1400?110:H>1100?44:34,scale=Math.min((H-margin*2)/height,(1080-margin*2)/1080),card={x:0,y:0,w:1080,h:height};
  ctx.save();ctx.translate((1080-1080*scale)/2,(H-height*scale)/2);ctx.scale(scale,scale);
  ctx.save();ctx.shadowColor='rgba(20,26,44,.28)';ctx.shadowBlur=54;ctx.shadowOffsetY=20;T.round(ctx,card,60);ctx.fillStyle='#ffffff';ctx.fill();ctx.restore();
  T.round(ctx,card,60);ctx.clip();run(f.h);ctx.restore();
 }
 return {groups:groups,forKind:forKind,find:find,capacity:capacity,paint:paint,tagsOf:tagsOf};
});
