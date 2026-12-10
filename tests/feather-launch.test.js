const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8');
test('first paint uses a feather signature with no square icon, monogram, dots or loading copy',()=>{
  const start=html.indexOf('class="lf-bootstrap-splash"');
  const boot=html.slice(start,html.indexOf('id="island"',start));
  assert.match(boot,/lf-launch-feather/);
  assert.match(boot,/lf-launch-wordmark[^>]*>Lorefy</);
  assert.match(boot,/<svg[^>]+aria-hidden="true"/);
  assert.doesNotMatch(boot,/lf-launch-monogram|lf-bootstrap-dots|<img|<small|تجهيز مكتبتك/);
});
test('feather reveals before a finite left-to-right wordmark write',()=>{
  assert.match(html,/@keyframes lfLaunchFeather/);
  assert.match(html,/@keyframes lfLaunchWrite/);
  assert.match(html,/\.lf-launch-wordmark\s*\{[^}]*direction:ltr/);
  assert.match(html,/animation:lfLaunchWrite 1600ms/);
  assert.match(html,/35%\{[^}]*animation-timing-function:linear/);
  const boot=html.slice(html.indexOf('.lf-bootstrap-splash'),html.indexOf('/* Dynamic Island */'));
  assert.doesNotMatch(boot,/infinite|filter:|box-shadow:|setTimeout/);
});
test('reduced motion shows the complete mark immediately without clipping or displacement',()=>{
  const css=html.slice(html.indexOf('@media (prefers-reduced-motion: reduce)'),html.indexOf('/* Dynamic Island */'));
  assert.match(css,/animation:none !important/);
  assert.match(css,/clip-path:none/);
  assert.match(css,/stroke-dashoffset:0/);
  assert.match(css,/opacity:1/);
});
test('startup renderer remains immediate and never waits for the brand animation',()=>{
  const render=html.slice(html.indexOf('function renderSurface('),html.indexOf('/* Keep remote artwork'));
  assert.match(render,/root.render\(/);
  assert.doesNotMatch(render,/setTimeout|animationend|await|Promise/);
});
test('Android starts with the same feather and background as the web bootstrap',()=>{
  const res='android/app/src/main/res/';
  const styles=fs.readFileSync(res+'values/styles.xml','utf8');
  const launch=styles.slice(styles.indexOf('name="AppTheme.NoActionBarLaunch"'));
  assert.match(launch,/name="windowSplashScreenAnimatedIcon">@drawable\/lorefy_launch_feather</);
  assert.match(launch,/name="windowSplashScreenBackground">@color\/lorefy_launch_background</);
  assert.match(launch,/name="postSplashScreenTheme">@style\/AppTheme\.NoActionBar</);
  const colors=fs.readFileSync(res+'values/colors.xml','utf8');
  const background=colors.match(/name="lorefy_launch_background">(#[0-9a-f]{6})</i)?.[1];
  assert.ok(background && html.match(/\.lf-bootstrap-splash\s*\{[^}]+/)[0].includes(`background:${background}`));
  assert.equal(JSON.parse(fs.readFileSync('capacitor.config.json','utf8')).android.backgroundColor,background);
  const feather=fs.readFileSync(res+'drawable/lorefy_launch_feather.xml','utf8');
  const webFeather=html.match(/<svg class="lf-bootstrap-logo lf-launch-feather"[^>]*>(.*?)<\/svg>/)[1];
  for(const [, path] of webFeather.matchAll(/\bd="([^"]+)"/g)) assert.ok(feather.includes(`android:pathData="${path}"`));
  const activity=fs.readFileSync('android/app/src/main/java/com/lorefy/app/MainActivity.java','utf8');
  assert.match(activity,/SplashScreen\.installSplashScreen\(this\);\s+super\.onCreate\(savedInstanceState\);/);
});
