/* Lorefy authors: a personal 1-5 rating per author, Top authors on the owner's profile,
   author matches in search, and a full author page (facts, Wikipedia bio, works).
   Both keys live under lorefy.user.*, so the backend syncs them with the account. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) root.LorefyAuthorPage = api;
})(typeof window !== 'undefined' ? window : globalThis, function (global) {
  'use strict';
  var doc = global.document;
  var K_RATINGS = 'lorefy.user.authorRatings.v1';  // { [authorKey]: { name, score 1..5, ts } }
  var K_TOP = 'lorefy.user.profileTopAuthors.v1';  // [{ key, name, image }], at most TOP_MAX
  var TOP_MAX = 4;

  /* ── pure helpers (tested in node) ── */
  function core() { return global.LorefyProductCore || (typeof require === 'function' ? require('./lorefy-product-core.js') : null); }
  function authorKey(name) { return core().authorKey(name); }
  function workAuthors(work) {
    var names = Array.isArray(work && work.authors) ? work.authors : [work && (work.auth || work.au || work.author)];
    return names.map(function (n) { return String(n && typeof n === 'object' ? n.name || '' : n || '').trim(); }).filter(Boolean);
  }
  // Catalogs often store "Last, First"; people read "First Last". The key ignores word order either way.
  function displayName(name) {
    var parts = String(name || '').split(',');
    return parts.length === 2 && parts[0].trim() && parts[1].trim() && !/\d/.test(name) ? parts[1].trim() + ' ' + parts[0].trim() : String(name || '').trim();
  }
  function validAuthor(name) { return !!name && core().authorWorks([{ id: 'x', auth: name }], name).length > 0; }
  // Every query word must start a word of the author's name: "fitz" finds "F. Scott Fitzgerald".
  // scan caps the works read: search passes its own results, the picker the whole catalog.
  function matchAuthors(query, works, limit, scan) {
    var words = authorKey(query).split(' ').filter(function (w) { return w.length >= 2; });
    if (!words.length || words.join('').length < 3) return [];
    var found = new Map();
    (works || []).slice(0, scan || 600).forEach(function (work) {
      workAuthors(work).forEach(function (name) {
        var key = authorKey(name), parts = key.split(' ');
        if (!words.every(function (w) { return parts.some(function (p) { return p.indexOf(w) === 0; }); })) return;
        if (!validAuthor(name)) return;
        var row = found.get(key) || { key: key, name: name, count: 0 };
        row.count++; found.set(key, row);
      });
    });
    return Array.from(found.values()).sort(function (a, b) { return b.count - a.count; }).slice(0, limit || 2);
  }
  function stats(works, library) {
    var years = works.map(function (w) { return Number(w.yr || w.year) || 0; }).filter(function (y) { return y > 0; });
    var types = [];
    works.forEach(function (w) { if (w.type && types.indexOf(w.type) < 0) types.push(w.type); });
    return {
      works: works.length,
      types: types,
      from: years.length ? Math.min.apply(null, years) : 0,
      to: years.length ? Math.max.apply(null, years) : 0,
      owned: works.filter(function (w) { return library && library[String(w.id)]; }).length
    };
  }
  // Votes: likes, dislikes and the reader's own vote (-1, 0 or 1) as the server returns them.
  function cleanVotes(data) {
    var count = function (n) { return Math.max(0, Math.floor(Number(n) || 0)); }, mine = Number(data && data.mine);
    return { likes: count(data && data.likes), dislikes: count(data && data.dislikes), mine: mine === 1 || mine === -1 ? mine : 0 };
  }
  // The counts right after the reader moves their vote to `next`, before the server answers.
  function tally(votes, next) {
    var v = cleanVotes(votes), out = { likes: v.likes, dislikes: v.dislikes, mine: next };
    if (v.mine === 1) out.likes--; else if (v.mine === -1) out.dislikes--;
    if (next === 1) out.likes++; else if (next === -1) out.dislikes++;
    return out;
  }
  // Divisive: at least 10 votes and neither side above 60%.
  function verdictOf(likes, dislikes) {
    var total = likes + dislikes, share = total ? likes / total : 0;
    return { total: total, share: share, divisive: total >= 10 && share >= 0.4 && share <= 0.6 };
  }
  function normalizeTop(list) {
    var seen = {};
    return (Array.isArray(list) ? list : []).filter(function (row) {
      if (!row || !row.key || !row.name || seen[row.key]) return false;
      return (seen[row.key] = true);
    }).slice(0, TOP_MAX).map(function (row) { return { key: String(row.key), name: String(row.name), image: /^https:\/\//.test(row.image || '') ? row.image : '' }; });
  }
  // A year from a Wikidata time value such as "+1896-09-24T00:00:00Z"; BCE years stay negative.
  function wikidataYear(claims, property) {
    var claim = claims && claims[property] && claims[property][0];
    var time = claim && claim.mainsnak && claim.mainsnak.datavalue && claim.mainsnak.datavalue.value && claim.mainsnak.datavalue.value.time;
    var match = /^([+-])0*(\d+)-/.exec(time || '');
    return match ? Number(match[2]) * (match[1] === '-' ? -1 : 1) : 0;
  }
  function wikidataIds(claims, property, limit) {
    return ((claims && claims[property]) || []).map(function (c) {
      var v = c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value; return v && v.id;
    }).filter(Boolean).slice(0, limit || 2);
  }
  // Wikidata's portrait (P18) as a Commons thumbnail, when Wikipedia has no lead image.
  function commonsImage(claims) {
    var claim = claims && claims.P18 && claims.P18[0], file = claim && claim.mainsnak && claim.mainsnak.datavalue && claim.mainsnak.datavalue.value;
    return typeof file === 'string' && file ? 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(file.replace(/ /g, '_')) + '?width=480' : '';
  }
  // Catalog and AniList spellings differ in hyphens and long vowels: Yongje Park = Yong-Je Park, Eiichiro = Eiichirou.
  function nameKey(value) { return authorKey(String(value || '').replace(/[-‐]/g, '')); }
  var WRITER_JOBS = /manga|author|writer|artist|illustrat|novel|creator|comic|story/i;
  // The first AniList staff member whose name matches the author and who writes or draws; AniList's placeholder is skipped.
  function staffImage(staff, name) {
    var key = nameKey(name);
    var hit = (staff || []).filter(function (s) {
      var n = s && s.name || {}, image = s && s.image && s.image.large || '', jobs = s && s.primaryOccupations || [];
      return /^https:\/\//.test(image) && !/\/default\.(jpg|png)$/i.test(image)
        && (!jobs.length || jobs.some(function (job) { return WRITER_JOBS.test(job); }))
        && [n.full, n.native].concat(n.alternative || []).some(function (x) { return x && nameKey(x) === key; });
    })[0];
    return hit ? hit.image.large : '';
  }

  var api = { K_RATINGS: K_RATINGS, K_TOP: K_TOP, TOP_MAX: TOP_MAX, authorKey: authorKey, workAuthors: workAuthors,
    matchAuthors: matchAuthors, displayName: displayName, stats: stats, normalizeTop: normalizeTop, wikidataYear: wikidataYear,
    commonsImage: commonsImage, staffImage: staffImage, cleanVotes: cleanVotes, tally: tally, verdictOf: verdictOf };
  if (!doc) return api;

  /* ── storage ── */
  function read(key, fallback) { try { var v = global.localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } }
  function write(key, value) {
    var text = JSON.stringify(value);
    try { if (global.LorefyStorageBudget) global.LorefyStorageBudget.write(global.localStorage, key, text); else global.localStorage.setItem(key, text); } catch (e) { return false; }
    global.dispatchEvent(new global.CustomEvent('lorefy:author-state', { detail: { key: key } }));
    return true;
  }
  function ratings() { var all = read(K_RATINGS, {}); return all && typeof all === 'object' && !Array.isArray(all) ? all : {}; }
  function rating(name) { var row = ratings()[authorKey(name)]; return row ? Math.max(0, Math.min(5, Number(row.score) || 0)) : 0; }
  function setRating(name, score) {
    var all = ratings(), key = authorKey(name);
    if (score) all[key] = { name: String(name), score: score, ts: Date.now() }; else delete all[key];
    return write(K_RATINGS, all);
  }
  function topAuthors() { return normalizeTop(read(K_TOP, [])); }
  function inTop(name) { var key = authorKey(name); return topAuthors().some(function (row) { return row.key === key; }); }
  function setTop(list) { return write(K_TOP, normalizeTop(list)); }
  function toggleTop(name, image) {
    var key = authorKey(name), list = topAuthors();
    if (list.some(function (row) { return row.key === key; })) return setTop(list.filter(function (row) { return row.key !== key; })) && 'removed';
    if (list.length >= TOP_MAX) return 'full';
    list.push({ key: key, name: String(name), image: image || '' });
    return setTop(list) && 'added';
  }
  function rememberImage(name, image) {
    var key = authorKey(name), list = topAuthors(), changed = false;
    list.forEach(function (row) { if (row.key === key && image && row.image !== image) { row.image = image; changed = true; } });
    if (changed) setTop(list);
  }
  function library() { var value = read('lorefy.user.library.v2', {}); return value && typeof value === 'object' ? value : {}; }

  /* ── small DOM helpers ── */
  function en() { return doc.documentElement.lang === 'en'; }
  function t(ar, english) { return en() ? english : ar; }
  function el(tag, attrs, kids) {
    var node = doc.createElement(tag);
    Object.keys(attrs || {}).forEach(function (name) {
      var value = attrs[name];
      if (value == null || value === false) return;
      if (name === 'text') node.textContent = value;
      else if (name.indexOf('on') === 0 && typeof value === 'function') node.addEventListener(name.slice(2), value);
      else node.setAttribute(name, value === true ? '' : value);
    });
    (kids || []).forEach(function (kid) { if (kid != null) node.appendChild(typeof kid === 'string' ? doc.createTextNode(kid) : kid); });
    return node;
  }
  function icon(name) { return el('i', { 'data-lucide': name, 'aria-hidden': 'true' }); }
  function refreshIcons(node) { try { if (global.lucide && global.lucide.createIcons) global.lucide.createIcons({ root: node }); } catch (e) {} }
  function toast(text) { if (global.LorefyUI && global.LorefyUI.toast) global.LorefyUI.toast(text); }  // product-tools' toast
  function initials(name) {
    var parts = String(name || '?').replace(/[.,]/g, ' ').trim().split(/\s+/).filter(Boolean);
    return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : String(parts[0] || '?').slice(0, 2)).toUpperCase();
  }
  function portrait(name, image, className) {
    var node = el('span', { class: 'lf-author-portrait ' + (className || ''), 'aria-hidden': 'true' }, [el('span', { class: 'lf-author-initials', text: initials(name) })]);
    setPortrait(node, image);
    return node;
  }
  function setPortrait(node, image) {
    if (!image || node.querySelector('img')) return;
    var img = el('img', { src: image, alt: '', loading: 'lazy', decoding: 'async' });
    img.addEventListener('error', function () { img.remove(); });
    node.appendChild(img);
  }
  function number(value) { return Number(value).toLocaleString(en() ? 'en-US' : 'ar-SA-u-nu-latn'); }
  function typeLabel(type) {
    var labels = { 'رواية': 'Novel', 'مانجا': 'Manga', 'مانهوا': 'Manhwa', 'مانها': 'Manhua', 'كوميكس': 'Comics', 'رواية خفيفة': 'Light novel', 'ويب تون': 'Webtoon' };
    return en() ? labels[type] || type : type;
  }

  /* ── stars: a radio group, tap the chosen star again to clear ── */
  function stars(name, onChange) {
    var group = el('div', { class: 'lf-author-stars', role: 'radiogroup', 'aria-label': t('تقييمك للمؤلف', 'Your rating') });
    function paint() {
      var score = rating(name);
      Array.from(group.children).forEach(function (button, index) {
        var on = index < score;
        button.classList.toggle('is-on', on);
        button.setAttribute('aria-checked', String(index + 1 === score));
        button.tabIndex = (score ? index + 1 === score : index === 0) ? 0 : -1;
      });
    }
    for (var i = 1; i <= 5; i++) (function (value) {
      var button = el('button', { type: 'button', role: 'radio', class: 'lf-author-star', 'aria-label': t(value + ' من 5', value + ' of 5') }, [icon('star')]);
      button.addEventListener('click', function () {
        var next = rating(name) === value ? 0 : value;
        setRating(name, next); paint(); if (onChange) onChange(next);
      });
      group.appendChild(button);
    })(i);
    group.addEventListener('keydown', function (event) {
      var rtl = doc.documentElement.dir === 'rtl', step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowUp: 1, ArrowDown: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      var next = Math.max(1, Math.min(5, (rating(name) || 0) + step));
      setRating(name, next); paint(); group.children[next - 1].focus(); if (onChange) onChange(next);
    });
    paint();
    return group;
  }

  /* ── Wikipedia + Wikidata, through the app's public catalog gateway ── */
  var infoCache = new Map();
  function gateway(provider, url) { return global.LorefyDataProxy ? global.LorefyDataProxy.catalogUrl(provider, url) : url; }
  function getJson(url, init) {
    var controller = new global.AbortController(), timer = global.setTimeout(function () { controller.abort(); }, 9000);
    return global.fetch(url, Object.assign({ headers: { Accept: 'application/json' } }, init, { signal: controller.signal }))
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .finally(function () { global.clearTimeout(timer); });
  }
  function wikiPage(params) {
    var q = new URLSearchParams(Object.assign({ action: 'query', format: 'json', origin: '*', redirects: '1', prop: 'extracts|pageimages|pageprops',
      exintro: '1', explaintext: '1', exsentences: '5', piprop: 'thumbnail', pithumbsize: '480', ppprop: 'wikibase_item|disambiguation' }, params));
    return getJson(gateway('wikipedia', 'https://en.wikipedia.org/w/api.php?' + q)).then(function (json) {
      var pages = json && json.query && json.query.pages || {};
      return Object.keys(pages).map(function (id) { return pages[id]; }).filter(function (p) {
        return p && !p.missing && p.pageprops && p.pageprops.wikibase_item && !('disambiguation' in p.pageprops);
      })[0] || null;
    });
  }
  function entities(ids, props) {
    var q = new URLSearchParams({ action: 'wbgetentities', format: 'json', origin: '*', ids: ids.join('|'), props: props, languages: 'ar|en' });
    return getJson(gateway('wikidata', 'https://www.wikidata.org/w/api.php?' + q)).then(function (json) { return json && json.entities || {}; });
  }
  // AniList staff covers most manga, manhwa and manhua creators that Wikipedia has no free photo of.
  function aniListPortrait(name) {
    function search(text) {
      return getJson(gateway('anilist', 'https://graphql.anilist.co'), { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query: 'query($s:String){Page(perPage:25){staff(search:$s){name{full native alternative} image{large} primaryOccupations}}}', variables: { s: text } }) })
        .then(function (json) { return staffImage(json && json.data && json.data.Page && json.data.Page.staff, name); });
    }
    var readable = displayName(name), parts = readable.split(/\s+/).filter(function (x) { return x.length >= 2; }).sort(function (a, b) { return a.length - b.length; });
    return search(readable).then(function (image) {
      // Another romanization misses the full-name search (Eiichiro vs Eiichirou): retry on the shortest part, usually the family name.
      if (image || parts.length < 2) return image;
      return search(parts[0]);
    }).catch(function () { return ''; });
  }
  function label(entity, lang) { var v = entity && entity.labels && (entity.labels[lang] || entity.labels.en); return v ? v.value : ''; }
  function describe(entity, lang) { var v = entity && entity.descriptions && entity.descriptions[lang]; return v ? v.value : ''; }
  // Resolves to null when no matching person is found; the page then shows catalog data only.
  function info(name) {
    var key = authorKey(name);
    if (infoCache.has(key)) return infoCache.get(key);
    var readable = displayName(name), wikiFailed = false;  // a failed Wikipedia lookup is retried on the next open
    var request = wikiPage({ titles: readable })
      .then(function (page) {
        if (page) return page;
        // A search hit may be another person with the same name: keep it only if it names one of their works.
        var titles = catalogWorks(name).map(function (w) { return String(w.en || w.title || '').toLowerCase().trim(); }).filter(function (x) { return x.length >= 4; });
        return wikiPage({ generator: 'search', gsrsearch: readable + ' author', gsrlimit: '1' }).then(function (hit) {
          var text = String(hit && hit.extract || '').toLowerCase();
          return hit && titles.some(function (title) { return text.indexOf(title) >= 0; }) ? hit : null;
        });
      })
      .then(function (page) {
        if (!page) return null;
        var qid = page.pageprops.wikibase_item;
        return entities([qid], 'labels|descriptions|claims').then(function (all) {
          var entity = all[qid], claims = entity && entity.claims || {};
          if (wikidataIds(claims, 'P31', 5).indexOf('Q5') < 0) return null;  // not a person
          var places = wikidataIds(claims, 'P27', 1), jobs = wikidataIds(claims, 'P106', 2), more = places.concat(jobs);
          var image = page.thumbnail && page.thumbnail.source || '';
          var result = { qid: qid, title: page.title, extract: page.extract || '', image: /^https:\/\//.test(image) ? image : commonsImage(claims),
            labels: { ar: label(entity, 'ar'), en: label(entity, 'en') }, descriptions: { ar: describe(entity, 'ar'), en: describe(entity, 'en') },
            born: wikidataYear(claims, 'P569'), died: wikidataYear(claims, 'P570'), country: null, jobs: [] };
          if (!more.length) return result;
          return entities(more, 'labels').then(function (named) {
            result.country = places[0] ? { ar: label(named[places[0]], 'ar'), en: label(named[places[0]], 'en') } : null;
            result.jobs = jobs.map(function (id) { return { ar: label(named[id], 'ar'), en: label(named[id], 'en') }; });
            return result;
          }, function () { return result; });
        });
      })
      .catch(function () { wikiFailed = true; return null; })
      .then(function (result) {
        if (result && result.image) return result;
        return aniListPortrait(name).then(function (image) {
          if (!image) return result;
          return Object.assign(result || { qid: '', title: '', extract: '', labels: { ar: '', en: '' }, descriptions: { ar: '', en: '' },
            born: 0, died: 0, country: null, jobs: [] }, { image: image });
        });
      })
      .then(function (result) { if (wikiFailed) infoCache.delete(key); return result; }, function () { infoCache.delete(key); return null; });
    infoCache.set(key, request);
    return request;
  }

  /* ── page shell: a full-screen push page with a translucent bar ── */
  function shell(label) {
    var opener = doc.activeElement, isolated = [], closed = false;
    var back = el('button', { type: 'button', class: 'lf-author-back', 'aria-label': t('رجوع', 'Back') }, [icon(en() ? 'chevron-left' : 'chevron-right')]);
    var title = el('strong', { class: 'lf-author-bar-title', 'aria-hidden': 'true', dir: 'auto', text: label });
    var bar = el('header', { class: 'lf-author-bar' }, [back, title, el('span', { class: 'lf-author-bar-slot' })]);
    var body = el('div', { class: 'lf-author-body' });
    var page = el('section', { class: 'lf-author-page', role: 'dialog', 'aria-modal': 'true', 'aria-label': label, dir: doc.documentElement.dir || 'rtl' }, [bar, body]);
    function close(instant) {
      if (closed) return; closed = true;
      isolated.forEach(function (s) { s.node.inert = s.inert; });
      if (opener && opener.isConnected && !instant) opener.focus({ preventScroll: true });
      page.classList.add('is-leaving');
      page.inert = true;
      global.setTimeout(function () { page.remove(); }, instant ? 0 : 260);
    }
    back.addEventListener('click', function () { close(); });
    page.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return; }
      if (event.key !== 'Tab') return;
      var items = Array.from(page.querySelectorAll('button,input,a[href],[tabindex="0"]')).filter(function (x) { return !x.disabled && x.tabIndex >= 0 && x.getClientRects().length; });
      var first = items[0], last = items[items.length - 1];
      if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    // The bar fills in only once content scrolls under it.
    body.addEventListener('scroll', function () { bar.classList.toggle('is-scrolled', body.scrollTop > 8); }, { passive: true });
    (doc.getElementById('screen') || doc.body).appendChild(page);
    for (var current = page; current && current !== doc.body && current.parentElement; current = current.parentElement) {
      Array.from(current.parentElement.children).forEach(function (sibling) {
        if (sibling !== current) { isolated.push({ node: sibling, inert: sibling.inert }); sibling.inert = true; }
      });
    }
    refreshIcons(bar);
    back.focus({ preventScroll: true });
    return { page: page, bar: bar, title: title, body: body, close: close };
  }

  /* ── author page ── */
  function catalogWorks(name) {
    return core().authorWorks(global.LorefyMangaData || [], name, global.LorefyCatalogIdentity, global.LorefyCatalogAliases);
  }
  function coverOf(work) { return global.LorefyCoverAPI && global.LorefyCoverAPI.primary ? global.LorefyCoverAPI.primary(work) : work.cover || work.img || ''; }
  function workTile(work, onOpen) {
    var title = work.title || work.en || work.ar || String(work.id);
    var art = el('span', { class: 'lf-author-cover' }, [el('span', { class: 'lf-author-cover-initial', 'aria-hidden': 'true', text: String(title).trim().charAt(0) })]);
    var src = coverOf(work);
    if (src) {
      var img = el('img', { src: src, alt: '', loading: 'lazy', decoding: 'async' });
      img.addEventListener('error', function () { img.remove(); });
      art.appendChild(img);
    }
    var meta = [typeLabel(work.type), work.yr || work.year].filter(Boolean).join(' · ');
    return el('button', { type: 'button', class: 'lf-author-work-tile', 'aria-label': title + (meta ? '، ' + meta : ''), onclick: function () { onOpen(work); } }, [
      art, el('strong', { dir: 'auto', 'data-no-translate': '', text: title }), meta ? el('small', { text: meta }) : null
    ]);
  }
  function fact(value, caption) { return el('div', { class: 'lf-author-stat' }, [el('strong', { dir: 'auto', text: value }), el('span', { text: caption })]); }

  function open(name) {
    name = String(name || '').trim();
    if (!validAuthor(name)) return false;
    var existing = doc.querySelector('.lf-author-page');
    if (existing && existing.__close) existing.__close(true);
    var shownName = displayName(name), view = shell(shownName), body = view.body, filter = '', works = catalogWorks(name), shown = 24;
    view.page.__close = view.close;
    function openWork(work) {
      view.close(true);
      if (!(global.__lorefyOpenWork && global.__lorefyOpenWork(work.id))) toast(t('تعذر فتح العمل', 'Could not open this work'));
    }

    var hero = el('header', { class: 'lf-author-hero' });
    var wash = el('span', { class: 'lf-author-wash', 'aria-hidden': 'true' });
    var face = portrait(shownName, (topAuthors().filter(function (r) { return r.key === authorKey(name); })[0] || {}).image, 'is-hero');
    var heading = el('h1', { dir: 'auto', 'data-no-translate': '', text: shownName });
    var original = el('p', { class: 'lf-author-original', dir: 'ltr', hidden: true });
    var subtitle = el('p', { class: 'lf-author-subtitle', text: t('مؤلف', 'Author') });
    hero.append(wash, face, heading, original, subtitle);

    var topButton = el('button', { type: 'button', class: 'lf-author-top-toggle' });
    function paintTop() {
      var on = inTop(name);
      topButton.setAttribute('aria-pressed', String(on));
      // Short labels fit beside Follow; the full wording stays the accessible name.
      topButton.setAttribute('aria-label', on ? t('في مؤلفيني المفضلين', 'In Top authors') : t('أضف لمؤلفيني المفضلين', 'Add to Top authors'));
      topButton.replaceChildren(icon(on ? 'check' : 'plus'), el('span', { text: on ? t('في المفضلين', 'In Top') : t('أضف للمفضلين', 'Add to Top') }));
      refreshIcons(topButton);
    }
    topButton.addEventListener('click', function () {
      var image = (face.querySelector('img') || {}).src || '';
      var result = toggleTop(name, image);
      if (result === 'full') toast(t('اخترت ٤ مؤلفين. احذف واحدًا من ملفك أولًا.', 'You already have 4 Top authors. Remove one first.'));
      paintTop();
    });
    paintTop();
    var updates = global.LorefyUpdates, followButton = updates ? el('button', { type: 'button', class: 'lf-author-top-toggle lf-author-follow' }) : null;
    function paintFollow() {
      var on = updates.followsAuthor(name);
      followButton.setAttribute('aria-pressed', String(on));
      followButton.setAttribute('aria-label', on ? t('تتابع أعماله الجديدة', 'Following new works') : t('تابِع أعماله الجديدة', 'Follow new works'));
      followButton.replaceChildren(icon(on ? 'bell-ring' : 'bell'), el('span', { text: on ? t('تتابعه', 'Following') : t('تابِع', 'Follow') }));
      refreshIcons(followButton);
    }
    if (followButton) {
      followButton.addEventListener('click', function () {
        toast(updates.toggleAuthor(name) ? t('سننبهك في الجرس حين يصدر له عمل جديد', 'We’ll tell you in the bell when a new work arrives') : t('ألغيت متابعة المؤلف', 'Unfollowed'));
        paintFollow();
      });
      paintFollow();
    }
    hero.append(el('div', { class: 'lf-author-hero-actions' }, [followButton, topButton]));

    // Readers' verdict: shared likes and dislikes (one vote each), then your own star rating.
    var votes = null, voting = false, touched = false, signedIn = !!(global.LorefyBackend && global.LorefyBackend.user && global.LorefyBackend.user.id);
    var likeButton = el('button', { type: 'button', class: 'lf-author-vote is-like' });
    var dislikeButton = el('button', { type: 'button', class: 'lf-author-vote is-dislike' });
    var meter = el('div', { class: 'lf-author-vote-meter', 'aria-hidden': 'true', hidden: true }, [el('span', { class: 'lf-author-vote-fill' })]);
    var badge = el('span', { class: 'lf-author-controversy', hidden: true }, [icon('flame'), el('span', { text: t('مثير للجدل', 'Divisive') })]);
    var voteNote = el('p', { class: 'lf-author-vote-note', role: 'status' });
    var verdict = el('section', { class: 'lf-author-verdict', 'aria-label': t('رأي القراء', 'Readers’ verdict') }, [
      el('header', { class: 'lf-author-verdict-head' }, [el('h2', { text: t('رأي القراء', 'Readers’ verdict') }), badge]),
      el('div', { class: 'lf-author-votes' }, [likeButton, dislikeButton]), meter, voteNote,
      el('div', { class: 'lf-author-rate' }, [el('span', { class: 'lf-author-rate-label', text: t('تقييمك', 'Your rating') }), stars(name)])
    ]);
    function paintVotes() {
      var v = votes || { likes: 0, dislikes: 0, mine: 0 }, summary = verdictOf(v.likes, v.dislikes);
      [[likeButton, 1, 'thumbs-up', v.likes, t('أعجبني', 'Like')], [dislikeButton, -1, 'thumbs-down', v.dislikes, t('لم يعجبني', 'Dislike')]].forEach(function (row) {
        var button = row[0];
        button.setAttribute('aria-pressed', String(v.mine === row[1]));
        button.setAttribute('aria-label', row[4] + (votes ? '، ' + number(row[3]) : ''));
        button.replaceChildren(icon(row[2]), el('span', { text: row[4] }), votes ? el('strong', { text: number(row[3]) }) : null);
      });
      refreshIcons(verdict);
      meter.hidden = !summary.total;
      meter.style.setProperty('--share', String(summary.share));
      badge.hidden = !summary.divisive;
      voteNote.textContent = !votes ? (signedIn ? '' : t('سجّل دخولك لتصوّت وترى رأي القراء', 'Sign in to vote and see what readers think'))
        : summary.total ? t(number(Math.round(summary.share * 100)) + '٪ أعجبهم · ' + number(summary.total) + ' صوت', Math.round(summary.share * 100) + '% liked · ' + summary.total + (summary.total === 1 ? ' vote' : ' votes'))
        : t('لا أصوات بعد. كن أول من يصوّت.', 'No votes yet. Be the first.');
    }
    function vote(direction, button) {
      var backend = global.LorefyBackend;
      if (!signedIn || !backend || !backend.setAuthorVote) { toast(t('سجّل دخولك لتصوّت', 'Sign in to vote')); return; }
      if (voting) return;
      var before = votes || { likes: 0, dislikes: 0, mine: 0 }, next = before.mine === direction ? 0 : direction;
      votes = tally(before, next); voting = true; touched = true; paintVotes();
      if (next) { button.classList.remove('is-pop'); void button.offsetWidth; button.classList.add('is-pop'); }
      backend.setAuthorVote(authorKey(name), next).then(function (data) { if (data) votes = cleanVotes(data); },
        function () { votes = before; toast(t('تعذر حفظ صوتك. حاول مرة أخرى.', 'Could not save your vote. Try again.')); })
        .then(function () { voting = false; if (view.page.isConnected) paintVotes(); });
    }
    likeButton.addEventListener('click', function () { vote(1, likeButton); });
    dislikeButton.addEventListener('click', function () { vote(-1, dislikeButton); });
    paintVotes();
    if (global.LorefyBackend && global.LorefyBackend.getAuthorVotes) {
      global.LorefyBackend.getAuthorVotes(authorKey(name)).then(function (data) {
        // A vote made while this loads is newer; keep it.
        if (data && view.page.isConnected && !touched) { votes = cleanVotes(data); paintVotes(); }
      }, function () {});
    }

    // At a glance: one sideways strip, like the App Store's; birth and country join it once known.
    var strip = el('section', { class: 'lf-author-strip', 'aria-label': t('أرقام', 'At a glance') }), lifeFacts = [];
    function paintStats() {
      var s = stats(works, library());
      strip.replaceChildren.apply(strip, [
        fact(number(s.works), t('عمل', s.works === 1 ? 'Work' : 'Works')),
        fact(number(s.types.length || 0), t('صيغة', s.types.length === 1 ? 'Format' : 'Formats')),
        fact(s.from ? (s.from === s.to ? String(s.from) : s.from + '–' + s.to) : '—', t('سنوات النشر', 'Published')),
        fact(number(s.owned), t('في مكتبتي', 'In library'))
      ].concat(lifeFacts.map(function (f) { return fact(f[0], f[1]); })));
    }

    var about = el('section', { class: 'lf-author-about', hidden: true });
    var owned = el('section', { class: 'lf-author-section lf-author-owned', hidden: true });
    var segment = el('div', { class: 'lf-author-filter', role: 'group', 'aria-label': t('الصيغة', 'Format') });
    var grid = el('div', { class: 'lf-author-grid-works' });
    var more = el('button', { type: 'button', class: 'lf-author-more', text: t('عرض المزيد', 'Show more') });
    var status = el('p', { class: 'lf-author-status', role: 'status' });
    var worksSection = el('section', { class: 'lf-author-section' }, [
      el('header', { class: 'lf-author-section-head' }, [el('h2', { text: t('الأعمال', 'Works') })]), segment, grid, more, status
    ]);
    more.addEventListener('click', function () { shown += 24; paintWorks(); });

    function paintOwned() {
      var lib = library(), mine = works.filter(function (w) { return lib[String(w.id)]; });
      owned.hidden = !mine.length;
      if (!mine.length) return;
      owned.replaceChildren(
        el('header', { class: 'lf-author-section-head' }, [el('h2', { text: t('في مكتبتي', 'In your library') })]),
        el('div', { class: 'lf-author-rail' }, mine.slice(0, 20).map(function (w) { return workTile(w, openWork); }))
      );
    }
    function paintFilter() {
      var types = stats(works).types;
      segment.hidden = types.length < 2;
      if (filter && types.indexOf(filter) < 0) filter = '';
      segment.replaceChildren.apply(segment, [''].concat(types.slice(0, 5)).map(function (type) {
        var button = el('button', { type: 'button', 'aria-pressed': String(filter === type), text: type ? typeLabel(type) : t('الكل', 'All') });
        button.addEventListener('click', function () { filter = type; shown = 24; paintFilter(); paintWorks(); segment.querySelector('[aria-pressed="true"]').focus(); });
        return button;
      }));
    }
    function paintWorks() {
      var list = filter ? works.filter(function (w) { return w.type === filter; }) : works;
      grid.replaceChildren.apply(grid, list.slice(0, shown).map(function (w) { return workTile(w, openWork); }));
      more.hidden = shown >= list.length;
    }
    function paintAll() { paintStats(); paintOwned(); paintFilter(); paintWorks(); }

    body.append(hero, strip, verdict, about, owned, worksSection);
    paintAll();
    refreshIcons(body);

    status.textContent = works.length ? '' : t('جارٍ البحث عن أعماله…', 'Finding works…');
    var loader = global.LorefyCatalogLoader;
    (loader && loader.loadAuthor ? loader.loadAuthor(name, function () { return view.page.isConnected; }) : Promise.resolve()).then(function () {
      if (!view.page.isConnected) return;
      var updated = catalogWorks(name);
      if (updated.length !== works.length) { works = updated; paintAll(); }
      status.textContent = works.length ? '' : t('لا توجد أعمال موثقة لهذا المؤلف بعد.', 'No attributed works yet.');
    }, function () { if (view.page.isConnected) status.textContent = t('تعذر تحميل بعض الأعمال. أعد فتح الصفحة للمحاولة.', 'Some works could not load. Reopen to retry.'); });

    info(name).then(function (data) {
      if (!data || !view.page.isConnected) return;
      var lang = en() ? 'en' : 'ar', localName = data.labels[lang];
      if (localName && localName !== shownName) { heading.textContent = localName; view.title.textContent = localName; original.textContent = shownName; original.hidden = false; }
      var years = data.born ? data.born + (data.died ? '–' + data.died : '') : '';
      var line = [data.descriptions[lang] || (data.jobs[0] && data.jobs[0][lang]) || '', years].filter(Boolean).join(' · ');
      if (line) subtitle.textContent = line;
      if (data.image) {
        setPortrait(face, data.image);
        wash.style.backgroundImage = 'url("' + data.image.replace(/"/g, '%22') + '")';
        hero.classList.add('has-image');
        rememberImage(name, data.image);
      }
      lifeFacts = [];
      if (data.born) lifeFacts.push([String(data.born), t('الميلاد', 'Born')]);
      if (data.died) lifeFacts.push([String(data.died), t('الوفاة', 'Died')]);
      if (data.country && data.country[lang]) lifeFacts.push([data.country[lang], t('الجنسية', 'Country')]);
      paintStats();
      if (!data.extract) return;
      var bio = el('p', { class: 'lf-author-bio', lang: 'en', dir: 'ltr', text: data.extract });
      var toggle = el('button', { type: 'button', class: 'lf-author-bio-more', 'aria-expanded': 'false', text: t('المزيد', 'More') });
      toggle.addEventListener('click', function () {
        var open = bio.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(open)); toggle.textContent = open ? t('أقل', 'Less') : t('المزيد', 'More');
      });
      about.replaceChildren(
        el('header', { class: 'lf-author-section-head' }, [el('h2', { text: t('عن المؤلف', 'About') })]),
        el('div', { class: 'lf-author-about-card' }, [
          en() ? null : el('p', { class: 'lf-author-bio-note', text: 'من ويكيبيديا الإنجليزية' }), bio,
          el('footer', { class: 'lf-author-about-foot' }, [toggle,
            el('a', { class: 'lf-author-source', href: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(data.title.replace(/ /g, '_')), target: '_blank', rel: 'noopener noreferrer', text: 'Wikipedia · CC BY-SA' })])
        ]));
      global.requestAnimationFrame(function () { toggle.hidden = bio.scrollHeight <= bio.clientHeight + 2; });
      about.hidden = false;
    });
    return true;
  }

  /* ── search: an author row above the matching works ── */
  function SearchMatch(props) {
    var React = global.React, rows = React.useMemo(function () { return matchAuthors(props.query, props.works, 2); }, [props.query, props.works]);
    if (!rows.length) return null;
    var english = props.language === 'en';
    return React.createElement('div', { className: 'lf-author-search' }, rows.map(function (row) {
      var top = topAuthors().filter(function (r) { return r.key === row.key; })[0];
      return React.createElement('button', { type: 'button', key: row.key, className: 'lf-author-search-row', onClick: function () { open(row.name); } },
        React.createElement('span', { className: 'lf-author-portrait is-small', 'aria-hidden': 'true' },
          React.createElement('span', { className: 'lf-author-initials' }, initials(displayName(row.name))),
          top && top.image ? React.createElement('img', { src: top.image, alt: '', loading: 'lazy' }) : null),
        React.createElement('span', { className: 'lf-author-search-copy' },
          React.createElement('strong', { dir: 'auto', 'data-no-translate': '' }, displayName(row.name)),
          React.createElement('small', null, english ? 'Author · ' + row.count + (row.count === 1 ? ' match' : ' matches') : 'مؤلف · ' + row.count + ' من النتائج')),
        React.createElement('span', { className: 'lf-author-search-chevron', 'aria-hidden': 'true' }, '›'));  // bidi mirrors it in RTL
    }));
  }

  /* ── profile: Top authors under Favorite characters (owner page) ── */
  function topSection() {
    var section = el('section', { class: 'lf-profile-top-authors', 'aria-label': t('المؤلفون المفضلون', 'Top authors') });
    var head = el('header', { class: 'lf-profile-top-authors-head' }, [
      el('strong', { text: t('المؤلفون المفضلون', 'Top authors') }),
      el('button', { type: 'button', class: 'lf-profile-top-authors-edit', text: t('تعديل', 'Edit'), onclick: openPicker })
    ]);
    section.append(head, el('div', { class: 'lf-profile-top-authors-row' }));
    return section;
  }
  function paintTopRow(section) {
    var row = section.querySelector('.lf-profile-top-authors-row'), list = topAuthors(), all = ratings();
    var signature = JSON.stringify([doc.documentElement.lang, list, list.map(function (r) { return all[r.key] && all[r.key].score; })]);
    if (row.dataset.signature === signature) return;
    row.dataset.signature = signature;
    if (!list.length) {
      row.replaceChildren(el('button', { type: 'button', class: 'lf-profile-top-authors-empty', onclick: openPicker }, [icon('plus'), el('span', { text: t('اختر مؤلفيك المفضلين', 'Choose your top authors') })]));
      refreshIcons(row);
      return;
    }
    row.replaceChildren.apply(row, list.map(function (author) {
      var score = all[author.key] ? Number(all[author.key].score) || 0 : 0;
      var face = portrait(displayName(author.name), author.image);
      if (!author.image) info(author.name).then(function (data) { if (data && data.image) { setPortrait(face, data.image); rememberImage(author.name, data.image); } });
      return el('button', { type: 'button', class: 'lf-profile-top-author', 'aria-label': displayName(author.name) + (score ? '، ' + t(score + ' من 5', score + ' of 5') : ''), onclick: function () { open(author.name); } }, [
        face, el('strong', { dir: 'auto', 'data-no-translate': '', text: displayName(author.name) }),
        score ? el('span', { class: 'lf-profile-top-author-score', 'aria-hidden': 'true', text: '★'.repeat(score) }) : null
      ]);
    }));
  }
  function syncProfile() {
    var page = doc.querySelector('.lf-profile-page:not(.lf-public-profile-page)');
    var anchor = page && page.querySelector(':scope > .lf-profile-top-characters');
    var section = page && page.querySelector(':scope > .lf-profile-top-authors');
    if (!anchor) { if (section) section.remove(); return; }
    if (section && section.dataset.lang !== doc.documentElement.lang) { section.remove(); section = null; }
    if (!section) { section = topSection(); section.dataset.lang = doc.documentElement.lang; }
    if (anchor.nextSibling !== section) page.insertBefore(section, anchor.nextSibling);
    paintTopRow(section);
  }

  /* ── Top authors picker: authors from your library and your ratings, plus search ── */
  function candidates(query) {
    var byKey = new Map(), lib = library(), rated = ratings();
    function add(name, weight) {
      if (!validAuthor(name)) return;
      var key = authorKey(name), row = byKey.get(key) || { key: key, name: name, weight: 0 };
      row.weight += weight; byKey.set(key, row);
    }
    topAuthors().forEach(function (r) { add(r.name, 1000); });
    Object.keys(rated).forEach(function (key) { add(rated[key].name, 100 + (Number(rated[key].score) || 0)); });
    (global.LorefyMangaData || []).forEach(function (work) { if (lib[String(work.id)]) workAuthors(work).forEach(function (n) { add(n, 10); }); });
    var list = Array.from(byKey.values());
    if (query) {
      var words = authorKey(query).split(' ');
      list = list.filter(function (r) { return words.every(function (w) { return r.key.split(' ').some(function (p) { return p.indexOf(w) === 0; }); }); });
      matchAuthors(query, global.LorefyMangaData || [], 12, Infinity).forEach(function (r) { if (!byKey.has(r.key)) list.push({ key: r.key, name: r.name, weight: r.count }); });
    }
    return list.sort(function (a, b) { return b.weight - a.weight; }).slice(0, 60);
  }
  function openPicker() {
    var view = shell(t('المؤلفون المفضلون', 'Top authors'));
    view.page.classList.add('is-picker');
    view.title.removeAttribute('aria-hidden');
    var input = el('input', { type: 'search', class: 'lf-author-picker-search', dir: 'auto', autocomplete: 'off', placeholder: t('ابحث عن مؤلف', 'Search authors'), 'aria-label': t('ابحث عن مؤلف', 'Search authors') });
    var note = el('p', { class: 'lf-author-picker-note', role: 'status' });
    var list = el('div', { class: 'lf-author-picker-list' });
    var timer = 0;
    function paint() {
      var chosen = topAuthors(), rows = candidates(input.value.trim());
      note.textContent = t('اختر حتى ٤ مؤلفين · ', 'Pick up to 4 · ') + number(chosen.length) + '/4';
      list.replaceChildren.apply(list, rows.length ? rows.map(function (row) {
        var on = chosen.some(function (c) { return c.key === row.key; }), score = rating(row.name);
        var button = el('button', { type: 'button', class: 'lf-author-picker-row', 'aria-pressed': String(on), 'data-key': row.key }, [
          portrait(displayName(row.name), (chosen.filter(function (c) { return c.key === row.key; })[0] || {}).image, 'is-small'),
          el('span', { class: 'lf-author-search-copy' }, [el('strong', { dir: 'auto', 'data-no-translate': '', text: displayName(row.name) }), el('small', { text: score ? '★'.repeat(score) : t('بدون تقييم', 'Not rated') })]),
          el('span', { class: 'lf-author-picker-check', 'aria-hidden': 'true' }, [icon(on ? 'check-circle-2' : 'circle')])
        ]);
        button.addEventListener('click', function () {
          if (toggleTop(row.name) === 'full') toast(t('اخترت ٤ مؤلفين بالفعل', 'You already picked 4'));
          paint();
          var again = Array.from(list.children).filter(function (b) { return b.dataset.key === row.key; })[0];
          if (again) again.focus({ preventScroll: true });
        });
        return button;
      }) : [el('p', { class: 'lf-author-status', text: input.value.trim() ? t('لا يوجد مؤلف بهذا الاسم في الأعمال المحمّلة.', 'No author by that name in the loaded catalog.') : t('أضف أعمالًا لمكتبتك أو قيّم مؤلفًا ليظهر هنا.', 'Add works to your library or rate an author to see them here.') })]);
      refreshIcons(list);
    }
    input.addEventListener('input', function () {
      global.clearTimeout(timer);
      timer = global.setTimeout(function () {
        var q = input.value.trim();
        paint();
        if (q.length >= 3 && global.LorefyCatalogLoader && global.LorefyCatalogLoader.loadAuthor) {
          global.LorefyCatalogLoader.loadAuthor(q, function () { return view.page.isConnected && input.value.trim() === q; }).then(function () { if (view.page.isConnected && input.value.trim() === q) paint(); }, function () {});
        }
      }, 220);
    });
    view.body.append(el('div', { class: 'lf-author-picker-head' }, [input, note]), list);
    paint();
    input.focus({ preventScroll: true });
  }

  var scheduled = false;
  function schedule() { if (scheduled) return; scheduled = true; global.requestAnimationFrame(function () { scheduled = false; syncProfile(); }); }
  function start() {
    new global.MutationObserver(schedule).observe(doc.getElementById('screen') || doc.body, { childList: true, subtree: true });
    ['lorefy:author-state', 'lorefy:stored-state', 'storage', 'lorefy:routechange'].forEach(function (name) { global.addEventListener(name, schedule); });
    schedule();
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();

  return Object.assign(api, { open: open, openPicker: openPicker, SearchMatch: SearchMatch, rating: rating, setRating: setRating,
    topAuthors: topAuthors, toggleTop: toggleTop, info: info, syncProfile: syncProfile, candidates: candidates, initials: initials });
});
