/* Lorefy Studio: the fourteen animated packs of the store, all bought with Ink (layered avatar, page frame, profile effect;
   nameplate and theme are CSS). Six living packs move here; the eight drawn ones live in lorefy-live-studio.js. */
(function(root,factory){
  const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;
  if(root.document)root.LorefyDecorationStudio=api;
})(typeof window!=='undefined'?window:globalThis,function(root){
  'use strict';
  const TAU=Math.PI*2,C=200,R=120;
  const frame=root.LorefyFrameMotion||(typeof require==='function'?require('./lorefy-frame-motion.js'):null);
  const LIVING={
    // Living packs: Gemini painted an empty ring, and each character alone in two poses (<art>-cast.webp, one row each: pose A | pose B).
    // at = the character's box from the ring centre, in ring widths; src = [row top, width, height] in the sheet; act = how it moves.
    // play = the same character in 16 drawn frames (<art>-play.webp, 4 x 4): idle on the avatar, hello for the page opening.
    // motes = [shape, colour, 1 falls | -1 rises]; trip = the character that crosses the profile effect.
    'mochi-cat':{ar:'قطة الموتشي',en:'Mochi Cat',price:450,accent:'#ff9fbb',second:'#ffd9a0',deep:'#3a1426',light:'#fff4f6',art:'mochi',hole:.3155,
      motes:[['heart','#ff7fa3',-1],['petal','#ffc2d2',1],['petal','#ffd0dd',1]],trip:{who:0,size:104,dir:1,roll:true},
      cast:[{act:'greet',at:[-.491,-.186,.255,.42],src:[0,163,269],play:{cell:[161,282],at:[-.483,-.183,.237,.414],
        idle:'0*16 1 2*2 1 0*6 4*3 5*3 6*3 7*3 4*3 5*3 6*3 7*3 0*8 8*3 9*2 10*4 9*3 10*4 9*3 10*4 9*2 11*4 0*8 1 2 1 0*4 12*3 13*4 12*3 13*4 12*3 13*4 0*6 14*12 15*8',hello:'0*4 8*3 9*2 10*4 9*3 10*4 9*3 10*4 11*3 14*14 11*6 4*3 5*3 6*3'}},{act:'nap',at:[.277,-.064,.206,.225],src:[269,132,144]}],
      story:['قطة كسولة تلوّح لك، وصديقتها نائمة بين الفراولة والموتشي.','A lazy cat waves at you while her friend naps among strawberries and mochi.']},
    'berry-bear':{ar:'دبدوب التوت',en:'Berry Bear',price:500,accent:'#e5506e',second:'#b9a2f2',deep:'#2a1636',light:'#fff3e2',art:'berry',hole:.306,
      motes:[['heart','#ff8aa0',-1],['petal','#ffffff',1],['snow','#7c8fe0',1]],trip:{who:1,size:112,dir:1,roll:true},
      cast:[{act:'peek',at:[.115,-.448,.291,.287],src:[0,186,184]},{act:'greet',at:[-.496,.019,.396,.444],src:[184,253,284],play:{cell:[246,297],at:[-.508,-.004,.384,.464],
        idle:'0*14 1 2*2 1 0*6 4*2 5*4 6*3 5*4 6*3 5*4 7*2 0*8 8*5 9*4 10*4 11*4 12*4 10*4 11*4 12*4 13*18 0*8 14*3 15*3 14*3 15*3 14*3 1 2 1 15*8',hello:'0*4 4*2 5*4 6*3 5*4 6*3 5*4 7*2 8*4 9*4 10*3 11*3 12*3 13*30'}}],
      story:['دبدوب يلوّح بكفه، وصغيره يطلّ عليك من فوق إطار التوت.','A bear waves his paw while his cub peeks over a ring of berries.']},
    'bubble-axolotl':{ar:'أكسولوتل الفقاعات',en:'Bubble Axolotl',price:450,accent:'#7fdbe6',second:'#ffa9c4',deep:'#10304a',light:'#f3fdff',art:'axolotl',hole:.306,
      motes:[['bubble','#8fd8ea',-1],['bubble','#ff9fc0',-1],['bubble','#b9a9f0',-1]],trip:{who:0,size:132,dir:-1},
      cast:[{act:'swim',at:[.037,-.122,.416,.504],src:[0,266,322],play:{cell:[291,281],at:[-.035,-.121,.518,.5],
        idle:'0*2 1*2 2*2 3*2 4*2 5*2 6*2 7*2 0*2 1*2 2*2 3*2 4*2 5*2 6*2 7*2 0*2 1*2 2*2 3*2 8 9*2 8 4*2 5*2 6*2 7*2 0*2 1*2 2*2 3*2 4*2 5*2 6*2 7*2 0*3 10*4 11*7 12*12 13*5 14*14 8 9 8',hello:'0*2 1*2 2*2 3*2 4*2 5*2 6*2 7*2 10*4 11*6 12*10 13*5 14*18'}},{act:'swim',at:[-.375,-.398,.266,.381],src:[322,170,244]}],
      story:['أكسولوتلان يسبحان حول صورتك وخلفهما فقاعات لا تنتهي.','Two axolotls swim laps around your photo and trail endless bubbles.']},
    'snow-penguin':{ar:'بطريق الثلج',en:'Snow Penguin',price:400,accent:'#9fd4f5',second:'#f0626a',deep:'#12283f',light:'#f4fbff',art:'penguin',hole:.306,
      motes:[['snow','#ffffff',1],['flake','#9fcbee',1],['snow','#bfdcf5',1]],trip:{who:0,size:104,dir:1,tilt:-.42},
      cast:[{act:'slide',at:[.127,-.418,.299,.205],src:[0,192,131]},{act:'greet',at:[-.426,-.026,.309,.434],src:[131,198,278],play:{cell:[226,280],at:[-.437,-.02,.342,.423],
        idle:'0*14 1 2*2 1 0*6 4*2 5*3 6*2 7*2 4*2 5*3 6*2 7*2 4*2 5*3 6*2 7*2 0*8 8*2 9*3 10*4 9*3 10*4 9*3 10*4 11*2 0*8 1 2 1 12*5 13*4 12*3 13*6 14*12 15*8',hello:'0*4 4*2 5*3 6*2 7*2 4*2 5*3 6*2 7*2 9*3 10*4 9*3 10*4 11*2 14*24'}}],
      story:['بطريق يتزحلق حول صورتك، وصاحبه يشجعه بقبعته الحمراء.','One penguin sleds around your photo while the other cheers in a red hat.']},
    'frost-stag':{ar:'أيل الجليد',en:'Frost Stag',price:300,accent:'#9fdcff',second:'#b9a8ff',deep:'#0b1c3a',light:'#f2fbff',art:'stag',hole:.318,
      motes:[['flake','#a5d2f7',1],['snow','#ffffff',1],['flake','#8fc0ec',1]],
      cast:[{act:'blink',at:[-.09,.286,.193,.148],src:[0,123,95]}],
      story:['ضوء بارد يسري في قرون الأيل حتى تكتمل الدائرة حولك.','Cold light runs through the stag’s antlers until the circle around you closes.']},
    'snow-village':{ar:'قرية الثلج',en:'Snow Village',price:350,accent:'#ffc56b',second:'#8fb3f0',deep:'#101a3c',light:'#fff3da',art:'village',hole:.3185,
      motes:[['snow','#ffffff',1],['snow','#b9cdee',1],['lantern','#ffc56b',-1]],
      cast:[{act:'doze',at:[.206,.122,.148,.132],src:[0,95,85],play:{cell:[222,232],at:[.213,.112,.132,.138],
        idle:'0*5 1*5 2*5 3*5 0*5 1*5 2*5 3*5 4*2 0*2 4*2 0*8 5*6 6*5 7*14 8*14 6*6 9*10 10*5 11*10 12*8 13*6 14*5 15*8',hello:'0*6 4*2 0*2 5*4 6*4 8*12 6*4 9*6 10*4 11*6 10*14'}}],
      story:['قرية دافئة تحت الثلج، دخان ونوافذ مضيئة وثعلب نائم على السطح.','A warm village under snow: chimney smoke, lit windows and a fox asleep on the roof.']}
  };
  const images=new Map();
  function picture(path){
    let img=images.get(path);
    if(!img&&root.Image){img=new root.Image();img.decoding='async';img.src='launch/decorations/'+path+'.webp';images.set(path,img);}
    return img&&img.complete&&img.naturalWidth?img:null;
  }
  const rgba=(hex,a)=>{const n=parseInt(hex.slice(1),16);return 'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')';};
  const hash=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);};
  const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>1-Math.pow(1-clamp(x),3);
  const live=(root.LorefyLiveStudio||require('./lorefy-live-studio.js'))({C,R,TAU,rgba,hash,clamp,star,sheet:(p,name)=>picture('live/'+p.art+'-'+name),header:frame.profileHeader});
  const PACKS=Object.freeze({...LIVING,...live.PACKS});
  for(const p of Object.values(LIVING))for(const {play} of p.cast||[])if(play){play.idle=live.reel(play.idle);play.hello=live.reel(play.hello);}
  // Newest batch first: the store's arrivals row starts with it.
  const ids=Object.freeze([...Object.keys(live.PACKS),...Object.keys(LIVING)]);
  function valid(id){if(!ids.includes(id))throw Error('Unknown studio decoration');return PACKS[id];}
  function reduced(){try{return root.document.documentElement.getAttribute('data-lorefy-motion')==='reduced'||!!(root.matchMedia&&root.matchMedia('(prefers-reduced-motion: reduce)').matches);}catch(_){return false;}}

  // ---- shared drawing pieces -------------------------------------------------------------
  // Existing packs call the original particle hook. Use the rating silhouette, in the
  // theme's artwork shade. Read the inline token without forcing layout on animation frames.
  let plume;
  function star(c,x,y,r,color,a=1){
    if(r<=0||a<=0)return;
    if(!plume){
      const parts=root.lucide?.icons?.Feather?.[2];
      if(!parts||!root.Path2D)return;
      plume=new root.Path2D(parts[0][1].d+' '+parts[2][1].d);
    }
    const ink=root.document.documentElement.style.getPropertyValue('--ui-rating-art')||color;
    c.save();c.globalAlpha*=a;c.translate(x-r,y-r);c.scale(r/12,r/12);
    c.fillStyle=c.strokeStyle=ink;c.lineWidth=2;c.lineCap=c.lineJoin='round';
    c.fill(plume);c.stroke(plume);c.restore();
  }
  // Anything drawn after this stays out of the photo: the back layer of the avatar decoration.
  function behind(c,r=R-1){c.beginPath();c.rect(0,0,400,400);c.arc(C,C,r,0,TAU,true);c.clip();}
  function halo(c,p,inner,outer,alpha){
    const g=c.createRadialGradient(C,C,inner,C,C,outer);
    g.addColorStop(0,rgba(p.deep,0));g.addColorStop(.06,rgba(p.deep,alpha));g.addColorStop(.5,rgba(p.second,alpha*.22));g.addColorStop(1,rgba(p.deep,0));
    c.fillStyle=g;c.beginPath();c.arc(C,C,outer,0,TAU);c.arc(C,C,inner,0,TAU,true);c.fill();
  }

  // Small things that float around the living packs. Drawn normally (not added as light), so they show on light pages too.
  function mote(c,kind,x,y,s,spin,color,a){
    if(a<=0||s<=0)return;c.save();c.globalAlpha*=a;c.translate(x,y);c.rotate(spin);c.fillStyle=c.strokeStyle=color;c.beginPath();
    if(kind==='heart'){c.moveTo(0,s*.9);c.bezierCurveTo(-s*1.5,-s*.1,-s*.7,-s*1.1,0,-s*.35);c.bezierCurveTo(s*.7,-s*1.1,s*1.5,-s*.1,0,s*.9);c.fill();}
    else if(kind==='petal'){c.ellipse(0,0,s,s*.58,0,0,TAU);c.fill();}
    else if(kind==='bubble'){c.lineWidth=Math.max(.8,s*.16);c.arc(0,0,s,0,TAU);c.stroke();c.globalAlpha*=.22;c.fill();c.globalAlpha/=.22;c.beginPath();c.arc(-s*.35,-s*.38,s*.2,0,TAU);c.fill();}
    else if(kind==='flake'){c.lineWidth=Math.max(.7,s*.15);c.lineCap='round';
      for(let i=0;i<6;i++){const k=Math.cos(i*TAU/6),n=Math.sin(i*TAU/6);c.moveTo(0,0);c.lineTo(k*s,n*s);
        for(const b of [-.6,.6]){c.moveTo(k*s*.55,n*s*.55);c.lineTo(k*s*.55+Math.cos(i*TAU/6+b)*s*.38,n*s*.55+Math.sin(i*TAU/6+b)*s*.38);}}c.stroke();}
    else if(kind==='lantern'){c.rotate(-spin);const g=c.createRadialGradient(0,0,0,0,0,s*3);g.addColorStop(0,rgba(color,.7));g.addColorStop(1,rgba(color,0));c.fillStyle=g;c.arc(0,0,s*3,0,TAU);c.fill();
      c.fillStyle='#fff3cf';c.beginPath();c.moveTo(-s*.7,-s);c.lineTo(s*.7,-s);c.lineTo(s*.5,s);c.lineTo(-s*.5,s);c.closePath();c.fill();}
    else{c.arc(0,0,s*.6,0,TAU);c.fill();}
    c.restore();
  }

  // ---- painted layers ---------------------------------------------------------------------------------
  const paths=p=>p.drawn?live.layers.map(n=>'live/'+p.art+'-'+n):['back','cast',...(p.cast.some(m=>m.play)?['play']:[]),'emblem','corner'].map(n=>'studio/'+p.art+'-'+n);
  const layer=(p,name)=>picture('studio/'+p.art+'-'+name);
  // ---- living packs: characters that move on their own ---------------------------------------------------
  // Seconds since `from` inside a loop of `every` seconds, or 0 outside from..to.
  const beat=(t,from,to,every)=>{const u=t%every;return u>from&&u<to?u-from:0;};
  // happy = pose B. turn = around the photo, tilt = around itself, dy = hop, puff = breathing.
  const ACTS={
    greet(t){const w=beat(t,2.6,4.8,6.2);return {happy:w?Math.sin(w*11)>-.35:beat(t,1.3,1.46,6.2)>0,dy:w?-6*Math.abs(Math.sin(w*5.71)):0,tilt:w?.08*Math.sin(w*5.71):.022*Math.sin(t*1.013),puff:w?.025*Math.sin(w*11.42):.014*Math.sin(t*1.7)};},
    peek(t){const w=beat(t,3.4,5.6,6.2);return {happy:w>0||beat(t,.9,1.05,6.2)>0,out:.016*Math.sin(t*1.4)+(w?.035*Math.abs(Math.sin(w*4.284)):0),tilt:.05*Math.sin(t*1.1),puff:.012*Math.sin(t*1.9)};},
    nap(t){return {happy:beat(t,4.5,6.5,8)>0,puff:.032*Math.sin(t*1.35)};},
    doze(t){return {happy:beat(t,4,6.6,9)>0,puff:.035*Math.sin(t*1.2)};},
    blink(t){return {happy:beat(t,2.4,2.56,5)>0||beat(t,2.75,2.9,5)>0};},
    swim(t){return {happy:beat(t,3,5,7)>0,turn:t*.34+.07*Math.sin(t*1.7),tilt:.1*Math.sin(t*2.6),out:.012*Math.sin(t*2.1),mid:true};},
    slide(t){const u=beat(t,2.2,5,8.5)/2.8;return {happy:u>0,turn:TAU*u*u*(3-2*u)+(u?0:.03*Math.sin(t*1.3)),tilt:u?.06*Math.sin(u*25.13):0,mid:true};}
  };
  function cell(c,p,play,i,x,y,w,h){const img=layer(p,'play'),[W,H]=play.cell;if(img)c.drawImage(img,i%4*W,(i>>2)*H,W,H,x,y,w,h);}
  function member(c,p,m,D,t){
    const img=layer(p,m.play?'play':'cast');if(!img)return;
    // A drawn character acts through its frames: from its act it keeps only the trip around the photo, plus a breath.
    const act=ACTS[m.act](t),{happy,turn=0,tilt=0,dy=0,out=0,puff=0,mid}=!m.play?act:act.mid?act:{tilt:.018*Math.sin(t*1.1),puff:.013*Math.sin(t*1.9)},[x,y,w,h]=m.play?m.play.at:m.at,[top,sw,sh]=m.src,px=x+w/2,py=mid?y+h/2:y+h*.92,far=Math.hypot(px,py);
    c.save();c.rotate(turn);c.translate(px*D*(1+out/far),py*D*(1+out/far)+dy);c.rotate(tilt);c.scale(1-puff,1+puff);
    if(m.play)cell(c,p,m.play,live.at(m.play.idle,t),(x-px)*D,(y-py)*D,w*D,h*D);
    else c.drawImage(img,happy?sw:0,top,sw,sh,(x-px)*D,(y-py)*D,w*D,h*D);c.restore();
  }
  function smoke(c,p,x,y,t,k){for(let j=0;j<4;j++){const u=(t*.26+j/4+k*.31)%1;const r=4+u*10,X=x+Math.sin(t*.9+j*2+k)*5*u,Y=y-u*30,g=c.createRadialGradient(X,Y,0,X,Y,r);
    g.addColorStop(0,rgba(p.light,.5*Math.sin(Math.PI*u)));g.addColorStop(1,rgba(p.light,0));c.fillStyle=g;c.beginPath();c.arc(X,Y,r,0,TAU);c.fill();}}
  // Moving details painted over one ring; the origin is the ring centre and D its width.
  const SCENES={
    penguin(c,p,t,D){smoke(c,p,.262*D,.196*D,t,0);},
    stag(c,p,t,D){
      // Light climbs both antlers from the head and meets at the top.
      const u=(t%5)/2.6;
      if(u<1.15){c.save();c.beginPath();c.arc(0,0,D*.485,0,TAU);c.arc(0,0,R,0,TAU,true);c.clip();c.globalCompositeOperation='color-dodge';
        for(const side of [-1,1]){const a=Math.PI/2+side*Math.min(1,u)*Math.PI,x=Math.cos(a)*D*.37,y=Math.sin(a)*D*.37,g=c.createRadialGradient(x,y,0,x,y,64);
          g.addColorStop(0,rgba(p.accent,.8*Math.min(1,u*5,(1.15-u)*7)));g.addColorStop(1,rgba(p.accent,0));c.fillStyle=g;c.beginPath();c.arc(x,y,64,0,TAU);c.fill();}
        c.restore();}
      // Frost catches the light on one antler tip after another.
      [[-.43,.02],[-.36,-.24],[-.2,-.39],[.2,-.39],[.36,-.24],[.43,.02],[-.3,.2],[.3,.2]].forEach(([x,y],k)=>{const v=(t*.9+k*.62)%5;if(v<.8)star(c,x*D,y*D,15*Math.sin(Math.PI*v/.8),p.light,.95);});
      smoke(c,p,-.03*D,.44*D,t*.8,1);smoke(c,p,.03*D,.44*D,t*.8,2);
    },
    village(c,p,t,D){
      [[-.302,.213],[-.123,.287],[.134,.287],[.311,.184],[.375,.05],[-.373,.054]].forEach(([x,y],k)=>smoke(c,p,x*D,y*D,t,k));
      c.save();c.globalCompositeOperation='lighter';
      [[-.225,.28,9],[-.252,.338,9],[-.207,.334,9],[.218,.268,9],[.207,.334,9],[.311,.33,9],[-.332,.107,8],[.323,.102,8],[-.136,.345,7],[.105,.354,7],[-.346,0,15],[.345,-.018,15],[-.157,-.391,20]].forEach(([x,y,r],k)=>{
        const g=c.createRadialGradient(x*D,y*D,0,x*D,y*D,r);g.addColorStop(0,rgba(p.accent,.34+.2*Math.sin(t*2.3+k*1.9)+.08*Math.sin(t*7.1+k*3)));g.addColorStop(1,rgba(p.accent,0));c.fillStyle=g;c.beginPath();c.arc(x*D,y*D,r,0,TAU);c.fill();});
      const u=beat(t,1.2,2.3,6)/1.1;if(u){c.strokeStyle=rgba(p.light,.9*Math.sin(Math.PI*u));c.lineWidth=2;c.lineCap='round';const a=-2.25+u*1.3;c.beginPath();c.arc(0,0,D*.43,a-.22*Math.sin(Math.PI*u),a);c.stroke();star(c,Math.cos(a)*D*.43,Math.sin(a)*D*.43,7,p.light,Math.sin(Math.PI*u));}
      c.restore();
    }
  };
  function livingAvatar(c,p,t){
    const D=R/p.hole,back=layer(p,'back');
    c.save();behind(c);halo(c,p,R-2,198,.5);c.restore();
    c.save();c.translate(C,C);c.rotate(Math.sin(t*.55)*.025);
    if(back)c.drawImage(back,-D/2,-D/2,D,D);
    if(SCENES[p.art])SCENES[p.art](c,p,t,D);
    for(const m of p.cast)member(c,p,m,D,t);
    c.restore();
    for(let i=0;i<16;i++){const [kind,color,fall]=p.motes[i%p.motes.length],u=(t*.07+hash(i))%1,a=hash(i+40)*TAU,r=R+12+hash(i+7)*58;
      mote(c,kind,C+Math.cos(a)*r+Math.sin(t+i)*5,C+Math.sin(a)*r+fall*(u-.5)*46,3.2+hash(i+3)*4,t*.5+i,color,.95*Math.sin(Math.PI*u));}
  }
  // ---- page frame ---------------------------------------------------------------------------------------
  function emblem(c,p,t,cap){
    const x=cap.x+cap.width/2,y=cap.y+cap.height/2,s=Math.min(cap.height,cap.width*.45)/2;
    c.save();c.translate(x,y);
    // A deep medallion behind the emblem keeps it readable on the light header too.
    const disc=c.createRadialGradient(0,0,0,0,0,s);disc.addColorStop(0,rgba(p.deep,.95));disc.addColorStop(.8,rgba(p.deep,.85));disc.addColorStop(1,rgba(p.deep,0));
    c.fillStyle=disc;c.beginPath();c.arc(0,0,s,0,TAU);c.fill();
    c.rotate(.07*Math.sin(t*1.3));const img=layer(p,'emblem'),k=s*1.8*(1+.04*Math.sin(t*1.6));if(img)c.drawImage(img,-k/2,-k/2,k,k);
    c.restore();
  }
  function corner(c,p,t,x,y,flipX,flipY,i){
    c.save();c.translate(x,y);c.scale(flipX,flipY);
    c.rotate(.045*Math.sin(t*1.4+i));const img=layer(p,'corner'),k=64+2*Math.sin(t*1.2+i);if(img)c.drawImage(img,-4,-4,k,k);
    c.restore();
  }
  function pagePaint(c,p,t,w,h){
    const cap=frame.profileHeader(w);if(h<cap.line+80)return;
    const top=cap.line+6,L=10,Rx=w-10,B=h-10,rad=20;
    const path=(n=0)=>{c.beginPath();c.moveTo(w/2,top+n);c.lineTo(Rx-n-rad,top+n);c.arcTo(Rx-n,top+n,Rx-n,top+n+rad,rad);c.lineTo(Rx-n,B-n-rad);c.arcTo(Rx-n,B-n,Rx-n-rad,B-n,rad);
      c.lineTo(L+n+rad,B-n);c.arcTo(L+n,B-n,L+n,B-n-rad,rad);c.lineTo(L+n,top+n+rad);c.arcTo(L+n,top+n,L+n+rad,top+n,rad);c.closePath();};
    const g=c.createLinearGradient(0,top,0,B);g.addColorStop(0,p.accent);g.addColorStop(.5,p.second);g.addColorStop(1,p.accent);
    path();c.strokeStyle=rgba(p.deep,.5);c.lineWidth=7;c.stroke();c.strokeStyle=rgba(p.accent,.22);c.lineWidth=5;c.stroke();c.strokeStyle=g;c.lineWidth=2;c.stroke();
    path(5);c.strokeStyle=rgba(p.light,.22);c.lineWidth=.8;c.stroke();
    // A light that keeps running around the frame.
    const around=2*(Rx-L)+2*(B-top);
    c.save();c.globalCompositeOperation='lighter';c.setLineDash([70,Math.max(80,around/2-70)]);c.lineDashOffset=-t*80;path();
    c.shadowColor=p.accent;c.shadowBlur=12;c.strokeStyle=rgba(p.light,.9);c.lineWidth=2.4;c.stroke();c.restore();
    const len=B-top-60;
    for(let side=0;side<2;side++)for(let i=0;i<9;i++){
      const k=side*9+i,x=side?Rx:L,seed=hash(k+11);
      const [kind,color,fall]=p.motes[k%p.motes.length],u=(t*(14+seed*10)/len+seed)%1;
      mote(c,kind,x+(side?-1:1)*(3+Math.sin(t+k)*3),top+30+len*(fall>0?u:1-u),2.2+seed*2.2,t*.6+k,color,.95*Math.sin(Math.PI*u));
    }
    corner(c,p,t,L-3,top-3,1,1,0);corner(c,p,t,Rx+3,top-3,-1,1,1);corner(c,p,t,L-3,B+3,1,-1,2);corner(c,p,t,Rx+3,B+3,-1,-1,3);
    emblem(c,p,t,cap);
  }

  // ---- profile effect: an opening burst, then a calm loop ------------------------------------------------
  function aurora(c,p,T,intro,w,h){
    c.save();c.beginPath();c.rect(0,0,w*ease(intro*1.2),h);c.clip();
    for(let b=0;b<3;b++){
      const line=x=>h*.08+b*16+14*Math.sin(x*.015+T*.6+b*1.7)+6*Math.sin(x*.04-T*.8);
      c.beginPath();c.moveTo(0,line(0));for(let x=8;x<=w;x+=8)c.lineTo(x,line(x));for(let x=w;x>=0;x-=8)c.lineTo(x,line(x)+70+10*Math.sin(x*.02+T+b));c.closePath();
      const g=c.createLinearGradient(0,h*.08,0,h*.08+110);g.addColorStop(0,rgba(b%2?p.second:p.accent,.32));g.addColorStop(1,rgba(p.deep,0));c.fillStyle=g;c.fill();
    }
    c.restore();
  }
  // Living packs: a burst from the photo, calm weather, and one character that crosses the page now and then.
  function livingEffect(c,p,T,e,intro,w,h,cx,cy){
    if(p.art==='stag'){c.save();c.globalCompositeOperation='lighter';aurora(c,p,T,intro,w,h);c.restore();}
    const kind=i=>p.motes[i%p.motes.length];
    if(intro<1)for(let i=0;i<26;i++){const a=i*TAU/26+hash(i),d=ease(intro)*(70+hash(i+1)*190);mote(c,kind(i)[0],cx+Math.cos(a)*d,cy+Math.sin(a)*d*.85,4+hash(i+2)*6,a+intro*3,kind(i)[1],1-intro);}
    for(let i=0;i<24;i++){const [shape,color,fall]=kind(i),u=(T*(.035+hash(i+4)*.03)+hash(i))%1;
      mote(c,shape,hash(i+5)*w+Math.sin(T*.8+i)*14,(fall>0?u:1-u)*h,2.4+hash(i+2)*4.5,T*.5+i,color,.85*intro*Math.sin(Math.PI*u));}
    // The opening: the drawn character rises over the bottom edge, greets and sinks again.
    const hero=T&&e<6&&(p.cast.find(m=>m.play)||{}).play,rise=e-.45;
    if(hero&&rise>0){const [W,H]=hero.cell,k=Math.min(w*.56/W,h*.42/H,250/H),up=live.pop(rise*1.1)*(1-Math.pow(clamp((e-4.9)/.5),2));
      cell(c,p,hero,hero.hello[Math.min(hero.hello.length-1,Math.floor(rise*live.FPS))],(w-W*k)/2,h-H*k*.96*up,W*k,H*k);}
    const trip=p.trip,u=trip&&T&&(e>7||!hero)?beat(e,.5,4.5,18)/4:0,img=u&&layer(p,'cast');if(!img)return;
    const m=p.cast[trip.who],[top,sw,sh]=m.src,S=trip.size,k=S/Math.max(sw,sh),go=u*(w+S*1.4),x=trip.dir>0?go-S*.7:w+S*.7-go,y=Math.min(h*.24,130)+Math.sin(u*12.6)*(trip.roll?0:8)-(trip.roll?22*Math.abs(Math.sin(u*15.7)):0);
    for(let i=0;i<9;i++)mote(c,kind(i)[0],x-trip.dir*(S*.35+i*11),y+(hash(i+9)-.3)*S*.5,2.5+hash(i)*4,T+i,kind(i)[1],.8*(1-i/9));
    c.translate(x,y);c.rotate(trip.roll?go/S*2.4:(trip.tilt||0)+.08*Math.sin(u*25));
    c.drawImage(img,Math.sin(e*5)>-.3?sw:0,top,sw,sh,-sw*k/2,-sh*k/2,sw*k,sh*k);
  }
  const starts=new WeakMap();
  function effectPaint(c,p,t,w,h){
    const still=reduced();
    if(!still&&!t)return;
    const key=c.canvas||c;if(!still&&!starts.has(key))starts.set(key,t);
    const e=still?99:t-starts.get(key),intro=still?1:clamp(e/2.6),T=still?0:t,cx=w/2,cy=Math.min(h*.36,190);
    c.save();(p.drawn?live.effect:livingEffect)(c,p,T,e,intro,w,h,cx,cy);c.restore();
  }

  function layout(id,w,h){valid(id);const cap=frame.profileHeader(w);return {line:cap.line,top:cap.line,topY:cap.line,bottom:24,controls:16,rail:18};}
  function load(id){
    const p=valid(id);if(!root.Image)return Promise.resolve(true);
    return Promise.all(paths(p).map(path=>{picture(path);const img=images.get(path);return img.decode?img.decode().then(()=>true,()=>{images.delete(path);return false;}):true;})).then(r=>r.every(Boolean));
  }
  function paint(c,id,kind,t,w,h){
    const p=valid(id);if(w<4||h<4)return;
    c.save();
    if(kind==='avatar'){c.scale(w/400,h/400);(p.drawn?live.avatar:livingAvatar)(c,p,t);}
    else if(kind==='effect')effectPaint(c,p,t,w,h);
    else if(p.drawn)live.page(c,p,t,w,h);
    else pagePaint(c,p,t,w,h);
    c.restore();
  }
  // Store entries: one pack per design, every part included, bought once with Ink.
  const GROUPS={studio:{ar:'استوديو Lorefy',en:'Lorefy Studio'},crochet:{ar:'حكايات الكروشيه',en:'Crochet Stories'},'expressive-elves':{ar:'إلف حيّ',en:'Expressive Elves'}};
  const packs=Object.freeze(ids.map(id=>{const p=PACKS[id];return Object.freeze({id:p.store||'studio-'+id,artId:id,names:Object.freeze({ar:p.ar,en:p.en}),
    family:p.group||'studio',collection:Object.freeze(GROUPS[p.group||'studio']),accent:p.accent,second:p.second,deep:p.deep,story:Object.freeze(p.story),
    geometry:Object.freeze({cx:.5,cy:.5,size:.6}),inkPrice:p.price,
    parts:Object.freeze(['frame','page','effect','nameplate','theme'])});}));
  return Object.freeze({ids,packs,layout,load,paint});
});
