const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('ratings and buttons use drawn icons, never star, thumb or arrow characters', () => {
  for (const file of ['explore-studio', 'explore-enhancements', 'public-profile', 'author-page', 'growth-features', 'community']) {
    const code = read(`modules/lorefy-${file}.js`).replace('/^[★☆]+$/', '') /* recognises old text, never drawn */;
    assert.doesNotMatch(code, /[★☆👎👍↗]/u, file);
  }
});

test('row arrows follow the reading direction', () => {
  const app = read('uploads/files/lorefy-app.js');
  assert.match(app, /const ChevronNext=.*dir==="ltr"\?ChevronRight:ChevronLeft/);
  assert.doesNotMatch(app, /label:"الإشعارات الفورية",right:React\.createElement\(ChevronLeft/);
});

test('review options sit opposite the avatar in both directions', () => {
  const rule = read('styles/lorefy-product-tools.css').match(/\n\.lf-product-review-menu \{[^}]*\}/)[0];
  assert.match(rule, /inset-inline: auto 12px/);
  assert.doesNotMatch(rule, /\b(left|right):/);
});

test('empty and unavailable states are translated', () => {
  const { translate } = require('../modules/lorefy-i18n.js');
  for (const text of ['لا توجد مراجعات محفوظة', 'هذا الحساب غير متاح.', 'أعمالي المكتملة', 'حفظ اقتباس من الفصل 113', 'إرسال الرد'])
    assert.doesNotMatch(translate(text, 'en'), /[\u0600-\u06ff]/, text);
});
