/* Lorefy updates: follow authors, and get a bell alert when a followed author has a new work in
   the catalog or a work you are reading (or follow from its page) has a new chapter on MangaDex.
   State lives under lorefy.user.*, so account sync carries it. Checks run on the device, a few
   items per run, and each item is checked at most every few hours. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) { root.LorefyUpdates = api; api.start(); }
})(typeof window !== 'undefined' ? window : globalThis, function (global) {
  'use strict';
  var K_AUTHORS = 'lorefy.user.followedAuthors.v1'; // { [authorKey]: { name, known: [workId] | null, at } }
  var K_FOLLOWS = 'lorefy.user.chapterFollows.v1';  // [workId], the bell on a work page
  var K_CHAPTERS = 'lorefy.user.chapterWatch.v1';   // { [workId]: { md: uuid | '-', last, at } }
  var K_ALERTS = 'lorefy.user.updateAlerts.v1';     // [{ id, event, workId, name, title, chapter, ts, read }]
  var HOUR = 36e5, AUTHOR_EVERY = 12 * HOUR, CHAPTER_EVERY = 6 * HOUR, NO_MATCH_RETRY = 7 * 24 * HOUR;
  var PER_RUN = 3, MAX_ALERTS = 60;
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  /* ── pure helpers (tested in node) ── */
  function core() { return global.LorefyProductCore || (typeof require === 'function' ? require('./lorefy-product-core.js') : null); }
  // The first look only records a baseline, so following an author never floods the bell.
  function diffWorks(known, ids) {
    if (!Array.isArray(known)) return { known: ids.slice(), fresh: [] };
    var seen = new Set(known);
    return { known: known.concat(ids.filter(function (id) { return !seen.has(id); })), fresh: ids.filter(function (id) { return !seen.has(id); }) };
  }
  // A catalog can fill in an author's old books later; only recent ones count as new.
  function recentWork(work, now) {
    var year = Number(work && (work.yr || work.year)) || 0;
    return !year || year >= new Date(now).getFullYear() - 1;
  }
  function latestChapter(feed) {
    var rows = feed && Array.isArray(feed.data) ? feed.data : [];
    return rows.reduce(function (best, row) {
      var n = Number(row && row.attributes && row.attributes.chapter);
      return Number.isFinite(n) && n > best && n < 100000 ? n : best;
    }, 0);
  }
  function mangaDexRef(work) {
    var id = String(work && work.id || '');
    var md = id.match(/^md-(.+)$/);
    if (md && UUID.test(md[1])) return { md: md[1] };
    var mal = id.match(/^mal-(?:manga|manhwa|manhua)-(\d+)-/), al = id.match(/^anilist-(\d+)$/);
    return mal ? { mal: mal[1] } : al ? { al: al[1] } : null;
  }
  // Only a MangaDex entry that links back to the same MAL or AniList id is trusted.
  function pickMangaDex(items, ref) {
    var hit = (items || []).filter(function (item) {
      var links = item && item.attributes && item.attributes.links || {};
      return item && UUID.test(item.id) && (ref.mal ? String(links.mal) === ref.mal : String(links.al) === ref.al);
    })[0];
    return hit ? hit.id : '';
  }
  function readingIds(library, follows) {
    var ids = Object.keys(library || {}).filter(function (id) {
      var v = library[id], s = typeof v === 'string' ? v : v && (v.st || v.status) || '';
      return String(s).indexOf('أقرأ') === 0 || /^reading$/i.test(s);
    });
    (Array.isArray(follows) ? follows : []).forEach(function (id) { if (ids.indexOf(String(id)) < 0) ids.push(String(id)); });
    return ids;
  }
  function addAlerts(list, fresh) {
    var ids = new Set(list.map(function (a) { return a.id; }));
    return fresh.filter(function (a) { return !ids.has(a.id); }).concat(list).slice(0, MAX_ALERTS);
  }
  // Catalogs store "Last, First"; the bell shows "First Last" like the author page.
  function displayName(name) { var p = String(name || '').split(','); return p.length === 2 && p[0].trim() && p[1].trim() ? p[1].trim() + ' ' + p[0].trim() : String(name || ''); }
  function rows(alerts, lang) {
    var en = lang === 'en';
    return (alerts || []).map(function (a) {
      var chapter = a.event === 'new_chapter';
      return {
        id: 'upd:' + a.id, kind: 'update', data: { event: a.event },
        title: chapter ? a.title : displayName(a.name),
        body: chapter ? (en ? 'Chapter ' + a.chapter + ' is out' : 'صدر الفصل ' + a.chapter) : (en ? 'New work: ' : 'عمل جديد: ') + a.title,
        created_at: new Date(a.ts).toISOString(), read_at: a.read ? new Date(a.read).toISOString() : null,
        target_path: '/work/' + encodeURIComponent(a.workId)
      };
    });
  }

  /* ── storage ── */
  function read(key, fallback) { try { var v = global.localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } }
  function object(key) { var v = read(key, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  function alerts() { var v = read(K_ALERTS, []); return Array.isArray(v) ? v : []; }
  function write(key, value) {
    var text = JSON.stringify(value);
    try { if (global.LorefyStorageBudget) global.LorefyStorageBudget.write(global.localStorage, key, text); else global.localStorage.setItem(key, text); } catch (e) { return false; }
    if (global.dispatchEvent) global.dispatchEvent(new global.CustomEvent('lorefy:updates-changed', { detail: { key: key } }));
    return true;
  }

  /* ── public state ── */
  function authorKey(name) { return core().authorKey(name); }
  function followsAuthor(name) { return !!object(K_AUTHORS)[authorKey(name)]; }
  // known stays null until the next check loads the author's works and records them as the baseline.
  function toggleAuthor(name) {
    var all = object(K_AUTHORS), key = authorKey(name);
    if (all[key]) delete all[key]; else all[key] = { name: String(name), known: null, at: Date.now() };
    write(K_AUTHORS, all);
    return !!all[key];
  }
  function inboxRows() { return rows(alerts(), global.document && global.document.documentElement.lang); }
  // ids are inbox ids; no ids marks every update read (the inbox "mark all").
  function markRead(ids) {
    var wanted = ids ? new Set(ids.filter(function (id) { return /^upd:/.test(id); }).map(function (id) { return id.slice(4); })) : null;
    if (wanted && !wanted.size) return;
    var now = Date.now(), changed = false;
    var list = alerts().map(function (a) { if (!a.read && (!wanted || wanted.has(a.id))) { changed = true; return Object.assign({}, a, { read: now }); } return a; });
    if (changed) write(K_ALERTS, list);
  }
  function unreadChapter(workId) { return alerts().some(function (a) { return a.event === 'new_chapter' && a.workId === workId && !a.read; }); }
  function markWorkRead(workId) {
    var ids = alerts().filter(function (a) { return a.workId === workId && !a.read; }).map(function (a) { return 'upd:' + a.id; });
    if (ids.length) markRead(ids);
  }

  /* ── checks ── */
  function workById(id) {
    var works = Array.isArray(global.LorefyMangaData) ? global.LorefyMangaData : [];
    for (var i = 0; i < works.length; i++) if (String(works[i].id) === String(id)) return works[i];
    return null;
  }
  function getJson(url) {
    var proxy = global.LorefyDataProxy;
    return global.fetch(proxy && proxy.catalogUrl ? proxy.catalogUrl('mangadex', url) : url, { signal: global.AbortSignal && global.AbortSignal.timeout ? global.AbortSignal.timeout(12000) : undefined })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function checkAuthors(now) {
    var all = object(K_AUTHORS), loader = global.LorefyCatalogLoader, c = core();
    var due = Object.keys(all).filter(function (key) { return now - (all[key].at || 0) >= AUTHOR_EVERY || !Array.isArray(all[key].known); }).slice(0, PER_RUN);
    return due.reduce(function (chain, key) {
      return chain.then(function () {
        var row = all[key];
        return (loader && loader.loadAuthor ? loader.loadAuthor(row.name, function () { return true; }) : Promise.resolve()).catch(function () {}).then(function () {
          var works = c.authorWorks(global.LorefyMangaData || [], row.name, global.LorefyCatalogIdentity, global.LorefyCatalogAliases);
          var result = diffWorks(row.known, works.map(function (w) { return String(w.id); }));
          var fresh = result.fresh.map(workById).filter(function (w) { return w && recentWork(w, now); }).slice(0, 3);
          var latest = object(K_AUTHORS);
          if (!latest[key]) return; // unfollowed while loading
          latest[key] = Object.assign({}, latest[key], { known: result.known, at: now });
          write(K_AUTHORS, latest);
          if (fresh.length) write(K_ALERTS, addAlerts(alerts(), fresh.map(function (w) {
            return { id: 'a:' + key + ':' + w.id, event: 'author_new_work', workId: String(w.id), name: row.name, title: w.title || w.ar || String(w.id), ts: now, read: 0 };
          })));
        });
      });
    }, Promise.resolve());
  }
  function resolveMangaDex(work, state, now) {
    var ref = mangaDexRef(work);
    if (!ref) return Promise.resolve('-');
    if (ref.md) return Promise.resolve(ref.md);
    if (state.md && (state.md !== '-' || now - (state.at || 0) < NO_MATCH_RETRY)) return Promise.resolve(state.md);
    var title = work.title || work.en || '';
    if (!title) return Promise.resolve('-');
    return getJson('https://api.mangadex.org/manga?limit=10&title=' + encodeURIComponent(title))
      .then(function (body) { return pickMangaDex(body && body.data, ref) || '-'; });
  }
  function checkChapters(now) {
    var watch = object(K_CHAPTERS);
    var due = readingIds(object('lorefy.user.library.v2'), read(K_FOLLOWS, [])).filter(function (id) {
      var s = watch[id];
      return mangaDexRef(workById(id) || { id: id }) && (!s || now - (s.at || 0) >= CHAPTER_EVERY);
    }).slice(0, PER_RUN);
    return due.reduce(function (chain, id) {
      return chain.then(function () {
        var work = workById(id) || { id: id }, state = watch[id] || {};
        return resolveMangaDex(work, state, now).then(function (md) {
          if (md === '-') return { md: '-', last: state.last || 0 };
          // The gateway maps feed=<id> to /manga/<id>/feed; the path never comes from the client.
          return getJson('https://api.mangadex.org/manga?feed=' + md + '&limit=5&translatedLanguage[]=en&translatedLanguage[]=ar&order[chapter]=desc&includeFutureUpdates=0')
            .then(function (feed) { return { md: md, last: latestChapter(feed) }; });
        }).then(function (next) {
          var latest = object(K_CHAPTERS);
          latest[id] = { md: next.md, last: Math.max(next.last, state.last || 0), at: now };
          write(K_CHAPTERS, latest);
          if (state.last && next.last > state.last) write(K_ALERTS, addAlerts(alerts(), [{
            id: 'c:' + id + ':' + next.last, event: 'new_chapter', workId: id, title: work.title || work.ar || id, chapter: next.last, ts: now, read: 0
          }]));
        }, function () {
          // A failed check still waits its turn, so one bad work cannot starve the others.
          var latest = object(K_CHAPTERS);
          latest[id] = Object.assign({}, state, { at: now });
          write(K_CHAPTERS, latest);
        });
      });
    }, Promise.resolve());
  }
  var running = null;
  function run() {
    if (running || !global.fetch || global.navigator && global.navigator.onLine === false) return running || Promise.resolve();
    var now = Date.now();
    running = checkChapters(now).then(function () { return checkAuthors(now); }).catch(function () {}).then(function () { running = null; });
    return running;
  }

  /* ── badges: a quiet "New chapter" mark on library cards until the work is opened ── */
  var doc = global.document, painting = false;
  function paint() {
    painting = false;
    var screen = doc.getElementById('screen') || doc.body;
    // Opening the work clears its alerts; the open work's id is the URL's novel parameter.
    var openId = screen.querySelector('.lf-detail-page') && new URLSearchParams(global.location.search).get('novel');
    if (openId) markWorkRead(openId);
    var en = doc.documentElement.lang === 'en', unread = new Set(alerts().filter(function (a) { return a.event === 'new_chapter' && !a.read; }).map(function (a) { return a.workId; }));
    Array.prototype.forEach.call(screen.querySelectorAll('.lf-library-card[data-work-id]'), function (card) {
      var on = unread.has(card.getAttribute('data-work-id')), badge = card.querySelector('.lf-new-chapter-badge');
      if (!on) { if (badge) badge.remove(); return; }
      if (!badge) { badge = doc.createElement('span'); badge.className = 'lf-new-chapter-badge'; card.appendChild(badge); }
      var text = en ? 'New chapter' : 'فصل جديد';
      if (badge.textContent !== text) badge.textContent = text;
    });
  }
  function schedulePaint() { if (painting) return; painting = true; global.requestAnimationFrame(paint); }
  function start() {
    if (!doc) return;
    function boot() {
      new global.MutationObserver(schedulePaint).observe(doc.getElementById('screen') || doc.body, { childList: true, subtree: true });
      global.addEventListener('lorefy:updates-changed', schedulePaint);
      doc.addEventListener('visibilitychange', function () { if (doc.visibilityState === 'visible') run(); });
      global.setTimeout(run, 8000); // after launch work settles
      global.setInterval(function () { if (doc.visibilityState === 'visible') run(); }, 30 * 60 * 1000);
      schedulePaint();
    }
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
  }

  return { start: start, run: run, rows: inboxRows, markRead: markRead, markWorkRead: markWorkRead, unreadChapter: unreadChapter,
    followsAuthor: followsAuthor, toggleAuthor: toggleAuthor,
    diffWorks: diffWorks, recentWork: recentWork, latestChapter: latestChapter, mangaDexRef: mangaDexRef, pickMangaDex: pickMangaDex,
    readingIds: readingIds, addAlerts: addAlerts, toRows: rows, checkChapters: checkChapters, checkAuthors: checkAuthors };
});
