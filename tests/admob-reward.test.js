const test = require('node:test');
const assert = require('node:assert/strict');
const {generateKeyPairSync, sign} = require('node:crypto');

const user = '11111111-1111-4111-8111-111111111111';
const {privateKey, publicKey} = generateKeyPairSync('ec', {namedCurve: 'prime256v1'});
const pem = publicKey.export({type: 'spki', format: 'pem'});
// A callback shaped like AdMob's: the signature covers everything before "&signature=".
function callback(fields = {}, key = privateKey) {
  const body = new URLSearchParams({ad_network: '5450213213286189855', ad_unit: '1712485313', reward_amount: '1', reward_item: 'Reward',
    timestamp: String(Date.now()), transaction_id: 'abc123', user_id: user, ...fields}).toString();
  return body + '&signature=' + sign('sha256', Buffer.from(body), key).toString('base64url') + '&key_id=3335741209';
}

test('a genuine AdMob callback for our ad unit is accepted and returns the reader and transaction', async () => {
  const {adUnits, parseCallback, signedByGoogle} = await import('../supabase/functions/admob-reward/policy.mjs');
  const units = adUnits('ca-app-pub-3940256099942544/1712485313, junk');
  assert.deepEqual(units, ['1712485313']);
  const parsed = parseCallback(callback(), units);
  assert.equal(parsed.userId, user);
  assert.equal(parsed.transactionId, 'abc123');
  assert.equal(parsed.keyId, '3335741209');
  assert.equal(signedByGoogle(parsed, pem), true);
});

test('forged, foreign, stale or malformed callbacks are refused', async () => {
  const {parseCallback, signedByGoogle} = await import('../supabase/functions/admob-reward/policy.mjs');
  const units = ['1712485313'];
  // Changing the reader after signing breaks the signature.
  const tampered = callback().replace(user, '22222222-2222-4222-8222-222222222222');
  assert.equal(signedByGoogle(parseCallback(tampered, units), pem), false);
  // Signed by someone else's key.
  const other = generateKeyPairSync('ec', {namedCurve: 'prime256v1'}).privateKey;
  assert.equal(signedByGoogle(parseCallback(callback({}, other), units), pem), false);
  assert.equal(signedByGoogle(parseCallback(callback(), units), ''), false);
  // Another app's ad unit, an old callback, a bad reader id, or no signature at all.
  assert.throws(() => parseCallback(callback({ad_unit: '999'}), units), /INVALID_CALLBACK/);
  assert.throws(() => parseCallback(callback({timestamp: String(Date.now() - 2 * 864e5)}), units), /INVALID_CALLBACK/);
  assert.throws(() => parseCallback(callback({user_id: 'me'}), units), /INVALID_CALLBACK/);
  assert.throws(() => parseCallback(callback({transaction_id: "x' or 1=1"}), units), /INVALID_CALLBACK/);
  assert.throws(() => parseCallback('user_id=' + user, units), /INVALID_CALLBACK/);
  assert.throws(() => parseCallback(undefined, units), /INVALID_CALLBACK/);
});

test('ad privacy choices appear only where Google requires them and re-check consent after a change', async () => {
  const vm = require('node:vm'), fs = require('node:fs');
  let status = 'NOT_REQUIRED', consentChecks = 0, shown = 0;
  const AdMob = {
    requestConsentInfo: async () => { consentChecks++; return {status: 'OBTAINED', canRequestAds: true, privacyOptionsRequirementStatus: status}; },
    showPrivacyOptionsForm: async () => { shown++; }, initialize: async () => {},
    prepareRewardVideoAd: async () => {}, showRewardVideoAd: async () => ({}),
  };
  const window = {Capacitor: {isNativePlatform: () => true, Plugins: {AdMob}}, LorefyBackend: {mode: 'live', user: {id: 'u1'}}};
  vm.runInNewContext(fs.readFileSync('modules/lorefy-ads.js', 'utf8'), {window});
  const ads = window.LorefyAds;
  assert.equal(await ads.privacyChoicesRequired(), false);
  status = 'REQUIRED';
  assert.equal(await ads.privacyChoicesRequired(), true);
  await ads.watch(); const before = consentChecks;
  await ads.showPrivacyChoices();
  assert.equal(shown, 1);
  await ads.watch();
  assert.equal(consentChecks, before + 1, 'consent is asked again after the reader changed it');
  AdMob.requestConsentInfo = async () => { throw new Error('offline'); };
  assert.equal(await ads.privacyChoicesRequired(), false);
  window.Capacitor.isNativePlatform = () => false;
  assert.equal(await ads.privacyChoicesRequired(), false);
});

test('ads live only in the store Ink tab, behind a Watch tap, and never in the reading journey', () => {
  const fs = require('node:fs');
  const shop = fs.readFileSync('modules/lorefy-profile-shop.js', 'utf8');
  assert.match(shop, /function InkPage[\s\S]*onClick:watch/);
  assert.match(shop, /inkOn\|\|previewInk\?\[\['ink','الحبر','Ink'\]\]/, 'the Ink tab is its own store section');
  assert.match(shop, /adsReady\(\) && !readOnly && limit>0/, 'demo previews cannot show ads');
  assert.equal((shop.match(/\.watch\(\)/g) || []).length, 1, 'the only ad call is the Watch button handler');
  assert.doesNotMatch(fs.readFileSync('modules/lorefy-reader-layout.js', 'utf8'), /LorefyAds/);
});
