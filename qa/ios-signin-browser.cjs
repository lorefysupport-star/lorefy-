// Drive the real packaged UI, native JS bridges and Supabase client offline.
// Only the OS provider sheets and Keychain plugin are simulated.
const assert = require('node:assert/strict');
const {once} = require('node:events');
const {server} = require('../tools/lorefy-api-server');
const {webkit} = require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');

async function check(browser, origin, language) {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
    locale:language==='ar'?'ar-SA':'en-US', serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*', r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.addInitScript(language=>{
    localStorage.setItem('lorefy.ui.lang.v1', JSON.stringify(language));
    const values=new Map(), events={};
    const record=window.nativeCalls={google:[],apple:[]};
    const addListener=async(name,fn)=>{events[name]=fn;return {remove:async()=>{delete events[name]}}};
    window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'ios', Plugins:{
      SecureStorage:{setKeyPrefix:async()=>{},getItem:async k=>values.get(k)??null,
        setItem:async(k,v)=>{values.set(k,v)},removeItem:async k=>{values.delete(k)}},
      App:{addListener,getLaunchUrl:async()=>null},
      Browser:{addListener,close:async()=>{},open:async({url})=>{
        const parsed=new URL(url);
        record.google.push({host:parsed.host,provider:parsed.searchParams.get('provider'),
          redirect:parsed.searchParams.get('redirect_to'),method:parsed.searchParams.get('code_challenge_method'),
          ready:typeof events.appUrlOpen==='function'});
        setTimeout(()=>events.browserFinished(),50);
      }},
      SignInWithApple:{authorize:async opts=>{
        record.apple.push({client:opts.clientId,hashed:/^[0-9a-f]{64}$/i.test(opts.nonce),state:!!opts.state});
        throw new Error('User canceled authorization');
      }}
    }};
  },language);
  try {
    await page.goto(origin+'/ios-web/index.html',{waitUntil:'domcontentloaded'});
    const actions=page.locator('.lf-welcome-actions');
    await actions.waitFor({timeout:15000});
    for (const provider of ['google','apple','apple','google']) {
      const button=actions.locator('button').filter({hasText:new RegExp(provider,'i')});
      const count=await page.evaluate(p=>nativeCalls[p].length,provider);
      await button.tap({timeout:6000});
      await page.waitForFunction(([p,n])=>nativeCalls[p].length===n+1,[provider,count],{timeout:5000});
      await page.waitForFunction(()=>document.querySelectorAll('.lf-welcome-actions button:enabled').length===2,null,{timeout:5000});
    }
    const calls=await page.evaluate(()=>nativeCalls);
    assert.deepEqual(calls.google,Array(2).fill({host:'tutbvvpklyqtykqoacbz.supabase.co',provider:'google',
      redirect:'com.lorefy.app://auth/callback',method:'s256',ready:true}));
    assert.deepEqual(calls.apple,Array(2).fill({client:'com.lorefy.app',hashed:true,state:true}));
    assert.deepEqual(errors,[]);
    console.log('PASS WebKit '+language+' packaged sign-in buttons, cancellation, retry and handshake parameters');
  } catch (error) {
    console.error(await page.evaluate(()=>({calls:window.nativeCalls,client:!!window.LorefyBackend?.client,
      alert:document.querySelector('.lf-welcome-actions [role=alert]')?.textContent?.slice(0,120)})),errors.slice(0,2));
    throw error;
  } finally {await page.context().close();}
}
(async()=>{
  server.listen(0,'127.0.0.1');await once(server,'listening');
  let browser;
  try {
    browser=await webkit.launch();
    for(const lang of ['ar','en'])await check(browser,'http://127.0.0.1:'+server.address().port,lang);
  } finally {await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
