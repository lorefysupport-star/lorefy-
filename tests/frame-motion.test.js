const test = require('node:test');
const assert = require('node:assert/strict');
const motion = require('../modules/lorefy-frame-motion.js');
const fs = require('node:fs');
const path = require('node:path');

test('selected full-bleed layout does not reserve detached header or footer bands',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../styles/lorefy-frame-motion.css'),'utf8');
  assert.doesNotMatch(css,/--profile-frame-dock|--active-profile-frame-bottom/);
  assert.match(css,/top:var\(--profile-frame-banner-top\); left:0/);
  assert.doesNotMatch(css,/transparent var\(--profile-frame/);
});

test('shared banner geometry covers every decorated owner and public profile, not only originals',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../styles/lorefy-frame-motion.css'),'utf8');
  assert.doesNotMatch(css,/\.has-original-page-decoration/);
  assert.match(css,/\.has-page-decoration\s*\{[^}]*--profile-frame-banner-top/);
  assert.match(css,/\.has-page-decoration :is\(\.lf-profile-banner,\.lf-reader-banner\)/);
  assert.match(css,/\.has-page-decoration \.lf-decoration-page-border\s*\{[^}]*background-image:linear-gradient/);
});

test('switching away from an original removes inline header geometry before another frame mounts',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../modules/lorefy-frame-motion.js'),'utf8');
  assert.match(source,/function dispose\(\)[\s\S]*?\['--profile-frame-top','--profile-frame-bottom','--profile-frame-banner-top','--profile-frame-controls-top','--profile-controls-left','--profile-controls-right'\]\.forEach\(key=>page\.style\.removeProperty\(key\)\)/);
});

test('banner joins the rope instead of starting behind the crest',()=>{
  assert.equal(motion.profileHeader(440).line,64);
  const css=fs.readFileSync(path.join(__dirname,'../styles/lorefy-frame-motion.css'),'utf8');
  assert.match(css,/button:not\(\.lf-profile-avatar\)/);
  assert.match(css,/\.lf-profile-networks\s*\{[^}]*grid-column:3/);
});

test('decoration shortcut is beside the bell and the compact cover keeps its toolbar clearance',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../styles/lorefy-frame-motion.css'),'utf8');
  assert.match(css,/\.lf-shop-shortcut\s*\{[^}]*right:52px !important; top:0 !important/);
  assert.match(css,/clamp\(120px,calc\(100svh - 804px\),180px\)/);
  assert.doesNotMatch(css,/clamp\(148px,calc\(100svh - 794px\),210px\)/);
  assert.match(css,/--profile-frame-banner-top:calc\(var\(--profile-frame-safe-top\) \+ 66px\)/);
});

test('upper controls render above the opaque frame header backing',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../styles/lorefy-frame-motion.css'),'utf8');
  assert.match(css,/left:26px !important; gap:8px !important; z-index:11 !important/);
  assert.match(css,/right:26px !important; z-index:11 !important/);
});

test('native safe area shifts the entire header instead of parsing an unresolved CSS expression',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../styles/lorefy-frame-motion.css'),'utf8');
  const source=fs.readFileSync(path.join(__dirname,'../modules/lorefy-frame-motion.js'),'utf8');
  assert.match(css,/padding-top:var\(--profile-frame-safe-top,0px\); padding-bottom:0/);
  assert.match(css,/data-lorefy-native-shell='true'/);
  assert.match(fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),/setAttribute\('data-lorefy-native-shell', nativeApp/);
  assert.doesNotMatch(source,/parseFloat\(root\.getComputedStyle\(page\)\.getPropertyValue\('--nc-top'\)\)/);
});

test('avatar clearance does not add the same empty space below the biography',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../styles/lorefy-profile-sections.css'),'utf8');
  assert.match(css,/\.lf-profile-identity:has\(\.lf-profile-section-tabs\) > \.lf-profile-bio\s*\{\s*margin: var\(--profile-frame-bio-gap,8px\) 0 8px !important/);
});

function schedulerHarness() {
  let next=0;const jobs=new Map(),document={hidden:false};
  const env={document,requestAnimationFrame:fn=>{jobs.set(++next,fn);return next;},cancelAnimationFrame:id=>jobs.delete(id)};
  return {jobs,document,scheduler:motion.createScheduler(env),step:time=>{const [id,fn]=jobs.entries().next().value;jobs.delete(id);fn(time);}};
}
test('visible frames share one scheduler and offscreen frames stop work', () => {
  const s=schedulerHarness();let paints=0;
  const a=s.scheduler.register(()=>paints++),b=s.scheduler.register(()=>paints++);
  assert.equal(s.jobs.size,0);a.setVisible(true);b.setVisible(true);assert.equal(s.jobs.size,1);
  s.step(40);assert.equal(paints,2);a.setVisible(false);b.setVisible(false);assert.equal(s.jobs.size,0);
  a.dispose();b.dispose();assert.equal(s.scheduler.size,0);
});
test('hidden documents pause and scheduler cleanup cancels pending animation', () => {
  const s=schedulerHarness();let paints=0;const a=s.scheduler.register(()=>paints++);
  a.setVisible(true);s.document.hidden=true;s.scheduler.refresh();assert.equal(s.jobs.size,0);
  s.document.hidden=false;s.scheduler.refresh();s.step(40);assert.equal(paints,1);
  a.dispose();assert.equal(s.jobs.size,0);
});
