/* Lorefy Studio: four packs drawn in code (layered avatar, page frame, profile effect; nameplate and theme are CSS).
   Vector drawing stays sharp at every size and needs no artwork download. The shared clock owns visibility. */
(function(root,factory){
  const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;
  if(root.document){root.LorefyOriginalRenderers=root.LorefyOriginalRenderers||{};root.LorefyOriginalRenderers.studio=api;root.LorefyDecorationStudio=api;}
})(typeof window!=='undefined'?window:globalThis,function(root){
  'use strict';
  const TAU=Math.PI*2,C=200,R=120,INK_PRICE=600;
  const frame=root.LorefyFrameMotion||(typeof require==='function'?require('./lorefy-frame-motion.js'):null);
  const PACKS=Object.freeze({
    'ink-dragon':{ar:'تنين الحبر',en:'Ink Dragon',accent:'#62e3ff',second:'#9b8cff',deep:'#0a1430',light:'#eafcff',
      story:['تنين من حبر سائل يلتف حول صورتك ويرسم اسمك بالفرشاة.','A dragon of living ink coils around your photo and brushes your name.']},
    'celestial-library':{ar:'مكتبة السماء',en:'Celestial Library',accent:'#f3c969',second:'#8fb8ff',deep:'#0e1534',light:'#fff6dc',
      story:['أسطرلاب ذهبي وكواكب تدور خلف صورتك وأمامها.','A golden astrolabe with planets orbiting behind and in front of your photo.']},
    'phoenix-ember':{ar:'عنقاء الجمر',en:'Phoenix Ember',accent:'#ff7a3d',second:'#ffd166',deep:'#3a0b12',light:'#fff1d6',
      story:['جناحان من جمر يرفرفان وتاج لهب لا ينطفئ.','Ember wings that beat slowly and a crown of fire that never dies.']},
    'aurora-crystal':{ar:'شفق البلّور',en:'Aurora Crystal',accent:'#6ef3d6',second:'#c79bff',deep:'#0c1f2e',light:'#f1fffb',
      story:['بلّورات تلمع وشفق قطبي يتموّج حول صورتك.','Glinting crystals and a rippling aurora around your photo.']},
    // Painted packs: GPT painted the layers (launch/decorations/studio/<art>-*.webp); motion and light are added here.
    'moon-koi':{ar:'كوي القمر',en:'Moon Koi',accent:'#f6d58e',second:'#7fa8ff',deep:'#0b1633',light:'#fff8ec',art:'koi',hole:.29,
      story:['سمكتا كوي تسبحان حول صورتك في بركة يضيئها القمر.','Two koi swim around your photo through a moonlit pond.']},
    'star-grimoire':{ar:'كتاب النجوم',en:'Star Grimoire',accent:'#f2c46b',second:'#a77bff',deep:'#1a0f33',light:'#fff3d9',art:'grimoire',hole:.29,
      story:['صفحات كتاب سحري تنفتح حول صورتك ورموز ذهبية تطفو.','A spellbook fans its glowing pages around your photo while golden runes drift.']}
  });
  const ids=Object.freeze(Object.keys(PACKS));
  function valid(id){if(!ids.includes(id))throw Error('Unknown studio decoration');return PACKS[id];}
  const rgba=(hex,a)=>{const n=parseInt(hex.slice(1),16);return 'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')';};
  const mix=(a,b,u)=>{const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16),m=s=>Math.round(((x>>s)&255)*(1-u)+((y>>s)&255)*u);return 'rgb('+m(16)+','+m(8)+','+m(0)+')';};
  const hash=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);};
  const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>1-Math.pow(1-clamp(x),3);
  function reduced(){try{return root.document.documentElement.getAttribute('data-lorefy-motion')==='reduced'||!!(root.matchMedia&&root.matchMedia('(prefers-reduced-motion: reduce)').matches);}catch(_){return false;}}

  // ---- shared drawing pieces -------------------------------------------------------------
  function star(c,x,y,r,color,a=1){
    if(r<=0||a<=0)return;c.save();c.globalAlpha*=a;c.fillStyle=color;c.beginPath();
    for(let i=0;i<8;i++){const k=i*Math.PI/4-Math.PI/2,s=i%2?r*.26:r;c.lineTo(x+Math.cos(k)*s,y+Math.sin(k)*s);}
    c.closePath();c.fill();c.restore();
  }
  // Anything drawn after this stays out of the photo: the back layer of the avatar decoration.
  function behind(c,r=R-1){c.beginPath();c.rect(0,0,400,400);c.arc(C,C,r,0,TAU,true);c.clip();}
  function halo(c,p,inner,outer,alpha){
    const g=c.createRadialGradient(C,C,inner,C,C,outer);
    g.addColorStop(0,rgba(p.deep,0));g.addColorStop(.06,rgba(p.deep,alpha));g.addColorStop(.5,rgba(p.second,alpha*.22));g.addColorStop(1,rgba(p.deep,0));
    c.fillStyle=g;c.beginPath();c.arc(C,C,outer,0,TAU);c.arc(C,C,inner,0,TAU,true);c.fill();
  }
  function rim(c,p,width){
    const g=c.createLinearGradient(C-R,C-R,C+R,C+R);g.addColorStop(0,p.accent);g.addColorStop(.5,p.light);g.addColorStop(1,p.second);
    c.save();c.strokeStyle=rgba(p.accent,.28);c.lineWidth=width+5;c.beginPath();c.arc(C,C,R+1,0,TAU);c.stroke();
    c.strokeStyle=g;c.lineWidth=width;c.stroke();c.restore();
  }
  function drop(c,x,y,size,angle,color,a){
    c.save();c.globalAlpha*=a;c.translate(x,y);c.rotate(angle);c.fillStyle=color;c.beginPath();
    c.moveTo(size*1.9,0);c.quadraticCurveTo(0,-size*1.05,-size*.2,0);c.quadraticCurveTo(0,size*1.05,size*1.9,0);c.arc(0,0,size,0,TAU);c.fill();c.restore();
  }
  // One feather or flame tongue along +x, from the origin to length.
  function feather(c,len,width,from,mid,to){
    const g=c.createLinearGradient(0,0,len,0);g.addColorStop(0,from);g.addColorStop(.55,mid);g.addColorStop(1,to);
    c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.42,-width,len,0);c.quadraticCurveTo(len*.42,width*.75,0,0);c.fill();
  }
  // A right wing: feathers hang from a curved arm, long at the tip and short at the shoulder. Mirror with scale(-1,1).
  function wing(c,p,t,scale,alpha){
    const flap=Math.sin(t*1.5)*.1,arm=u=>[2*(1-u)*u*40+u*u*120,2*(1-u)*u*-80+u*u*-70];
    c.save();c.scale(scale,scale);c.rotate(-flap*.4);c.globalAlpha*=alpha;
    for(let k=13;k>=0;k--){
      const u=k/13,[x,y]=arm(.12+u*.88),len=42+u*74+Math.sin(t*2+k)*2;
      c.save();c.translate(x,y);c.rotate(1.35-u*1.62+flap*u);feather(c,len,10+u*5,rgba(p.second,.98),rgba(p.accent,.95),rgba(p.deep,.08));
      c.strokeStyle=rgba(p.light,.38);c.lineWidth=.9;c.beginPath();c.moveTo(4,0);c.lineTo(len*.86,0);c.stroke();c.restore();
    }
    for(let k=8;k>=0;k--){const u=k/8,[x,y]=arm(u*.9);c.save();c.translate(x,y);c.rotate(1.1-u*1.25+flap*u);feather(c,28+u*16,9,rgba(p.light,.95),rgba(p.second,.92),rgba(p.accent,.3));c.restore();}
    c.restore();
  }
  function crystal(c,p,len,width,glint){
    const shape=()=>{c.beginPath();c.moveTo(0,-width/2);c.lineTo(len*.76,-width/2);c.lineTo(len,0);c.lineTo(len*.76,width/2);c.lineTo(0,width/2);c.closePath();};
    let g=c.createLinearGradient(0,-width/2,0,0);g.addColorStop(0,rgba(p.light,.95));g.addColorStop(1,rgba(p.accent,.85));
    c.save();shape();c.clip();c.fillStyle=g;c.fillRect(0,-width/2,len,width/2);
    g=c.createLinearGradient(0,0,0,width/2);g.addColorStop(0,rgba(p.second,.92));g.addColorStop(1,rgba(p.deep,.95));c.fillStyle=g;c.fillRect(0,0,len,width/2);
    const x=glint*len*1.6-len*.3;g=c.createLinearGradient(x-8,0,x+8,0);g.addColorStop(0,rgba(p.light,0));g.addColorStop(.5,rgba(p.light,.75));g.addColorStop(1,rgba(p.light,0));
    c.fillStyle=g;c.fillRect(x-8,-width/2,16,width);c.restore();
    c.strokeStyle=rgba(p.light,.7);c.lineWidth=1;shape();c.stroke();
    c.strokeStyle=rgba(p.light,.45);c.beginPath();c.moveTo(0,0);c.lineTo(len,0);c.stroke();
  }

  // ---- painted layers ---------------------------------------------------------------------------------
  const LAYERS=['back','front','emblem','corner'],images=new Map();
  function layer(p,name){
    const key=p.art+'-'+name;let img=images.get(key);
    if(!img&&root.Image){img=new root.Image();img.decoding='async';img.src='launch/decorations/studio/'+key+'.webp';images.set(key,img);}
    return img&&img.complete&&img.naturalWidth?img:null;
  }
  // Both layers sway together, so the front pieces stay joined to the back ring.
  function paintedAvatar(c,p,t){
    const D=R/p.hole,sway=Math.sin(t*.55)*.035,breath=1+.01*Math.sin(t*1.2),back=layer(p,'back'),front=layer(p,'front');
    const place=img=>{c.save();c.translate(C,C);c.rotate(sway);c.scale(breath,breath);c.drawImage(img,-D/2,-D/2,D,D);c.restore();};
    c.save();behind(c);halo(c,p,R-2,198,.75);
    if(back){place(back);
      // A soft light sweeps around the ring.
      c.globalCompositeOperation='source-atop';const a=t*.6,g=c.createLinearGradient(C+Math.cos(a)*200,C+Math.sin(a)*200,C-Math.cos(a)*200,C-Math.sin(a)*200);
      g.addColorStop(0,rgba(p.light,.32));g.addColorStop(.18,rgba(p.light,0));g.addColorStop(1,rgba(p.light,0));c.fillStyle=g;c.fillRect(0,0,400,400);}
    c.restore();
    c.save();c.globalCompositeOperation='lighter';
    for(let i=0;i<14;i++){const u=(t*.05+hash(i))%1,a=hash(i+40)*TAU+t*(i%2?.12:-.09),r=R+18+hash(i+7)*58,x=C+Math.cos(a)*r,y=C+Math.sin(a)*r-u*10,f=Math.sin(Math.PI*u);
      if(p.art==='koi')drop(c,x,y,1.6+hash(i+3)*1.6,a+1.2,i%3?p.light:'#ffb3c7',.55*f);else star(c,x,y,2+4*f,i%2?p.accent:p.light,.85*f);}
    c.restore();
    if(front)place(front);
  }

  // ---- avatar decorations: back layer clipped outside the photo, front layer breaks over its edge -------------
  const AVATARS={
    'ink-dragon'(c,p,t){
      c.save();behind(c);halo(c,p,R-2,198,.92);
      for(let i=0;i<7;i++){
        const a=i*TAU/7+t*.12+hash(i)*.6,r=R+36+Math.sin(t*.7+i)*8,x=C+Math.cos(a)*r,y=C+Math.sin(a)*r,s=20+hash(i+9)*16;
        const g=c.createRadialGradient(x,y,0,x,y,s);g.addColorStop(0,rgba(p.second,.34));g.addColorStop(1,rgba(p.deep,0));c.fillStyle=g;c.beginPath();c.arc(x,y,s,0,TAU);c.fill();
      }
      c.strokeStyle=rgba(p.accent,.55);c.lineWidth=1.4;c.setLineDash([3,9,14,9]);c.lineDashOffset=-t*14;c.beginPath();c.arc(C,C,R+12,0,TAU);c.stroke();c.setLineDash([]);
      c.restore();rim(c,p,3);
      const N=60,a0=-.6+t*.32,pts=[];
      for(let i=0;i<=N;i++){
        const u=i/N,a=a0-u*TAU*.78,r=R+25-16*Math.pow(1-u,5)+6*Math.sin(u*11-t*2.6)*(.25+u*.75);
        pts.push({x:C+Math.cos(a)*r,y:C+Math.sin(a)*r,w:3+18*Math.pow(1-u,.7),u});
      }
      c.lineCap='round';
      for(const pass of [0,1,2])for(let i=N;i>0;i--){
        const q=pts[i],s=pts[i-1];c.beginPath();c.moveTo(q.x,q.y);c.lineTo(s.x,s.y);
        if(pass===0){c.strokeStyle=p.deep;c.lineWidth=s.w+4;}
        else if(pass===1){c.strokeStyle=mix(p.accent,p.second,s.u);c.lineWidth=s.w;}
        else{c.strokeStyle=rgba(p.light,.5*(1-s.u));c.lineWidth=s.w*.26;}
        c.stroke();
      }
      for(let i=3;i<N-2;i++){
        const q=pts[i],n=pts[i+1],dx=q.x-n.x,dy=q.y-n.y,l=Math.hypot(dx,dy)||1,tx=dx/l,ty=dy/l,nx=-ty,ny=tx,hw=q.w*.42;
        if(i%2===1){c.strokeStyle=rgba(p.deep,.5);c.lineWidth=1.1;c.beginPath();c.moveTo(q.x+nx*hw,q.y+ny*hw);c.lineTo(q.x+tx*3,q.y+ty*3);c.lineTo(q.x-nx*hw,q.y-ny*hw);c.stroke();}
        if(i%4===0&&i>4){
          const ox=(q.x-C),oy=(q.y-C),ol=Math.hypot(ox,oy),ux=ox/ol,uy=oy/ol,bx=q.x+ux*q.w*.45,by=q.y+uy*q.w*.45,k=5+9*(1-q.u),sw=Math.sin(t*3+i)*2;
          c.fillStyle=rgba(p.accent,.85);c.beginPath();c.moveTo(bx+tx*4,by+ty*4);c.lineTo(bx+ux*k-tx*4+nx*sw,by+uy*k-ty*4+ny*sw);c.lineTo(bx-tx*4,by-ty*4);c.closePath();c.fill();
        }
      }
      const h=pts[0],dir=Math.atan2(h.y-pts[2].y,h.x-pts[2].x);
      c.save();c.translate(h.x,h.y);c.rotate(dir);c.scale(1.6,1.6);
      for(let i=0;i<5;i++){c.save();c.rotate(Math.PI+(i-2)*.32+Math.sin(t*3+i)*.08);feather(c,26-Math.abs(i-2)*4,6,rgba(p.second,.9),rgba(p.accent,.6),rgba(p.deep,0));c.restore();}
      for(const k of [-1,1]){c.beginPath();for(let x=24;x>=-48;x-=4){const y=k*(5+(24-x)*.13)+Math.sin(x*.13+t*4+k)*3;x===24?c.moveTo(x,y):c.lineTo(x,y);}c.strokeStyle=rgba(p.accent,.85);c.lineWidth=1.4;c.stroke();}
      c.strokeStyle=p.light;c.lineWidth=2.4;c.beginPath();c.moveTo(2,-8);c.quadraticCurveTo(-8,-14,-18,-21);c.moveTo(-2,-7);c.quadraticCurveTo(-10,-10,-16,-14);c.stroke();
      const g=c.createLinearGradient(-8,0,32,0);g.addColorStop(0,p.second);g.addColorStop(1,p.accent);
      c.fillStyle=g;c.strokeStyle=p.deep;c.lineWidth=2;c.beginPath();c.moveTo(-8,-10);c.quadraticCurveTo(14,-12,32,-1);c.quadraticCurveTo(22,3,30,6);c.quadraticCurveTo(12,11,-8,10);c.closePath();c.fill();c.stroke();
      c.shadowColor=p.accent;c.shadowBlur=8;c.fillStyle=p.light;c.beginPath();c.ellipse(12,-3.5,3.4,2,-.2,0,TAU);c.fill();c.shadowBlur=0;
      c.fillStyle=p.deep;c.beginPath();c.ellipse(12.6,-3.5,.8,1.8,0,0,TAU);c.fill();c.restore();
      for(let i=0;i<5;i++){const a=i*TAU/5+t*.5,r=R+52+Math.sin(t+i)*5;drop(c,C+Math.cos(a)*r,C+Math.sin(a)*r,3.2,a-Math.PI/2,p.accent,.7);}
    },
    'celestial-library'(c,p,t){
      c.save();behind(c);halo(c,p,R-2,196,.88);
      for(let i=0;i<28;i++){const a=hash(i)*TAU,r=R+14+hash(i+40)*68,tw=.35+.65*Math.abs(Math.sin(t*1.3+i*2.1));c.fillStyle=rgba(p.light,(.25+.6*tw)*(.4+.6*hash(i+7)));c.beginPath();c.arc(C+Math.cos(a)*r,C+Math.sin(a)*r,.7+hash(i+3)*1.4,0,TAU);c.fill();}
      c.translate(C,C);c.rotate(-t*.08);
      c.strokeStyle=rgba(p.accent,.75);c.lineWidth=1.6;c.beginPath();c.arc(0,0,R+10,0,TAU);c.stroke();
      c.strokeStyle=rgba(p.accent,.38);c.lineWidth=1;c.beginPath();c.arc(0,0,R+24,0,TAU);c.stroke();
      for(let i=0;i<72;i++){const a=i*TAU/72,l=i%6?3:8;c.strokeStyle=rgba(p.accent,i%6?.45:.95);c.beginPath();c.moveTo(Math.cos(a)*(R+10),Math.sin(a)*(R+10));c.lineTo(Math.cos(a)*(R+10+l),Math.sin(a)*(R+10+l));c.stroke();}
      for(let i=0;i<12;i++){const a=i*TAU/12+TAU/24;c.save();c.translate(Math.cos(a)*(R+24),Math.sin(a)*(R+24));c.rotate(a);c.fillStyle=rgba(p.accent,.9);c.beginPath();c.moveTo(0,-3);c.lineTo(3,0);c.lineTo(0,3);c.lineTo(-3,0);c.closePath();c.fill();c.restore();}
      c.restore();rim(c,p,2.5);
      const orbits=[{rx:R+54,ry:40,tilt:-.42+Math.sin(t*.25)*.06,speed:.55,body:0},{rx:R+40,ry:30,tilt:.62+Math.sin(t*.2+1)*.05,speed:-.42,body:1}];
      for(const o of orbits){
        const path=(a,b)=>{c.beginPath();c.ellipse(C,C,o.rx,o.ry,o.tilt,a,b);};
        c.save();behind(c);path(Math.PI,TAU);c.strokeStyle=rgba(p.accent,.5);c.lineWidth=1.5;c.stroke();c.restore();
        c.save();behind(c);path(0,Math.PI);c.strokeStyle=rgba(p.accent,.28);c.lineWidth=5;c.stroke();c.strokeStyle=rgba(p.light,.95);c.lineWidth=1.6;c.stroke();c.restore();
        c.save();c.beginPath();c.arc(C,C,R-1,0,TAU);c.clip();path(0,Math.PI);c.strokeStyle=rgba(p.light,.38);c.lineWidth=1.1;c.stroke();c.restore();
        const ph=t*o.speed+o.body*2.2,lx=Math.cos(ph)*o.rx,ly=Math.sin(ph)*o.ry,x=C+lx*Math.cos(o.tilt)-ly*Math.sin(o.tilt),y=C+lx*Math.sin(o.tilt)+ly*Math.cos(o.tilt);
        c.save();if(Math.sin(ph)<0)behind(c);
        if(o.body===0){
          const g=c.createRadialGradient(x-3,y-3,1,x,y,10);g.addColorStop(0,p.light);g.addColorStop(.5,p.second);g.addColorStop(1,p.deep);
          c.fillStyle=g;c.beginPath();c.arc(x,y,9,0,TAU);c.fill();c.strokeStyle=rgba(p.accent,.9);c.lineWidth=1.3;c.beginPath();c.ellipse(x,y,15,4,-.35,0,TAU);c.stroke();
        }else{
          c.translate(x,y);c.rotate(Math.sin(t*1.4)*.12);c.shadowColor=p.accent;c.shadowBlur=10;
          c.fillStyle=p.accent;c.beginPath();c.moveTo(0,4);c.lineTo(-12,1);c.lineTo(-12,-8);c.lineTo(0,-5);c.lineTo(12,-8);c.lineTo(12,1);c.closePath();c.fill();c.shadowBlur=0;
          c.fillStyle=p.light;c.beginPath();c.moveTo(0,2);c.lineTo(-10,-.5);c.lineTo(-10,-7);c.lineTo(0,-4);c.lineTo(10,-7);c.lineTo(10,-.5);c.closePath();c.fill();
          c.strokeStyle=rgba(p.deep,.45);c.lineWidth=.8;c.beginPath();c.moveTo(0,-4);c.lineTo(0,2);c.stroke();
        }
        c.restore();
      }
      for(let i=0;i<5;i++){const a=i*TAU/5+.3,r=R+58+hash(i)*18,tw=Math.max(0,Math.sin(t*1.7+i*1.9));star(c,C+Math.cos(a)*r,C+Math.sin(a)*r,4+8*tw,p.light,.35+.65*tw);}
    },
    'phoenix-ember'(c,p,t){
      c.save();behind(c);halo(c,p,R-2,198,.78);
      for(const side of [-1,1]){c.save();c.translate(C+side*58,C-46);c.scale(side,1);wing(c,p,t,1,1);c.restore();}
      for(let i=0;i<16;i++){const y=400-((t*28+hash(i)*400)%400),x=C+(hash(i+5)-.5)*340+Math.sin(t+i)*8,a=clamp(y/400)*.9;c.fillStyle=rgba(i%2?p.second:p.accent,a);c.beginPath();c.arc(x,y,1.2+hash(i+2)*1.8,0,TAU);c.fill();}
      c.restore();
      c.save();c.globalCompositeOperation='lighter';
      for(const layer of [0,1])for(let i=0;i<30;i++){
        const a=i*TAU/30+layer*.1,n=Math.sin(t*5+i*2.3)*.5+Math.sin(t*3.1+i*1.1)*.5,top=Math.max(0,-Math.sin(a)),
          hgt=(layer?12:20)+(layer?6:14)*top+(layer?4:8)*n,sway=Math.sin(t*4+i)*.16,base=R-3,
          bx=C+Math.cos(a)*base,by=C+Math.sin(a)*base,tx=C+Math.cos(a+sway)*(base+hgt),ty=C+Math.sin(a+sway)*(base+hgt)-hgt*.3,
          nx=-Math.sin(a)*6,ny=Math.cos(a)*6,g=c.createLinearGradient(bx,by,tx,ty);
        g.addColorStop(0,rgba(layer?p.light:p.second,layer?.55:.75));g.addColorStop(.5,rgba(p.accent,layer?.35:.55));g.addColorStop(1,rgba(p.deep,0));
        c.fillStyle=g;c.beginPath();c.moveTo(bx+nx,by+ny);c.quadraticCurveTo((bx+tx)/2+nx*.4,(by+ty)/2+ny*.4,tx,ty);c.quadraticCurveTo((bx+tx)/2-nx*.4,(by+ty)/2-ny*.4,bx-nx,by-ny);c.closePath();c.fill();
      }
      c.restore();rim(c,p,3.5);
      c.save();c.translate(C,C-R+2);
      [[-.42,40],[-.2,50],[0,62],[.2,50],[.42,40]].forEach(([a,len],k)=>{c.save();c.rotate(-Math.PI/2+a+Math.sin(t*2+k)*.05);feather(c,len,9,rgba(p.light,.95),rgba(p.second,.95),rgba(p.accent,.15));c.restore();});
      c.shadowColor=p.second;c.shadowBlur=12;c.fillStyle=p.light;c.beginPath();c.moveTo(0,-7);c.lineTo(6,0);c.lineTo(0,7);c.lineTo(-6,0);c.closePath();c.fill();c.restore();
    },
    'aurora-crystal'(c,p,t){
      c.save();behind(c);halo(c,p,R-2,198,.82);c.globalCompositeOperation='lighter';
      for(let b=0;b<3;b++){
        c.beginPath();
        for(let i=0;i<=72;i++){const a=i*TAU/72,r=R+22+b*13+9*Math.sin(3*a+t*(.7+b*.25)+b*2)+4*Math.sin(5*a-t*.9);const x=C+Math.cos(a)*r,y=C+Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y);}
        c.closePath();const k=t*.3+b*2,g=c.createLinearGradient(C+Math.cos(k)*200,C+Math.sin(k)*200,C-Math.cos(k)*200,C-Math.sin(k)*200);
        g.addColorStop(0,rgba(p.accent,.5));g.addColorStop(.5,rgba(p.second,.45));g.addColorStop(1,rgba(p.accent,.05));
        c.strokeStyle=g;c.lineWidth=12-b*2;c.globalAlpha=.42;c.stroke();c.lineWidth=2;c.globalAlpha=.9;c.stroke();c.globalAlpha=1;
      }
      c.restore();rim(c,p,2.5);
      [{a:2.25,n:4,s:1.1},{a:-.75,n:3,s:.85},{a:.6,n:2,s:.62}].forEach((cluster,ci)=>{
        for(let k=0;k<cluster.n;k++){
          const off=k-(cluster.n-1)/2,a=cluster.a+off*.17,len=(46+hash(ci*9+k)*26)*cluster.s*(1+.03*Math.sin(t*1.2+k)),wid=(13+hash(ci*9+k+3)*6)*cluster.s;
          c.save();c.translate(C+Math.cos(a)*(R-6),C+Math.sin(a)*(R-6));c.rotate(a+off*.22);crystal(c,p,len,wid,((t*.35+hash(ci*5+k))%1.4));c.restore();
        }
      });
      for(let i=0;i<6;i++){const a=i*TAU/6+.5,r=R+60+hash(i+3)*14,tw=Math.max(0,Math.sin(t*1.9+i*1.3));star(c,C+Math.cos(a)*r,C+Math.sin(a)*r,3+8*tw,i%2?p.light:p.accent,.3+.7*tw);}
    }
  };

  // ---- page frame ---------------------------------------------------------------------------------------
  function emblem(c,p,id,t,cap){
    const x=cap.x+cap.width/2,y=cap.y+cap.height/2,s=Math.min(cap.height,cap.width*.45)/2;
    c.save();c.translate(x,y);
    // A deep medallion behind the emblem keeps it readable on the light header too.
    const disc=c.createRadialGradient(0,0,0,0,0,s);disc.addColorStop(0,rgba(p.deep,.95));disc.addColorStop(.8,rgba(p.deep,.85));disc.addColorStop(1,rgba(p.deep,0));
    c.fillStyle=disc;c.beginPath();c.arc(0,0,s,0,TAU);c.fill();
    if(p.art){const img=layer(p,'emblem'),k=s*1.8*(1+.04*Math.sin(t*1.6));if(img)c.drawImage(img,-k/2,-k/2,k,k);}
    else if(id==='ink-dragon'){
      c.strokeStyle=p.accent;c.lineCap='round';
      for(let i=0;i<24;i++){const a=-1.9+i*.24,b=a+.26;c.lineWidth=1+3.2*Math.sin(Math.PI*i/24);c.beginPath();c.arc(0,0,s*.82,a+t*.25,b+t*.25);c.stroke();}
      const blink=Math.max(.12,1-Math.max(0,Math.sin(t*.9))**40);
      c.fillStyle=p.light;c.shadowColor=p.accent;c.shadowBlur=10;c.beginPath();c.ellipse(0,0,s*.42,s*.24*blink,0,0,TAU);c.fill();c.shadowBlur=0;
      c.fillStyle=p.deep;c.beginPath();c.ellipse(0,0,s*.07,s*.2*blink,0,0,TAU);c.fill();
    }else if(id==='celestial-library'){
      c.strokeStyle=rgba(p.accent,.9);c.lineWidth=1.4;c.beginPath();c.arc(0,0,s*.85,0,TAU);c.stroke();
      c.rotate(t*.3);c.beginPath();c.ellipse(0,0,s*.85,s*.3,0,0,TAU);c.stroke();c.rotate(-t*.3);
      c.rotate(-t*.2);c.beginPath();c.ellipse(0,0,s*.3,s*.85,0,0,TAU);c.stroke();c.rotate(t*.2);
      star(c,0,0,s*.55,p.light,.95);
      const a=t*.8;c.fillStyle=p.second;c.beginPath();c.arc(Math.cos(a)*s*.85,Math.sin(a)*s*.85,2.4,0,TAU);c.fill();
    }else if(id==='phoenix-ember'){
      c.globalCompositeOperation='lighter';
      [-.7,-.35,0,.35,.7].forEach((a,k)=>{c.save();c.translate(0,s*.7);c.rotate(-Math.PI/2+a+Math.sin(t*2.4+k)*.06);feather(c,s*(k===2?1.6:1.25),s*.32,rgba(p.light,.9),rgba(p.second,.85),rgba(p.accent,0));c.restore();});
      c.globalCompositeOperation='source-over';c.fillStyle=p.light;c.shadowColor=p.second;c.shadowBlur=10;c.beginPath();c.moveTo(0,s*.35);c.lineTo(s*.22,s*.62);c.lineTo(0,s*.9);c.lineTo(-s*.22,s*.62);c.closePath();c.fill();
    }else{
      [[-.55,.75,.8],[0,1,1.05],[.55,.75,.8]].forEach(([a,k,sc],i)=>{c.save();c.translate(0,s*.75);c.rotate(-Math.PI/2+a*.6);crystal(c,p,s*1.4*k,s*.42*sc,(t*.35+i*.3)%1.4);c.restore();});
    }
    c.restore();
  }
  function corner(c,p,id,t,x,y,flipX,flipY,i){
    c.save();c.translate(x,y);c.scale(flipX,flipY);
    if(p.art){const img=layer(p,'corner'),k=64+2*Math.sin(t*1.2+i);if(img)c.drawImage(img,-4,-4,k,k);}
    else if(id==='ink-dragon'){
      c.strokeStyle=p.accent;c.lineWidth=2;c.lineCap='round';c.beginPath();c.moveTo(2,26);c.bezierCurveTo(2,8,8,2,26,2);c.stroke();
      c.beginPath();c.arc(12,12,5+Math.sin(t*1.5+i),0,TAU);c.strokeStyle=rgba(p.second,.8);c.lineWidth=1.4;c.stroke();
      [[22,8,2],[8,22,2],[18,16,1.4]].forEach(([a,b,r])=>{c.fillStyle=p.accent;c.beginPath();c.arc(a,b,r,0,TAU);c.fill();});
    }else if(id==='celestial-library'){
      c.strokeStyle=rgba(p.accent,.85);c.lineWidth=1.2;c.beginPath();c.arc(12,12,9,0,TAU);c.stroke();
      star(c,12,12,7+2*Math.sin(t*2+i),p.light,.95);
    }else if(id==='phoenix-ember'){
      c.globalCompositeOperation='lighter';c.translate(12,14);c.rotate(-Math.PI/2+Math.sin(t*3+i)*.12);
      feather(c,22+3*Math.sin(t*4+i),7,rgba(p.second,.9),rgba(p.accent,.75),rgba(p.deep,0));
    }else{
      c.translate(6,6);c.rotate(Math.PI/4);crystal(c,p,24,9,(t*.35+i*.37)%1.4);
    }
    c.restore();
  }
  function pagePaint(c,p,id,t,w,h){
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
      if(id==='ink-dragon'){const y=top+30+((t*22+seed*len)%len);drop(c,x+(side?-1:1)*(4+seed*4),y,2.4,Math.PI/2,p.accent,.65*Math.sin(Math.PI*(y-top-30)/len));}
      else if(id==='celestial-library'){const y=top+30+seed*len,tw=Math.max(0,Math.sin(t*1.6+k*1.7));star(c,x,y,2+6*tw,p.light,.3+.7*tw);}
      else if(id==='phoenix-ember'){const y=B-30-((t*30+seed*len)%len),a=Math.sin(Math.PI*(B-30-y)/len);c.fillStyle=rgba(k%2?p.second:p.accent,.85*a);c.beginPath();c.arc(x+(side?-1:1)*(3+Math.sin(t*2+k)*4),y,1.4+seed*1.6,0,TAU);c.fill();}
      else if(id==='moon-koi'){const y=top+30+((t*14+seed*len)%len),a=Math.sin(Math.PI*(y-top-30)/len);drop(c,x+(side?-1:1)*(3+Math.sin(t+k)*3),y,1.8+seed,Math.PI/2+Math.sin(t+k)*.5,k%3?p.light:'#ffb3c7',.7*a);}
      else if(id==='star-grimoire'){const y=B-30-((t*18+seed*len)%len),a=Math.sin(Math.PI*(B-30-y)/len);star(c,x+(side?-1:1)*(2+Math.sin(t*1.5+k)*3),y,2+3*a,k%2?p.accent:p.second,.9*a);}
      else{const y=top+30+seed*len,tw=.5+.5*Math.sin(t*1.4+k*2.3);c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle=rgba(k%2?p.second:p.accent,.4+.5*tw);c.fillRect(-2.5-tw,-2.5-tw,5+tw*2,5+tw*2);c.restore();}
    }
    corner(c,p,id,t,L-3,top-3,1,1,0);corner(c,p,id,t,Rx+3,top-3,-1,1,1);corner(c,p,id,t,L-3,B+3,1,-1,2);corner(c,p,id,t,Rx+3,B+3,-1,-1,3);
    emblem(c,p,id,t,cap);
  }

  // ---- profile effect: an opening burst, then a calm loop ------------------------------------------------
  const starts=new WeakMap();
  function effectPaint(c,p,id,t,w,h){
    const still=reduced();
    if(!still&&!t)return;
    const key=c.canvas||c;if(!still&&!starts.has(key))starts.set(key,t);
    const e=still?99:t-starts.get(key),intro=still?1:clamp(e/2.6),T=still?0:t,cx=w/2,cy=Math.min(h*.36,190);
    c.save();c.globalCompositeOperation='lighter';
    if(id==='ink-dragon'){
      if(intro<1)for(let i=0;i<12;i++){const a=i*TAU/12+hash(i)*.4,d=ease(intro)*(50+hash(i+3)*150),r=(8+hash(i+6)*22)*(1-intro*.6),g=c.createRadialGradient(cx+Math.cos(a)*d,cy+Math.sin(a)*d,0,cx+Math.cos(a)*d,cy+Math.sin(a)*d,r);
        g.addColorStop(0,rgba(i%2?p.second:p.accent,.55*(1-intro)));g.addColorStop(1,rgba(p.deep,0));c.fillStyle=g;c.beginPath();c.arc(cx+Math.cos(a)*d,cy+Math.sin(a)*d,r,0,TAU);c.fill();}
      if(intro<1){c.strokeStyle=rgba(p.accent,.7*(1-intro));c.lineWidth=5*(1-intro)+1;c.lineCap='round';c.beginPath();c.arc(cx,cy,130,-Math.PI*.9,-Math.PI*.9+ease(intro*1.3)*TAU*.9);c.stroke();}
      for(let i=0;i<12;i++){const x=hash(i+20)*w,y=((T*16+hash(i+30)*(h+40))%(h+40))-20;drop(c,x,y,1.8+hash(i)*1.6,Math.PI/2,i%3?p.accent:p.second,.32*intro);}
    }else if(id==='celestial-library'){
      const pts=[[.18,.2],[.3,.12],[.44,.22],[.6,.1],[.74,.18],[.86,.08],[.8,.3]].map(([a,b])=>[a*w,b*h+20]);
      c.strokeStyle=rgba(p.accent,Math.max(0,.35*Math.min(1,intro*1.5)-(still?0:.12*clamp((e-3)/2))));c.lineWidth=1;c.beginPath();
      pts.forEach(([x,y],i)=>{const q=clamp(intro*7-i);if(!i)c.moveTo(x,y);else{const [a,b]=pts[i-1];c.lineTo(a+(x-a)*q,b+(y-b)*q);}});c.stroke();
      pts.forEach(([x,y],i)=>star(c,x,y,3+3*Math.abs(Math.sin(T*1.5+i)),p.light,clamp(intro*7-i)));
      const shoot=(q,x0,y0)=>{if(q<=0||q>=1)return;const x=x0+q*w*.7,y=y0+q*h*.35,g=c.createLinearGradient(x-70,y-35,x,y);g.addColorStop(0,rgba(p.light,0));g.addColorStop(1,rgba(p.light,.9*Math.sin(Math.PI*q)));
        c.strokeStyle=g;c.lineWidth=2;c.beginPath();c.moveTo(x-70,y-35);c.lineTo(x,y);c.stroke();star(c,x,y,5,p.accent,Math.sin(Math.PI*q));};
      if(!still)for(let k=0;k<4;k++)shoot((e-k*.35)/1.1,hash(k)*w*.4-40,hash(k+4)*h*.2);
      if(!still)shoot(((T%7)/1.2),w*.05,h*.05);
      for(let i=0;i<18;i++){const tw=Math.max(0,Math.sin(T*1.2+i*2.7));c.fillStyle=rgba(p.light,.5*tw*intro);c.beginPath();c.arc(hash(i+50)*w,hash(i+60)*h*.8,.6+hash(i)*1.4,0,TAU);c.fill();}
    }else if(id==='phoenix-ember'){
      if(intro<1){const a=Math.sin(Math.PI*intro)*.6;for(const side of [-1,1]){c.save();c.translate(cx+side*30,cy+20);c.scale(side*(1.6+ease(intro)*.6),1.6+ease(intro)*.6);wing(c,p,T,1,a);c.restore();}
        for(let i=0;i<26;i++){const a2=hash(i)*TAU,d=ease(intro)*(60+hash(i+1)*200);c.fillStyle=rgba(i%2?p.second:p.accent,1-intro);c.beginPath();c.arc(cx+Math.cos(a2)*d,cy+Math.sin(a2)*d,1.5+hash(i+2)*2,0,TAU);c.fill();}}
      for(let i=0;i<20;i++){const y=h-((T*26+hash(i)*h)%h),x=hash(i+5)*w+Math.sin(T+i)*10,a=clamp(y/h)*.75*intro;c.fillStyle=rgba(i%2?p.second:p.accent,a);c.beginPath();c.arc(x,y,1.2+hash(i+9)*1.6,0,TAU);c.fill();}
    }else if(id==='moon-koi'){
      // Ripples spread from the photo, then petals keep drifting down.
      for(let k=0;k<3;k++){const q=still?-1:clamp((e-k*.45)/2.2);if(q>0&&q<1){c.strokeStyle=rgba(p.light,.5*(1-q));c.lineWidth=2*(1-q)+.5;c.beginPath();c.ellipse(cx,cy,140+q*w*.6,(140+q*w*.6)*.55,0,0,TAU);c.stroke();}}
      if(!still){const q=(e%7)/2.4;if(e>3&&q<1){c.strokeStyle=rgba(p.second,.35*(1-q));c.lineWidth=1.2;c.beginPath();c.ellipse(cx,cy,130+q*120,(130+q*120)*.55,0,0,TAU);c.stroke();}}
      for(let i=0;i<16;i++){const y=((T*14+hash(i)*(h+40))%(h+40))-20,x=hash(i+5)*w+Math.sin(T*.8+i)*14;drop(c,x,y,2+hash(i+2)*2,Math.PI/2+Math.sin(T+i)*.8,i%3?p.light:'#ffb3c7',.45*intro);}
    }else if(id==='star-grimoire'){
      // Runes spiral out of the photo, then golden motes keep rising.
      if(intro<1)for(let i=0;i<22;i++){const a=i*TAU/22+ease(intro)*2.2,d=ease(intro)*(60+hash(i)*170);star(c,cx+Math.cos(a)*d,cy+Math.sin(a)*d*.8,3+hash(i+1)*5,i%2?p.accent:p.second,1-intro);}
      for(let i=0;i<18;i++){const y=h-((T*20+hash(i)*h)%h),x=hash(i+5)*w+Math.sin(T*.9+i)*8,a=clamp(y/h)*intro;star(c,x,y,1.6+2.4*Math.abs(Math.sin(T*2+i)),i%3?p.accent:p.light,.7*a);}
    }else{
      c.save();c.beginPath();c.rect(0,0,w*ease(intro*1.2),h);c.clip();
      for(let b=0;b<3;b++){
        const line=x=>h*.08+b*16+14*Math.sin(x*.015+T*.6+b*1.7)+6*Math.sin(x*.04-T*.8);
        c.beginPath();c.moveTo(0,line(0));for(let x=8;x<=w;x+=8)c.lineTo(x,line(x));for(let x=w;x>=0;x-=8)c.lineTo(x,line(x)+70+10*Math.sin(x*.02+T+b));c.closePath();
        const g=c.createLinearGradient(0,h*.08,0,h*.08+110);g.addColorStop(0,rgba(b%2?p.second:p.accent,.32));g.addColorStop(1,rgba(p.deep,0));c.fillStyle=g;c.fill();
      }
      c.restore();
      for(let i=0;i<12;i++){const tw=Math.max(0,Math.sin(T*1.6+i*2.1));star(c,hash(i+70)*w,hash(i+80)*h*.75,2+6*tw,i%2?p.light:p.accent,tw*intro*(still?.6:1));}
    }
    c.restore();
  }

  function layout(id,w,h){valid(id);const cap=frame.profileHeader(w);return {line:cap.line,top:cap.line,topY:cap.line,bottom:24,controls:16,rail:18};}
  function load(id){
    const p=valid(id);if(!p.art||!root.Image)return Promise.resolve(true);
    return Promise.all(LAYERS.map(name=>{layer(p,name);const img=images.get(p.art+'-'+name);return img.decode?img.decode().then(()=>true,()=>false):true;})).then(r=>r.every(Boolean));
  }
  function paint(c,id,kind,t,w,h){
    const p=valid(id);if(w<4||h<4)return;
    c.save();
    if(kind==='avatar'){c.scale(w/400,h/400);(p.art?paintedAvatar:AVATARS[id])(c,p,t);}
    else if(kind==='effect')effectPaint(c,p,id,t,w,h);
    else pagePaint(c,p,id,t,w,h);
    c.restore();
  }
  // Store entries: one pack per design, every part included, bought once with Ink.
  const packs=Object.freeze(ids.map(id=>{const p=PACKS[id];return Object.freeze({id:'studio-'+id,artId:id,renderer:'studio',names:Object.freeze({ar:p.ar,en:p.en}),
    collection:Object.freeze({ar:'استوديو Lorefy',en:'Lorefy Studio'}),accent:p.accent,second:p.second,deep:p.deep,story:Object.freeze(p.story),
    geometry:Object.freeze({cx:.5,cy:.5,size:.6}),releaseAllowed:true,free:false,price:null,inkPrice:INK_PRICE,row:'0%',icon:'Sparkles',
    parts:Object.freeze(['frame','page','effect','nameplate','theme']),motion:Object.freeze({color:p.accent,second:p.second})});}));
  return Object.freeze({ids,packs,INK_PRICE,layout,load,paint});
});
