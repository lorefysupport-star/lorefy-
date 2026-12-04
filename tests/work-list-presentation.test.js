const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('work artwork has a responsive large banner and a larger readable poster', () => {
  const css = read('styles/lorefy-work-surface.css');
  assert.match(css, /\.lf-detail-hero \{[^}]*height: clamp\(240px,64vw,300px\)/);
  assert.match(read('styles/lorefy-work-cinema.css'), /--work-cover-width: 132px/);
});

test('profile lists have a responsive grid of glass folders with independent owner actions', () => {
  const css = read('styles/lorefy-profile-sections.css');
  assert.match(css, /\.lf-profile-folder-grid \{[^}]*grid-template-columns:repeat\(auto-fill,minmax\(min\(100%,132px\),1fr\)\)/);
  assert.match(css, /\.lf-profile-folder-stage \{[^}]*aspect-ratio:/);
  assert.match(css, /\.lf-profile-folder-entry\[hidden\] \{ display:none; \}/);
  assert.doesNotMatch(css, /\.is-folder-delete/);
  assert.match(css, /\.lf-profile-list-options\s*>\s*summary\s*\{[^}]*min-height:44px/);
  assert.match(css, /\.lf-profile-list-cover-stack\s*\{[^}]*aspect-ratio:/);
  assert.match(css, /\.lf-profile-list-intro/);
  assert.match(css, /\.lf-profile-ranked-list\.is-detail-list[^{}]*\.lf-profile-list-image[^}]*aspect-ratio:2\/3/);
});

test('folder covers sit under a frosted pocket, fan out on press and keep privacy and labels', () => {
  const source = read('modules/lorefy-profile-sections.js');
  const css = read('styles/lorefy-profile-sections.css');
  const artwork = css.slice(css.indexOf('.lf-profile-folder-stage {'),css.indexOf('\n.lf-profile-list-image {'));
  assert.match(source, /class:'lf-profile-folder-caption'/);
  assert.match(source, /folderPreview\(folder,true\)/);
  assert.match(source, /class:'lf-profile-folder-covers'\},previews\.map\(item=>image\(item\)\)\).*?node\('span',\{class:'lf-profile-folder-glass'\}/s);
  assert.match(artwork, /\.lf-profile-folder-covers \{[^}]*z-index:1/);
  assert.match(artwork, /\.lf-profile-folder-glass \{[^}]*z-index:2[^}]*backdrop-filter:blur/);
  assert.match(artwork, /\.lf-profile-folder-stage:dir\(rtl\) \{ --fold-tilt:-1; \}/);
  assert.match(artwork, /prefers-reduced-motion:no-preference[\s\S]*\.lf-profile-folder:is\(:active,:focus-visible\) \.lf-profile-folder-covers > :nth-child\(1\)/);
  assert.match(artwork, /prefers-reduced-transparency:reduce[\s\S]*\.lf-profile-folder-glass \{[^}]*backdrop-filter:none/);
  assert.match(artwork, /var\(--ui-surface\)/);
  assert.doesNotMatch(artwork, /#[\da-f]{3,8}\b|--folder-tint/i);
  assert.match(source, /class:'lf-profile-list-intro'/);
  assert.match(source, /folder\.isPublic\?'globe':'lock'/);
  assert.match(source, /image\(item,true\)/);
  assert.match(source, /'aria-label':folder\.name\+' · '\+folderMeta\(folder,t\)/);
  assert.match(source, /'data-no-translate':'true',dir:'auto',text:folder\.name/);
});

test('mixed folder kinds get pills that fade non-matching folders and respect reduced motion', () => {
  const source = read('modules/lorefy-profile-sections.js');
  assert.match(source, /mixed = new Set\(rows\.map\(row=>row\.kind\)\)\.size>1/);
  assert.match(source, /'data-folder-filter':key,'aria-pressed':String\(key===filter\)/);
  assert.match(source, /hidden:filter==='all'\|\|folder\.kind===filter\?null:''/);
  assert.match(source, /function filterFolders\(state, grid, key, trigger\)[\s\S]*prefers-reduced-motion: reduce[\s\S]*filter:'blur\(8px\)'[\s\S]*fade\.onfinish=\(\)=>\{ entry\.hidden=true; fade\.cancel\(\); \}/);
});
