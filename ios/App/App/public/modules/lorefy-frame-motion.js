(function(root,factory){
  const api=factory(root);
  if(typeof module==='object' && module.exports) module.exports=api;
  if(root) root.LorefyFrameMotion=api;
})(typeof window!=='undefined'?window:globalThis,function(root){
  'use strict';
  const clamp=(value,low,high,fallback)=>Number.isFinite(Number(value))?Math.max(low,Math.min(high,Number(value))):fallback;
  function profileHeader(width,ratio=.43) {
    ratio=clamp(ratio,.08,1,.43);
    // The crest sits between the two toolbar button groups at every width, so no extra row is spent on it.
    const w=Math.min(184,Math.max(36,width-248),64/ratio),h=w*ratio;
    return {x:(width-w)/2,y:(64-h)/2,width:w,height:h,line:64};
  }
  function createScheduler(env) {
    const entries=new Set();let frame=null,last=-Infinity;
    const active=()=>!env.document.hidden && [...entries].some(e=>e.visible);
    function refresh(){if(active()){if(frame===null)frame=env.requestAnimationFrame(tick);}else if(frame!==null){env.cancelAnimationFrame(frame);frame=null;}}
    function tick(time){frame=null;if(!active())return;if(time-last>=1000/30){last=time;for(const entry of entries)if(entry.visible)entry.draw(time/1000);}refresh();}
    return {get size(){return entries.size;},refresh,register(draw){const entry={draw,visible:false};entries.add(entry);
      return {setVisible(value){entry.visible=!!value;refresh();},dispose(){entries.delete(entry);refresh();}};}};
  }
  let scheduler;const mounted=new Map();
  function mount(element,value,kind='avatar') {
    if(!element || !root.document)return ()=>{};
    const renderer=root.LorefyDecorationStudio;if(!renderer)return ()=>{};
    const still=value.still===true,signature=JSON.stringify([value.id,kind,still]);
    const old=mounted.get(element);if(old && old.signature===signature)return old.dispose;
    if(old)old.dispose();
    if(!scheduler){scheduler=createScheduler(root);root.document.addEventListener('visibilitychange',scheduler.refresh);}
    const canvas=root.document.createElement('canvas');canvas.className='lf-frame-motion';canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');if(!ctx)return ()=>{};
    const layoutPage=kind==='page'&&element.closest('.lf-profile-page');
    element.appendChild(canvas);let width=0,height=0,frames=0,paddingTop=0,paddingBottom=0;
    const ratio=Math.min(2,root.devicePixelRatio||1);
    function resize(){width=element.offsetWidth;height=element.offsetHeight;if(!width||!height)return;
      const style=root.getComputedStyle(element);
      paddingTop=kind==='page'?parseFloat(style.paddingTop)||0:0;
      paddingBottom=kind==='page'?parseFloat(style.paddingBottom)||0:0;
      canvas.style.left=-parseFloat(style.borderLeftWidth||0)+'px';canvas.style.top=-parseFloat(style.borderTopWidth||0)+'px';
      canvas.style.width=width+'px';canvas.style.height=height+'px';
      canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);
      const page=kind==='page'&&element.closest('.lf-profile-page');
      if(page&&ready){
        const layout=renderer.layout(value.id,width,height-paddingTop-paddingBottom),rect=page.getBoundingClientRect();
        page.style.setProperty('--profile-frame-top',layout.top+'px');
        page.style.setProperty('--profile-frame-bottom',layout.bottom+'px');
        page.style.setProperty('--profile-frame-banner-top',(paddingTop+layout.line+2)+'px');
        page.style.setProperty('--profile-frame-controls-top',(paddingTop+layout.controls)+'px');
        page.style.setProperty('--profile-controls-left',Math.round(rect.left+26)+'px');
        page.style.setProperty('--profile-controls-right',Math.round(root.innerWidth-rect.right+26)+'px');
      }
    }
    let io,ro,disposed=false;
    let ready=false,loading=false;
    // A store card loads its artwork when it scrolls into view.
    const lazy=!!root.IntersectionObserver;
    function loadRenderer(){
      if(ready||loading||disposed)return;loading=true;
      renderer.load(value.id).then(()=>{if(!disposed){ready=true;element.classList.add('has-original-motion');resize();draw(0);}}).catch(()=>{}).finally(()=>{loading=false;});
    }
    function draw(time){if(!width||!height||!ready)return;ctx.clearRect(0,0,width,height);ctx.save();ctx.translate(0,paddingTop);renderer.paint(ctx,value.id,kind,time,width,height-paddingTop-paddingBottom);ctx.restore();canvas.dataset.motionFrame=String(++frames);}
    const reduced=()=>root.document.documentElement.getAttribute('data-lorefy-motion')==='reduced'||root.matchMedia&&root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const handle=scheduler.register(time=>{if(!element.isConnected){dispose();return;}draw(reduced()?0:time);});
    function dispose(){
      if(disposed)return;disposed=true;handle.dispose();if(io)io.disconnect();if(ro)ro.disconnect();
      const page=layoutPage;
      if(page)['--profile-frame-top','--profile-frame-bottom','--profile-frame-banner-top','--profile-frame-controls-top','--profile-controls-left','--profile-controls-right'].forEach(key=>page.style.removeProperty(key));
      canvas.remove();element.classList.remove('has-original-motion');mounted.delete(element);
    }
    resize();if(!lazy)loadRenderer();
    if(root.IntersectionObserver){io=new root.IntersectionObserver(entries=>{const visible=entries.some(e=>e.isIntersecting);if(visible&&lazy)loadRenderer();handle.setVisible(visible&&!still);},{threshold:0});io.observe(element);}else handle.setVisible(!still);
    if(root.ResizeObserver){
      // Assigning canvas.width clears its bitmap. Static cards have no next animation tick.
      ro=new root.ResizeObserver(()=>{if(!disposed){resize();if(still||reduced())draw(0);}});
      ro.observe(element);
    }
    mounted.set(element,{signature,dispose});return dispose;
  }
  function sweep(){for(const [element,item]of mounted)if(!element.isConnected)item.dispose();}
  return Object.freeze({profileHeader,createScheduler,mount,sweep});
});
