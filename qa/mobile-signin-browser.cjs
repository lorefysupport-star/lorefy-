// Drive the real packaged UI, native JS bridges and Supabase client offline.
// Only the OS provider sheets and Keychain plugin are simulated.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {webkit, chromium} = require(process.env.LOREFY_PLAYWRIGHT_MODULE || 'playwright');
const platform = process.argv[2] || 'ios';
assert.ok(['ios','android'].includes(platform), 'Pass ios or android');
const ios = platform === 'ios';
const root = path.resolve(__dirname, '..', ios ? 'ios/App/App/public' : 'android/app/src/main/assets/public');
const origin = 'https://localhost';
const providers = ios ? ['google','apple','apple','google'] : ['google','google'];

async function check(browser, language) {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
    locale:language==='ar'?'ar-SA':'en-US', serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*', route=>{
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(root + path.sep) || !fs.statSync(file, {throwIfNoEntry:false})?.isFile()) {
      return route.fulfill({status:404, body:''});
    }
    return route.fulfill({path:file});
  });
  await page.addInitScript(({language, platform})=>{
    localStorage.setItem('lorefy.ui.lang.v1', JSON.stringify(language));
    const values=new Map(), events={};
    const record=window.nativeCalls={google:[],apple:[]};
    const addListener=async(name,fn)=>{events[name]=fn;return {remove:async()=>{delete events[name]}}};
    window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>platform, Plugins:{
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
  },{language,platform});
  try {
    await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
    const actions=page.locator('.lf-welcome-actions');
    await actions.waitFor({timeout:15000});
    const buttons = actions.locator('button:visible');
    const expected = ios ? 3 : 2;
    assert.equal(await buttons.count(),expected);
    assert.equal(await buttons.filter({hasText:/apple/i}).count(),ios ? 1 : 0);
    for (const provider of providers) {
      const button=buttons.filter({hasText:new RegExp(provider,'i')});
      const count=await page.evaluate(p=>nativeCalls[p].length,provider);
      await button.tap({timeout:6000});
      await page.waitForFunction(([p,n])=>nativeCalls[p].length===n+1,[provider,count],{timeout:5000});
      await actions.locator('button:visible:enabled').nth(expected-1).waitFor({timeout:5000});
    }
    const calls=await page.evaluate(()=>nativeCalls);
    assert.deepEqual(calls.google,Array(2).fill({host:'tutbvvpklyqtykqoacbz.supabase.co',provider:'google',
      redirect:'com.lorefy.app://auth/callback',method:'s256',ready:true}));
    assert.deepEqual(calls.apple,ios ? Array(2).fill({client:'com.lorefy.app',hashed:true,state:true}) : []);
    await buttons.filter({hasNotText:/apple|google/i}).tap();
    await page.locator('form[data-ob-mode=signin] input[type=email]').waitFor({state:'visible'});
    assert.equal(await page.locator('form[data-ob-mode=signup]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS '+platform+' '+language+' packaged sign-in buttons, cancellation, retry and handshake parameters');
  } catch (error) {
    console.error(await page.evaluate(()=>({calls:window.nativeCalls,client:!!window.LorefyBackend?.client,
      alert:document.querySelector('.lf-welcome-actions [role=alert]')?.textContent?.slice(0,120)})),errors.slice(0,2));
    throw error;
  } finally {await page.context().close();}
}
(async()=>{
  const browser = await (ios ? webkit : chromium).launch();
  try {
    for (const language of ['ar','en']) await check(browser, language);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
