/* One long picture of the reader's whole profile, past what a phone screenshot can hold.
   The live page is copied into a hidden frame, opened to its full height, and painted through an SVG picture,
   so every profile layout, theme and decoration looks the way the reader set it. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.LorefyProfileShot=api;})(typeof window!=='undefined'?window:globalThis,function(root){
  'use strict';
  const BLANK='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  // Controls, unfinished steps and shortcuts have no meaning in a picture.
  const HIDE=['.lf-profile-banner button:not(.lf-profile-avatar)','.lf-profile-actions','.lf-portrait-link',
    '.lf-reader-layout-tools','.lf-reader-layout-toolbar','.lf-profile-section-tabs','.lf-profile-top-works-head>button','.lf-profile-top-characters-all',
    '.lf-profile-top-authors-edit','.lf-profile-checklist','.lf-profile-community-summary','.lf-profile-preference-boards','.lf-extras-row',
    '.lf-profile-overview-library-link','.lf-journey-link','.lf-pj-ink','.lf-profile-premium','.lf-studio-page-effect','.is-empty-spine','.lf-profile-favorites.is-empty','.lf-profile-page:has(>.lf-profile-favorites.is-empty) .lf-profile-top-works-head','.lf-profile-top-character.is-empty',
    '.lf-profile-section-panel','.lf-reader-layout-reading>header button','.lf-cover-message>span','.lf-cover-retry','script','style','link'];
  // A section with nothing chosen yet would leave a bare heading.
  const EMPTY=[['.lf-reader-layout-reading','[data-reading-work]'],['.lf-profile-top-characters','.lf-profile-top-character:not(.is-empty)'],['.lf-profile-top-authors','.lf-profile-top-authors-row>:not(.lf-profile-top-authors-empty)'],
    ['.lf-profile-recent',':scope>:not(header,.lf-profile-recent-empty)'],['.lf-profile-overview-library','img']];
  const text=(ar,en)=>root.document.documentElement.lang==='en'?en:ar;

  // iPhones refuse a canvas above about 16.7 million pixels.
  function scaleFor(width,height,ratio){return Math.min(3,Math.max(2,ratio||1),Math.sqrt(16e6/(width*height)));}
  // Inside an SVG picture the viewport is the picture, so phone-sized answers are written into the styles.
  function settle(css,env){
    return css.replace(/:root\b/g,'[data-shot-root]')
      .replace(/@media([^{;]+)\{/g,(_,query)=>'@media '+(env.matches(query.trim())?'all':'not all')+'{')
      .replace(/(\d*\.?\d+)([dsl]?v[hw])\b/g,(_,n,unit)=>+(n*(unit.endsWith('h')?env.height:env.width)/100).toFixed(3)+'px');
  }
  function styles(){
    const env={width:root.innerWidth,height:root.innerHeight,matches:query=>root.matchMedia(query).matches};
    return [...root.document.styleSheets].map(sheet=>{
      if(sheet.disabled||sheet.media.mediaText&&!env.matches(sheet.media.mediaText))return '';
      let rules;try{rules=[...sheet.cssRules];}catch(_){return '';}
      const base=sheet.href||root.document.baseURI;
      return settle(rules.map(rule=>rule.cssText).join('\n'),env)
        .replace(/url\((["']?)(?!data:|blob:|#)([^"')]+)\1\)/g,(_,q,url)=>'url("'+new URL(url,base).href+'")');
    }).join('\n');
  }
  const urls=value=>[...String(value||'').matchAll(/url\("([^"]+)"\)/g)].map(m=>m[1]).filter(url=>!/^data:|^#/.test(url)&&!url.includes('#'));

  function shell(node,doc){
    const copy=doc.importNode(node,false);
    if(node.parentElement)for(const [key,value] of Object.entries({position:'relative',inset:'auto',width:'100%','max-width':'none',height:'auto','min-height':'0','max-height':'none',
      overflow:'visible',display:'block',margin:'0',padding:'0',transform:'none',border:'0','border-radius':'0','box-shadow':'none','--nc-top':'12px','--nc-bottom':'0px'}))copy.style.setProperty(key,value,'important');
    return copy;
  }

  async function draw(page,current){
    const doc=root.document,studio=root.LorefyShareStudio,width=page.clientWidth;
    // Covers further down have not been asked for yet.
    page.querySelectorAll('img[loading=lazy]').forEach(image=>{image.loading='eager';});
    for(let wait=0;wait<25&&page.querySelector('[data-cover-state=loading]');wait++)await new Promise(resolve=>setTimeout(resolve,200));
    const frame=doc.createElement('iframe');
    frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
    frame.style.cssText='position:fixed;left:-20000px;top:0;border:0;visibility:hidden;width:'+width+'px;height:'+root.innerHeight+'px';
    doc.body.appendChild(frame);
    try{
      const inner=frame.contentDocument;
      inner.open();inner.write('<!DOCTYPE html><html><head></head><body></body></html>');inner.close();
      const html=inner.documentElement;
      for(const {name,value} of doc.documentElement.attributes)html.setAttribute(name,value);
      html.setAttribute('data-shot-root','');
      const sheet=inner.createElement('style');
      let css=styles()+'\n*,*::before,*::after{animation:none!important;transition:none!important;content-visibility:visible!important;caret-color:transparent!important}';
      sheet.textContent=css;inner.head.appendChild(sheet);

      const copy=inner.importNode(page,true),chain=[];
      for(let node=page.parentElement;node&&node!==doc.body;node=node.parentElement)chain.unshift(node);
      const body=shell(doc.body,inner);html.replaceChild(body,inner.body);
      let parent=body;for(const node of chain)parent=parent.appendChild(shell(node,inner));
      parent.appendChild(copy);
      for(const [key,value] of Object.entries({position:'relative',height:'auto','min-height':'0','max-height':'none',overflow:'visible',width:'100%','padding-bottom':'28px','--nc-top':'12px'}))copy.style.setProperty(key,value,'important');
      copy.setAttribute('data-profile-section','overview');

      // Canvases lose their pixels in a copy; pictures keep the same class and place.
      const canvases=[...page.querySelectorAll('canvas')];
      [...copy.querySelectorAll('canvas')].forEach((canvas,index)=>{
        const source=canvases[index],look=root.getComputedStyle(source),image=inner.createElement('img');
        image.className=canvas.className;image.alt='';
        // Photo styles of the place around it must not reach this picture.
        image.style.cssText='all:initial!important;'+['position','left','top','width','height','z-index','opacity','pointer-events'].map(key=>key+':'+look.getPropertyValue(key)+'!important').join(';');
        try{image.src=source.width&&source.height?source.toDataURL():BLANK;}catch(_){image.src=BLANK;}
        canvas.replaceWith(image);
      });
      // Sideways lists wrap into rows so that nothing stays hidden past the edge.
      const spots=[...page.querySelectorAll('*')],twins=[...copy.querySelectorAll('*')];
      spots.forEach((spot,index)=>{
        if(spot.scrollWidth<=spot.clientWidth+3)return;
        const look=root.getComputedStyle(spot);if(!/auto|scroll/.test(look.overflowX))return;
        const wrap={overflow:'visible','max-height':'none','flex-wrap':'wrap','mask-image':'none','-webkit-mask-image':'none'};
        if(look.display.endsWith('grid')){
          const cards=[...spot.children].flatMap((card,at)=>card.offsetWidth&&!card.matches(HIDE.join(','))?[twins[index].children[at]]:[]),count=cards.length;
          Object.assign(wrap,{'grid-auto-flow':'row','grid-template-rows':'none','grid-template-columns':'repeat('+(count<5?count:Math.min(4,Math.ceil(count/2)))+',minmax(0,1fr))'});
          cards.forEach(card=>{card.style.setProperty('width','100%','important');card.style.setProperty('min-width','0','important');});
        }
        for(const [key,value] of Object.entries(wrap))twins[index].style.setProperty(key,value,'important');
      });
      copy.querySelectorAll(HIDE.join(',')).forEach(node=>node.remove());
      for(const [section,filled] of EMPTY)copy.querySelectorAll(section).forEach(node=>{if(!node.querySelector(filled))node.remove();});
      const sources=new Map([...page.querySelectorAll('img')].map(image=>[image.getAttribute('src'),image.currentSrc||image.src]));

      const images=[...copy.querySelectorAll('img')].filter(image=>!/^data:image\/(png|gif|jpeg|webp)/.test(image.src));
      images.forEach(image=>{image.dataset.shotSrc=sources.get(image.getAttribute('src'))||image.src;image.removeAttribute('srcset');image.removeAttribute('loading');image.src=BLANK;});
      // The page frame follows the whole picture instead of one screen.
      const border=copy.querySelector('.lf-decoration-page-border'),art=border&&border.dataset.frameArt,edge=8;
      if(border)border.remove();
      if(art){
        await root.LorefyDecorationStudio.load(art);
        const room=root.LorefyDecorationStudio.layout(art,width,root.innerHeight);
        for(const [key,value] of Object.entries({'--profile-frame-top':room.top+'px','--profile-frame-bottom':room.bottom+'px','--profile-frame-banner-top':edge+room.line+2+'px','padding-bottom':edge+room.bottom+84+'px'}))copy.style.setProperty(key,value,'important');
      }
      const heightOf=()=>Math.ceil(copy.getBoundingClientRect().height);
      const scale=scaleFor(width,heightOf(),root.devicePixelRatio);
      const pictures=new Map();
      async function picture(url,box){
        if(!pictures.has(url))pictures.set(url,studio.loadImage(url).then(image=>{
          if(!image)return BLANK;
          const w=image.naturalWidth||box.width||100,h=image.naturalHeight||box.height||100;
          const fit=Math.min(1,Math.max(box.width*scale/w,box.height*scale/h)||1);
          const canvas=doc.createElement('canvas');canvas.width=Math.max(1,Math.round(w*fit));canvas.height=Math.max(1,Math.round(h*fit));
          const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,canvas.width,canvas.height);
          const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
          let clear=false;for(let i=3;i<pixels.length;i+=4*37)if(pixels[i]<250){clear=true;break;}
          return canvas.toDataURL(clear?'image/png':'image/jpeg',.9);
        }).catch(()=>BLANK));
        return pictures.get(url);
      }
      await Promise.all(images.map(async image=>{const url=image.dataset.shotSrc;delete image.dataset.shotSrc;if(url)image.src=await picture(url,image.getBoundingClientRect());}));
      const props=['background-image','border-image-source','mask-image','-webkit-mask-image'],swaps=new Map();
      const view=frame.contentWindow;
      await Promise.all([html,body,...body.querySelectorAll('*')].flatMap(node=>['','::before','::after'].map(async pseudo=>{
        const look=view.getComputedStyle(node,pseudo||null);
        for(const prop of props)for(const url of urls(look.getPropertyValue(prop))){
          const data=await picture(url,node.getBoundingClientRect());
          if(pseudo)swaps.set(url,data);else node.style.setProperty(prop,(node.style.getPropertyValue(prop)||look.getPropertyValue(prop)).split(url).join(data),'important');
        }
      })));
      // Bundled fonts are used where the phone has no Apple font; a picture cannot fetch them itself.
      for(const match of css.matchAll(/@font-face\s*\{[^}]*?font-family:\s*"?([^;"]+)"?;[^}]*?url\("([^"]+\.woff2)"\)/g)){
        const used=[...doc.fonts].some(font=>font.status==='loaded'&&font.family.replace(/["']/g,'')===match[1]&&/^Lorefy/.test(match[1]));
        if(!used)continue;
        const blob=await (await root.fetch(match[2])).blob();
        swaps.set(match[2],await new Promise((resolve,reject)=>{const reader=new root.FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);}));
      }
      for(const [url,data] of swaps)css=css.split(url).join(data);
      if(!current())return null;

      const height=heightOf();
      sheet.textContent=css;
      const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'"><foreignObject x="0" y="0" width="'+width+'" height="'+height+'">'+
        new root.XMLSerializer().serializeToString(html).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'')+'</foreignObject></svg>';
      const image=new root.Image();
      await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('Profile picture failed'));image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);});
      const canvas=doc.createElement('canvas');canvas.width=Math.floor(width*scale);canvas.height=Math.floor(height*scale);
      const ctx=canvas.getContext('2d');
      // Safari paints the first time before the pictures inside are decoded, so there the second pass is the real one.
      const passes='GestureEvent' in root?2:1;
      for(let pass=1;pass<=passes;pass++){
        ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=root.getComputedStyle(doc.querySelector('.lf-app')).backgroundColor;ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(image,0,0,canvas.width,canvas.height);
        if(pass<passes)await new Promise(resolve=>setTimeout(resolve,350));
      }
      if(art){ctx.setTransform(scale,0,0,scale,0,edge*scale);root.LorefyDecorationStudio.paint(ctx,art,'page',1.5,width,height-edge*2);}
      return root.LorefyShareComposer.pngFile(canvas,'lorefy-profile.png');
    }finally{frame.remove();}
  }

  // The kept part is a box of fractions of the picture; tall is its height over its width.
  const SHAPES=[['full',0],['free',0],['9:16',9/16],['4:5',4/5],['1:1',1]];
  function fit(ratio,top,tall){
    const height=Math.min(1,1/ratio/tall),width=Math.min(1,tall*ratio),start=Math.max(0,Math.min(top,1-height));
    return {left:(1-width)/2,right:(1+width)/2,top:start,bottom:start+height};
  }
  // With a fixed shape an edge slides the whole box; otherwise it moves alone.
  function drag(box,side,to,fixed,tall){
    const upright=side==='top'||side==='bottom',first=side==='top'||side==='left';
    if(fixed){const size=box.bottom-box.top,top=Math.max(0,Math.min(side==='top'?to:to-size,1-size));return {...box,top,bottom:top+size};}
    const least=Math.min(1,upright?.25/tall:.3);
    return {...box,[side]:first?Math.max(0,Math.min(to,box[upright?'bottom':'right']-least)):Math.min(1,Math.max(to,box[upright?'top':'left']+least))};
  }

  let active=null;
  function open(){
    const doc=root.document,page=doc.querySelector('.lf-profile-page:not(.lf-public-profile-page)'),studio=root.LorefyShareStudio;
    if(!page||!studio||active)return;
    const node=(tag,props,...children)=>{const element=Object.assign(doc.createElement(tag),props);element.append(...children);return element;};
    const glyph=name=>{const mark=doc.createElement('i');mark.setAttribute('data-lucide',name);mark.setAttribute('aria-hidden','true');return mark;};
    const previous=doc.activeElement,owner=root.LorefyBackend?.user?.id;
    // The iPhone share sheet already offers "Save Image" to Photos.
    const iphone=root.Capacitor?.getPlatform?.()==='ios';
    const close=node('button',{type:'button',title:text('إغلاق','Close'),ariaLabel:text('إغلاق','Close')},glyph('x'));
    const preview=node('img',{className:'lf-shot-preview',alt:text('صورة ملفك كاملًا','Your full profile picture')}),status=node('p',{className:'lf-export-status'});
    status.setAttribute('role','status');
    const save=node('button',{type:'button',className:iphone?'':'lf-export-share',hidden:iphone},glyph('download'),node('span',{textContent:text('حفظ الصورة','Save image')}));
    const post=node('button',{type:'button',className:'lf-export-post','aria-label':text('غرّد في لورفاي','Post on Lorefy')},glyph('feather'),node('span',{textContent:text('غرّد','Post')}));
    const share=node('button',{type:'button',className:iphone?'lf-export-share':''},glyph('share-2'),node('span',{textContent:iphone?text('حفظ أو مشاركة','Save or share'):text('مشاركة','Share')}));
    const retry=node('button',{type:'button',className:'lf-export-retry',hidden:true,textContent:text('إعادة المحاولة','Try again')});
    // The reader chooses the size: a ready shape, or any edge pulled by hand.
    const names={full:text('كامل','Full'),free:text('حر','Free')},edges={top:text('الحافة العليا','Top edge'),bottom:text('الحافة السفلى','Bottom edge'),left:text('الحافة اليسرى','Left edge'),right:text('الحافة اليمنى','Right edge')};
    const shapes=SHAPES.map(([id])=>node('button',{type:'button',textContent:names[id]||id,onclick:()=>choose(id)}));
    const sizes=node('div',{className:'lf-shot-sizes',hidden:true},...shapes);sizes.setAttribute('role','group');sizes.setAttribute('aria-label',text('أبعاد الصورة','Picture size'));
    const area=node('span',{dir:'ltr'}),info=node('p',{className:'lf-shot-info',hidden:true},node('span',{textContent:text('اسحب الأطراف لتغيير الأبعاد','Drag the edges to resize')}),area);
    const handles=Object.entries(edges).map(([side,label])=>{
      const handle=node('button',{type:'button',className:'lf-shot-edge is-'+side});
      handle.setAttribute('role','slider');handle.setAttribute('aria-label',label);handle.setAttribute('aria-orientation',side==='top'||side==='bottom'?'vertical':'horizontal');
      handle.setAttribute('aria-valuemin','0');handle.setAttribute('aria-valuemax','100');
      handle.addEventListener('pointerdown',event=>pull(event,handle,side));
      handle.addEventListener('keydown',event=>{
        const step={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[event.key];if(!step)return;
        event.preventDefault();move(side,box[side]+step*.02);handle.scrollIntoView({block:'nearest'});
      });
      return handle;
    });
    const frame=node('div',{className:'lf-shot-box'},...handles),canvasArea=node('div',{className:'lf-shot-crop',hidden:true,dir:'ltr'},preview,frame);
    const stage=node('div',{className:'lf-shot-stage',tabIndex:0},canvasArea,status,retry);
    let box={left:0,top:0,right:1,bottom:1},shape='full',tall=1;
    const ratio=()=>SHAPES.find(([id])=>id===shape)[1];
    function show(){
      for(const side of ['left','top'])frame.style[side]=box[side]*100+'%';
      frame.style.width=(box.right-box.left)*100+'%';frame.style.height=(box.bottom-box.top)*100+'%';
      shapes.forEach((button,index)=>button.setAttribute('aria-pressed',String(SHAPES[index][0]===shape)));
      handles.forEach((handle,index)=>{const side=Object.keys(edges)[index];handle.hidden=!!ratio()&&index>1;handle.setAttribute('aria-valuenow',String(Math.round(box[side]*100)));});
      const {width,height}=pixels();area.textContent=width+' × '+height;status.textContent='';
    }
    const pixels=()=>({x:Math.round(box.left*preview.naturalWidth),y:Math.round(box.top*preview.naturalHeight),
      width:Math.round((box.right-box.left)*preview.naturalWidth),height:Math.round((box.bottom-box.top)*preview.naturalHeight)});
    function choose(id){
      const whole=shape==='full',seen=canvasArea.getBoundingClientRect(),room=stage.getBoundingClientRect(),top=Math.max(0,(room.top-seen.top)/seen.height);
      shape=id;
      if(id==='full')box={left:0,top:0,right:1,bottom:1};
      // Free starts from the part on screen, so both edges are within reach.
      else if(id==='free'){if(whole)box={left:0,right:1,top,bottom:Math.max(top+.25/tall,Math.min(1,(room.bottom-seen.top-16)/seen.height))};}
      else box=fit(ratio(),whole?top:box.top,tall);
      show();
      if(id!=='full')stage.scrollTop+=seen.top+box.top*seen.height-room.top-14;
    }
    function move(side,to){if(shape==='full')shape='free';box=drag(box,side,to,!!ratio(),tall);show();}
    function pull(event,handle,side){
      if(event.button)return;event.preventDefault();handle.setPointerCapture(event.pointerId);
      const upright=side==='top'||side==='bottom',at=()=>{const rect=canvasArea.getBoundingClientRect();return upright?(point.clientY-rect.top)/rect.height:(point.clientX-rect.left)/rect.width;};
      let point=event,held=true;const grip=at()-box[side];
      const follow=next=>{point=next;},apply=()=>{if(point!==event)move(side,at()-grip);};
      // A slow phone may lift the finger before the last move was drawn.
      const drop=last=>{if(held&&last.type==='pointerup'&&(point!==event||last.clientX!==event.clientX||last.clientY!==event.clientY)){point=last;apply();}held=false;handle.removeEventListener('pointermove',follow);};
      handle.addEventListener('pointermove',follow);
      for(const name of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(name,drop,{once:true});
      // Holding an edge near the end of the view keeps the picture scrolling.
      (function step(){
        if(!held||closed)return;
        if(upright&&point!==event){const room=stage.getBoundingClientRect(),over=Math.min(0,point.clientY-room.top-40)||Math.max(0,point.clientY-room.bottom+40);if(over)stage.scrollTop+=Math.max(-14,Math.min(14,over/3));}
        apply();
        root.requestAnimationFrame(step);
      })();
    }
    function cropped(){
      if(shape==='full')return file;
      const {x,y,width,height}=pixels(),canvas=doc.createElement('canvas');canvas.width=width;canvas.height=height;
      canvas.getContext('2d').drawImage(preview,x,y,width,height,0,0,width,height);
      return root.LorefyShareComposer.pngFile(canvas,'lorefy-profile.png');
    }
    const dialog=node('section',{className:'lf-export-sheet lf-shot-sheet',tabIndex:-1,dir:text('rtl','ltr')},
      node('header',{className:'lf-export-header'},node('h2',{textContent:text('صورة الملف كامل','Full profile picture')}),close),stage,info,sizes,node('footer',{className:'lf-export-footer'},share,post,save));
    for(const [key,value] of Object.entries({role:'dialog','aria-modal':'true','aria-label':text('صورة الملف كامل','Full profile picture')}))dialog.setAttribute(key,value);
    const overlay=node('div',{className:'lf-export-overlay'},dialog),host=doc.querySelector('.lf-app')||doc.body;
    const behind=[...host.children].map(element=>({element,inert:element.inert}));
    let file=null,url='',closed=false,busy=false,stopAuth;
    const current=()=>!closed&&overlay.isConnected&&root.LorefyBackend?.user?.id===owner;
    function shut(){
      if(closed)return;closed=true;stopAuth?.();active=null;doc.removeEventListener('keydown',keys,true);if(url)root.URL.revokeObjectURL(url);overlay.remove();behind.forEach(({element,inert})=>{element.inert=inert;});
      if(previous?.isConnected)previous.focus();
    }
    async function make(){
      file=null;retry.hidden=true;canvasArea.hidden=info.hidden=sizes.hidden=true;post.disabled=save.disabled=share.disabled=true;status.textContent=text('جارٍ تجهيز صورة ملفك كامل…','Preparing your full profile…');
      try{
        file=await draw(page,current);
        if(!current()||!file)return shut();
        url=root.URL.createObjectURL(file);preview.src=url;await preview.decode();if(!current())return shut();
        tall=preview.naturalHeight/preview.naturalWidth;canvasArea.hidden=info.hidden=sizes.hidden=false;choose('full');post.disabled=save.disabled=share.disabled=false;
      }catch(_){if(current()){status.textContent=text('تعذر تجهيز الصورة.','Could not prepare the picture.');retry.hidden=false;}}
    }
    async function deliver(action,done){
      if(!file||busy)return;if(!current())return shut();
      busy=true;post.disabled=save.disabled=share.disabled=true;status.textContent='';
      try{await action(cropped());if(current())status.textContent=done;}
      catch(error){if(current()&&error?.name!=='AbortError'&&!/cancel/i.test(String(error?.message)))status.textContent=text('تعذر حفظ الصورة. أعد المحاولة.','Could not save the picture. Try again.');}
      finally{busy=false;post.disabled=save.disabled=share.disabled=false;}
    }
    close.addEventListener('click',shut);retry.addEventListener('click',make);
    overlay.addEventListener('click',event=>{if(event.target===overlay)shut();});
    save.addEventListener('click',()=>deliver(picture=>studio.saveFile(picture),text('حُفظت الصورة.','Picture saved.')));
    post.addEventListener('click',()=>deliver(picture=>root.LorefyCommunity.composeImage(picture,text('ملفي في Lorefy','My Lorefy profile'),current,false,post),''));
    share.addEventListener('click',()=>deliver(picture=>studio.nativeFileShare(picture,text('ملفي في Lorefy','My Lorefy profile'),'#Lorefy'),''));
    // On the document: a button that turns off while saving drops the focus outside the dialog.
    function keys(event){
      if(overlay.inert)return;
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();shut();}
      if(event.key!=='Tab')return;
      const list=[...dialog.querySelectorAll('button,[tabindex="0"]')].filter(element=>!element.disabled&&element.getClientRects().length),at=list.indexOf(doc.activeElement);
      event.preventDefault();list[(event.shiftKey?at<1?list.length-1:at-1:at+1)%list.length].focus();
    }
    doc.addEventListener('keydown',keys,true);
    active=shut;behind.forEach(({element})=>{element.inert=true;});host.appendChild(overlay);
    if(root.lucide)root.lucide.createIcons({nodes:[overlay]});
    stopAuth=root.LorefyBackend?.onAuth?.(()=>{if(!current())shut();});
    dialog.focus();return make();
  }
  return Object.freeze({open,settle,scaleFor,fit,drag});
});
