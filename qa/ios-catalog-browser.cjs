// Test the packaged web app and the uncompressed web worker over loopback.
// Both workers run inside a real browser. No external requests or credentials.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { once } = require('node:events');
const { server } = require('../tools/lorefy-api-server');
const { webkit, chromium }=require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');

async function run(engine,origin) {
  const browser=await engine.launch();
  try {
    const page=await browser.newPage({viewport:{width:390,height:844}, isMobile:true, hasTouch:true, serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>new URL(route.request().url()).origin===origin ? route.continue():route.abort());
    await page.goto(origin+'/ios-web/index.html',{waitUntil:'domcontentloaded'});
    await page.locator('.lf-auth').first().waitFor({timeout:15000});
    assert.equal(await page.evaluate(()=>window.LOREFY_BUILD_NUMBER),require('../app.json').expo.ios.buildNumber);
    const checks=await page.evaluate(async()=>{
      async function query(base,name,data){
        const worker=new Worker(base+'modules/lorefy-catalog-'+name+'worker.js');
        const rows=[];
        try {
          return await new Promise((resolve,reject)=>{
            const timer=setTimeout(()=>reject(Error('Catalog worker timeout')),40000);
            worker.onerror=e=>reject(Error(e.message));
            worker.onmessage=({data:message})=>{
              if (message.type==='records') {
                rows.push(...message.records);
                worker.postMessage({type:'ack'});
                return;
              }
              clearTimeout(timer);
              if(message.type==='error') return reject(Error(message.message));
              if(message.type==='result') return resolve(message.matches);
              resolve(rows);
            };
            worker.postMessage(data);
          });
        } finally {worker.terminate();}
      }
      const parts=[1,17,18,51,122,211,243];
      const web=await query('/','',{type:'load',parts});
      const native=await query('/ios-web/','',{type:'load',parts});
      const search=await query('/ios-web/','search-',{type:'search',requestId:1,query:'Naruto',catalogType:'all'});
      return {equal:JSON.stringify(web)===JSON.stringify(native),count:native.length,matches:search.length,ids:native.map(w=>w.id)};
    });
    assert.ok(checks.count>2000);
    assert.ok(checks.matches>0);
    assert.ok(checks.equal,'Packed and original worker output must match');
    assert.deepEqual(errors,[]);
    console.log(engine.name(),checks.count,'identical records,',checks.matches,'search results',createHash('sha256').update(JSON.stringify(checks.ids)).digest('hex').slice(0,12));
  } finally {await browser.close();}
}
(async()=>{
  server.listen(0,'127.0.0.1'); await once(server,'listening');
  try {for (const engine of [webkit,chromium]) await run(engine,'http://127.0.0.1:'+server.address().port);}
  finally {server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
