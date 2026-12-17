const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function load(platform, guest = false) {
  const location = {hostname:'localhost', search:'', href:'https://localhost/'};
  const document = {getElementById:()=>null, createElement:()=>({}), head:{appendChild(){}}};
  const window = {
    document, location, Capacitor:{getPlatform:()=>platform},
    LOREFY_SUPABASE:{url:'https://example.org',anonKey:'fixture'},
    LOREFY_RELEASE:{nativeAppleSignInEnabled:true, betaGuestMode:guest},
    addEventListener(){}, removeEventListener(){},
  };
  const ctx = {window, document, location, console, URLSearchParams, URL, setTimeout, clearTimeout};
  for(const file of ['config/lorefy-config.js','backend/lorefy-backend.js'])vm.runInNewContext(read(file),ctx);
  return window;
}

test('existing-account login is confined to configured iOS outside guest mode', () => {
  for(const [platform,guest] of [['android',false],['android',true],['ios',false],['web',false]]) {
    const {emailAuth,oauthProviders} = load(platform,guest).LOREFY_FEATURES;
    assert.equal(emailAuth.enabled,false);
    assert.equal(emailAuth.existingSignIn, platform==='ios' && !guest);
    assert.equal(oauthProviders.google.enabled,!guest);
    assert.equal(oauthProviders.apple.enabled,platform!=='android' && !guest);
  }
});

test('only a live authenticated session can open an existing account and start synchronization', async () => {
  const be = load('ios').LorefyBackend;
  const args = ['reader@example.org',''];
  be.mode='demo';
  await assert.rejects(be.signInWithEmail(...args),/disabled by policy/i);
  be.mode='live';
  await assert.rejects(be.signUpWithEmail(...args),/disabled by policy/i);
  await assert.rejects(be.requestPasswordReset(args[0]),/disabled by policy/i);
  let synced = [];
  be._afterLogin = async id => synced.push(id);
  let data = {user:{id:'reader'},session:null};
  be.client={auth:{signInWithPassword:async req=>{
    assert.equal(req.email,args[0]);
    return {data};
  }}};
  await assert.rejects(be.signInWithEmail(...args));
  assert.deepEqual(synced,[]);
  data.session = {user:data.user};
  const result = await be.signInWithEmail(...args);
  assert.equal(result.userId,'reader');
  assert.deepEqual(synced,['reader']);
});

test('a native localhost origin does not grant demo or Premium preview access', () => {
  for(const platform of ['ios','android']) {
    const flags = load(platform).LOREFY_FEATURES;
    assert.equal(flags.demoAuthEnabled,false);
    assert.ok(!("premiumPreviewUnlocked" in flags));
  }
});
