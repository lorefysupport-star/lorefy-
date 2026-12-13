const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('profile layout accepts the three supported choices', () => {
  const api = require('../modules/lorefy-profile-layout.js');
  for (const value of [null, undefined, '', {}, [], 'pink', 'IMMERSIVE']) assert.equal(api.normalize(value), 'normal');
  assert.equal(api.normalize('immersive'), 'immersive');
  assert.equal(api.normalize('normal'), 'normal');
  assert.equal(api.normalize('reader'), 'reader');
});

test('public layout belongs to the owner, not the viewer', () => {
  const api = require('../modules/lorefy-profile-layout.js');
  assert.equal(api.forProfile({profile_layout:'immersive'}), 'immersive');
  assert.equal(api.forProfile({profile_layout:'reader'}), 'reader');
  assert.equal(api.forProfile({}), 'normal');
  assert.equal(api.forProfile({profile_layout:'invalid'}), 'normal');
  assert.match(read('modules/lorefy-public-profile.js'), /root.LorefyProfileLayout.forProfile\(profile\)/);
});

test('layout sync is account scoped, and editor commits only after successful save', () => {
  const app = read('uploads/files/lorefy-app.js');
  assert.match(read('backend/lorefy-backend.js'), /"lorefy.user.profileLayout.v1"/);
  assert.match(app, /setProfileLayoutDraft\(window.LorefyProfileLayout.normalize\(profileLayout\)\)/);
  const start = app.indexOf('o=async()=>', app.indexOf('br=()=>'));
  const save = app.slice(start, app.indexOf(';return React.createElement', start));
  assert.ok(save.indexOf('await y.saveProfile') >= 0);
  assert.ok(save.indexOf('await y.saveProfile') < save.indexOf('commit(setProfileLayout,'));
  assert.match(save, /commit\(setProfileLayout,window.LorefyProfileLayout.normalize\(profileLayoutDraft\)\)/);
});

test('picker has translated choices and standard native radios', () => {
  const api = require('../modules/lorefy-profile-layout.js');
  assert.deepEqual(api.options('en').map(x => x.label), ['Normal', 'Panoramic', 'Reader', 'Card', 'Cinema', 'Minimal', 'Halo', 'Signature', 'Folio']);
  assert.equal(api.options('ar').length, 9);
  assert.deepEqual(api.attrs('cinema'), {'data-profile-layout':'immersive', 'data-profile-style':'cinema'});
  assert.equal(api.base('pink'), 'normal');
  assert.match(read('modules/lorefy-profile-layout.js'), /type:'radio'/);
  assert.match(read('index.html'), /modules\/lorefy-profile-layout.js/);
  assert.match(read('sw.js'), /modules\/lorefy-profile-layout.js/);
});

test('panoramic styles preserve the avatar and reserve space for wrapped names', () => {
  const css = read('styles/lorefy-profile-layout.css');
  assert.match(css, /data-profile-layout='immersive'/);
  assert.match(css, /overflow-wrap: anywhere/);
  assert.match(css, /grid-template-areas/);
  assert.match(css, /mask-image: linear-gradient/);
  assert.doesNotMatch(css, /backdrop-filter/);
  assert.match(css, /\.lf-profile-avatar\s*\{[^}]*z-index: 6 !important/s);
});
test('panoramic identity starts with the name and handle and groups external accounts separately',()=>{
  const css=read('styles/lorefy-profile-layout.css'),app=read('uploads/files/lorefy-app.js');
  assert.match(css,/grid-template-areas:\s*'name' 'handle' 'bio' 'social' 'metrics' 'favorites'/);
  assert.match(css,/\.lf-profile-networks\s*\{\s*display:\s*contents/);
  assert.match(css,/\[data-profile-layout='immersive'\][^}]*\.lf-profile-networks\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/);
  assert.match(app,/className:"lf-profile-networks"/);
  assert.doesNotMatch(css,/padding-right:\s*138px/);
});
test('panoramic follower counts remain adjacent instead of stretching across the header',()=>{
  const css=read('styles/lorefy-profile-layout.css');
  assert.match(css,/\.lf-reader-social-summary\)\s*\{[^}]*grid-template-columns:\s*minmax\(0,max-content\) minmax\(0,max-content\) minmax\(0,1fr\)/);
  assert.match(css,/\.lf-reader-social-summary\)\s*\{[^}]*gap:\s*4px 24px !important/);
});

test('picker selects a draft via callback without writing account data', () => {
  const changes = [];
  const window = {React:{createElement:(type, props, ...children) => ({type, props:props || {}, children:children.flat(Infinity)})}};
  vm.runInNewContext(read('modules/lorefy-profile-layout.js'), {window});
  const tree = window.LorefyProfileLayout.Picker({lang:'en', value:'normal', banner:'https://example.com/banner.jpg', avatar:'https://example.com/avatar.jpg', onChange:value => changes.push(value)});
  const flatten = tree => tree && typeof tree === 'object' ? [tree, ...tree.children.flatMap(flatten)] : [];
  const radios = flatten(tree).filter(node => node.type === 'input');
  assert.equal(radios.length, 9);
  assert.equal(radios[0].props.checked, true);
  assert.equal(radios[1].props.checked, false);
  radios[1].props.onChange();
  radios[2].props.onChange();
  assert.deepEqual(changes, ['immersive', 'reader']);
});

