const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const index = fs.readFileSync('index.html', 'utf8');
const start = index.indexOf('var premiumReady = preparePremiumState(BE, sess);');
const boot = index.slice(start, index.indexOf('else if (ready) mountApp();', start));

test('signed-in startup checks entitlements while the account pull runs', () => {
  assert.ok(start > 0, 'entitlement check must start before the pull');
  const pullAt = boot.indexOf('await BE.pull(sess.userId)');
  const premiumAt = boot.indexOf('await premiumReady;');
  assert.ok(pullAt > 0 && premiumAt > pullAt, 'premium state is awaited after the pull, before mount');
  assert.doesNotMatch(index, /await preparePremiumState\(/);
});

test('custom artwork links resolve after mount instead of blocking it', () => {
  assert.match(boot, /window\.LorefyArtwork\.hydrate\(sess\.userId\)\.catch\(/);
  assert.doesNotMatch(boot, /await window\.LorefyArtwork\.hydrate/);
});
