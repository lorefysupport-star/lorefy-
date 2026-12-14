const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../modules/lorefy-data-proxy.js'), 'utf8');

function catalog(fetch) {
  let now = Date.UTC(2026, 11, 14);
  const timers = new Set();
  const window = {
    fetch, AbortController,
    setTimeout(fn, ms) { const task = {at: now + ms, fn}; timers.add(task); return task; },
    clearTimeout(task) { timers.delete(task); }
  };
  class Clock extends Date { static now() { return now; } }
  vm.runInNewContext(source, {window, Date: Clock, URL, URLSearchParams});
  return {
    read(query, signal) {
      return window.LorefyDataProxy.fetchAniList('https://gateway.test/catalog-anilist', {
        method: 'POST', signal, body: JSON.stringify({query})
      });
    },
    tick(ms) {
      now += ms;
      for (const task of timers) {
        if (task.at <= now) { timers.delete(task); task.fn(); }
      }
    },
    now: () => now
  };
}

test('one 429 stops a home burst and blocks other AniList readers through the entire Retry-After window', async () => {
  let sent = 0;
  const api = catalog(async () => ++sent === 1
    ? new Response('{}', {status: 429, headers: {'Retry-After': '360'}})
    : new Response('{"data":{}}'));
  const burst = await Promise.all(Array.from({length: 12}, (_, i) => api.read('query LorefyHomeRail ' + i)));
  assert.ok(burst.every(r => r.status === 429));
  assert.equal(sent, 1);
  api.tick(359999);
  const limited = await api.read('author');
  assert.equal(limited.headers.get('Retry-After'), '1');
  assert.equal(sent, 1);
  api.tick(1);
  assert.equal((await api.read('author')).ok, true);
  assert.equal(sent, 2);
});

test('honors HTTP dates and embedded GraphQL rate limits without immediate automatic retries', async () => {
  let sent = 0;
  const api = catalog(async () => {
    sent++;
    return new Response('{"errors":[{"status":429}]}', { headers: {'Retry-After': new Date(api.now() + 66000).toUTCString()} });
  });
  assert.equal((await api.read('characters')).status, 429);
  api.tick(65000);
  assert.equal((await api.read('covers')).status, 429);
  assert.equal(sent, 1);
  api.tick(1000);
  await api.read('covers');
  assert.equal(sent, 2);
});

test('repeated public queries share the response and cancelling one subscriber leaves the others intact', async () => {
  let sent = 0, underlying;
  const api = catalog(async (_, options) => {
    sent++;
    underlying = options.signal;
    return new Response('{"data":{"title":"one"}}');
  });
  const controller = new AbortController();
  const first = api.read('cast', controller.signal);
  const other = [api.read('cast'), api.read('cast')];
  controller.abort();
  await assert.rejects(first, {name: 'AbortError'});
  assert.equal(underlying.aborted, false);
  for (const response of await Promise.all(other)) assert.equal((await response.json()).data.title, 'one');
  assert.equal(sent, 1);
});

test('prioritizes a tap over queued rails, drops a superseded search and runs at most two requests', async () => {
  const sent = [], done = [];
  const api = catalog((_, options) => new Promise(resolve => {
    sent.push(JSON.parse(options.body).query);
    done.push(() => resolve(new Response('{}')));
  }));
  const first = api.read('query LorefyHomeRail general');
  const second = api.read('query LorefyHomeRail picked');
  const controller = new AbortController();
  const stale = api.read('old keyword', controller.signal);
  const tap = api.read('work');
  controller.abort();
  await assert.rejects(stale, {name:'AbortError'});
  assert.equal(sent.length, 1);
  api.tick(249);
  assert.equal(sent.length, 1);
  api.tick(1);
  api.tick(1000);
  assert.deepEqual(sent, ['query LorefyHomeRail general', 'work']);
  done[0]();
  await first;
  assert.equal(sent[2], 'query LorefyHomeRail picked');
  done[1]();
  done[2]();
  await Promise.all([tap, second]);
});

test('personal list imports do not share receipts and network errors leave a retry available', async () => {
  let sent = 0;
  const api = catalog(async () => {
    if (++sent === 1) throw new Error('offline');
    return new Response('{}');
  });
  const first = api.read('query MediaListCollection');
  const second = api.read('query MediaListCollection');
  await assert.rejects(first, /offline/);
  api.tick(250);
  assert.ok((await second).ok);
  assert.equal(sent, 2);
});