test('public SQL projects a whitelisted layout and preserves visibility guards', () => {
  const sql = read('supabase/migrations/20261008123812_profile_layout_projection.sql');
  assert.match(sql, /s.profile_layout = '"immersive"'::jsonb then 'immersive' else 'normal'/);
  for (const guard of ['auth.uid() is not null', 'not p.is_private', 'not private.author_has_blocked_viewer', 'not private.reader_has_blocked_author']) assert.ok(sql.includes(guard));
  assert.match(sql, /from public, anon/);
});

test('profile styles migration whitelists every picker style and fails closed on drift', () => {
  const api = require('../modules/lorefy-profile-layout.js');
  const sql = read('supabase/migrations/20261213010000_profile_portrait_options.sql');
  for (const {value} of api.options('en').filter(o => o.value !== 'normal')) assert.ok(sql.includes(`'"${value}"'::jsonb`), value);
  assert.match(sql, /raise exception/);
  assert.match(read('styles/lorefy-profile-styles.css'), /:not\(:has\(\.lf-profile-avatar\.has-decoration\)\) \.lf-profile-identity/);
});

test('each profile style carries its idea below the tabs, without touching the shelf views', () => {
  const css = read('styles/lorefy-profile-styles.css');
  const body = css.slice(css.indexOf('/* Body (2026-12-04)'), css.indexOf('/* Visitor page'));
  // Titles under default favorites only; spine/flow/stack/mosaic and the List view keep their own layout.
  assert.match(body, /> \.lf-profile-favorites:not\(\[class\*='-view'\],\.is-favorite-list\):not\(\.lf-profile-top-characters-grid\) > \.lf-managed-cover-card\[data-work-title\]::after \{[^}]*content: attr\(data-work-title\)/);
  assert.match(body, /\.lf-managed-cover-card\[data-work-title\] \{ height: auto !important; aspect-ratio: auto !important;/);
  // Panoramic and Cinema scroll a rail from its start edge, with the padding kept visible.
  assert.match(body, /grid-auto-flow: column !important;[\s\S]*?justify-content: start !important;[^}]*scroll-padding-inline: 18px/);
  assert.match(body, /\[data-profile-style='immersive'\] \{ --pf-poster:/);
  assert.match(body, /\[data-profile-style='cinema'\] \{ --pf-poster:/);
  // Card groups sections; Minimal removes surfaces; both stay inside the screen width.
  assert.match(body, /\[data-profile-style='card'\] > :is\([^)]*\.lf-profile-recent[^)]*\) \{\s*width: auto !important;/);
  assert.match(body, /\[data-profile-style='minimal'\] :is\(\.lf-profile-journey\.lf-pj,\.lf-profile-checklist\) \{[^}]*background: transparent !important/);
  assert.match(body, /\[data-profile-style='minimal'\] > \.lf-profile-top-characters \{ width: auto !important;/);
  // Lists, Activity and the visitor's sections follow the style too; card groups isolate so the shelf board stays visible.
  assert.match(body, /\[data-profile-style='card'\] > \.lf-profile-section-panel,\s*\.lf-public-profile-page\[data-profile-style='card'\] > \.lf-reader-surface > :is\(\.lf-reader-shelf,\.lf-profile-section-panel\) \{[^}]*isolation: isolate/);
  assert.match(body, /\[data-profile-style='cinema'\] :is\(\.lf-profile-section-head h2,\.lf-reader-shelf-head h2\)/);
  assert.match(body, /\.lf-public-profile-page\[data-profile-style='minimal'\] > \.lf-reader-surface > \.lf-reader-shelf \+ \.lf-reader-shelf \{ border-top/);
  // RTL: the pill fade points at the trailing edge in Arabic.
  assert.match(body, /html\[dir='rtl'\] \.lf-profile-page\[data-profile-style\] \.lf-profile-reading-statuses \{ --pf-end: left; \}/);
  assert.doesNotMatch(body, /letter-spacing|#[\da-f]{3,8}\b/i);
  const index = read('index.html');
  assert.ok(index.includes('styles/lorefy-profile-styles.css?v=20261205-studio-v5'));
  assert.ok(read('sw.js').includes('styles/lorefy-profile-styles.css?v=20261205-studio-v5'));
});

test('Decorated profile styles keep their geometry and align both halves of card favorites',()=>{
 const css=read('styles/lorefy-portrait.css');
 const heights=['card','cinema','reader','immersive','signature','minimal','folio','halo'].map(style=>{
   const rule=css.split('[data-profile-style='+style+']').slice(1).map(s=>s.split('}')[0]).find(s=>s.includes('--profile-frame-banner-top')&&s.includes('--hero:'));
   assert.ok(rule,style);
   return rule.split('--hero:')[1].split(')')[1];
 });
 assert.equal(new Set(heights).size,heights.length);
 assert.ok(css.includes('margin-inline:calc(var(--edge) - 8px)!important'));
 assert.ok(css.includes('width:calc(100% + 16px)!important;margin:0 -8px!important'));
});
