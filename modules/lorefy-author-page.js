/* Lorefy authors: a personal 1-5 feather rating per author, Top authors on the owner's profile,
   author matches in search, and an Apple Books/Music-inspired author page (facts, Arabic-first Wikipedia bio,
   signature work, sortable works, compact reader verdict, and similar authors).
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
  var K_IMAGES = 'lorefy.authorImages.v1';  // { [authorKey]: photo url }: photos this device found, oldest first; not synced
  var IMAGE_MAX = 300;
  var THEME_CLASSES = ['is-light', 'is-dark', 'is-pink', 'is-custom'];
  var THEME_VARS = [
    '--ui-bg', '--ui-surface', '--ui-card', '--ui-fill', '--ui-fill-soft',
    '--ui-ink', '--ui-text', '--ui-secondary', '--ui-muted', '--ui-line',
    '--ui-action', '--ui-on-action', '--ui-action-fill', '--ui-on-action-fill',
    '--ui-accent', '--ui-accent-soft', '--ui-page-wash',
    '--ui-rating', '--ui-gold', '--ui-danger', '--ui-selected'
  ];

  /* ── pure helpers (tested in node) ── */
  function core() { return global.LorefyProductCore || (typeof require === 'function' ? require('./lorefy-product-core.js') : null); }
  function authorKey(name) { return core().authorKey(name); }
  function workAuthors(work) {
    var names = Array.isArray(work && work.authors) ? work.authors : [work && (work.auth || work.au || work.author)];
    return names.map(function (n) { return String(n && typeof n === 'object' ? n.name || '' : n || '').trim(); }).filter(Boolean);
  }
  // Catalogs often store "Last, First"; people read "First Last". The key ignores word order either way.
  function displayName(name) {
    // Library records add life dates, a qualifier and a closing period ("King, Stephen, 1947-"); Wikipedia knows only the plain name.
    var raw = String(name || '').trim();
    // "鳥山 明 [Akira Toriyama]": the romanized name in brackets is the one Wikipedia and AniList know.
    var roman = raw.match(/[(\[]\s*([A-Za-z][A-Za-z .'-]+?)\s*[)\]]/);
    if (roman && /[^\u0000-\u007f]/.test(raw.replace(roman[0], ''))) return roman[1];
    var clean = raw.replace(/,\s*(?:b\.\s*)?\d{4}\??(?:-(?:\d{4})?\??)?\.?$/, '').replace(/\s*\([^)]*\)/g, '').replace(/([A-Za-z]{2,})\.$/, '$1').trim();
    var parts = clean.split(',');
    return parts.length === 2 && parts[0].trim() && parts[1].trim() && !/\d/.test(clean) ? parts[1].trim() + ' ' + parts[0].trim() : clean || raw;
  }
  // people: Wikidata humans whose name matched. Only one writer among them is trusted, so a namesake never lends a photo.
  function soleWriter(people, jobLabel) {
    var writers = (people || []).filter(function (e) { return wikidataIds(e.claims, 'P106', 6).some(function (id) { return WRITER_JOBS.test(jobLabel(id)); }); });
    return writers.length === 1 ? writers[0] : null;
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
  function workScore(work) {
    var raw = work && (work.r != null ? work.r : (work.rating != null ? work.rating : work.score));
    var n = Number(raw) || 0;
    if (n <= 0) return 0;
    return +(n > 5 ? n / 2 : n).toFixed(1);
  }
  function averageRating(works) {
    var scored = (works || []).map(workScore).filter(function (n) { return n > 0; });
    if (!scored.length) return 0;
    var sum = scored.reduce(function (a, b) { return a + b; }, 0);
    return +(sum / scored.length).toFixed(1);
  }
  function sortWorks(works, mode) {
    var list = (works || []).slice();
    return list.sort(function (a, b) {
      var popA = Number(a && (a.pop || a.popularity || a.members)) || 0;
      var popB = Number(b && (b.pop || b.popularity || b.members)) || 0;
      var scA = workScore(a), scB = workScore(b);
      var yrA = Number(a && (a.yr || a.year)) || 0;
      var yrB = Number(b && (b.yr || b.year)) || 0;
      if (mode === 'oldest') return (!yrA) - (!yrB) || yrA - yrB;
      if (mode === 'newest') return (yrB - yrA) || (popB - popA) || (scB - scA);
      if (mode === 'top') return (scB - scA) || (popB - popA) || (yrB - yrA);
      return (popB - popA) || (scB - scA) || (yrB - yrA);
    });
  }
  function signatureWork(works) {
    if (!Array.isArray(works) || works.length < 2) return null;
    return sortWorks(works, 'popular')[0] || null;
  }
  function similarAuthors(name, authorWorksList, catalog, limit) {
    var selfKey = authorKey(name);
    if (!selfKey || !Array.isArray(catalog) || !catalog.length) return [];
    var targetTypes = new Set(), targetGenres = new Set();
    (authorWorksList || []).forEach(function (w) {
      if (w && w.type) targetTypes.add(w.type);
      (Array.isArray(w && w.genres) ? w.genres : []).forEach(function (g) {
        if (g) targetGenres.add(String(g).toLowerCase());
      });
    });
    if (!targetTypes.size && !targetGenres.size) return [];
    var candidatesMap = new Map();
    catalog.slice(0, 1500).forEach(function (w) {
      if (!w) return;
      var typeHit = targetTypes.has(w.type) ? 8 : 0;
      var genreHit = 0;
      if (targetGenres.size && Array.isArray(w.genres)) {
        w.genres.forEach(function (g) { if (g && targetGenres.has(String(g).toLowerCase())) genreHit++; });
      }
      if (!typeHit && !genreHit) return;
      if (targetTypes.size && !typeHit && genreHit < 2) return;
      var weight = typeHit + genreHit * 2 + (workScore(w) >= 4.2 ? 1 : 0);
      workAuthors(w).forEach(function (aName) {
        var key = authorKey(aName);
        if (!key || key === selfKey || !validAuthor(aName)) return;
        var row = candidatesMap.get(key) || { key: key, name: aName, count: 0, score: 0, type: w.type || '' };
        row.count++;
        row.score += weight;
        if (!row.type && w.type) row.type = w.type;
        candidatesMap.set(key, row);
      });
    });
    return Array.from(candidatesMap.values())
      .sort(function (a, b) { return (b.score - a.score) || (b.count - a.count); })
      .slice(0, limit || 8);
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

  // A reopened author shows the photo found last time at once; past max, the oldest saved photos go.
  function keepImage(saved, key, image, max) {
    var next = {};
    Object.keys(saved && typeof saved === 'object' ? saved : {}).forEach(function (k) { if (k !== key && typeof saved[k] === 'string') next[k] = saved[k]; });
    next[key] = image;
    var keys = Object.keys(next);
    keys.slice(0, Math.max(0, keys.length - max)).forEach(function (k) { delete next[k]; });
    return next;
  }
  var api = {
    K_RATINGS: K_RATINGS, keepImage: keepImage, K_TOP: K_TOP, TOP_MAX: TOP_MAX, authorKey: authorKey, workAuthors: workAuthors,
    matchAuthors: matchAuthors, displayName: displayName, stats: stats, workScore: workScore, averageRating: averageRating,
    sortWorks: sortWorks, signatureWork: signatureWork, similarAuthors: similarAuthors, normalizeTop: normalizeTop,
    wikidataYear: wikidataYear, commonsImage: commonsImage, staffImage: staffImage, soleWriter: soleWriter,
    cleanVotes: cleanVotes, tally: tally, verdictOf: verdictOf
  };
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
  function savedImage(name) { var all = read(K_IMAGES, {}), url = all && all[authorKey(name)]; return typeof url === 'string' ? url : ''; }
  function saveImage(name, image) {
    if (savedImage(name) === image) return;
    try { global.localStorage.setItem(K_IMAGES, JSON.stringify(keepImage(read(K_IMAGES, {}), authorKey(name), image, IMAGE_MAX))); } catch (e) {}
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
  function feathers(score) { return Array.from({ length: score }, function () { return icon('feather'); }); }
  function refreshIcons(node) { try { if (global.lucide && global.lucide.createIcons) global.lucide.createIcons({ root: node }); } catch (e) {} }
  function toast(text) { if (global.LorefyUI && global.LorefyUI.toast) global.LorefyUI.toast(text); }  // product-tools' toast
  function initials(name) {
    var parts = String(name || '?').replace(/[.,-]/g, ' ').trim().split(/\s+/).filter(Boolean);
    return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : String(parts[0] || '?').slice(0, 2)).toUpperCase();
  }
  function portrait(name, image, className) {
    var node = el('span', { class: 'lf-author-portrait ' + (className || ''), 'aria-hidden': 'true' }, [el('span', { class: 'lf-author-initials', text: initials(name) })]);
    setPortrait(node, image);
    return node;
  }
  function setPortrait(node, image) {
    if (!image) return;
    var current = node.querySelector('img');
    if (current) { if (current.getAttribute('src') !== image) current.setAttribute('src', image); return; }
    var img = el('img', { src: image, alt: '', loading: 'lazy', decoding: 'async' });
    img.addEventListener('error', function () { img.remove(); });
    node.appendChild(img);
  }
  function number(value) { return Number(value).toLocaleString(en() ? 'en-US' : 'ar-SA-u-nu-latn'); }
  function typeLabel(type) {
    var labels = { 'رواية': 'Novel', 'مانجا': 'Manga', 'مانهوا': 'Manhwa', 'مانها': 'Manhua', 'كوميكس': 'Comics', 'رواية خفيفة': 'Light novel', 'لايت نوفل': 'Light novel', 'ويب تون': 'Webtoon' };
    return en() ? labels[type] || type : type;
  }
  function ratingWord(score) {
    var ar = ['', 'ضعيف', 'مقبول', 'جيد', 'رائع', 'ممتاز'];
    var eng = ['', 'Poor', 'Fair', 'Good', 'Great', 'Masterpiece'];
    return (en() ? eng : ar)[score] || '';
  }

  /* ── feathers rating: unified with Lorefy's feather scale, tap again to clear ── */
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
      var button = el('button', { type: 'button', role: 'radio', class: 'lf-author-star', 'aria-label': t(value + ' من 5', value + ' of 5') }, [icon('feather')]);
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
    var request = Object.assign({ headers: { Accept: 'application/json' } }, init, { signal: controller.signal });
    return (init?.method === 'POST' && global.LorefyDataProxy?.fetchAniList
      ? global.LorefyDataProxy.fetchAniList(url, request) : global.fetch(url, request))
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
  function wikiExtract(lang, title) {
    if (!title) return Promise.resolve('');
    var q = new URLSearchParams({ action: 'query', format: 'json', origin: '*', redirects: '1', prop: 'extracts', exintro: '1', explaintext: '1', exsentences: '4', titles: title });
    var rawUrl = 'https://' + lang + '.wikipedia.org/w/api.php?' + q;
    // Public catalog-wikipedia proxy targets en.wikipedia.org only; non-English Wikipedia supports native CORS via origin=*.
    var url = lang === 'en' ? gateway('wikipedia', rawUrl) : rawUrl;
    return getJson(url).then(function (json) {
      var pages = json && json.query && json.query.pages || {};
      var hit = Object.keys(pages).map(function (id) { return pages[id]; }).filter(function (p) { return p && !p.missing && p.extract; })[0];
      return hit && String(hit.extract || '').trim() || '';
    }).catch(function () { return ''; });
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
  // Open Library keeps reader-uploaded photos of many novelists Wikipedia has no free photo of.
  // Its photo URL answers 404 when there is none (default=false), so each candidate is loaded before it is used.
  function openLibraryPortrait(name) {
    var key = authorKey(name), q = new URLSearchParams({ author: displayName(name), fields: 'author_key,author_name', limit: '10' });
    return getJson(gateway('openlibrary', 'https://openlibrary.org/search.json?' + q)).then(function (json) {
      var ids = [];
      (json && json.docs || []).forEach(function (d) {
        (d.author_name || []).forEach(function (a, i) { var id = d.author_key && d.author_key[i]; if (id && authorKey(a) === key && ids.indexOf(id) < 0) ids.push(id); });
      });
      return ids.slice(0, 3).reduce(function (found, id) {
        return found.then(function (url) { return url || imageLoads('https://covers.openlibrary.org/a/olid/' + encodeURIComponent(id) + '-L.jpg?default=false'); });
      }, Promise.resolve(''));
    }).catch(function () { return ''; });
  }
  function imageLoads(url) {
    return new Promise(function (resolve) {
      var img = new global.Image(), timer = global.setTimeout(function () { resolve(''); }, 8000);
      img.onload = function () { global.clearTimeout(timer); resolve(img.naturalWidth > 1 ? url : ''); };
      img.onerror = function () { global.clearTimeout(timer); resolve(''); };
      img.src = url;
    });
  }
  function label(entity, lang) { var v = entity && entity.labels && (entity.labels[lang] || entity.labels.en); return v ? v.value : ''; }
  function describe(entity, lang) { var v = entity && entity.descriptions && entity.descriptions[lang]; return v ? v.value : ''; }
  // page is the English article when found; null when only Wikidata matched (Arabic authors).
  function personResult(qid, entity, page) {
    var claims = entity && entity.claims || {};
    var places = wikidataIds(claims, 'P27', 1), jobs = wikidataIds(claims, 'P106', 2), more = places.concat(jobs);
    var image = page && page.thumbnail && page.thumbnail.source || '';
    // Some articles lead with the author's signature or a logo (Akira Toriyama), never a portrait.
    if (/signature|autograph|\.svg/i.test(image)) image = '';
    var arTitle = entity && entity.sitelinks && entity.sitelinks.arwiki && entity.sitelinks.arwiki.title || '';
    var result = { qid: qid, title: page ? page.title : '', arTitle: arTitle, extract: page && page.extract || '', arExtract: '',
      image: /^https:\/\//.test(image) ? image : commonsImage(claims),
      labels: { ar: label(entity, 'ar'), en: label(entity, 'en') }, descriptions: { ar: describe(entity, 'ar'), en: describe(entity, 'en') },
      born: wikidataYear(claims, 'P569'), died: wikidataYear(claims, 'P570'), country: null, jobs: [] };
    var tasks = [];
    if (more.length) {
      tasks.push(entities(more, 'labels').then(function (named) {
        result.country = places[0] ? { ar: label(named[places[0]], 'ar'), en: label(named[places[0]], 'en') } : null;
        result.jobs = jobs.map(function (id) { return { ar: label(named[id], 'ar'), en: label(named[id], 'en') }; });
      }, function () {}));
    }
    if (arTitle) {
      tasks.push(wikiExtract('ar', arTitle).then(function (text) { if (text && text.length >= 40) result.arExtract = text; }));
    }
    return Promise.all(tasks).then(function () { return result; });
  }
  // No English article (most Arabic authors): find the person on Wikidata by the name as written.
  // Kept only when exactly one writer carries that exact name, so a namesake never lends their photo.
  function wikidataPerson(name) {
    var lang = /[\u0600-\u06ff]/.test(name) ? 'ar' : 'en', key = authorKey(name);
    var q = new URLSearchParams({ action: 'wbsearchentities', format: 'json', origin: '*', search: name, language: lang, uselang: lang, type: 'item', limit: '7' });
    return getJson(gateway('wikidata', 'https://www.wikidata.org/w/api.php?' + q)).then(function (json) {
      var ids = (json && json.search || []).filter(function (hit) {
        return [hit.label, hit.match && hit.match.text].concat(hit.aliases || []).some(function (x) { return x && authorKey(x) === key; });
      }).map(function (hit) { return hit.id; });
      if (!ids.length) return null;
      return entities(ids, 'labels|descriptions|claims|sitelinks').then(function (all) {
        var people = ids.map(function (id) { return all[id]; }).filter(function (e) { return e && wikidataIds(e.claims || {}, 'P31', 5).indexOf('Q5') >= 0; });
        var jobIds = [];
        people.forEach(function (e) { wikidataIds(e.claims, 'P106', 6).forEach(function (id) { if (jobIds.indexOf(id) < 0) jobIds.push(id); }); });
        if (!jobIds.length) return null;
        return entities(jobIds.slice(0, 50), 'labels').then(function (named) {
          var writer = soleWriter(people, function (id) { return label(named[id], 'en'); });
          return writer ? personResult(writer.id, writer, null) : null;
        });
      });
    });
  }
  // Resolves to null when no matching person is found; the page then shows catalog data only.
  function info(name) {
    var key = authorKey(name);
    if (infoCache.has(key)) return infoCache.get(key);
    var readable = displayName(name), wikiFailed = false;  // a failed Wikipedia lookup is retried on the next open
    // AniList and Open Library start as soon as the article has no photo, alongside the Wikidata lookup, not after it.
    var portraits = null;
    function otherPortrait() {
      if (!portraits) { var anilist = aniListPortrait(name), openLibrary = openLibraryPortrait(name); portraits = anilist.then(function (image) { return image || openLibrary; }); }
      return portraits;
    }
    var request = wikiPage({ titles: readable })
      .then(function (page) {
        if (!page || !page.thumbnail) otherPortrait();
        if (page) return page;
        // A search hit may be another person with the same name: keep it only if it names one of their works.
        var titles = catalogWorks(name).map(function (w) { return String(w.en || w.title || '').toLowerCase().trim(); }).filter(function (x) { return x.length >= 4; });
        return wikiPage({ generator: 'search', gsrsearch: readable + ' author', gsrlimit: '1' }).then(function (hit) {
          var text = String(hit && hit.extract || '').toLowerCase();
          return hit && titles.some(function (title) { return text.indexOf(title) >= 0; }) ? hit : null;
        });
      })
      .then(function (page) {
        if (!page) return wikidataPerson(readable);
        var qid = page.pageprops.wikibase_item;
        return entities([qid], 'labels|descriptions|claims|sitelinks').then(function (all) {
          var entity = all[qid];
          if (wikidataIds(entity && entity.claims || {}, 'P31', 5).indexOf('Q5') < 0) return null;  // not a person
          return personResult(qid, entity, page);
        });
      })
      .catch(function () { wikiFailed = true; return null; })
      .then(function (result) {
        if (result && result.image) return result;
        return otherPortrait().then(function (image) {
          if (!image) return result;
          return Object.assign(result || { qid: '', title: '', arTitle: '', extract: '', arExtract: '', labels: { ar: '', en: '' }, descriptions: { ar: '', en: '' },
            born: 0, died: 0, country: null, jobs: [] }, { image: image });
        });
      })
      .then(function (result) { if (wikiFailed) infoCache.delete(key); if (result && result.image) saveImage(name, result.image); return result; }, function () { infoCache.delete(key); return null; });
    infoCache.set(key, request);
    return request;
  }

  /* ── mirror live .lf-app theme classes & custom tokens onto .lf-author-page ── */
  function syncTheme(page) {
    var app = doc.querySelector('.lf-app');
    if (!app) return;
    THEME_CLASSES.forEach(function (cls) { page.classList.toggle(cls, app.classList.contains(cls)); });
    var computed = global.getComputedStyle ? global.getComputedStyle(app) : null;
    if (computed) {
      THEME_VARS.forEach(function (prop) {
        var val = computed.getPropertyValue(prop);
        if (val && val.trim()) page.style.setProperty(prop, val.trim());
      });
    }
  }

  /* ── page shell: a full-screen push page with Liquid Glass bar + live theme sync ── */
  function shell(label, options) {
    var opener = doc.activeElement, isolated = [], closed = false, themeObs = null;
    var back = el('button', { type: 'button', class: 'lf-author-back', 'aria-label': t('رجوع', 'Back') }, [icon(en() ? 'chevron-left' : 'chevron-right')]);
    var title = el('strong', { class: 'lf-author-bar-title', 'aria-hidden': 'true', dir: 'auto', text: label });
    var trailing = options && typeof options.onShare === 'function'
      ? el('button', { type: 'button', class: 'lf-author-share', 'aria-label': t('مشاركة المؤلف', 'Share author'), onclick: options.onShare }, [icon('share')])
      : el('span', { class: 'lf-author-bar-slot' });
    var bar = el('div', { class: 'lf-author-bar' }, [back, title, trailing]);
    var body = el('div', { class: 'lf-author-body' });
    var page = el('section', { class: 'lf-author-page', role: 'dialog', 'aria-modal': 'true', 'aria-label': label, tabindex: '-1', dir: doc.documentElement.dir || 'rtl' }, [bar, body]);
    syncTheme(page);
    var appNode = doc.querySelector('.lf-app');
    if (global.MutationObserver) {
      themeObs = new global.MutationObserver(function () { if (page.isConnected) syncTheme(page); });
      if (appNode) themeObs.observe(appNode, { attributes: true, attributeFilter: ['class', 'style'] });
      themeObs.observe(doc.documentElement, { attributes: true, attributeFilter: ['data-lorefy-theme', 'class', 'style'] });
    }
    function close(instant) {
      if (closed) return; closed = true;
      if (themeObs) { themeObs.disconnect(); themeObs = null; }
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
      if (!first || !last) return;
      if (event.shiftKey && (doc.activeElement === first || doc.activeElement === page)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    // The Liquid Glass bar activates smoothly once content scrolls under it.
    body.addEventListener('scroll', function () { bar.classList.toggle('is-scrolled', body.scrollTop > 12); }, { passive: true });
    (doc.getElementById('screen') || doc.body).appendChild(page);
    for (var current = page; current && current !== doc.body && current.parentElement; current = current.parentElement) {
      Array.from(current.parentElement.children).forEach(function (sibling) {
        if (sibling !== current) { isolated.push({ node: sibling, inert: sibling.inert }); sibling.inert = true; }
      });
    }
    refreshIcons(bar);
    // Focus the dialog container instead of the back button so mobile touch never shows a jarring blue ring on open.
    page.focus({ preventScroll: true });
    return { page: page, bar: bar, title: title, body: body, close: close };
  }

  /* ── author page ── */
  function catalogWorks(name) {
    return core().authorWorks(global.LorefyMangaData || [], name, global.LorefyCatalogIdentity, global.LorefyCatalogAliases);
  }
  function coverOf(work) { return global.LorefyCoverAPI && global.LorefyCoverAPI.primary ? global.LorefyCoverAPI.primary(work) : work.cover || work.img || ''; }
  function workHue(work) {
    if (work && work._hue != null && !isNaN(Number(work._hue))) return Number(work._hue);
    var text = String((work && (work.title || work.id)) || 'L'), h = 0;
    for (var i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 360;
    return h;
  }
  function buildCover(work, title, inLib) {
    var fallback = el('span', { class: 'lf-author-cover-fallback', 'aria-hidden': 'true' }, [
      el('span', { class: 'lf-author-cover-spine' }),
      el('span', { class: 'lf-author-cover-title', dir: 'auto', text: title }),
      work && work.type ? el('span', { class: 'lf-author-cover-type', text: typeLabel(work.type) }) : null
    ]);
    var art = el('span', { class: 'lf-author-cover', 'aria-hidden': 'true', style: '--cover-hue:' + workHue(work) }, [fallback]);
    var src = coverOf(work);
    if (src) {
      var img = el('img', { src: src, alt: '', loading: 'lazy', decoding: 'async' });
      img.addEventListener('error', function () { img.remove(); });
      art.appendChild(img);
    }
    var score = workScore(work);
    if (score > 0) {
      art.appendChild(el('span', { class: 'lf-author-cover-score', 'aria-hidden': 'true' }, [icon('feather'), el('span', { text: number(score) })]));
    }
    if (inLib) {
      art.appendChild(el('span', { class: 'lf-author-cover-owned', 'aria-hidden': 'true', title: t('في مكتبتك', 'In your library') }, [icon('check')]));
    }
    return art;
  }
  function workTile(work, onOpen, libMap) {
    var title = work.title || work.en || work.ar || String(work.id);
    var inLib = !!(libMap && libMap[String(work.id)]);
    var art = buildCover(work, title, inLib);
    var meta = [typeLabel(work.type), work.yr || work.year].filter(Boolean).join(' · ');
    return el('button', { type: 'button', class: 'lf-author-work-tile', onclick: function () { onOpen(work); } }, [
      art, el('strong', { dir: 'auto', 'data-no-translate': '', text: title }), meta ? el('small', { text: meta }) : null
    ]);
  }
  function fact(value, caption, glyph) {
    var strong = el('strong', { dir: 'auto' }, [glyph ? icon(glyph) : null, el('span', { text: value })]);
    return el('div', { class: 'lf-author-stat' }, [strong, el('span', { text: caption })]);
  }

  // Back from a work opened here returns to this author, not to the screen under it.
  var returnTo = null;
  function returnFromWork(workId) {
    var target = returnTo; returnTo = null;
    return !!(target && target.workId === String(workId) && open(target.name));
  }
  function open(name) {
    name = String(name || '').trim();
    if (!validAuthor(name)) return false;
    var existing = doc.querySelector('.lf-author-page');
    if (existing && existing.__close) existing.__close(true);
    var shownName = displayName(name), displayHeading = shownName, filter = '', sortMode = 'popular', works = catalogWorks(name), shown = 24;
    var shareAuthor = function () {
      var shareTitle = displayHeading + ' — Lorefy';
      var shareText = t('اكتشف أعمال ' + displayHeading + ' على Lorefy', 'Explore works by ' + displayHeading + ' on Lorefy');
      if(global.LorefyShareComposer?.open){
        var composer=global.LorefyShareComposer;
        return composer.open({kind:'post',heading:t('مشاركة المؤلف','Share author'),label:t('المؤلف','Author'),title:displayHeading,
          text:shareText,profile:composer.currentProfile(),items:[{name:displayHeading,image:savedImage(name)||''}]});
      }
      if (global.navigator && typeof global.navigator.share === 'function') {
        global.navigator.share({ title: shareTitle, text: shareText, url: global.location ? global.location.href : '' }).catch(function () {});
        return;
      }
      if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
        global.navigator.clipboard.writeText(shareTitle + ' — ' + (global.location ? global.location.href : '')).then(function () {
          toast(t('تم نسخ بطاقة المؤلف', 'Author link copied'));
        }, function () { toast(t('تعذر النسخ', 'Could not copy')); });
      } else {
        toast(shareTitle);
      }
    };
    var view = shell(shownName, { onShare: shareAuthor }), body = view.body;
    view.page.__close = view.close;
    function openWork(work) {
      view.close(true);
      if (global.__lorefyOpenWork && global.__lorefyOpenWork(work.id)) returnTo = { name: name, workId: String(work.id) };
      else toast(t('تعذر فتح العمل', 'Could not open this work'));
    }

    /* ── 1. Compact Editorial Hero ── */
    var hero = el('header', { class: 'lf-author-hero' });
    var wash = el('span', { class: 'lf-author-wash', 'aria-hidden': 'true' });
    // Keep the author's identity distinct from decorative artwork.
    var collection = el('div', { class:'lf-author-art', 'aria-hidden':'true' });
    works.slice(0, 3).forEach(function (work) {
      var src = coverOf(work);
      if (!src) return;
      var image = el('img', { alt:'', src:src, decoding:'async', referrerpolicy:'no-referrer' });
      image.addEventListener('error', function () { image.remove(); });
      collection.appendChild(image);
    });
    hero.appendChild(collection);
    var face = portrait(shownName, '', 'is-hero');
    var heading = el('h1', { dir: 'auto', 'data-no-translate': '', text: shownName });
    var subtitle = el('p', { class: 'lf-author-subtitle', text: t('مؤلف', 'Author') });
    hero.append(wash, face, heading, subtitle);
    function showImage(image) {
      setPortrait(face, image);
      wash.style.backgroundImage = 'url("' + image.replace(/"/g, '%22') + '")';
      hero.classList.add('has-image');
    }
    var known = (topAuthors().filter(function (r) { return r.key === authorKey(name); })[0] || {}).image || savedImage(name);
    if (known) showImage(known);

    var topButton = el('button', { type: 'button', class: 'lf-author-top-toggle' });
    function paintTop() {
      var on = inTop(name);
      topButton.setAttribute('aria-pressed', String(on));
      topButton.setAttribute('aria-label', on ? t('في المفضلين', 'In Top authors') : t('أضف للمفضلين', 'Add to Top authors'));
      topButton.replaceChildren(icon(on ? 'check' : 'heart'), el('span', { text: on ? t('في المفضلين', 'In Top') : t('أضف للمفضلين', 'Add to Top') }));
      refreshIcons(topButton);
    }
    topButton.addEventListener('click', function () {
      var image = (face.querySelector('img') || {}).src || '';
      var result = toggleTop(name, image);
      if (result === 'full') toast(t('اخترت 4 مؤلفين. احذف واحدًا من ملفك أولًا.', 'You already have 4 Top authors. Remove one first.'));
      paintTop();
    });
    paintTop();
    var updates = global.LorefyUpdates, followButton = updates ? el('button', { type: 'button', class: 'lf-author-top-toggle lf-author-follow' }) : null;
    function paintFollow() {
      var on = updates.followsAuthor(name);
      followButton.setAttribute('aria-pressed', String(on));
      followButton.setAttribute('aria-label', on ? t('تتابعه لتصلك أعماله الجديدة', 'Following new works') : t('تابِع أعماله الجديدة', 'Follow new works'));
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
    var actionsRow = el('div', { class: 'lf-author-hero-actions' + (followButton ? '' : ' is-single') }, [followButton, topButton]);
    hero.append(actionsRow);

    /* ── 2. Balanced 3-Column Metric Strip (Zero clipping, zero duplication) ── */
    var strip = el('section', { class: 'lf-author-strip', 'aria-label': t('أرقام', 'At a glance') });
    function paintStats() {
      var s = stats(works, library()), avg = averageRating(works);
      var col1 = fact(number(s.works), t(s.works === 1 ? 'عمل' : 'أعمال', s.works === 1 ? 'Work' : 'Works'));
      var col2 = avg > 0
        ? fact(number(avg), t('متوسط', 'Avg'), 'feather')
        : fact(number(s.owned), t('في مكتبتي', 'In library'));
      var col3 = s.from
        ? fact(s.from === s.to ? String(s.from) : s.from + '–' + s.to, t('سنوات النشر', 'Published'))
        : fact(number(s.types.length || 0), t('صيغة', s.types.length === 1 ? 'Format' : 'Formats'));
      strip.replaceChildren(col1, col2, col3);
      refreshIcons(strip);
    }

    /* ── 3. Signature / Essential Work Card ("أبرز أعماله") ABOVE THE FOLD ── */
    var signatureSection = el('section', { class: 'lf-author-section lf-author-signature', hidden: true });
    function paintSignature() {
      var sig = signatureWork(works);
      signatureSection.hidden = !sig;
      if (!sig) return;
      var libMap = library();
      var title = sig.title || sig.en || sig.ar || String(sig.id);
      var metaParts = [typeLabel(sig.type), sig.yr || sig.year, sig.ch ? t(number(sig.ch) + ' فصل', number(sig.ch) + ' ch') : ''].filter(Boolean);
      var score = workScore(sig);
      var art = buildCover(sig, title, !!libMap[String(sig.id)]);
      var card = el('button', { type: 'button', class: 'lf-author-signature-card', onclick: function () { openWork(sig); } }, [
        art,
        el('span', { class: 'lf-author-signature-copy' }, [
          el('strong', { dir: 'auto', 'data-no-translate': '', text: title }),
          metaParts.length ? el('small', { text: metaParts.join(' · ') }) : null,
          score > 0 ? el('span', { class: 'lf-author-signature-score' }, [icon('feather'), el('span', { text: number(score) })]) : null
        ]),
        el('span', { class: 'lf-author-signature-cta', 'aria-hidden': 'true', text: t('استعرض', 'Explore') })
      ]);
      signatureSection.replaceChildren(
        el('header', { class: 'lf-author-section-head' }, [el('h2', { text: t('أبرز أعماله', 'Essential work') })]),
        card
      );
      refreshIcons(signatureSection);
    }

    /* ── 4. Author catalog ── */
    var worksCountPill = el('span', { class: 'lf-author-count-pill' });
    var searchLabel = t('ابحث في أعمال المؤلف', 'Search this author’s works');
    var findWorks = el('input', { class: 'lf-author-find', type: 'search', placeholder: searchLabel, 'aria-label': searchLabel });
    var order = el('select', { class: 'lf-author-order', 'aria-label': t('ترتيب الأعمال', 'Sort works') }, [
      el('option', {value: 'popular', text: t('الأشهر', 'Popular')}),
      el('option', {value: 'top', text: t('الأعلى تقييماً', 'Top rated')}),
      el('option', {value: 'newest', text: t('الأحدث', 'Newest')}),
      el('option', {value: 'oldest', text: t('الأقدم', 'Oldest')}),
      el('option', {value: 'owned', text: t('في مكتبتي', 'In library')})
    ]);
    var discovery = el('div', { class: 'lf-author-catalog-tools' }, [findWorks, order]);
    var found = el('p', { class: 'lf-author-found', role: 'status', hidden: true });
    var chronicle = el('button', { type: 'button', class: 'lf-author-chronicle', text: t('خط زمني', 'Timeline'), 'aria-pressed': 'false' });
    var timeline = false;
    function refreshList() {
      shown = 24;
      paintWorks();
    }
    function setTimeline(active) {
      timeline = active;
      chronicle.setAttribute('aria-pressed', String(active));
      grid.classList.toggle('is-chronicle', active);
    }
    chronicle.addEventListener('click', function () {
      setTimeline(!timeline);
      refreshList();
    });
    findWorks.addEventListener('input', refreshList);
    order.addEventListener('change', function () {
      sortMode = order.value;
      if (sortMode === 'popular' || sortMode === 'top') setTimeline(false);
      refreshList();
    });
    var segment = el('div', { class: 'lf-author-filter', role: 'group', 'aria-label': t('الصيغة', 'Format') });
    var segThumb = el('span', { class: 'lf-author-filter-thumb', 'aria-hidden': 'true' });
    var grid = el('div', { class: 'lf-author-grid-works' });
    var more = el('button', { type: 'button', class: 'lf-author-more', text: t('عرض المزيد', 'Show more') });
    var status = el('p', { class: 'lf-author-status', role: 'status' });
    var worksSection = el('section', { class: 'lf-author-section lf-author-works-section' }, [
      el('header', { class: 'lf-author-section-head' }, [
        el('div', { class: 'lf-author-section-title' }, [el('h2', { text: t('الأعمال', 'Works') }), worksCountPill]),
        chronicle
      ]),
      segment, discovery, found, grid, more, status
    ]);
    more.addEventListener('click', function () { shown += 24; paintWorks(); });

    function positionThumb() {
      var active = segment.querySelector('button[aria-pressed="true"]');
      if (!active || !active.offsetWidth) { segThumb.style.opacity = '0'; return; }
      segThumb.style.opacity = '1';
      segThumb.style.width = active.offsetWidth + 'px';
      segThumb.style.transform = 'translateX(' + active.offsetLeft + 'px)';
    }
    function paintFilter() {
      var types = stats(works).types;
      segment.hidden = types.length < 2;
      if (filter && types.indexOf(filter) < 0) filter = '';
      var buttons = [''].concat(types.slice(0, 5)).map(function (type) {
        var button = el('button', { type: 'button', 'aria-pressed': String(filter === type), text: type ? typeLabel(type) : t('الكل', 'All') });
        button.addEventListener('click', function () {
          filter = type; shown = 24; paintFilter(); paintWorks();
          var cur = segment.querySelector('[aria-pressed="true"]');
          if (cur) cur.focus();
        });
        return button;
      });
      segment.replaceChildren.apply(segment, [segThumb].concat(buttons));
      global.requestAnimationFrame(positionThumb);
    }
    function paintWorks() {
      var libMap = library();
      var base = filter ? works.filter(function (w) { return w.type === filter; }) : works;
      var query = findWorks.value.trim().toLowerCase();
      if (sortMode === 'owned') base = base.filter(function (work) { return libMap[String(work.id)]; });
      if (query) base = base.filter(function (work) {
        return [work.title, work.en, work.ar, work.yr || work.year].join(' ').toLowerCase().includes(query);
      });
      var list = sortWorks(base, timeline && sortMode !== 'newest' ? 'oldest' : sortMode);
      worksCountPill.textContent = number(list.length);
      worksCountPill.hidden = !list.length;
      found.hidden = !works.length || !!list.length;
      found.textContent = t('لا توجد أعمال مطابقة', 'No matching works');
      var entries = [], year;
      list.slice(0, shown).forEach(function (work) {
        var currentYear = String(work.yr || work.year || '');
        if (timeline && year !== currentYear) {
          year = currentYear;
          entries.push(el('h3', {class: 'lf-author-era', text: year || t('بلا تاريخ', 'Undated')}));
        }
        entries.push(workTile(work, openWork, libMap));
      });
      grid.replaceChildren.apply(grid, entries);
      more.hidden = shown >= list.length;
      refreshIcons(grid);
    }

    /* ── 6. About + Unified Compact Rating (5 Feathers) & Reader Sentiment ── */
    var about = el('section', { class: 'lf-author-about', hidden: true });
    var votes = null, voting = false, touched = false, signedIn = !!(global.LorefyBackend && global.LorefyBackend.user && global.LorefyBackend.user.id);
    var likeButton = el('button', { type: 'button', class: 'lf-author-vote is-like' });
    var dislikeButton = el('button', { type: 'button', class: 'lf-author-vote is-dislike' });
    var meter = el('div', { class: 'lf-author-vote-meter', 'aria-hidden': 'true', hidden: true }, [el('span', { class: 'lf-author-vote-fill' })]);
    var badge = el('span', { class: 'lf-author-controversy', hidden: true }, [icon('flame'), el('span', { text: t('مثير للجدل', 'Divisive') })]);
    var voteNote = el('p', { class: 'lf-author-vote-note', role: 'status' });
    var ratingTag = el('span', { class: 'lf-author-rate-tag' });
    function updateRatingTag(score) {
      var word = ratingWord(score);
      ratingTag.textContent = word;
      ratingTag.hidden = !word;
    }
    updateRatingTag(rating(name));
    var featherRow = stars(name, updateRatingTag);
    var verdict = el('section', { class: 'lf-author-verdict', 'aria-label': t('تقييمك ورأي القراء', 'Your rating and readers’ verdict') }, [
      el('div', { class: 'lf-author-rate' }, [
        el('div', { class: 'lf-author-rate-head' }, [
          el('span', { class: 'lf-author-rate-label', text: t('تقييمك للمؤلف', 'Your rating') }),
          ratingTag
        ]),
        featherRow
      ]),
      el('div', { class: 'lf-author-verdict-divider' }),
      el('header', { class: 'lf-author-verdict-head' }, [el('h2', { text: t('رأي القراء', 'Readers’ verdict') }), badge]),
      el('div', { class: 'lf-author-votes' }, [likeButton, dislikeButton]), meter, voteNote
    ]);
    function paintVotes() {
      var v = votes || { likes: 0, dislikes: 0, mine: 0 }, summary = verdictOf(v.likes, v.dislikes);
      [[likeButton, 1, 'thumbs-up', v.likes, t('أعجبني', 'Like')], [dislikeButton, -1, 'thumbs-down', v.dislikes, t('لم يعجبني', 'Dislike')]].forEach(function (row) {
        var button = row[0];
        button.setAttribute('aria-pressed', String(v.mine === row[1]));
        button.setAttribute('aria-label', row[4] + (votes ? '، ' + number(row[3]) : ''));
        button.replaceChildren(icon(row[2]), el('span', { text: row[4] }), votes ? el('strong', { text: number(row[3]) }) : '');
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
        if (data && view.page.isConnected && !touched) { votes = cleanVotes(data); paintVotes(); }
      }, function () {});
    }

    /* ── 7. Similar Authors Discovery Rail ── */
    var similarSection = el('section', { class: 'lf-author-section lf-author-similar', hidden: true });
    var simObs = global.IntersectionObserver ? new global.IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var faceNode = entry.target, aName = faceNode.dataset.author;
        simObs.unobserve(faceNode);
        info(aName).then(function (d) { if (d && d.image && view.page.isConnected) setPortrait(faceNode, d.image); }, function () {});
      });
    }, { rootMargin: '120px' }) : null;
    function paintSimilar() {
      if (simObs) simObs.disconnect();
      var peers = similarAuthors(name, works, global.LorefyMangaData || [], 8);
      similarSection.hidden = !peers.length;
      if (!peers.length) return;
      var rail = el('div', { class: 'lf-author-similar-rail' }, peers.map(function (peer) {
        var faceNode = portrait(displayName(peer.name), savedImage(peer.name), 'is-peer');
        if (simObs && !faceNode.querySelector('img')) { faceNode.dataset.author = peer.name; simObs.observe(faceNode); }
        return el('button', { type: 'button', class: 'lf-author-peer', onclick: function () { open(peer.name); } }, [
          faceNode,
          el('strong', { dir: 'auto', 'data-no-translate': '', text: displayName(peer.name) }),
          el('small', { text: peer.type ? typeLabel(peer.type) : t(number(peer.count) + ' أعمال', peer.count + ' works') })
        ]);
      }));
      similarSection.replaceChildren(
        el('header', { class: 'lf-author-section-head' }, [el('h2', { text: t('مؤلفون مشابهون', 'Similar authors') })]),
        rail
      );
    }

    function paintAll() { paintStats(); paintSignature(); paintFilter(); paintWorks(); paintSimilar(); }

    var community = el('details', {class: 'lf-author-community'}, [
      el('summary', {text: t('رأي القرّاء وتقييمك', 'Reader votes and your rating')}), verdict
    ]);
    body.append(hero, strip, signatureSection, worksSection, about, community, similarSection);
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
      var origLatin = '';
      if (localName && localName !== shownName) {
        displayHeading = localName;
        heading.textContent = localName;
        view.title.textContent = localName;
        origLatin = shownName;
      }
      var years = data.born ? data.born + (data.died ? '–' + data.died : '') : '';
      var role = data.descriptions[lang] || (data.jobs[0] && data.jobs[0][lang]) || '';
      var metaLine = [origLatin, role, years].filter(Boolean).join(' · ');
      if (metaLine) subtitle.textContent = metaLine;
      if (data.image) {
        showImage(data.image);
        rememberImage(name, data.image);
      }
      var useArabicBio = !en() && !!data.arExtract;
      var bioText = useArabicBio ? data.arExtract : data.extract;
      if (!bioText) return;
      var bio = el('p', { class: 'lf-author-bio', lang: useArabicBio ? 'ar' : 'en', dir: useArabicBio ? 'rtl' : 'ltr', text: bioText });
      var toggle = el('button', { type: 'button', class: 'lf-author-bio-more', 'aria-expanded': 'false', text: t('المزيد', 'More') });
      toggle.addEventListener('click', function () {
        var isOpen = bio.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(isOpen)); toggle.textContent = isOpen ? t('أقل', 'Less') : t('المزيد', 'More');
      });
      var factsChips = [];
      if (data.country && data.country[lang]) factsChips.push(data.country[lang]);
      if (data.born) factsChips.push(t('مواليد ' + data.born, 'Born ' + data.born));
      if (data.died) factsChips.push(t('توفي ' + data.died, 'Died ' + data.died));
      var wikiHost = useArabicBio ? 'ar' : 'en';
      var wikiSlug = useArabicBio ? data.arTitle : data.title;
      var sourceLink = wikiSlug ? el('a', {
        class: 'lf-author-source',
        href: 'https://' + wikiHost + '.wikipedia.org/wiki/' + encodeURIComponent(wikiSlug.replace(/ /g, '_')),
        target: '_blank', rel: 'noopener noreferrer',
        text: useArabicBio ? 'ويكيبيديا العربية · CC BY-SA' : 'Wikipedia · CC BY-SA'
      }) : null;
      about.replaceChildren(
        el('header', { class: 'lf-author-section-head' }, [el('h2', { text: t('عن المؤلف', 'About') })]),
        el('div', { class: 'lf-author-about-card' }, [
          factsChips.length ? el('div', { class: 'lf-author-about-chips' }, factsChips.map(function (c) { return el('span', { class: 'lf-author-chip', text: c }); })) : null,
          (!en() && !useArabicBio) ? el('p', { class: 'lf-author-bio-note', text: 'من ويكيبيديا الإنجليزية' }) : null,
          bio,
          el('footer', { class: 'lf-author-about-foot' }, [toggle, sourceLink])
        ])
      );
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
      var face = portrait(displayName(author.name), author.image || savedImage(author.name));
      if (!author.image) info(author.name).then(function (data) { if (data && data.image) { setPortrait(face, data.image); rememberImage(author.name, data.image); } });
      return el('button', { type: 'button', class: 'lf-profile-top-author', 'aria-label': displayName(author.name) + (score ? '، ' + t(score + ' من 5', score + ' of 5') : ''), onclick: function () { open(author.name); } }, [
        face, el('strong', { dir: 'auto', 'data-no-translate': '', text: displayName(author.name) }),
        score ? el('span', { class: 'lf-profile-top-author-score', 'aria-hidden': 'true' }, feathers(score)) : null
      ]);
    }));
    refreshIcons(row);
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
    // Photos load only for rows on screen: each lookup is several requests, cached per author by info().
    var faces = global.IntersectionObserver ? new global.IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var face = entry.target, name = face.dataset.author;
        faces.unobserve(face);
        info(name).then(function (data) { if (data && data.image) setPortrait(face, data.image); }, function () {});
      });
    }, { rootMargin: '120px' }) : null;
    function paint() {
      if (faces) faces.disconnect();
      var chosen = topAuthors(), rows = candidates(input.value.trim());
      note.textContent = t('اختر حتى 4 مؤلفين · ', 'Pick up to 4 · ') + number(chosen.length) + '/4';
      list.replaceChildren.apply(list, rows.length ? rows.map(function (row) {
        var on = chosen.some(function (c) { return c.key === row.key; }), score = rating(row.name);
        var face = portrait(displayName(row.name), (chosen.filter(function (c) { return c.key === row.key; })[0] || {}).image || savedImage(row.name), 'is-small');
        if (faces && !face.querySelector('img')) { face.dataset.author = row.name; faces.observe(face); }
        var button = el('button', { type: 'button', class: 'lf-author-picker-row', 'aria-pressed': String(on), 'data-key': row.key }, [
          face,
          el('span', { class: 'lf-author-search-copy' }, [el('strong', { dir: 'auto', 'data-no-translate': '', text: displayName(row.name) }), score ? el('small', { class: 'lf-profile-top-author-score', 'aria-label': t(score + ' من 5', score + ' of 5') }, feathers(score)) : el('small', { text: t('بدون تقييم', 'Not rated') })]),
          el('span', { class: 'lf-author-picker-check', 'aria-hidden': 'true' }, [icon(on ? 'check-circle-2' : 'circle')])
        ]);
        button.addEventListener('click', function () {
          if (toggleTop(row.name) === 'full') toast(t('اخترت 4 مؤلفين بالفعل', 'You already picked 4'));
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

  return Object.assign(api, { open: open, returnFromWork: returnFromWork, openPicker: openPicker, SearchMatch: SearchMatch, rating: rating, setRating: setRating,
    topAuthors: topAuthors, toggleTop: toggleTop, info: info, syncProfile: syncProfile, candidates: candidates, initials: initials });
});
