const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');

// Returning to the app used to reload both community feeds every time (100 reviews + profiles,
// comments and reactions; 60 posts + the same). Within a minute of a load, realtime keeps them current.
test('the review feed reloads on return only when its last load is a minute old', () => {
  const app = fs.readFileSync('uploads/files/lorefy-app.js', 'utf8');
  assert.match(app, /snapshots\.set\("feed",\{options:\{\},rows\}\);feedAt=Date\.now\(\);/);
  assert.match(app, /catch\(error\)\{feedAt=0;/, 'a failed load lets the next return retry');
  assert.match(app, /const l=\(\)=>\{document\.hidden\|\|Date\.now\(\)-feedAt<60000\|\|refresh\(\)\};document\.addEventListener\("visibilitychange",l\)/);
});

test('the post feed reloads on return only when its last load is a minute old', () => {
  const community = fs.readFileSync('modules/lorefy-community.js', 'utf8');
  assert.match(community, /visibilitychange',function \(\) \{ if \(!doc\.hidden && \(state\.error \|\| !state\.loadedAt \|\| Date\.now\(\) - state\.loadedAt >= 60000\)\) scheduleRefresh\(\); \}\)/);
  assert.doesNotMatch(community, /visibilitychange',function \(\) \{ if \(!doc\.hidden\) scheduleRefresh\(\); \}\)/);
});
