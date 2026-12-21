const fs=require('node:fs');
const { createWorker, PSM }=require('tesseract.js');
const { langPath }=require('@tesseract.js-data/eng');

(async()=>{
  const png=fs.readFileSync(process.argv[2]);
  const width=png.readUInt32BE(16), height=png.readUInt32BE(20);
  const worker=await createWorker('eng',1,{langPath,cacheMethod:'none',gzip:true});
  try {
    await worker.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT});
    // The Arabic screen interleaves English provider names with Arabic labels.
    const rectangle={left:0,top:Math.floor(height*.55),width,height:Math.floor(height*.45)};
    const {data}=await worker.recognize(png,{rectangle});
    let words=data.text;
    // On the three-button screen, isolate the English names from adjacent
    // Arabic glyphs. These are portrait iPhone 17 Pro screenshot fractions.
    for (const center of [.68,.757]) {
      if (/\bGoogle\b/i.test(words) && /\bApple\b/i.test(words)) break;
      await worker.setParameters({tessedit_pageseg_mode:PSM.SINGLE_WORD});
      const name={left:Math.floor(width*.22),width:Math.floor(width*.167),
        top:Math.floor(height*(center-.018)),height:Math.floor(height*.036)};
      words+='\n'+(await worker.recognize(png,{rectangle:name})).data.text;
    }
    // When sparse OCR skips a light-on-dark row, read each central button
    // line independently in the portrait welcome layout.
    for(const [top,bottom] of [[.729,.787],[.808,.865]]) {
      if (/\bGoogle\b/i.test(words)&&/\bApple\b/i.test(words)) break;
      await worker.setParameters({tessedit_pageseg_mode:PSM.SINGLE_LINE});
      const line={left:Math.floor(width*.13),top:Math.floor(height*top),
        width:Math.floor(width*.38),height:Math.floor(height*(bottom-top))};
      const row=await worker.recognize(png,{rectangle:line});
      words+='\n'+row.data.text;
    }
    if (!/\bGoogle\b/i.test(words)||!/\bApple\b/i.test(words)) throw Error('Provider names missing from the iPhone screen. Inspect launch.png.');
    console.log('Both provider names verified in the iPhone screenshot.');
  } finally {await worker.terminate()}
})().catch(error=>{console.error(error.message);process.exitCode=1});
