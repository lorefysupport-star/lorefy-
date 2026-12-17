const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=file=>fs.readFileSync(file,'utf8');
test('welcome uses a single local illustration and a dark fallback',()=>{
  const css=read('styles/lorefy-auth-flow.css');
  assert.match(css,/launch\/brand\/night\.webp/);
  assert.match(css,/word-ar\.svg/);
  assert.match(css,/word-en\.svg/);
  assert.match(css,/--auth-paper:\s*#0F0820/);
  assert.match(css,/min-height:\s*56px/);
  assert.match(css,/\.lf-auth\[data-lf-auth-stage="welcome"\] \.lf-sub\s*\{\s*display:\s*none/);
});
test('welcome keeps Apple and Google in order and gates the Android existing-account option',()=>{
  const source=read('auth/lorefy-auth.js');
  const welcome=source.slice(source.indexOf('function de('),source.indexOf('function G('));
  assert.equal((welcome.match(/onClick:\(\)=>c\(/g)||[]).length,2);
  assert.match(welcome,/c\("apple"\)/);assert.match(welcome,/c\("google"\)/);
  assert.ok(welcome.indexOf('c("google")') < welcome.indexOf('c("apple")'));
  assert.match(welcome,/existingSignIn===true&&d\.LorefyBackend\?\.mode==="live"/);
  assert.match(welcome,/existingEmail\?el\("button".*onClick:onEmail/);
  assert.match(source,/!i&&n!=="signin"&&t!=="forgot"/);
  assert.match(source,/t==="signin"&&n!=="signin"\?el\("button"/);
  assert.doesNotMatch(welcome,/createElement\("img"|onClick:i/);
});
test('bootstrap keeps the selected feather signature without old loading artwork or copy',()=>{
  const html=read('index.html');
  const boot=html.slice(html.indexOf('class="lf-bootstrap-splash"'),html.indexOf('</div></div>',html.indexOf('class="lf-bootstrap-splash"')));
  assert.match(boot,/lf-launch-feather/);
  assert.match(boot,/lf-launch-wordmark/);
  assert.doesNotMatch(boot,/<img|<strong|<small/);
  assert.doesNotMatch(html,/lfBootstrapBreathe/);
  assert.match(html,/@media \(prefers-reduced-motion: reduce\)[\s\S]*lf-launch-feather[^}]*animation:\s*none/);
});
test('entry focus uses its own contrasting token after the shared stylesheet',()=>{
  assert.match(read('styles/lorefy-auth-flow.css'),/html \.lf-auth :is\(button,input\):focus-visible\s*\{[^}]*outline:\s*2px solid var\(--auth-action\)\s*!important/);
});

test('blocked web navigation releases provider buttons and cleans up on return',()=>{
  const source=read('auth/lorefy-auth.js');
  const effect=source.slice(source.indexOf('React.useEffect',source.indexOf('// A browser can decline')),source.indexOf('async function v(b){m(!0)'));
  let cleanup,timeout,restore,busy=true,error='';
  const d={LorefyBackend:{mode:'live'},setTimeout(fn,ms){assert.equal(ms,10000);timeout=fn;return 1;},clearTimeout(){timeout=null;},addEventListener(type,fn){assert.equal(type,'pageshow');restore=fn;},removeEventListener(){restore=null;}};
  const run=()=>require('node:vm').runInNewContext(effect,{d,React:{useEffect(fn){cleanup=fn();}},p:true,x:'ar',m:v=>busy=v,y:v=>error=v});
  run();timeout();assert.equal(busy,false);assert.match(error,/لم تفتح/);cleanup();
  busy=true;error='';run();restore();cleanup();assert.equal(busy,false);assert.equal(error,'');assert.equal(timeout,null);
  d.Capacitor={isNativePlatform:()=>true};run();assert.equal(timeout,null);
});
