/* Lorefy Studio, drawn packs: characters animated frame by frame (16 drawn frames each), soft parts that bend, and props
   that sit on the photo's edge. Data and motion only; lorefy-decoration-studio.js owns ids, loading and the store. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory;else root.LorefyLiveStudio=factory;
})(typeof window!=='undefined'?window:globalThis,function(tools){
  'use strict';
  const {C,R,TAU,rgba,hash,clamp,star,sheet,header}=tools,FPS=11;
  // '0*3 1 2' -> 0,0,0,1,2. One entry is one drawn frame at FPS.
  const reel=text=>text.split(' ').flatMap(s=>{const [f,n=1]=s.split('*').map(Number);return Array(n).fill(f);});
  const at=(list,t)=>list[Math.floor(t*FPS)%list.length];
  const pop=u=>u<=0?0:1-Math.exp(-6*u)*Math.cos(9*u);
  const flick=(t,every,shift=0)=>{const u=(t+shift)%every;return Math.exp(-3.4*u)*Math.sin(17*u);};
  const FLAP=[0,1,2,3,4,5,6,7];

  // photo: the photo's radius inside the 1000 px drawing. cell: one frame's size in <art>-frames.webp, at: where that frame
  // sits on the drawing, parts: [sheet x,y,w,h, drawing x,y,w,h]. Drawing coordinates start at the photo's centre.
  // Kit cells: 0 corner, 1 crown, 2 emblem, 3-8 props.
  const PACKS={
    garden:{ar:'حديقة الغرز',en:'Stitch Garden',price:550,accent:'#f2797f',second:'#f3c35c',deep:'#4a2a2c',light:'#fff6ea',store:'crafted-garden',group:'crochet',art:'garden',tall:true,photo:310,
      story:['أرنب كروشيه يلوّح لك من فوق صورتك، ونحلة تلفّ حولها وزهور تتفتّح.','A crochet bunny waves over your photo while a bee laps it and flowers open.'],
      cell:[261,192],at:[-222,-506,443,325],parts:{flowers:[0,0,205,221,-386,79,330,357]},
      idle:'0*22 1 2*2 1 0*14 4 5 6*3 5 6*2 5 4 0*8 7*4 8*2 9*2 10*2 9*2 10*2 9*2 10*2 11*2 12*2 13*2 14*8 1 2 1 0*10',hello:'0*5 8*2 9*2 10*2 9*2 10*2 9*2 10*2 9*2 10*2 11*2 12*2 14*9',happy:[8,9,10,11,12],
      line:['#8a9a5b','#e9efcf'],drift:[5],side:['bloom'],pile:[[8,26,-16,92],[7,78,-8,70],[8,122,0,50],[6,10,-78,62]],rain:[5,8,8]},
    patchwork:{ar:'خيط وحكاية',en:'Thread Tales',price:600,accent:'#ee7f98',second:'#5fb7bd',deep:'#43283f',light:'#fff4ee',store:'crafted-patchwork',group:'crochet',art:'patch',tall:true,photo:310,
      story:['قطة محبوكة تلعب بكرة الخيط، والخيط يتمايل حول صورتك كأنه حي.','A knitted kitten plays with her yarn and the thread sways around your photo.'],
      cell:[208,216],at:[64,13,381,395],parts:{thread:[0,0,290,477,-389,-357,467,770],granny:[292,0,99,120,-335,220,159,193]},
      idle:'0*14 1 2*2 1 3*10 4*4 5*3 6*4 7*6 8*2 9*2 10*2 11*2 8*2 9*2 10*2 11*2 12*4 13*5 14*4 15*6',hello:'0*5 8*2 9*2 10*2 11*2 8*2 9*2 10*2 11*2 8*2 9*2 12*4 15*9',happy:[8,9,10,11,12],
      line:['#ee7f98','#ffd9e0'],drift:[7],side:['swing',5,7,6],pile:[[3,34,-22,104],[4,104,-6,70],[5,140,6,44],[6,16,-84,46]],rain:[7,5,6,4]},
    dawn:{ar:'مسافرة الفجر',en:'Dawn Wayfarer',price:650,accent:'#e0a94a',second:'#e8909a',deep:'#4a2c1c',light:'#fff3d6',store:'crafted-dawn',group:'expressive-elves',art:'dawn',photo:310,
      story:['أذنا إلف وإكليل ذهبي ووشاح في الريح، وطائر يغرّد ثم يطير حول صورتك.','Elf ears, a golden wreath and a scarf in the wind; a bird sings, then flies around your photo.'],
      cell:[223,200],at:[140,-409,230,206],parts:{vine:[0,0,205,201,-329,-388,330,324],scarf:[0,203,374,165,-310,140,604,266],ear:[376,203,97,164,-452,-170,157,264],tails:[0,370,168,124,141,243,271,200],drop:[170,370,28,46,-348,92,45,75]},
      idle:'8*14 9 8*8 10*9 8*4 11*3 8 11*3 8 11*5 8*6 13*8 14*3 8*30',happy:[11],
      line:['#d9a441','#fff0c2'],drift:[3,4],side:['leaf',3,4],pile:[[8,44,-6,130],[8,132,10,92],[3,18,-70,54],[4,78,-62,42]],rain:[3,4,5,7]},
    dusk:{ar:'إلف الشفق',en:'Aurora Sentinel',price:750,accent:'#a98be8',second:'#6fd6ea',deep:'#1f1a44',light:'#f4efff',store:'crafted-dusk',group:'expressive-elves',art:'dusk',photo:335,
      story:['بومة الشفق تحرس صورتك، وشريط من ضوء الشمال يتموّج تحت قرنين من فضة.','An aurora owl guards your photo as northern light ripples beneath silver antlers.'],
      cell:[258,229],at:[-340,31,318,281],parts:{aurora:[0,0,263,260,-89,-20,424,420],ear:[265,0,85,130,-461,-132,137,210],antler:[352,0,141,116,-288,-461,228,187],moon:[0,262,74,71,-58,-383,120,114],drop:[76,262,37,43,-375,76,59,69]},
      idle:'0*18 1 2*2 3 0*10 4*2 5*2 6*10 5*2 4*2 0*8 8*2 9*2 10*3 9*2 10*3 9*2 10*3 11*2 12*4 13*9 14*3 1 2 1 15*10',hello:'8 9 10 11 8 9 10 11 12*3 0*6 4 5 6*8 5 4 0*3 9*2 10*2 9*2 10*2 9*2 10*2 11*2',happy:[9,10],
      line:['#8e86c9','#eef0ff'],drift:[7,6,7],side:['glint',3,4],pile:[[8,44,0,130],[4,30,-26,96],[3,88,-14,64],[8,132,12,86]],rain:[7,6,5,7]},
    'frog-hat':{ar:'ضفدع الصوف',en:'Woolly Frog',price:500,accent:'#4fb3ad',second:'#f29db4',deep:'#173f45',light:'#effcf8',group:'crochet',art:'frog',tall:true,photo:300,
      story:['قبعة ضفدع محبوكة تلبسها صورتك: ترمش وتنفخ خدودها وتمدّ لسانها لليعسوب.','Your photo wears a knitted frog hat: it blinks, puffs its cheeks and sticks its tongue out at the dragonfly.'],
      cell:[217,159],at:[-220,-486,440,323],parts:{flap:[0,0,112,278,-340,-178,140,348],lily:[114,0,169,118,66,160,211,147]},
      idle:'0*20 1 2*2 1 0*8 4*8 5*8 6*6 8*2 9*6 8*2 9*6 10*7 0*8 5*6 11*6 12*4 13*8 7*6 13*8 15*12',hello:'0*5 7*4 13*7 8*2 9*5 8 9*4 10*6 11*7 12*3 13*12',happy:[13],
      line:['#3f8f8a','#d5f5ee'],drift:[5],side:['bloom'],pile:[[8,30,-14,104],[7,90,-6,72],[8,138,2,52],[6,8,-82,60]],rain:[5,8,5,8]},
    'baby-dragon':{ar:'التنين الصغير',en:'Baby Dragon',price:800,accent:'#3fae8d',second:'#f7a23b',deep:'#14403a',light:'#fff4dc',group:'crochet',art:'dragon',photo:310,
      story:['تنين كروشيه جالس على صورتك: يرفرف بجناحيه، ينفث لهبًا صغيرًا ثم يضحك.','A crochet dragon sits on your photo, flaps its wings, puffs a tiny flame and laughs about it.'],
      cell:[250,214],at:[5,-495,385,330],parts:{egg:[0,0,219,203,-393,141,313,290]},
      idle:'0*18 1 2*2 1 0*10 4 5*2 4 6 5*2 4 5*2 4 0*8 8*7 9 10 9 10*2 9 10*2 11*2 12*7 13*5 14*4 13*5 14*4 0*6 1 2 1 15*12',hello:'0*4 4 5*2 4 5*2 4 8*6 9 10*2 9 10*3 11 10*2 11*2 12*6 13*4 14*4 13*4 14*9',happy:[13,14],fire:[9,10],
      line:['#2f8f74','#ffe1a3'],drift:[3],side:['bloom'],pile:[[3,24,-10,78],[8,78,-22,122],[3,138,0,58],[6,18,-74,74]],rain:[3,4]},
    'mushroom-elf':{ar:'إلف الغابة',en:'Mushroom Elf',price:600,accent:'#e2514a',second:'#f5c25a',deep:'#3b1a1c',light:'#fff3c9',group:'expressive-elves',art:'mushroom',photo:310,
      story:['جنية غابة ترفع فانوسها فتضيء صورتك، وقبعة فطر بأذني إلف، ويراعات تدور حولك.','A forest sprite lifts her lantern to light your photo, under a mushroom cap with elf ears and circling fireflies.'],
      cell:[204,174],at:[35,139,309,264],parts:{cap:[0,0,285,205,-394,-467,407,293],ear:[287,0,118,130,-475,-110,168,185]},
      idle:'0*16 1 2*2 1 0*8 4*2 5*3 6*2 7*2 4*2 5*3 6*2 7*2 0*10 1 2 1 15*5 8*2 9*3 10*14 9*3 10*8 11*3 8*2 0*5 12*3 13*3 12*3 13*3 14*12 15*8',hello:'0*5 12*3 13*3 12*3 13*3 12*3 8*2 9*3 10*10 11*2 10*6 14*8 0*4',happy:[14],glow:[9,10,11],
      line:['#7d5530','#ffe08a'],drift:[5],side:['bloom'],pile:[[8,30,-20,128],[7,96,-6,88],[6,146,4,64],[8,-2,-92,84]],rain:[5,4,5]},
    'space-cat':{ar:'قطة الفضاء',en:'Space Cat',price:900,accent:'#8d7bf0',second:'#ff8fb8',deep:'#1b1540',light:'#fff6cf',art:'spacecat',tall:true,photo:300,
      story:['قطة رائدة فضاء تطفو عند صورتك وتلوّح وتمسك نجمة، وصاروخ وردي يدور حولك.','An astronaut cat floats by your photo, waves and catches a star while a pink rocket circles you.'],
      cell:[215,247],at:[112,-483,318,365],parts:{planet:[0,0,120,90,-471,-52,133,100]},
      idle:'0*16 1 2*2 1 0*6 4*2 5*3 6*2 7*2 4*2 5*3 6*2 7*2 0*8 8*2 9*2 10*4 11*3 10*4 11*3 10*4 9*2 8*2 0*8 1 2 1 0*4 12*7 13*6 14*18 15*8',hello:'0*4 8*2 9*2 10*4 11*3 10*4 11*3 10*4 9*2 12*6 13*5 14*18',happy:[14],
      line:['#6d5bd0','#ffd86b'],drift:[5],side:['gem',5,7,8],pile:[[2,26,-14,104],[7,92,-10,70],[5,148,0,60],[8,34,-88,66]],rain:[5,6,5]}
  };
  for(const p of Object.values(PACKS)){p.drawn=true;p.idle=reel(p.idle);if(p.hello)p.hello=reel(p.hello);}

  // ---- drawing --------------------------------------------------------------------------------------------
  function part(c,p,name,pivot=[0,0],turn=0,k=1){
    const img=sheet(p,'parts');if(!img)return;const [sx,sy,sw,sh,x,y,w,h]=p.parts[name];
    c.save();c.translate(pivot[0],pivot[1]);c.rotate(turn);c.scale(k,k);c.drawImage(img,sx,sy,sw,sh,x-pivot[0],y-pivot[1],w,h);c.restore();
  }
  // Cloth, thread and light: the part is drawn in slices that follow the wave. Slices end on whole device pixels, so neither
  // gaps nor doubled edges show in see-through art.
  function bend(c,p,name,wave,tall){
    const img=sheet(p,'parts');if(!img)return;const [sx,sy,sw,sh,x,y,w,h]=p.parts[name],m=c.getTransform(),k=tall?m.d:m.a,o=tall?m.f:m.e,from=tall?y:x,size=tall?h:w,end=from+size;
    const step=Math.max(2,Math.round(size*k/60));
    for(let px=Math.round(from*k+o),a=from;a<end;){px+=step;const b=Math.min(end,(px-o)/k);if(b<=a)continue;const u=(a-from)/size,v=(b-a)/size,d=Math.round(wave(u)*k)/k;
      if(tall)c.drawImage(img,sx,sy+sh*u,sw,sh*v,x+d,a,w,b-a);else c.drawImage(img,sx+sw*u,sy,sw*v,sh,a,y+d,b-a,h);a=b;}
  }
  function frame(c,p,i,x,y,w,h){const img=sheet(p,'frames');if(img)c.drawImage(img,i%4*p.cell[0],(i>>2)*p.cell[1],p.cell[0],p.cell[1],x,y,w,h);}
  // The character breathes between its drawn frames; its feet stay put.
  function actor(c,p,f,t){const [x,y,w,h]=p.at,k=.014*Math.sin(t*2.1);frame(c,p,f,x-w*k/-2,y-h*k,w*(1-k),h*(1+k));}
  // One kit cell, centred on x,y. Props keep a margin inside their cell, so size is the cell's size.
  function prop(c,p,cell,x,y,size,turn=0,sx=1,sy=1){
    const img=sheet(p,'kit');if(!img||size<=0)return;
    c.save();c.translate(x,y);c.rotate(turn);c.scale(sx,sy);c.drawImage(img,cell%3*256,Math.floor(cell/3)*256,256,256,-size/2,-size/2,size,size);c.restore();
  }
  function bloom(c,p,x,y,size,t){const u=t%9,cell=u<.5?6:u<1?7:8,k=u<1?.8+.2*pop((u%.5)*3):u>8.6?.8:1;prop(c,p,cell,x,y,size*k,.06*Math.sin(t*1.6));}
  // The pack's traveller: it flies or rolls around the photo, along the page frame and across the page.
  const TRAVEL={
    garden(c,p,t,x,y,s,dir){prop(c,p,Math.floor(t*16)%2?4:3,x,y+Math.sin(t*9)*s*.05,s,.08*Math.sin(t*5)*dir,dir);},
    patch(c,p,t,x,y,s,dir){prop(c,p,3,x,y,s,dir*t*3.4);},
    frog(c,p,t,x,y,s,dir){prop(c,p,Math.floor(t*15)%2?4:3,x,y+Math.sin(t*7)*s*.06,s,.06*Math.sin(t*4)*dir,dir);},
    dragon(c,p,t,x,y,s,dir){frame(flip(c,x,-dir),p,[4,5,6,5][Math.floor(t*11)%4],-s*.6,y-s*.5,s*1.2,s*1.03);c.restore();},
    mushroom(c,p,t,x,y,s,dir){glow(c,x,y+s*.06,s*.55,.55+.25*Math.sin(t*4));prop(c,p,Math.floor(t*14)%2?4:3,x,y+Math.sin(t*6)*s*.06,s,.1*Math.sin(t*3)*dir,dir);},
    spacecat(c,p,t,x,y,s,dir){prop(c,p,Math.floor(t*12)%2?4:3,x,y,s*1.15,dir*(Math.PI/2+.12*Math.sin(t*3)));},
    dawn(c,p,t,x,y,s,dir){frame(flip(c,x,-dir),p,FLAP[Math.floor(t*15)%8],-s/2,y-s*.45,s,s*.9);c.restore();},
    dusk(c,p,t,x,y,s){frame(c,p,[8,9,10,9][Math.floor(t*9)%4],x-s/2,y-s*.45,s,s*.89);}
  };
  function flip(c,x,sx){c.save();c.translate(x,0);c.scale(sx,1);return c;}
  // Warm lantern light.
  function glow(c,x,y,r,a){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,224,120,'+a+')');g.addColorStop(1,'rgba(255,200,80,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
  const hearts=(c,p,cell,t,x,y,size)=>{for(let i=0;i<3;i++){const u=(t*.8+i/3)%1;c.globalAlpha=Math.sin(Math.PI*u);prop(c,p,cell,x+(i-1)*size*1.1+Math.sin(t*3+i)*6,y-u*size*1.8,size*(.6+.4*u),.2*Math.sin(t*4+i));}c.globalAlpha=1;};
  const glint=(c,p,x,y,size,t,every,shift=0)=>{const u=((t+shift)%every)/.7;if(u<1)star(c,x,y,size*Math.sin(Math.PI*u),p.light,Math.sin(Math.PI*u));};
  // Both ears: the left one is drawn, the right one is its mirror. The earring swings from its own hook.
  function ears(c,p,t,pivot,hook){for(const side of [1,-1]){c.save();c.scale(side,1);c.translate(pivot[0],pivot[1]);c.rotate(.13*flick(t,side>0?4.6:6.1,side>0?0:1.7)+.02*Math.sin(t*1.4));c.translate(-pivot[0],-pivot[1]);
    part(c,p,'ear');if(p.parts.drop)part(c,p,'drop',hook,.16*Math.sin(t*2.3+side)+.3*flick(t-.12,side>0?4.6:6.1,side>0?0:1.7));c.restore();}}

  // ---- avatar decorations (drawing coordinates) -------------------------------------------------------------
  const SCENES={
    garden(c,p,t){
      const f=at(p.idle,t),u=(t%13)/5.5,lap=u<1?u*u*(3-2*u):0,a=.62+(lap?lap*TAU:.1*Math.sin(t*1.3)),r=p.photo+74+14*Math.sin(t*2.2),go=u<1&&t>0;
      part(c,p,'flowers',[-230,250],.035*Math.sin(t*1.2),1+.012*Math.sin(t*1.9));
      const bee=()=>{
        if(go)for(let i=1;i<9;i++){const b=a-i*.075;c.fillStyle=rgba(p.deep,.5*(1-i/9));c.beginPath();c.arc(Math.cos(b)*r,Math.sin(b)*r,4,0,TAU);c.fill();}
        TRAVEL.garden(c,p,t,Math.cos(a)*r,Math.sin(a)*r,225,go&&Math.sin(a)>0?-1:go?1:-1);};
      bee();actor(c,p,f,t);
      bloom(c,p,338,44,118,t+1);
      if(p.happy.includes(f))hearts(c,p,5,t,-250,-330,84);
    },
    patch(c,p,t){
      const f=at(p.idle,t),tug=f===5||p.happy.includes(f)?1:.35;
      bend(c,p,'thread',u=>(9*Math.sin(u*7-t*2.4)+5*Math.sin(u*13+t*3.1)*tug)*Math.sin(Math.PI*Math.min(1,u*1.12)),true);
      part(c,p,'granny',[-255,232],.07*Math.sin(t*1.7));
      actor(c,p,f,t);
      const u=t%7;if(u<1.4)prop(c,p,5,-318,-40-90*Math.abs(Math.sin(u*4.5))*Math.exp(-u*1.6),96,u*4.5);
      if(p.happy.includes(f))hearts(c,p,7,t,300,20,84);
    },
    frog(c,p,t){
      for(const side of [1,-1]){c.save();c.scale(side,1);c.translate(22,-44);part(c,p,'flap',[-255,-168],.2+.05*Math.sin(t*1.8+side)+.05*flick(t,5.2,side>0?0:2));c.restore();}
      c.save();c.translate(26,30+4*Math.sin(t*1.5));part(c,p,'lily',[200,224],.04*Math.sin(t*1.1));c.restore();
      actor(c,p,at(p.idle,t),t);
      // The dragonfly laps the photo and hovers near the hat when the tongue comes out.
      const a=-.35+(t?t*.55+.5*Math.sin(t*.55):0),r=p.photo+92+12*Math.sin(t*2.1);TRAVEL.frog(c,p,t,Math.cos(a)*r,Math.sin(a)*r,200,Math.sin(a)>0?-1:1);
    },
    dragon(c,p,t){
      const f=at(p.idle,t),hot=p.fire.includes(f),shake=flick(t,6.5,2);
      part(c,p,'egg',[-240,420],.09*shake+.012*Math.sin(t*1.6),1+.03*Math.abs(shake));
      glint(c,p,-268,348,46,t,4);glint(c,p,-190,372,40,t,4,2);
      actor(c,p,f,t);
      // The flame warms the top of the photo and throws a few sparks.
      if(hot)for(let i=0;i<4;i++){const u=(t*1.5+i/4)%1;c.globalAlpha=1-u;prop(c,p,4,20-u*130,-330-30*Math.sin(u*5+i*2),70*(1-u*.5),-1.4+Math.sin(t*5+i)*.4);}
      c.globalAlpha=1;
    },
    mushroom(c,p,t){
      const f=at(p.idle,t),lit=p.glow.includes(f),[x,y,w,h]=p.at;
      ears(c,p,t,[-310,0]);
      // The cap is soft: it bounces now and then and drops a few spores.
      part(c,p,'cap',[-200,-190],.02*Math.sin(t*1.3)+.05*flick(t,5.6,1),1+.02*Math.sin(t*1.9)+.04*Math.abs(flick(t,5.6,1)));
      for(let i=0;i<7;i++){const u=(t*.22+i/7)%1;c.globalAlpha=Math.sin(Math.PI*u)*.9;c.fillStyle=p.light;c.beginPath();c.arc(-320+i*52+16*Math.sin(t*1.4+i*2),-250-hash(i)*60+u*170,5+hash(i+9)*5,0,TAU);c.fill();}
      c.globalAlpha=1;
      glow(c,x+w*(lit?.14:.22),y+h*(lit?.38:.72),lit?210:110,(lit?.7:.4)+.08*Math.sin(t*9));
      // Fireflies pass behind the sprite, never over her face.
      for(let i=0;i<3;i++){const a=t*(.42+i*.09)+i*2.2,r=p.photo+(i%2?66:34)+16*Math.sin(t*1.7+i*2);TRAVEL.mushroom(c,p,t+i*.3,Math.cos(a)*r,Math.sin(a)*r,i?104:150,Math.sin(a)>0?-1:1);}
      actor(c,p,f,t);
      if(p.happy.includes(f))for(const [dx,dy,d] of [[w+6,30,.3],[-6,h*.6,0]])glint(c,p,x+dx,y+dy,44,t,.9,d);
    },
    spacecat(c,p,t){
      const f=at(p.idle,t),a=2.36+t*.8,r=p.photo+72,sway=.05*Math.sin(t*.9),far=Math.sin(a)<-.2;
      [[-300,-300,46],[-210,-372,34],[-372,-190,38],[320,250,44],[210,352,36],[-60,398,40]].forEach(([x,y,s],i)=>star(c,x,y,s*(.55+.45*Math.sin(t*2.2+i*1.9)),i%2?p.light:p.second,.9));
      const u=(t%7)/1.1;if(t&&u<1)prop(c,p,6,-420+560*u,-470+300*u,130*Math.sin(Math.PI*u),-Math.PI/2);
      c.save();c.translate(50,9*Math.sin(t*1.1));part(c,p,'planet',[-405,-2],.12*Math.sin(t*.7),1.45);c.restore();
      // The rocket laps the photo and leaves a trail of sparks.
      const rocket=()=>{for(let i=1;i<11;i++){const b=a-.16-i*.05;c.fillStyle=rgba(i%2?p.second:p.light,.8*(1-i/11));c.beginPath();c.arc(Math.cos(b)*r+Math.sin(i*9+t*8)*5,Math.sin(b)*r,11*(1-i/12),0,TAU);c.fill();}
        prop(c,p,Math.floor(t*12)%2?4:3,Math.cos(a)*r,Math.sin(a)*r,190,a+Math.PI);};
      if(far)rocket();
      // The cat floats: it bobs and tilts as one body, its drawn frames add the tail, the wave and the catch.
      const [x,y,w,h]=p.at;c.save();c.translate(x+w/2+6*Math.sin(t*.8),y+h/2+13*Math.sin(t*1.3));c.rotate(sway);c.translate(-x-w/2,-y-h/2);frame(c,p,f,x,y,w,h);c.restore();
      if(!far)rocket();
      if(p.happy.includes(f))hearts(c,p,5,t,110,-330,64);
    },
    dawn(c,p,t){
      const gust=.6+.4*Math.sin(t*.7);
      ears(c,p,t,[-310,0],[-326,95]);
      bend(c,p,'tails',u=>26*u*Math.sin(u*4.2-t*3.6)*gust);
      bend(c,p,'scarf',u=>6*Math.sin(u*6-t*2.2)*Math.sin(Math.PI*Math.min(1,u*1.35)));
      part(c,p,'vine');c.save();c.scale(-1,1);part(c,p,'vine');c.restore();
      const s=(t%4.5)/1.6;if(s<1)star(c,Math.cos(Math.PI*(1.12+.76*s))*(p.photo+12),Math.sin(Math.PI*(1.12+.76*s))*(p.photo+12),52*Math.sin(Math.PI*s),p.light,.95);
      glint(c,p,0,-352,40,t,3.7,1.2);
      // The bird sings on its branch, then takes one lap around the photo and lands on the same spot.
      const [x,y,w,h]=p.at,rest=p.idle.length/FPS,u=(t%(rest+5.2)-rest)/5.2;
      if(u<=0)return actor(c,p,at(p.idle,t%(rest+5.2)),t);
      const a0=Math.atan2(y+h/2,x+w/2),r=Math.hypot(x+w/2,y+h/2),a=a0-TAU*u*u*(3-2*u),far=r-24*Math.sin(Math.PI*u);
      c.save();c.translate(Math.cos(a)*far,Math.sin(a)*far);c.scale(Math.sin(a)>0?-1:1,1);frame(c,p,FLAP[Math.floor(t*15)%8],-w/2,-h/2,w,h);c.restore();
    },
    dusk(c,p,t){
      for(const side of [1,-1]){c.save();c.scale(side,1);part(c,p,'antler',[-75,-285],.028*Math.sin(t*1.1+(side>0?0:.6)));c.restore();}
      part(c,p,'moon',[0,-383],.1*Math.sin(t*1.5));
      ears(c,p,t,[-330,0],[-348,78]);
      c.save();c.globalAlpha=.86+.14*Math.sin(t*1.7);bend(c,p,'aurora',u=>(15*Math.sin(u*6.5-t*2)+6*Math.sin(u*14+t*2.7))*(.35+.65*u));c.restore();
      actor(c,p,at(p.idle,t),t);
      [[-234,-414,46],[-166,-358,60],[-92,-336,44],[234,-414,52],[166,-358,60],[92,-336,44],[-344,122,46],[344,122,46]].forEach(([x,y,s],i)=>glint(c,p,x,y,s,t,5,i*.63));
    }
  };
  function avatar(c,p,t){
    c.save();c.translate(C,C);c.scale(R/p.photo,R/p.photo);
    for(let i=0;i<p.drift.length*2;i++){const u=(t*.09+hash(i+3))%1,a=hash(i+21)*TAU;c.globalAlpha=Math.sin(Math.PI*u)*(t?1:.8);
      prop(c,p,p.drift[i%p.drift.length],Math.cos(a)*(p.photo+80)+18*Math.sin(t+i),Math.sin(a)*(p.photo+50)+(u-.5)*160,72,t*.5+i);}
    c.globalAlpha=1;SCENES[p.art](c,p,t);c.restore();
  }

  // ---- page frame --------------------------------------------------------------------------------------------
  function page(c,p,t,w,h){
    const cap=header(w);if(h<cap.line+80)return;
    const T=cap.line+6,L=10,X=w-10,B=h-10,r=20,flat=X-L,tall=B-T,[dark,bright]=p.line;
    const path=()=>{c.beginPath();c.moveTo(w/2,T);c.arcTo(X,T,X,B,r);c.arcTo(X,B,L,B,r);c.arcTo(L,B,L,T,r);c.arcTo(L,T,X,T,r);c.closePath();};
    c.save();c.lineCap='round';path();c.strokeStyle=rgba(p.deep,.75);c.lineWidth=7;c.stroke();c.strokeStyle=dark;c.lineWidth=5;c.stroke();
    // Stitches for wool, a running light for metal.
    if(p.group==='crochet'){c.setLineDash([5,7]);c.lineDashOffset=-t*5;c.strokeStyle=bright;c.lineWidth=2.2;c.stroke();}
    else{c.strokeStyle=rgba(bright,.8);c.lineWidth=1.4;c.stroke();c.setLineDash([64,Math.max(90,(flat+tall)-64)]);c.lineDashOffset=-t*90;c.strokeStyle='#fff';c.lineWidth=2.6;c.stroke();}
    c.restore();
    // Props along both sides, then the corners, the crown and the traveller.
    const [mode,...cells]=p.side,many=Math.max(1,Math.min(5,Math.floor((tall-230)/150)));
    for(let side=0;side<2;side++)for(let i=0;i<many;i++){const k=side*many+i,x=side?X:L,y=T+130+(tall-230)*(i+.5)/many,cell=cells[k%cells.length];
      if(mode==='bloom')bloom(c,p,x,y,38,t+k*1.4);
      else if(mode==='swing'){c.save();c.translate(x,y);c.rotate(.28*Math.sin(t*1.9+k));prop(c,p,cell,0,14,36);c.restore();}
      else if(mode==='leaf')prop(c,p,cell,x,y,40,(side?1:-1)*.5+.16*Math.sin(t*2.2+k),side?1:-1);
      else{prop(c,p,cell,x,y,40,.04*Math.sin(t+k));glint(c,p,x,y-8,11,t,4,k*.9);}}
    const img=sheet(p,'kit'),S=Math.min(104,w*.27);
    if(img)for(let i=0;i<4;i++){c.save();c.translate(i%2?X+7:L-7,i>1?B+7:T-7);c.scale(i%2?-1:1,i>1?-1:1);c.rotate(.03*Math.sin(t*1.4+i));c.drawImage(img,0,0,256,256,0,0,S,S);c.restore();}
    const u=(t/34)%1*(flat+tall)*2;let x=L+u,y=T,turn=0;
    if(u>flat){x=X;y=T+u-flat;turn=1;}if(u>flat+tall){x=X-(u-flat-tall);y=B;turn=2;}if(u>flat*2+tall){x=L;y=B-(u-flat*2-tall);turn=3;}
    if(p.group==='crochet'){c.save();c.translate(x,y);if(p.art!=='patch')c.rotate(turn*Math.PI/2);TRAVEL[p.art](c,p,t,0,p.art==='patch'?0:-4,42,1);c.restore();}
    else{const q=(t%15)/6;if(q<1&&q>0)TRAVEL[p.art](c,p,t,w+40-q*(w+80),T+44+14*Math.sin(q*9),62,-1);}
    const k=Math.min(cap.width*1.06,cap.height*(p.tall?1.3:2.1));
    prop(c,p,1,w/2,cap.line-29+1.5*Math.sin(t*1.5),k,.035*Math.sin(t*1.2));
  }

  // ---- profile effect: a short drawn opening, then calm weather and a visitor now and then -----------------------
  function effect(c,p,T,e,intro,w,h,cx,cy){
    for(let i=0;i<16&&intro<1;i++){const a=i*TAU/16+hash(i)*.4,d=(1-Math.pow(1-intro,3))*(80+hash(i+1)*Math.min(w,h)*.5);c.globalAlpha=Math.min(1,(1-intro)*2);
      prop(c,p,p.rain[i%p.rain.length],cx+Math.cos(a)*d,cy+Math.sin(a)*d,26+hash(i+2)*26,a+intro*4);}
    for(let i=0;i<14;i++){const u=(T*(.03+hash(i+4)*.03)+hash(i))%1;c.globalAlpha=.95*intro*Math.sin(Math.PI*u);
      prop(c,p,p.rain[i%p.rain.length],hash(i+5)*w+Math.sin(T*.9+i)*18,u*(h+30)-15,18+hash(i+2)*16,Math.sin(T*1.1+i)*.9);}
    c.globalAlpha=1;
    // Reduced motion stops here: e is then far past the opening and T is 0.
    if(!T)return;
    const k=Math.min(1,w/390),gone=clamp((e-6)/.5);
    if(gone<1){
      const S=Math.min(w*.62,h*.5,270),u=e-.45;
      if(p.hello){const up=pop(u*1.1)*(1-Math.pow(clamp((e-4.9)/.5),2)),H=S*p.cell[1]/p.cell[0];if(u>0)frame(c,p,p.hello[Math.min(p.hello.length-1,Math.floor(u*FPS))],(w-S)/2,h-H*.98*up,S,H);}
      else if(u>0){const v=clamp(u/4.6),x=v<.35?w+S/2-(w/2+S/2)*(1-Math.pow(1-v/.35,2)):v<.7?w/2:w/2-(w/2+S)*Math.pow((v-.7)/.3,2);TRAVEL[p.art](c,p,T,x,h*.62+16*Math.sin(T*2.6),S,-1);}
      p.pile.forEach(([cell,x,y,s],i)=>{const g=pop(e-.2-i*.14)*(1-gone);for(const side of [0,1])prop(c,p,cell,side?w-x*k:x*k,h+y*k-s*k*.3*g,s*k*g*1.25,.05*Math.sin(T*1.7+i+side),side?-1:1);});
    }
    const v=((e-9)%17)/5.5;
    if(e>9&&v<1){const dir=Math.floor((e-9)/17)%2?-1:1,s=Math.min(84,w*.22),x=dir>0?v*(w+s*2)-s:w+s-v*(w+s*2),y=p.art==='patch'?h*.42-46*Math.abs(Math.sin(v*14)):h*.3+20*Math.sin(v*10);
      if(p.art==='patch'){c.strokeStyle=p.accent;c.lineWidth=2.4;c.beginPath();for(let i=0;i<=24;i++){const q=x-dir*i*8;c.lineTo(q,y+(h*.42-y)*Math.min(1,i/5)+18+5*Math.sin(i*.6+T*3)*Math.min(1,i/5));}c.stroke();}
      for(const [dx,dy,q] of p.art==='dawn'?[[-62,30,.62],[-74,-28,.54],[0,0,1]]:[[0,0,1]])TRAVEL[p.art](c,p,T+dx,x+dir*dx,y+dy,s*q,dir);}
  }
  return {PACKS,layers:['frames','parts','kit'],reel,at,pop,FPS,avatar,page,effect};
});
