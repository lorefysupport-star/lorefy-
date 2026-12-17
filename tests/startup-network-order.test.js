const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Runs the real mount script from index.html against a scripted backend.
const index = fs.readFileSync('index.html', 'utf8');
const mountAt = index.indexOf('<!-- Mount: auth gate → app -->');
const open = index.indexOf('<script>', mountAt) + '<script>'.length;
const mountScript = index.slice(open, index.indexOf('</script>', open));

const READY = {
  'lorefy.identity.v1': JSON.stringify({ name: 'Reader', un: 'reader' }),
  'lorefy.user.preferences.v2': JSON.stringify({ version: 2, onboardingVersion: 2 })
};

function boot(saved) {
  const store = new Map(Object.entries(saved));
  const log = [];
  let releasePull, session = { userId: 'u1' };
  const localStorage = {
    get length() { return store.size; },
    key: (i) => [...store.keys()][i],
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
  const el = () => ({ dataset: {}, style: { setProperty() {} }, classList: { toggle() {} }, setAttribute() {} });
  const BE = {
    mode: 'live',
    init: async () => {},
    getSession: async () => session,
    getEntitlements: async () => { log.push('unexpected-billing-request'); },
    pull: (userId) => { log.push('pull'); return new Promise((resolve) => { releasePull = () => {
      store.set('lorefy.activeUser.v1', userId);
      Object.entries(READY).forEach(([k, v]) => store.set(k, v));
      store.set('lorefy.identity.v1', JSON.stringify({ name: 'Fresh', un: 'reader' }));
      resolve(true);
    }; }); },
    startSync: () => log.push('startSync')
  };
  const win = {
    localStorage, location: { search: '', hostname: 'app' }, URLSearchParams,
    LorefyBackend: BE, LOREFY_FEATURES: {},
    LorefyUI: { AppShell: 'AppShell' }, NenApp: 'NenApp', LorefyAuthGate: 'AuthGate',
    LorefyDesignSystem: { isDark: () => false, readMode: () => 'light', normalizeMode: (m) => m, tokens: () => ({}), palette: () => ({ bg: '#fff' }) },
    React: { createElement: (type, props, child) => ({ type, child }) },
    ReactDOM: { createRoot: () => ({ render: (el) => log.push('render:' + (el.child && el.child.type)) }) },
    document: {
      readyState: 'complete', documentElement: el(), body: el(),
      getElementById: () => el(), querySelector: () => null, querySelectorAll: () => [],
      addEventListener() {}, createElement: () => el(), head: { appendChild() {} }
    },
    MutationObserver: class { observe() {} },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init.detail; } },
    dispatchEvent: (e) => { if (e.type === 'lorefy:stored-state') log.push('event:' + e.detail.key); },
    addEventListener() {}, setTimeout() {}, console: { warn() {} }
  };
  win.window = win;
  vm.runInNewContext(mountScript, win);
  return { log, release: () => releasePull(), signOut: () => { session = null; } };
}

const settle = () => new Promise((resolve) => setImmediate(resolve));

test('a returning account renders from its saved copy before the pull finishes', async () => {
  const app = boot({ ...READY, 'lorefy.activeUser.v1': 'u1' });
  await settle();
  assert.deepEqual(app.log, ['render:NenApp', 'pull'], 'mounted first; sync waits for the pull');
  app.release();
  await settle();
  assert.ok(app.log.includes('startSync'), 'sync starts after the pull');
  assert.ok(app.log.includes('event:lorefy.identity.v1'), 'screens hear the pulled identity');
  assert.ok(!app.log.includes('unexpected-billing-request'));
  assert.ok(app.log.indexOf('startSync') < app.log.indexOf('event:lorefy.identity.v1'));
});

test('a new device still waits for its account before choosing a screen', async () => {
  const app = boot({});
  await settle();
  assert.deepEqual(app.log, ['pull']);
  app.release();
  await settle();
  assert.deepEqual(app.log, ['pull', 'startSync', 'render:NenApp']);
});

test('signing out during the background pull leaves sync off', async () => {
  const app = boot({ ...READY, 'lorefy.activeUser.v1': 'u1' });
  await settle();
  app.signOut();
  app.release();
  await settle();
  assert.deepEqual(app.log, ['render:NenApp', 'pull']);
});
