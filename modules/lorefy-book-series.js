(function (root) {
  'use strict';
  // Book series order and awards from Wikidata (uploads/lorefy-series-catalog.js), loaded on demand.
  var AWARDS = {
    hugo: ['جائزة هوغو', 'Hugo Award'], nebula: ['جائزة نيبولا', 'Nebula Award'],
    'world-fantasy': ['جائزة الفانتازيا العالمية', 'World Fantasy Award'], 'locus-fantasy': ['جائزة لوكس للفانتازيا', 'Locus Award'],
    'locus-sf': ['جائزة لوكس للخيال العلمي', 'Locus Award'], clarke: ['جائزة آرثر سي كلارك', 'Arthur C. Clarke Award']
  };
  var loading = {}, index = null;
  function inject(name, src) {
    if (root[name]) return Promise.resolve(root[name]);
    if (loading[name]) return loading[name];
    loading[name] = new Promise(function (resolve) {
      var script = root.document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = function () { resolve(root[name] || null); };
      script.onerror = function () { loading[name] = null; resolve(null); };
      root.document.head.appendChild(script);
    });
    return loading[name];
  }
  function load(src) { return inject('LorefySeriesCatalog', src || 'uploads/lorefy-series-catalog.js?v=20261203-comic-publishers-v1'); }
  // Comic series and their numbered volumes (tools/import-openlibrary-comic-volumes.cjs).
  function loadComics() { return inject('LorefyComicSeries', 'uploads/lorefy-comic-series.js?v=20261203-comic-publishers-v1'); }
  function isComic(work) { return /^(?:كوميكس|comics?)$/i.test(String(work && work.type || '')); }
  function identityApi() { return root.LorefyCatalogIdentity || (typeof require === 'function' ? require('./lorefy-catalog-identity') : null); }
  function buildIndex(data) {
    var byWork = {}, byTitle = {}, identity = identityApi();
    Object.keys(data.series || {}).forEach(function (sid) {
      var series = data.series[sid];
      series[2].forEach(function (entry) {
        (byWork[entry[1]] = byWork[entry[1]] || []).push(sid);
        // Curated copies are often titled "Mistborn: The Final Empire" instead of "The Final Empire".
        if (identity) [entry[2], series[0] + ' ' + entry[2]].forEach(function (title) {
          var key = identity.canonicalWorkKey(title);
          (byTitle[key] = byTitle[key] || []).push([sid, entry[1]]);
        });
      });
    });
    return { byWork: byWork, byTitle: byTitle };
  }
  function ids(work, aliases) {
    var out = [String(work.id)].concat((work._catalogMergedIds || []).map(String));
    Object.keys(aliases || {}).forEach(function (alias) { if (String(aliases[alias]) === String(work.id)) out.push(alias); });
    return out;
  }
  // The longest series a work belongs to (Discworld over a Rincewind sub-series) and its awards.
  function lookup(data, work, aliases) {
    if (!data || !work) return null;
    if (!index || index.data !== data) index = Object.assign({ data: data }, buildIndex(data));
    var keys = ids(work, aliases), sid = null, current = null, awards = [], identity = identityApi();
    // A series' own record (wd-Q…) shows its volumes without a current one; its title would match "<series>, Vol. 1".
    var own = work.wikidataId && data.series[work.wikidataId] ? String(work.wikidataId) : null;
    if (!own && identity && work.title && work.auth && !keys.some(function (key) { return index.byWork[key]; })) {
      (index.byTitle[identity.canonicalWorkKey(work.title)] || []).forEach(function (hit) {
        if (identity.normalizeText(data.series[hit[0]][3] || '') === identity.normalizeText(work.auth)) keys.push(hit[1]);
      });
    }
    keys.forEach(function (key) {
      (index.byWork[key] || []).forEach(function (candidate) {
        if (!sid || data.series[candidate][2].length > data.series[sid][2].length) { sid = candidate; current = key; }
      });
      (data.awards && data.awards[key] || []).forEach(function (award) { if (awards.indexOf(award) < 0) awards.push(award); });
    });
    if (own) { sid = own; current = null; }
    if (!sid && !awards.length) return null;
    var series = sid && data.series[sid];
    return {
      id: sid, title: series && series[0], titleAr: series && series[1], current: current, awards: awards,
      entries: series ? series[2].map(function (e) { return { n: e[0], id: e[1], title: e[2], year: e[3], cover: e[4] }; }) : []
    };
  }
  function find(id) {
    var aliases = root.LorefyCatalogAliases || {}, canonical = String(aliases[id] || id);
    return (root.LorefyMangaData || []).find(function (w) { return w && (String(w.id) === canonical || String(w.id) === String(id)); });
  }
  function Section(props) {
    var React = root.React, h = React.createElement, en = props.language === 'en', comic = isComic(props.work);
    var state = React.useState((comic ? root.LorefyComicSeries : root.LorefySeriesCatalog) || null), data = state[0], set = state[1];
    React.useEffect(function () {
      var live = true;
      if (!data) (comic ? loadComics() : load()).then(function (value) { if (live && value) set(value); });
      return function () { live = false; };
    }, []);
    var info = lookup(data, props.work, root.LorefyCatalogAliases);
    if (!info) return null;
    var position = info.entries.findIndex(function (e) { return e.id === info.current; });
    function open(entry) {
      var work = find(entry.id);
      if (work) return props.onOpen(work);
      var loader = root.LorefyCatalogLoader;
      if (loader && loader.loadWorks) loader.loadWorks([entry.id]).then(function () { var loaded = find(entry.id); if (loaded) props.onOpen(loaded); });
    }
    var unit = comic ? (en ? 'Vol. ' : 'المجلد ') : (en ? 'Book ' : 'الجزء ');
    function label(entry, i) {
      if (i === position) return (en ? (comic ? 'This volume · ' : 'This book · ') : (comic ? 'هذا المجلد · ' : 'هذا الجزء · ')) + unit + entry.n;
      if (position >= 0 && i === position + 1) return (en ? 'Up next · ' : 'التالي · ') + unit + entry.n;
      // On the series' own page the first volume is where to start.
      if (position < 0 && i === 0) return (en ? 'Start here · ' : 'ابدأ من هنا · ') + unit + entry.n;
      return unit + entry.n;
    }
    var name = en ? info.title : info.titleAr || info.title;
    return h('section', { className: 'lf-work-relations lf-book-series', dir: en ? 'ltr' : 'rtl', 'aria-label': en ? 'Series and awards' : 'السلسلة والجوائز' },
      h('header', null, h('h2', null, info.id ? (en ? 'Series: ' : 'السلسلة: ') : (en ? 'Awards' : 'الجوائز'), info.id ? h('bdi', { 'data-no-translate': '1' }, name) : null),
        h('a', { href: 'https://www.wikidata.org/wiki/' + (info.id || props.work.wikidataId || 'Wikidata:Main_Page'), target: '_blank', rel: 'noopener noreferrer', 'aria-label': en ? 'Source: Wikidata' : 'المصدر: Wikidata' }, 'Wikidata')),
      info.awards.length ? h('p', { className: 'lf-book-awards' }, (en ? 'Won the ' : 'حائز على ') + info.awards.map(function (a) { return (AWARDS[a] || [a, a])[en ? 1 : 0]; })
        .filter(function (v, i, all) { return all.indexOf(v) === i; }).join(en ? ', ' : '، ')) : null,
      info.entries.length ? h('div', { className: 'lf-work-relations-list' }, info.entries.map(function (entry, i) {
        return h('button', { type: 'button', key: entry.id, className: 'lf-work-relation', 'aria-current': i === position ? 'true' : undefined, onClick: function () { if (i !== position) open(entry); } },
          entry.cover ? h('img', { src: entry.cover, alt: '', loading: 'lazy', decoding: 'async' }) : h('span', { className: 'lf-work-relation-cover', 'aria-hidden': true }),
          h('span', { className: 'lf-work-relation-copy' }, h('small', null, label(entry, i)), h('strong', { dir: 'auto', 'data-no-translate': '1' }, entry.title),
            entry.year ? h('span', { className: 'lf-work-relation-year' }, entry.year) : null),
          props.Chevron && i !== position ? h(props.Chevron, { size: 18, 'aria-hidden': true }) : h('span', { 'aria-hidden': true }));
      })) : null);
  }
  // Project Gutenberg number for a work (uploads/lorefy-free-reads.js), through merged ids and aliases.
  function gutenbergFor(data, work, aliases) {
    if (!work) return 0;
    if (work.gutenberg > 0) return Number(work.gutenberg);
    var works = data && data.works || {}, hit = ids(work, aliases).find(function (key) { return works[key] > 0; });
    return hit ? Number(works[hit]) : 0;
  }
  function FreeRead(props) {
    var React = root.React, h = React.createElement, en = props.language === 'en';
    var state = React.useState(root.LorefyFreeReads || null), data = state[0], set = state[1];
    var known = props.work && props.work.gutenberg > 0;
    React.useEffect(function () {
      var live = true;
      if (!data && !known) inject('LorefyFreeReads', 'uploads/lorefy-free-reads.js?v=20261203-comic-publishers-v1').then(function (value) { if (live && value) set(value); });
      return function () { live = false; };
    }, []);
    var pg = gutenbergFor(data, props.work, root.LorefyCatalogAliases);
    if (!pg) return null;
    return h('a', { className: 'lf-free-read', href: 'https://www.gutenberg.org/ebooks/' + pg, target: '_blank', rel: 'noopener noreferrer', dir: en ? 'ltr' : 'rtl' },
      h('strong', null, en ? 'Read free' : 'اقرأ مجانًا'),
      h('span', null, en ? 'Public domain · Project Gutenberg' : 'ملكية عامة · Project Gutenberg'));
  }
  var shelvesLoaded = false;
  // Explore's series and award shelves: a small build-time file (tools/build-runtime-catalog.js) of ready works.
  function ensureShelves() {
    if (shelvesLoaded || !root.fetch || !root.LorefyCatalogUpdater) return;
    shelvesLoaded = true;
    root.fetch('uploads/lorefy-book-shelves.json?v=20261203-comic-publishers-v1').then(function (r) { if (!r.ok) throw new Error('shelves'); return r.json(); })
      .then(function (rows) {
        var known = new Set((root.LorefyMangaData || []).map(function (w) { return w && String(w.id); }));
        var fresh = (Array.isArray(rows) ? rows : []).filter(function (w) { return w && w.id && !known.has(String(w.id)); });
        if (fresh.length) root.LorefyCatalogUpdater.applyDelta({ schema: 1, upserts: fresh }, { cache: false, canonicalize: false });
      }).catch(function () { shelvesLoaded = false; });
  }
  var api = { load: load, ensureShelves: ensureShelves, lookup: lookup, gutenbergFor: gutenbergFor, Section: Section, FreeRead: FreeRead };
  root.LorefyBookSeries = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
