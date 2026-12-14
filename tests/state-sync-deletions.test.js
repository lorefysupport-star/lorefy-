const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../backend/lorefy-backend.js'), 'utf8');
const owner = 'test-reader';
const activeKey = 'lorefy.activeUser.v1';
const baseKey = 'lorefy.stateBase.v1';
const pendingKey = 'lorefy.pendingState.v1';
const library = 'lorefy.user.library.v2';
const lists = 'lorefy.user.profileLists.v1';

function harness({local, remote, base = local, pending = {}, version = 2}) {
  const values = new Map(Object.entries({
    ...local, [activeKey]: owner, [pendingKey]: JSON.stringify(pending),
    ...(base === null ? {} : {[baseKey]: JSON.stringify({userId: owner, data: base, version: 1})})
  }));
  const storage = {
    get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
  let cloud = {...remote}, cloudVersion = version, offline = false, beforeRead;
  const calls = [], events = [];
  const scope = {localStorage: storage, console: {warn() {}},
    CustomEvent: function(type, init) { this.type = type; this.detail = init.detail; },
    dispatchEvent: event => events.push(event)};
  scope.window = scope;
  vm.runInNewContext(source, scope);
  const api = scope.LorefyBackend;
  Object.assign(api, {
    mode: 'live', user: {id: owner}, _hydrateProfile: async () => {},
    getSession: async () => ({userId: owner}),
    client: {
      from(table) {
        assert.equal(table, 'user_state');
        return {select: () => ({eq: (_, id) => {
          assert.equal(id, owner);
          return {maybeSingle: async () => {
            if (beforeRead) await beforeRead();
            return offline ? {error: {message: 'offline'}} : {data: {data: {...cloud}, version: cloudVersion}};
          }};
        }})};
      },
      async rpc(name, args) {
        assert.equal(name, 'sync_user_state');
        calls.push(JSON.parse(JSON.stringify(args)));
        if (offline) return {error: {message: 'offline'}};
        if (args.expected_version !== cloudVersion) return {error: {message: 'state_conflict'}};
        cloud = {...cloud, ...args.state_patch};
        args.removed_keys.forEach(key => delete cloud[key]);
        return {data: [{state_data: {...cloud}, state_version: ++cloudVersion}]};
      }
    }
  });
  return {api, storage, values, calls, events, cloud: () => ({...cloud}),
    journal: () => JSON.parse(storage.getItem(pendingKey) || '{}'),
    serverEdit(key, value) {
      if (value === null) delete cloud[key]; else cloud[key] = value;
      cloudVersion++;
    },
    offline: value => { offline = value; }, beforeRead: fn => { beforeRead = fn; }};
}

test('a rejected read-only write survives a same-owner upgrade and retries against the new region', async () => {
  const base = {[library]: 'original', [lists]: 'old'};
  const h = harness({local: {...base, [library]: 'edited'}, base, pending: {[library]: 'edited'},
    remote: {...base, [lists]: 'new'}, version: 17});
  const rpc = h.api.client.rpc;
  h.api._stateBase = base;
  h.api._stateVersion = 1;
  h.api.client.rpc = async () => ({error: {code: '25006', message: 'read-only transaction'}});
  await assert.rejects(h.api.push(), {code: '25006'});
  assert.equal(h.api._syncStatus, 'pending');
  assert.deepEqual(h.journal(), {[library]: 'edited'});

  h.api.client.rpc = rpc;
  assert.equal(await h.api.pull(owner), true);
  assert.equal(h.storage.getItem(library), 'edited');
  assert.equal(h.storage.getItem(lists), 'new');
  assert.equal(await h.api.push(), true);
  assert.equal(h.calls[0].expected_version, 17);
  assert.deepEqual(h.calls[0].state_patch, {[library]: 'edited'});
  assert.deepEqual(h.cloud(), {[library]: 'edited', [lists]: 'new'});
  assert.deepEqual(h.journal(), {});
  assert.equal(h.api._syncStatus, 'synced');
});

test('remote list deletion is adopted alongside an unrelated offline library edit', async () => {
  const h = harness({local: {[library]: 'offline-edit', [lists]: 'old-lists'},
    base: {[library]: 'old-library', [lists]: 'old-lists'},
    remote: {[library]: 'old-library'}, pending: {[library]: 'offline-edit'}});
  assert.equal(await h.api.pull(owner), true);
  assert.equal(h.storage.getItem(lists), null);
  assert.equal(h.storage.getItem(library), 'offline-edit');
  assert.deepEqual(h.journal(), {[library]: 'offline-edit'});
  assert.equal(await h.api.push(), true);
  assert.equal(h.cloud()[lists], undefined);
  assert.equal(h.cloud()[library], 'offline-edit');
  assert.equal(h.calls.some(call => Object.hasOwn(call.state_patch, lists)), false);
});

test('a remotely cleared snapshot does not resurrect unchanged fields on the next push', async () => {
  const h = harness({local: {[library]: 'old-library', [lists]: 'offline-lists'},
    base: {[library]: 'old-library', [lists]: 'old-lists'}, remote: {},
    pending: {[lists]: 'offline-lists'}});
  assert.equal(await h.api.pull(owner), true);
  assert.equal(h.storage.getItem(library), null);
  assert.equal(h.storage.getItem(lists), 'offline-lists');
  await h.api.push();
  assert.deepEqual(h.cloud(), {[lists]: 'offline-lists'});
});

test('remote nulls remove unchanged fields without overwriting a pending local edit', async () => {
  const h = harness({local: {[library]: 'offline-edit', [lists]: 'old-lists'},
    base: {[library]: 'old-library', [lists]: 'old-lists'},
    remote: {[library]: 'cloud-library', [lists]: null}, pending: {[library]: 'offline-edit'}});
  await h.api.pull(owner);
  assert.equal(h.storage.getItem(lists), null);
  assert.equal(h.storage.getItem(library), 'offline-edit');
});

test('remote absence cannot delete local-only fields before an acknowledged base exists', async () => {
  const h = harness({local: {[library]: 'local-library', [lists]: 'local-lists'},
    base: null, remote: {[library]: 'cloud-library'}, pending: {[library]: 'local-library'}});
  await h.api.pull(owner);
  assert.equal(h.storage.getItem(lists), 'local-lists');
  assert.equal(h.storage.getItem(library), 'local-library');
});

test('local edits made while pulling still win over a remote deletion', async () => {
  const h = harness({local: {[library]: 'old-library', [lists]: 'old-lists'},
    remote: {[library]: 'cloud-library'}});
  h.beforeRead(() => { h.storage.setItem(lists, 'new-local-lists'); });
  await h.api.pull(owner);
  assert.equal(h.storage.getItem(lists), 'new-local-lists');
  assert.equal(h.journal()[lists], 'new-local-lists');
});

test('failed pull leaves offline data and deletion journal intact', async () => {
  const h = harness({local: {[library]: 'offline-library'},
    base: {[library]: 'old-library', [lists]: 'old-lists'},
    remote: {[library]: 'cloud-library', [lists]: 'cloud-lists'}, pending: {[lists]: null}});
  h.offline(true);
  assert.equal(await h.api.pull(owner), false);
  assert.equal(h.storage.getItem(library), 'offline-library');
  assert.equal(h.storage.getItem(lists), null);
  assert.deepEqual(h.journal(), {[lists]: null});
});

test('an account switch during pull leaves the next account and its journal untouched', async () => {
  const h = harness({local: {[library]: 'old-library'}, remote: {}});
  h.beforeRead(() => {
    h.storage.setItem(activeKey, 'other-reader');
    h.storage.setItem(library, 'other-library');
    h.storage.setItem(pendingKey, JSON.stringify({[library]: 'other-library'}));
  });
  assert.equal(await h.api.pull(owner), false);
  assert.equal(h.storage.getItem(activeKey), 'other-reader');
  assert.equal(h.storage.getItem(library), 'other-library');
  assert.deepEqual(h.journal(), {[library]: 'other-library'});
});

const portraits = 'lorefy.characterBoardImages.v2';

test('deleting an acknowledged dynamic field is sent to the server, not silently acknowledged', async () => {
  const h = harness({local: {[portraits]: 'old-portraits'}, remote: {[portraits]: 'old-portraits'}});
  await h.api.pull(owner);
  h.storage.removeItem(portraits);
  h.storage.setItem(pendingKey, JSON.stringify({[portraits]: null}));
  assert.equal(await h.api.push(), true);
  assert.equal(h.cloud()[portraits], undefined);
  assert.deepEqual(h.journal(), {});
  assert.deepEqual(h.calls.flatMap(call => call.removed_keys), [portraits]);
});

test('an unobserved dynamic deletion is recovered from the acknowledged base on push', async () => {
  const h = harness({local: {[portraits]: 'old-portraits'}, remote: {[portraits]: 'old-portraits'}});
  await h.api.pull(owner);
  h.storage.removeItem(portraits);
  assert.equal(await h.api.push(), true);
  assert.equal(h.cloud()[portraits], undefined);
});

test('a dynamic cloud addition is adopted during push and survives the next unrelated edit', async () => {
  const h = harness({local: {[library]: 'old-library'}, remote: {[library]: 'old-library'}});
  await h.api.pull(owner);
  h.serverEdit(portraits, 'remote-portraits');
  h.storage.setItem(library, 'new-library');
  h.storage.setItem(pendingKey, JSON.stringify({[library]: 'new-library'}));
  assert.equal(await h.api.push(), true);
  assert.equal(h.storage.getItem(portraits), 'remote-portraits');
  assert.equal(h.events.some(event => event.type === 'lorefy:stored-state' && event.detail.key === portraits), true);
  h.storage.setItem(library, 'newer-library');
  assert.equal(await h.api.push(), true);
  assert.equal(h.cloud()[portraits], 'remote-portraits');
  assert.equal(h.cloud()[library], 'newer-library');
});

test('offline dynamic deletion stays pending until a successful retry', async () => {
  const h = harness({local: {[portraits]: 'old-portraits'}, remote: {[portraits]: 'old-portraits'}});
  await h.api.pull(owner);
  h.storage.removeItem(portraits);
  h.storage.setItem(pendingKey, JSON.stringify({[portraits]: null}));
  h.offline(true);
  await assert.rejects(h.api.push());
  assert.deepEqual(h.journal(), {[portraits]: null});
  assert.equal(h.cloud()[portraits], 'old-portraits');
  h.offline(false);
  assert.equal(await h.api.push(), true);
  assert.equal(h.cloud()[portraits], undefined);
  assert.deepEqual(h.journal(), {});
});

test('foreign keys in server snapshots are neither copied locally nor sent as removals', async () => {
  const h = harness({local: {[library]: 'old-library'}, remote: {[library]: 'old-library', 'other.private.key': 'opaque'}});
  await h.api.pull(owner);
  h.storage.setItem(library, 'new-library');
  await h.api.push();
  assert.equal(h.storage.getItem('other.private.key'), null);
  assert.equal(h.cloud()['other.private.key'], 'opaque');
  assert.equal(h.calls.some(call => call.removed_keys.includes('other.private.key')), false);
});

test('dynamic removals are deduplicated and retain the twenty-key batch limit', async () => {
  const dynamic = Object.fromEntries(Array.from({length: 25}, (_, index) => ['lorefy.user.qa.' + index, 'saved']));
  const h = harness({local: dynamic, remote: dynamic});
  await h.api.pull(owner);
  Object.keys(dynamic).forEach(key => h.storage.removeItem(key));
  h.storage.setItem(pendingKey, JSON.stringify(Object.fromEntries(Object.keys(dynamic).map(key => [key, null]))));
  await h.api.push();
  assert.deepEqual(h.cloud(), {});
  assert.deepEqual(h.journal(), {});
  assert.deepEqual(h.calls.map(call => call.removed_keys.length), [20, 5]);
  assert.equal(new Set(h.calls.flatMap(call => call.removed_keys)).size, 25);
});

test('a save asks only for the new version; a conflict retry still adopts the other device edit', async () => {
  const h = harness({local: {[library]: 'old-library', [lists]: 'old-lists'}, remote: {[library]: 'old-library', [lists]: 'old-lists'}});
  assert.equal(await h.api.pull(owner), true);
  const rpc = h.api.client.rpc, asked = [];
  h.api.client.rpc = (name, args) => {
    const run = () => rpc.call(h.api.client, name, args);
    return {
      select: columns => { asked.push(columns); return run().then(r => r.error ? r : {data: r.data.map(row => ({state_version: row.state_version}))}); },
      then: (ok, fail) => { asked.push('full'); return run().then(ok, fail); }
    };
  };
  h.storage.setItem(library, 'edit-1');
  assert.equal(await h.api.push(), true);
  assert.deepEqual(asked, ['state_version'], 'a matching save downloads no state');
  assert.equal(h.cloud()[library], 'edit-1');
  h.serverEdit(lists, 'other-device-lists');
  h.storage.setItem(library, 'edit-2');
  assert.equal(await h.api.push(), true);
  assert.deepEqual(asked, ['state_version', 'state_version', 'full'], 'conflict retry asks for the full state');
  assert.equal(h.storage.getItem(lists), 'other-device-lists', 'the other device edit is adopted');
  h.storage.setItem(library, 'edit-3');
  assert.equal(await h.api.push(), true);
  assert.deepEqual(h.cloud(), {[library]: 'edit-3', [lists]: 'other-device-lists'});
  assert.equal(asked.length, 4, 'the next save matches the version again');
});
