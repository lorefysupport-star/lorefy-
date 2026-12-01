(function(root){
  'use strict';
  var profiles={
    avatar:[512,48,.76],
    banner:[1200,120,.76],
    cover:[900,100,.78],
    character:[520,56,.76],
    review:[960,112,.74],
    backdrop:[1440,180,.75]
  };
  var maxInputBytes=24*1024*1024;
  var inputTypes=/^image\/(?:jpeg|jpg|png|webp|avif|heic|heif|gif|bmp|x-ms-bmp)$/i;
  function policy(kind){
    if(!Object.prototype.hasOwnProperty.call(profiles,kind))throw new TypeError('Unknown image slot');
    return profiles[kind];
  }
  function limit(kind){return policy(kind)[1]*1024;}
  function failure(code){
    var e=new Error(code);
    e.code=code;
    if(code==='stale')e.name='AbortError';
    return e;
  }
  function text(error,lang){
    var copy={
      type:['اختر صورة نقطية صالحة.','Choose a valid raster image.'],
      size:['اختر صورة أصغر من 24 MB.','Choose an image smaller than 24 MB.'],
      decode:['تعذّر فتح الصورة. جرّب JPEG أو PNG.','Could not open the photo. Try JPEG or PNG.'],
      timeout:['تأخر تجهيز الصورة. حاول مجددًا.','Image preparation timed out. Try again.'],
      encode:['تعذّر تجهيز صورة خفيفة. جرّب صورة أصغر.','Could not prepare a smaller image. Try a smaller photo.']
    };
    return (copy[error&&error.code]||copy.encode)[lang==='en'?1:0];
  }
  function assertCurrent(options){if(options&&options.isCurrent&&!options.isCurrent())throw failure('stale');}
  function withTimeout(start,ms){
    return new Promise(function(resolve,reject){
      var timer=root.setTimeout(function(){reject(failure('timeout'));},ms);
      function end(fn,value){root.clearTimeout(timer);fn(value);}
      try {start(function(value){end(resolve,value);},function(e){end(reject,e);});}
      catch(e){end(reject,e);}
    });
  }
  function canvasBlob(canvas,type,quality){
    return withTimeout(function(resolve){canvas.toBlob(resolve,type,quality);},10000);
  }
  function transparent(ctx,w,h){
    var pixels=ctx.getImageData(0,0,w,h).data;
    for(var i=3;i<pixels.length;i+=4)if(pixels[i]<255)return true;
    return false;
  }
  async function encode(source,kind,options){
    var spec=policy(kind),w=source.naturalWidth||source.width,h=source.naturalHeight||source.height;
    if(!Number.isFinite(w)||!Number.isFinite(h)||w<1||h<1||w*h>60e6)throw failure('decode');
    var budget=limit(kind),scale=Math.min(1,spec[0]/Math.max(w,h)),quality=spec[2],type='image/webp',deadline=Date.now()+24000;
    var canvas=root.document.createElement('canvas'),ctx=canvas.getContext('2d');
    if(!ctx)throw failure('encode');
    try{
      for(var attempt=0;attempt<9;attempt++){
        assertCurrent(options);
        if(Date.now()>=deadline)throw failure('timeout');
        canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
        ctx.drawImage(source,0,0,canvas.width,canvas.height);
        var blob=await canvasBlob(canvas,type,quality);
        assertCurrent(options);
        // Older WebKit can silently return PNG when WebP encoding is unsupported.
        if(type==='image/webp'&&(!blob||blob.type!==type)){
          type=transparent(ctx,canvas.width,canvas.height)?'image/png':'image/jpeg';
          if(!blob||blob.type!==type)blob=await canvasBlob(canvas,type,quality);
          assertCurrent(options);
        }
        if(!blob||!blob.size||blob.type!==type)throw failure('encode');
        if(blob.size<=budget)return blob;
        if(attempt===0&&type!=='image/png')quality=Math.max(.59,quality-.11);
        else scale*=Math.min(.83,Math.max(.5,Math.sqrt(budget/blob.size)*.94));
      }
      throw failure('encode');
    }finally{canvas.width=canvas.height=1;}
  }
  async function prepare(file,kind,options){
    assertCurrent(options);
    if(!file||!file.size||(file.type&&!inputTypes.test(file.type)))throw failure('type');
    if(file.size>maxInputBytes)throw failure('size');
    var url=root.URL.createObjectURL(file),image=new root.Image();
    try{
      await withTimeout(function(resolve,reject){
        image.onload=resolve;image.onerror=function(){reject(failure('decode'));};image.src=url;
      },12000);
      assertCurrent(options);
      return await encode(image,kind,options);
    }finally{
      image.onload=image.onerror=null;image.removeAttribute('src');root.URL.revokeObjectURL(url);
    }
  }
  function dataUrl(blob){
    return withTimeout(function(resolve,reject){
      var reader=new root.FileReader();
      reader.onload=function(){resolve(String(reader.result));};
      reader.onerror=reader.onabort=function(){reject(failure('encode'));};
      reader.readAsDataURL(blob);
    },10000);
  }
  root.LorefyImageUpload={prepare:prepare,encode:encode,dataUrl:dataUrl,limit:limit,text:text,maxInputBytes:maxInputBytes};
})(typeof window!=='undefined'?window:globalThis);
