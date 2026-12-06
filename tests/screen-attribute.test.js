const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');

// `.lf-app:has(.screen-marker)` made every style pass re-check the whole app tree; the root names its screen instead.
test('screen-wide rules key on the app root screen attribute, not an app-level :has()',()=>{
  assert.match(fs.readFileSync('uploads/files/lorefy-app.js','utf8'),/className:`lf-app is-[^`]*`,key:W,"data-screen":x,/);
  for(const file of fs.readdirSync('styles').filter(f=>f.endsWith('.css'))) {
    const css=fs.readFileSync('styles/'+file,'utf8');
    assert.doesNotMatch(css,/\.lf-app(\.lf-app)*:has\(\.lf-(home-cinema|detail-page|library-cinema|explore-cinema|explore-studio)\)/,file);
  }
  assert.match(fs.readFileSync('styles/lorefy-home-cinema.css','utf8'),/\.lf-app\[data-screen=main\]/);
});
