const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('no subscription surface or checkout is shipped', () => {
  for (const file of ['index.html','config/lorefy-config.js','backend/lorefy-backend.js','modules/lorefy-i18n.js','modules/lorefy-review-editor.js','modules/lorefy-v2.js','uploads/files/lorefy-app.js']) {
    assert.doesNotMatch(fs.readFileSync(path.join(root, file),'utf8'), /premium|lorefy-subscriptions|onPaywall|getEntitlements|startCheckout|LOREFY_BILLING/i, file);
  }
  for (const dir of ['', 'ios-web', 'ios/App/App/public']) {
    assert.equal(fs.existsSync(path.join(root,dir,'modules/lorefy-subscriptions.js')), false);
  }
});
test('review images and long reviews are available to every reader', () => {
  const code=fs.readFileSync(path.join(root,'modules/lorefy-review-editor.js'),'utf8');
  assert.match(code,/var limit = 4000/);
  assert.match(code,/p.images.length < 10 .*onChange:p.onUpload/);
});

test('advanced statistics screen is available to all readers', () => {
  const moduleSource = fs.readFileSync(path.join(root, 'modules/lorefy-v2.js'), 'utf8');
  assert.match(moduleSource, /StatsScreen/);
  assert.ok(moduleSource.includes('\\u0627\\u0644\\u0625\\u062D\\u0635\\u0627\\u0626\\u064A\\u0627\\u062A'));
  assert.ok(moduleSource.includes('\\u0646\\u0634\\u0627\\u0637 \\u0627\\u0644\\u0642\\u0631\\u0627\\u0621\\u0629'));
});
