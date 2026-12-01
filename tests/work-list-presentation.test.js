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

test('profile lists have a responsive grid of shaped folders with independent owner actions', () => {
  const css = read('styles/lorefy-profile-sections.css');
  assert.match(css, /\.lf-profile-folder-grid \{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css, /\.lf-profile-folder-stage \{[^}]*aspect-ratio:/);
  assert.match(css, /\.lf-profile-folder-back::before/);
  assert.match(css, /\.lf-profile-folder-front/);
  assert.doesNotMatch(css, /\.is-folder-delete/);
  assert.match(css, /\.lf-profile-list-options\s*>\s*summary\s*\{[^}]*min-height:44px/);
  assert.match(css, /\.lf-profile-list-cover-stack\s*\{[^}]*aspect-ratio:/);
  assert.match(css, /\.lf-profile-list-intro/);
  assert.match(css, /\.lf-profile-ranked-list\.is-detail-list[^{}]*\.lf-profile-list-image[^}]*aspect-ratio:2\/3/);
});

test('folder previews sit between the folder back and front without changing privacy or labels', () => {
  const source = read('modules/lorefy-profile-sections.js');
  const css = read('styles/lorefy-profile-sections.css');
  const artwork = css.slice(css.indexOf('.lf-profile-folder-stage {'),css.indexOf('\n.lf-profile-list-image {'));
  assert.match(source, /class:'lf-profile-folder-caption'/);
  assert.match(source, /folderPreview\(folder,true\)/);
  assert.match(source,/class:'lf-profile-folder-back'\}\),\s*previews\.length.*?class:'lf-profile-folder-previews'.*?node\('span',\{class:'lf-profile-folder-front'/s);
  assert.match(artwork,/\.lf-profile-folder-previews\s*\{[^}]*position:absolute[^}]*z-index:1/);
  assert.match(artwork,/\.lf-profile-folder-front\s*\{[^}]*z-index:2/);
  assert.match(source,/class:'lf-profile-folder-feature'.*?class:'lf-profile-folder-wordmark'/s);
  assert.match(artwork,/\.lf-profile-folder-wordmark\s*\{[^}]*-webkit-line-clamp:2/);
  assert.match(artwork,/var\(--ui-surface\)/);
  assert.doesNotMatch(artwork, /#[\da-f]{3,8}\b|--folder-tint/i);
  assert.match(source, /class:'lf-profile-folder-front'/);
  assert.match(source, /class:'lf-profile-list-intro'/);
  assert.match(source, /folder\.isPublic\?'globe':'lock'/);
  assert.match(source, /image\(item,true\)/);
  assert.match(source, /'aria-label':folder\.name\+' · '\+folderMeta\(folder,t\)/);
  assert.match(source, /'data-no-translate':'true',dir:'auto',text:folder\.name/);
});
