const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const D=require('../modules/lorefy-design-system.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const lum=h=>{const c=h.slice(1).match(/../g).map(x=>{x=parseInt(x,16)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});return c[0]*.2126+c[1]*.7152+c[2]*.0722;};
const contrast=(a,b)=>{a=lum(a);b=lum(b);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);};

test('the flying feathers use the same vane as the rating icon',()=>{
  const vane=read('modules/lorefy-alive.js').match(/FEATHER = '([^']+)'/)[1];
  assert.ok(read('index.html').includes("d:'"+vane+"'"));
});

test('every theme has a readable rating colour on its surfaces and on artwork chips',()=>{
  const modes=['dark','light','custom-dark-3687bb','custom-light-ffd400',...D.themes().flatMap(t=>[t.id+'-dark',t.id+'-light'])];
  for(const mode of modes){
    const t=D.tokens(mode);
    for(const ground of ['--ui-bg','--ui-surface'])assert.ok(contrast(t['--ui-rating'],t[ground])>=4.5,mode+' '+ground);
    assert.ok(contrast(t['--ui-rating-art'],'#3a3a3e')>=4.5,mode+' art');
  }
  assert.notEqual(D.tokens('pink-dark')['--ui-rating'],D.tokens('lagoon-dark')['--ui-rating']);
});

test('rating spots follow the theme colour instead of a fixed gold',()=>{
  for(const [file,selector] of [['home-apple','.lf-friend-score {'],['home-apple','.lf-hr-score {'],['community-apple','.lf-cinema-review-score {'],['screens-apple','.lf-rating-number {'],['explore-apple-v2','.lf-exp-card-rating {'],['author-page','.lf-author-cover-score {']]){
    const css=read('styles/lorefy-'+file+'.css');
    const rules=css.split(selector).slice(1).map(rest=>rest.slice(0,rest.indexOf('}'))).join('\n');
    assert.match(rules,/--ui-rating/,selector);assert.doesNotMatch(rules,/--lf-gold/,selector);
  }
});

test('classic ratings share the selected accent and no rendered control requests a star',()=>{
  for(const theme of ['dark','light'])assert.equal(D.tokens(theme)['--ui-rating'],D.tokens(theme)['--ui-action']);
  for(const file of ['modules/lorefy-share-studio.js','modules/lorefy-share-frames.js','modules/lorefy-library-cinema.js','uploads/files/lorefy-app.js']){
    assert.doesNotMatch(read(file),/[★☆⭐]|['"]Star['"]|k\.star\(/,file);
  }
  assert.doesNotMatch(read('styles/lorefy-explore-cinema.css'),/--ui-rating\s*:/);
  assert.doesNotMatch(read('styles/lorefy-reading-recap.css'),/content:\s*['"]✦/);
  for(const asset of ['modules/lorefy-share-studio.js','modules/lorefy-share-frames.js','modules/lorefy-share-composer.js','modules/lorefy-design-system.js','styles/lorefy-share-studio.css','styles/lorefy-reading-recap.css','modules/lorefy-decoration-studio.js']){
    const revision = asset === 'modules/lorefy-share-studio.js' ? '20261215-android-beta-40' : '20261214-feathers-01';
    for(const entry of ['index.html','sw.js'])assert.ok(read(entry).includes(asset+'?v='+revision),asset);
  }
});

test('receiving a theme from another tab does not reuse a recent unrelated touch',()=>{
 const app=read('uploads/files/lorefy-app.js');
 assert.ok(app.includes('if(e.key==="lorefy.ui.theme.v1")paintAppearance(window.LorefyDesignSystem.readMode(localStorage))'));
});
