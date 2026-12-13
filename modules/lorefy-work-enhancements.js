/* Progressive Work Detail enhancements (v6 — Apple Books / App Store + Reader Native):
   1. Apple Subtraction guards (quiet empty chrome, clean cover-edition captions)
   2. Sticky Collapsing Liquid Glass Navbar (.lf-work-sticky-bar)
   3. App Store Horizontal Info Strip (.lf-work-info-strip) + Taste Match Badge (.lf-work-taste-badge)
   4. Live Cast Carousel inside Overview (.lf-work-cast-rail) linking to Rate & Top-10 Studios
   5. Mood & Pacing Tags (.lf-work-moods) in Overview & Review Composer
   6. Embedded Work Quotes Card (.lf-work-quotes-card) synced live with Reading Diary
   7. Re-read Counter & Start/Finish Dates (.lf-work-reread-box) inside Status Sheet & Overview
   8. App Store Rating Histogram + Spoiler-free / Top-rated / Dislikes (0) Review Filter
   9. Visual score fill bars (.lf-score-bar), Reading Pace, Bulk Chapter Read & Apple Music Share Card Bridge */
(function (global, doc) {
  'use strict';

  var DIARY_KEY = 'lorefy.user.readingDiary.v1';
  var PROGRESS_KEY = 'lorefy.user.progress.v2';
  var LEGACY_PROGRESS_KEY = 'lorefy.readingProgress.v1';
  var PREFS_KEY = 'lorefy.user.preferences.v2';
  var IDENTITY_KEY = 'lorefy.identity.v1';
  // The lorefy.user. prefix keeps these with their account: synced, and cleared on sign-out.
  var MOODS_KEY = 'lorefy.user.workMoods.v1';
  var REREAD_KEY = 'lorefy.user.workReread.v1';
  var castCache = new Map();

  var MOOD_DEFS = [
    { id: 'dark', ar: 'مظلم', en: 'Dark' },
    { id: 'hype', ar: 'حماسي', en: 'Hype' },
    { id: 'emotional', ar: 'عاطفي', en: 'Emotional' },
    { id: 'twists', ar: 'تقلّب أحداث', en: 'Plot twists' },
    { id: 'world', ar: 'بناء عالم عميق', en: 'Deep world' },
    { id: 'slowburn', ar: 'بطيء البناء', en: 'Slow burn' }
  ];

  function isEn() {
    return doc && doc.documentElement && doc.documentElement.lang === 'en';
  }
  function uiText(ar, en) {
    return isEn() ? en : ar;
  }
  function arabicCount(n, one, two, few, many) {
    return n === 1 ? one : n === 2 ? two : n + ' ' + (n % 100 >= 3 && n % 100 <= 10 ? few : many);
  }
  function el(tag, attrs, children) {
    var node = doc.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'text') node.textContent = String(v);
        else if (k === 'class') node.className = String(v);
        else if (k === 'hidden') node.hidden = !!v;
        else node.setAttribute(k, String(v));
      });
    }
    (Array.isArray(children) ? children : [children]).filter(Boolean).forEach(function (child) {
      node.appendChild(typeof child === 'string' ? doc.createTextNode(child) : child);
    });
    return node;
  }
  function icon(name, size) {
    var i = doc.createElement('i');
    i.setAttribute('data-lucide', name);
    i.setAttribute('aria-hidden', 'true');
    if (size) { i.style.width = size + 'px'; i.style.height = size + 'px'; }
    return i;
  }
  function hydrate(root) {
    try {
      if (global.lucide && typeof global.lucide.createIcons === 'function') {
        global.lucide.createIcons(root ? { nodes: [root] } : undefined);
      }
    } catch (e) {}
  }
  function readJson(key, fallback) {
    try {
      var raw = global.localStorage && global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function writeJson(key, value) {
    try {
      if (global.localStorage && typeof global.localStorage.setItem === 'function') {
        global.localStorage.setItem(key, JSON.stringify(value));
        return true;
      }
    } catch (e) {}
    return false;
  }
  function toast(msg) {
    try {
      if (global.LorefyUI && typeof global.LorefyUI.toast === 'function') global.LorefyUI.toast(msg);
    } catch (e) {}
  }
  function flashConfirm(btn, doneLabel) {
    if (!btn || !btn.isConnected) return;
    var label = btn.querySelector('span') || btn;
    var prev = label.textContent;
    btn.classList.add('is-lf-confirmed');
    label.textContent = doneLabel;
    global.setTimeout(function () {
      if (!btn.isConnected) return;
      btn.classList.remove('is-lf-confirmed');
      label.textContent = prev;
    }, 1500);
  }

  function findCatalogWork(workId, title) {
    if (!Array.isArray(global.LorefyMangaData)) return null;
    var i, item;
    if (workId) {
      for (i = 0; i < global.LorefyMangaData.length; i++) {
        item = global.LorefyMangaData[i];
        if (item && String(item.id) === String(workId)) return item;
      }
    }
    if (title) {
      var target = String(title).trim().toLowerCase();
      for (i = 0; i < global.LorefyMangaData.length; i++) {
        item = global.LorefyMangaData[i];
        if (!item) continue;
        if (String(item.title || '').trim().toLowerCase() === target || String(item.ar || '').trim().toLowerCase() === target) {
          return item;
        }
      }
    }
    return null;
  }

  function currentWorkContext(page) {
    var params = new URLSearchParams(global.location ? global.location.search : '');
    var titleEl = page && page.querySelector('.lf-detail-content h1');
    var title = titleEl ? titleEl.textContent.trim() : '';
    var chapterSec = page && page.querySelector('.lf-chapter-section[data-work-id]');
    var workId = String(params.get('novel') || params.get('work') || (chapterSec && chapterSec.getAttribute('data-work-id')) || '').trim();
    var workObj = findCatalogWork(workId, title);
    if (!workId && workObj && workObj.id) workId = String(workObj.id);
    var posterImg = page && page.querySelector('.lf-detail-content .lf-work-poster img, .lf-detail-content img.lf-work-poster');
    var formatEl = page && page.querySelector('.lf-detail-content .lf-work-format');
    var authorEl = page && page.querySelector('.lf-detail-content .lf-work-author-name, .lf-detail-content .lf-work-creator');
    var ratingEl = page && page.querySelector('.lf-detail-content .lf-work-rating-value');
    var dislikeEl = page && page.querySelector('.lf-detail-content .lf-work-dislike-badge');
    var storyEl = page && page.querySelector('.lf-detail-content .lf-story-copy');
    var dislikeCount = dislikeEl ? Math.max(0, parseInt(dislikeEl.getAttribute('data-dislike-count') || '0', 10) || 0) : 0;
    var image = posterImg ? (posterImg.getAttribute('src') || '') : (workObj && (workObj.cover || workObj.image) || '');
    var isNovel = /رواية|كتاب|novel|book/i.test(formatEl ? formatEl.textContent : workObj && workObj.type || '');
    var ratingVal = ratingEl ? parseFloat(String(ratingEl.textContent || '').replace(/[^\d.]/g, '')) : 0;
    var progress = readJson(PROGRESS_KEY, null) || readJson(LEGACY_PROGRESS_KEY, {}) || {};
    var progEntry = workId && progress[workId];
    var chapter = Number(progEntry && typeof progEntry === 'object' ? (progEntry.chapter || progEntry.ch || 0) : progEntry || 0);
    return {
      workId: workId,
      work: workObj,
      title: title,
      author: authorEl ? authorEl.textContent.trim() : (workObj && (workObj.auth || workObj.author) || ''),
      image: image,
      format: formatEl ? formatEl.textContent.trim() : '',
      synopsis: storyEl ? storyEl.textContent.trim() : '',
      rating: Number.isFinite(ratingVal) && ratingVal > 0 ? ratingVal : 0,
      dislikes: dislikeCount,
      isNovel: isNovel,
      chapter: Number.isFinite(chapter) && chapter > 0 ? Math.floor(chapter) : null
    };
  }

  /* ------------------------------------------------------------------------
     0. Apple Subtraction Guards (Quiet Empty Chrome + Clean Cover Captions)
     ------------------------------------------------------------------------ */
  function enhanceEmptyChrome(page) {
    var votes = page.querySelector('.lf-work-votes');
    if (votes) {
      var hasMeter = !!votes.querySelector('.lf-work-vote-meter');
      var note = votes.querySelector('.lf-work-vote-note');
      var isGuestPrompt = !hasMeter && note && /سجّل دخولك|Sign in to vote/i.test(note.textContent || '');
      if (isGuestPrompt) votes.setAttribute('data-guest-quiet', '1');
      else votes.removeAttribute('data-guest-quiet');
    }

    var logHead = page.querySelector('.lf-work-log-heading');
    if (logHead) {
      var hasCheckpoint = !!page.querySelector('.lf-work-log-checkpoint');
      var rateStrong = logHead.querySelector('.lf-work-personal-rating strong');
      var unrated = !rateStrong || /لم تقيّم بعد|Not rated yet/i.test(rateStrong.textContent || '');
      if (!hasCheckpoint && unrated) logHead.setAttribute('data-empty-log', '1');
      else logHead.removeAttribute('data-empty-log');
    }

    var readers = page.querySelector('.lf-work-readers');
    if (readers) {
      var hasItems = readers.querySelectorAll('.lf-work-reader-item').length > 0;
      if (!hasItems) readers.setAttribute('data-empty-readers', '1');
      else readers.removeAttribute('data-empty-readers');
    }

    var coverNodes = doc.querySelectorAll('.lf-cover-studio-meta, .lf-cover-studio-details');
    Array.prototype.forEach.call(coverNodes, function (node) {
      var raw = String(node.textContent || '');
      if (!/بيانات الطبعة غير متوفرة|Edition not provided|المصدر غير متوفر|Source not provided/.test(raw)) return;
      var cleaned = raw
        .replace(/\s*·\s*(بيانات الطبعة غير متوفرة|Edition not provided)/g, '')
        .replace(/(بيانات الطبعة غير متوفرة|Edition not provided)\s*·?\s*/g, '')
        .replace(/(المصدر غير متوفر|Source not provided)\s*·?\s*/g, '')
        .trim();
      if (cleaned !== raw) {
        if (node.firstChild && node.firstChild.nodeType === 3) node.firstChild.nodeValue = cleaned;
        else node.textContent = cleaned;
      }
    });
  }

  /* ------------------------------------------------------------------------
     1. Taste Match Badge (computeTasteMatch + .lf-work-taste-badge)
     ------------------------------------------------------------------------ */
  function computeTasteMatch(work, prefs, rating) {
    prefs = prefs || {};
    work = work || {};
    var score = 58;
    var hasSignal = false;
    var picked = Array.isArray(prefs.formats) ? prefs.formats : [];
    if (global.LorefyTasteMix) picked = Array.from(global.LorefyTasteMix.types(picked));
    var formats = picked.map(function (f) { return String(f || '').toLowerCase(); });
    // Readers save Arabic genres, the catalog is in English: compare one language.
    var label = global.LorefyExploreStudio && global.LorefyExploreStudio.genreLabel;
    function genreKey(g) { return String((label ? label(g, 'en') : g) || '').toLowerCase(); }
    var genres = Array.isArray(prefs.genres) ? prefs.genres.map(genreKey) : [];
    var workType = String(work.type || work.format || '').toLowerCase();
    if (workType && formats.some(function (f) { return f && workType.indexOf(f) >= 0; })) {
      score += 18;
      hasSignal = true;
    }
    var workGenres = [];
    if (Array.isArray(work.genres)) workGenres = workGenres.concat(work.genres);
    if (Array.isArray(work.g)) workGenres = workGenres.concat(work.g);
    if (Array.isArray(work.tags)) workGenres = workGenres.concat(work.tags);
    var genreHits = 0;
    workGenres.forEach(function (wg) {
      var low = genreKey(wg);
      if (low && genres.some(function (g) { return g && (low.indexOf(g) >= 0 || g.indexOf(low) >= 0); })) genreHits++;
    });
    if (genreHits > 0) {
      score += Math.min(22, genreHits * 11);
      hasSignal = true;
    }
    // A public rating alone says nothing about this reader's taste.
    if (!hasSignal) return null;
    var r = Number(rating) || Number(work.r) || 0;
    if (r > 0) score += Math.round((Math.min(5, r) / 5) * 18);
    return Math.max(62, Math.min(99, Math.round(score)));
  }

  function enhanceTasteMatch(page, ctx) {
    var pair = page.querySelector('.lf-work-metric-pair');
    if (!pair) return;
    var prefs = readJson(PREFS_KEY, null) || readJson('lorefy.user.preferences.v1', null) || {};
    var workObj = Object.assign({ format: ctx.format }, ctx.work || {});
    var pct = computeTasteMatch(workObj, prefs, ctx.rating);
    var badge = pair.querySelector('.lf-work-taste-badge');
    if (!pct) {
      if (badge) badge.remove();
      return;
    }
    var sig = pct + ':' + (isEn() ? 'en' : 'ar');
    if (badge && badge.getAttribute('data-taste-sig') === sig) return;
    if (!badge) {
      badge = el('span', { class: 'lf-work-taste-badge' });
      pair.appendChild(badge);
    }
    badge.setAttribute('data-taste-sig', sig);
    badge.textContent = uiText('توافق ' + pct + '%', pct + '% match');
  }

  /* ------------------------------------------------------------------------
     2. Apple Sticky Collapsing Liquid Glass Navbar (.lf-work-sticky-bar)
     ------------------------------------------------------------------------ */
  function enhanceStickyHeader(page, ctx) {
    if (!ctx.title) return;
    var host = page.querySelector('.lf-work-sticky-host');
    if (!host) {
      var backBtn = el('button', {
        type: 'button',
        class: 'lf-work-sticky-back',
        'aria-label': uiText('رجوع', 'Back')
      }, [icon(isEn() ? 'chevron-left' : 'chevron-right', 18)]);
      backBtn.addEventListener('click', function () {
        var orig = page.querySelector('.lf-navigation-back');
        if (orig && typeof orig.click === 'function') orig.click();
      });

      var coverImg = el('img', { class: 'lf-work-sticky-cover', alt: '', decoding: 'async' });
      var titleSpan = el('span', { class: 'lf-work-sticky-title', dir: 'auto' });
      var ctaBtn = el('button', { type: 'button', class: 'lf-work-sticky-cta' });
      ctaBtn.addEventListener('click', function () {
        var orig = page.querySelector('.lf-chapter-quick-add');
        if (orig && typeof orig.click === 'function') orig.click();
      });

      var bar = el('div', { class: 'lf-work-sticky-bar', inert: '' }, [
        backBtn,
        el('div', { class: 'lf-work-sticky-id' }, [coverImg, titleSpan]),
        ctaBtn
      ]);
      host = el('div', { class: 'lf-work-sticky-host' }, [bar]);
      page.insertBefore(host, page.firstChild || null);
      hydrate(host);
    }

    var coverNode = host.querySelector('.lf-work-sticky-cover');
    var titleNode = host.querySelector('.lf-work-sticky-title');
    var ctaNode = host.querySelector('.lf-work-sticky-cta');
    if (coverNode) {
      if (ctx.image) { coverNode.src = ctx.image; coverNode.hidden = false; }
      else coverNode.hidden = true;
    }
    if (titleNode && titleNode.textContent !== ctx.title) titleNode.textContent = ctx.title;
    var primaryAdd = page.querySelector('.lf-chapter-quick-add');
    var ctaText = primaryAdd ? String(primaryAdd.textContent || '').trim() : uiText('إضافة للقائمة', 'Add to list');
    if (ctaNode && ctaNode.textContent !== ctaText) ctaNode.textContent = ctaText;

    if (!page._lfStickyBound) {
      page._lfStickyBound = true;
      var ticking = false;
      page.addEventListener('scroll', function () {
        if (ticking) return;
        ticking = true;
        global.requestAnimationFrame(function () {
          ticking = false;
          var barEl = page.querySelector('.lf-work-sticky-bar');
          if (!barEl) return;
          var show = page.scrollTop > 220;
          barEl.classList.toggle('is-visible', show);
          barEl.toggleAttribute('inert', !show);
        });
      }, { passive: true });
    }
  }

  /* ------------------------------------------------------------------------
     3. App Store Horizontal Info Strip (.lf-work-info-strip)
     ------------------------------------------------------------------------ */
  function enhanceInfoStrip(page, ctx) {
    var storyPanel = page.querySelector('.lf-work-story-panel');
    if (!storyPanel || !ctx.title) return;

    var cells = [];
    if (ctx.rating > 0) {
      cells.push({ label: uiText('التقييم', 'RATING'), value: ctx.rating.toFixed(1), sub: uiText('من 5', 'out of 5'), rating: true });
    }
    if (ctx.dislikes > 0) cells.push({ label: uiText('دس لايك', 'DISLIKES'), value: String(ctx.dislikes), sub: uiText('تقييم 0', '0 rating'), dislike: true });
    var fmtParts = String(ctx.format || '').split(/\s*·\s*/).filter(Boolean);
    if (fmtParts[0]) cells.push({ label: uiText('النوع', 'FORMAT'), value: fmtParts[0], sub: fmtParts[1] || '' });

    var factSpans = page.querySelectorAll('.lf-work-facts > span');
    Array.prototype.forEach.call(factSpans, function (sp) {
      var t = String(sp.textContent || '').trim();
      if (!t) return;
      var numMatch = t.match(/^(\d+)\s+(.+)$/);
      // LorefyWorkIdentity marks only the publisher with dir="auto".
      if (sp.getAttribute('dir') === 'auto') {
        cells.push({ label: uiText('الناشر', 'PUBLISHER'), value: t, sub: '' });
      } else if (numMatch) {
        cells.push({ label: uiText('الطول', 'LENGTH'), value: numMatch[1], sub: numMatch[2] });
      } else {
        cells.push({ label: uiText('الحالة', 'STATUS'), value: t, sub: '' });
      }
    });

    if (cells.length < 2) return;
    var sig = cells.map(function (c) { return c.label + ':' + c.value + ':' + c.sub; }).join('|');
    var strip = storyPanel.querySelector('.lf-work-info-strip');
    if (strip && strip.getAttribute('data-info-sig') === sig) return;
    if (!strip) {
      strip = el('div', { class: 'lf-work-info-strip', role: 'list', 'aria-label': uiText('معلومات العمل', 'Work highlights') });
      storyPanel.insertBefore(strip, storyPanel.firstChild || null);
    }
    strip.setAttribute('data-info-sig', sig);
    strip.textContent = '';
    cells.slice(0, 6).forEach(function (c) {
      strip.appendChild(el('div', { class: 'lf-work-info-cell' + (c.rating ? ' is-rating' : '') + (c.dislike ? ' is-dislike' : ''), role: 'listitem' }, [
        el('span', { class: 'lf-work-info-label', text: c.label }),
        el('strong', { class: 'lf-work-info-value', dir: 'auto', text: c.value }),
        c.sub ? el('span', { class: 'lf-work-info-sub', text: c.sub }) : null
      ]));
    });
  }

  /* ------------------------------------------------------------------------
     4. Mood & Pacing Tags (Overview + Review Composer)
     ------------------------------------------------------------------------ */
  function readWorkMoods(workId) {
    if (!workId) return [];
    var all = readJson(MOODS_KEY, {}) || {};
    return Array.isArray(all[workId]) ? all[workId].slice(0, 3) : [];
  }

  function toggleWorkMood(workId, moodId) {
    if (!workId || !moodId) return [];
    var all = readJson(MOODS_KEY, {}) || {};
    var list = Array.isArray(all[workId]) ? all[workId].slice() : [];
    var idx = list.indexOf(moodId);
    if (idx >= 0) list.splice(idx, 1);
    else {
      if (list.length >= 3) list.shift();
      list.push(moodId);
    }
    all[workId] = list;
    writeJson(MOODS_KEY, all);
    return list;
  }

  function renderMoodChips(container, workId, selected, onUpdated) {
    container.textContent = '';
    MOOD_DEFS.forEach(function (m) {
      var active = selected.indexOf(m.id) >= 0;
      var btn = el('button', {
        type: 'button',
        class: 'lf-work-mood-chip',
        'data-mood-id': m.id,
        'aria-pressed': String(active),
        text: isEn() ? m.en : m.ar
      });
      btn.addEventListener('click', function () {
        var next = toggleWorkMood(workId, m.id);
        renderMoodChips(container, workId, next, onUpdated);
        if (typeof onUpdated === 'function') onUpdated(next);
      });
      container.appendChild(btn);
    });
  }

  function enhanceWorkMoods(page, ctx) {
    var storyPanel = page.querySelector('.lf-work-story-panel');
    if (storyPanel && ctx.workId) {
      var copy=storyPanel.querySelector('.lf-story-copy');
      if(copy){
        var empty=/^(?:الوصف غير متوفر من المصدر|No source synopsis(?: is)? available)[.؟… ]*$/.test(copy.textContent.replace(/[\u200b-\u200f\u2066-\u2069]/g,'').trim());
        copy.closest('.lf-work-story')?.classList.toggle('no-synopsis',empty);
      }
      var selected = readWorkMoods(ctx.workId);
      var sig = ctx.workId + ':' + selected.join(',') + ':' + (isEn() ? 'en' : 'ar');
      var box = storyPanel.querySelector('.lf-work-moods');
      if (!box || box.getAttribute('data-moods-sig') !== sig) {
        if (!box) {
          box = el('section', { class: 'lf-work-moods', 'aria-label': uiText('جوّ العمل', 'Work mood') });
          var story = storyPanel.querySelector('.lf-work-story');
          if (story && story.nextSibling) storyPanel.insertBefore(box, story.nextSibling);
          else storyPanel.appendChild(box);
        }
        box.setAttribute('data-moods-sig', sig);
        box.textContent = '';
        var chips = el('div', { class: 'lf-work-mood-row' });
        renderMoodChips(chips, ctx.workId, selected, function () { schedule(); });
        box.appendChild(el('header', { class: 'lf-work-mood-head' }, [
          el('h3', { text: uiText('جوّ العمل', 'Vibe & pacing') }),
          el('span', { text: uiText('اختر حتى 3', 'Pick up to 3') })
        ]));
        box.appendChild(chips);
      }
    }

    // Also mirror mood picker cleanly inside the Review Composer (.lf-rv) when open
    var rv = doc.querySelector('.lf-rv[data-review-mid]');
    if (rv) {
      var mid = rv.getAttribute('data-review-mid') || ctx.workId;
      var body = rv.querySelector('.lf-rv-body');
      var writeSec = rv.querySelector('.lf-rv-write');
      if (body && mid && !rv.querySelector('.lf-rv-moods')) {
        var rvBox = el('section', { class: 'lf-rv-moods', 'aria-label': uiText('جوّ العمل', 'Work mood') });
        var rvChips = el('div', { class: 'lf-work-mood-row' });
        renderMoodChips(rvChips, mid, readWorkMoods(mid), function () { schedule(); });
        rvBox.appendChild(el('div', { class: 'lf-work-mood-head' }, [
          el('strong', { text: uiText('جوّ العمل', 'Vibe & pacing') }),
          el('small', { text: uiText('اختياري · حتى 3', 'Optional · up to 3') })
        ]));
        rvBox.appendChild(rvChips);
        if (writeSec && writeSec.nextSibling) body.insertBefore(rvBox, writeSec.nextSibling);
        else body.appendChild(rvBox);
      }
    }
  }

  /* ------------------------------------------------------------------------
     5. Re-read Counter & Start/Finish Dates (lorefy.user.workReread.v1)
     ------------------------------------------------------------------------ */
  function readWorkReread(workId) {
    if (!workId) return { rereads: 0, startedAt: '', finishedAt: '' };
    var all = readJson(REREAD_KEY, {}) || {};
    var entry = all[workId] || {};
    return {
      rereads: Math.max(0, Math.min(99, parseInt(entry.rereads || 0, 10) || 0)),
      startedAt: String(entry.startedAt || ''),
      finishedAt: String(entry.finishedAt || '')
    };
  }

  function saveWorkReread(workId, patch) {
    if (!workId) return null;
    var all = readJson(REREAD_KEY, {}) || {};
    var cur = readWorkReread(workId);
    var next = {
      rereads: Math.max(0, Math.min(99, parseInt(patch.rereads != null ? patch.rereads : cur.rereads, 10) || 0)),
      startedAt: String(patch.startedAt != null ? patch.startedAt : cur.startedAt).slice(0, 10),
      finishedAt: String(patch.finishedAt != null ? patch.finishedAt : cur.finishedAt).slice(0, 10)
    };
    all[workId] = next;
    writeJson(REREAD_KEY, all);
    return next;
  }

  function enhanceRereadTracker(page, ctx) {
    if (!ctx.workId) return;
    var meta = readWorkReread(ctx.workId);
    // 1. Mount Re-read & Dates inside Reading Status sheet when open
    var statusBody = doc.querySelector('.lf-status-studio .lf-studio-body');
    if (statusBody && !statusBody.querySelector('.lf-work-reread-box')) {
      var countVal = el('strong', { class: 'lf-reread-val', dir: 'ltr', text: String(meta.rereads) });
      var decBtn = el('button', { type: 'button', class: 'lf-reread-step', 'aria-label': uiText('تقليل', 'Decrease'), text: '−' });
      var incBtn = el('button', { type: 'button', class: 'lf-reread-step', 'aria-label': uiText('زيادة', 'Increase'), text: '+' });
      decBtn.addEventListener('click', function () {
        var cur = readWorkReread(ctx.workId);
        var updated = saveWorkReread(ctx.workId, { rereads: Math.max(0, cur.rereads - 1) });
        countVal.textContent = String(updated.rereads);
        schedule();
      });
      incBtn.addEventListener('click', function () {
        var cur = readWorkReread(ctx.workId);
        var updated = saveWorkReread(ctx.workId, { rereads: cur.rereads + 1 });
        countVal.textContent = String(updated.rereads);
        schedule();
      });

      var startInput = el('input', { type: 'date', class: 'lf-reread-date', value: meta.startedAt, 'aria-label': uiText('تاريخ البدء', 'Start date') });
      var endInput = el('input', { type: 'date', class: 'lf-reread-date', value: meta.finishedAt, 'aria-label': uiText('تاريخ الإتمام', 'Finish date') });
      startInput.addEventListener('change', function () { saveWorkReread(ctx.workId, { startedAt: startInput.value }); schedule(); });
      endInput.addEventListener('change', function () { saveWorkReread(ctx.workId, { finishedAt: endInput.value }); schedule(); });

      var box = el('section', { class: 'lf-work-reread-box', 'aria-label': uiText('سجل وتكرار القراءة', 'Reading timeline') }, [
        el('div', { class: 'lf-reread-row' }, [
          el('span', { text: uiText('إعادة القراءة', 'Re-reads') }),
          el('div', { class: 'lf-reread-stepper' }, [decBtn, countVal, incBtn])
        ]),
        el('div', { class: 'lf-reread-dates' }, [
          el('label', {}, [el('span', { text: uiText('تاريخ البدء', 'Started') }), startInput]),
          el('label', {}, [el('span', { text: uiText('تاريخ الإتمام', 'Finished') }), endInput])
        ])
      ]);
      statusBody.appendChild(box);
    }

    // 2. Surface a compact summary pill inside .lf-work-log when rereads or dates are set
    var log = page.querySelector('.lf-work-log');
    if (!log) return;
    var strip = log.querySelector('.lf-work-reread-strip');
    var parts = [];
    if (meta.rereads > 0) parts.push(uiText('إعادة قراءة ×' + meta.rereads, 'Re-read ×' + meta.rereads));
    if (meta.startedAt) parts.push(uiText('بدأت ' + meta.startedAt, 'Started ' + meta.startedAt));
    if (meta.finishedAt) parts.push(uiText('أتممت ' + meta.finishedAt, 'Finished ' + meta.finishedAt));
    if (!parts.length) {
      if (strip) strip.remove();
      return;
    }
    var sig = parts.join('|');
    if (strip && strip.getAttribute('data-reread-sig') === sig) return;
    if (!strip) {
      strip = el('div', { class: 'lf-work-reread-strip' });
      log.appendChild(strip);
    }
    strip.setAttribute('data-reread-sig', sig);
    strip.textContent = '';
    parts.forEach(function (text) {
      strip.appendChild(el('span', { class: 'lf-work-reread-pill', text: text }));
    });
  }

  /* ------------------------------------------------------------------------
     6. Embedded Work Quotes Card inside Overview (.lf-work-quotes-card)
     ------------------------------------------------------------------------ */
  function quotesForWork(workId) {
    if (!workId) return [];
    var diary = readJson(DIARY_KEY, []);
    if (!Array.isArray(diary)) return [];
    return diary.filter(function (entry) {
      return entry && String(entry.id) === String(workId) && entry.type === 'quote' && String(entry.quote || '').trim();
    }).slice(0, 4);
  }

  function openWorkShareCard(ctx) {
    var composer = global.LorefyShareComposer;
    if (!composer || typeof composer.open !== 'function') {
      toast(uiText('ميزة بطاقة المشاركة غير جاهزة بعد', 'Share card studio is loading…'));
      return;
    }
    var id = readJson(IDENTITY_KEY, {}) || {};
    var quotes = quotesForWork(ctx.workId);
    var safeQuote = quotes.find(function (q) { return !q.spoiler; });
    var firstQuote = safeQuote ? '«' + safeQuote.quote + '»' : '';
    var subtitle = [ctx.author, ctx.format].filter(Boolean).join(' · ');
    composer.open({
      kind: 'work',
      label: uiText('بطاقة عمل', 'Work card'),
      title: ctx.title || 'Lorefy',
      subtitle: subtitle,
      text: firstQuote || (ctx.synopsis ? ctx.synopsis.slice(0, 180) : ''),
      rating: ctx.rating > 0 ? ctx.rating : null,
      profile: { name: id.name || '', handle: id.un || '', avatar: id.avatar || '' },
      items: [{ id: ctx.workId || ctx.title, name: ctx.title, image: ctx.image }]
    });
  }

  function enhanceQuotesCard(page, ctx) {
    var storyPanel = page.querySelector('.lf-work-story-panel');
    if (!storyPanel || !ctx.workId) return;
    var quotes = quotesForWork(ctx.workId);
    var sig = ctx.workId + ':' + quotes.map(function (q) { return q.entryId || q.quote; }).join('|') + ':' + (isEn() ? 'en' : 'ar');
    var box = storyPanel.querySelector('.lf-work-quotes-card');
    if (box && box.getAttribute('data-quotes-sig') === sig) return;
    if (!box) {
      box = el('section', { class: 'lf-work-quotes-card', 'aria-label': uiText('اقتباسات العمل', 'Work quotes') });
      var buzz = storyPanel.querySelector('.lf-work-community-buzz');
      if (buzz) storyPanel.insertBefore(box, buzz);
      else storyPanel.appendChild(box);
    }
    box.setAttribute('data-quotes-sig', sig);
    box.textContent = '';

    var addBtn = el('button', { type: 'button', class: 'lf-work-quote-add-btn' }, [
      icon('plus', 13),
      el('span', { text: uiText('أضف اقتباساً', 'Add quote') })
    ]);
    addBtn.addEventListener('click', function () { openQuickQuoteSheet(ctx); });

    var shareCardBtn = el('button', { type: 'button', class: 'lf-work-share-card-btn', title: uiText('شارك بطاقة العمل', 'Share work card') }, [
      icon('share', 13),
      el('span', { text: uiText('بطاقة', 'Card') })
    ]);
    shareCardBtn.addEventListener('click', function () { openWorkShareCard(ctx); });

    box.appendChild(el('header', { class: 'lf-work-quotes-head' }, [
      el('div', { class: 'lf-work-quotes-title' }, [
        el('h3', { text: uiText('اقتباساتي من العمل', 'Saved quotes') }),
        quotes.length ? el('span', { class: 'lf-work-quotes-count', text: String(quotes.length) }) : null
      ]),
      el('div', { class: 'lf-work-quotes-actions' }, [shareCardBtn, addBtn])
    ]));

    if (quotes.length) {
      var list = el('div', { class: 'lf-work-quotes-list' });
      quotes.forEach(function (q) {
        var anchor = q.anchorValue ? (q.anchorType === 'page' ? uiText('صفحة ', 'Page ') : q.anchorType === 'volume' ? uiText('مجلد ', 'Vol. ') : uiText('فصل ', 'Ch. ')) + q.anchorValue : '';
        var item = el('blockquote', { class: 'lf-work-quote-item' + (q.spoiler ? ' is-spoiler' : '') }, [
          el('p', { dir: 'auto', 'aria-hidden': q.spoiler ? 'true' : null, text: '«' + q.quote + '»' }),
          el('footer', { class: 'lf-work-quote-foot' }, [
            anchor ? el('span', { class: 'lf-work-quote-anchor', text: anchor }) : el('span', {}),
            el('button', {
              type: 'button',
              class: 'lf-work-quote-share-mini',
              text: q.spoiler ? uiText('إظهار الحرق', 'Show spoiler') : uiText('مشاركة بالمجتمع', 'Share')
            })
          ])
        ]);
        var shareMini = item.querySelector('.lf-work-quote-share-mini');
        if (q.spoiler) {
          // Community never publishes spoiler quotes, so this button only reveals the text.
          shareMini.addEventListener('click', function () {
            item.classList.remove('is-spoiler');
            item.querySelector('p').removeAttribute('aria-hidden');
            shareMini.hidden = true;
          });
        } else {
          shareMini.addEventListener('click', function () {
            if (global && typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
              global.dispatchEvent(new global.CustomEvent('lorefy:compose-quote', {
                detail: { kind: 'quote', workId: ctx.workId, title: ctx.title, image: ctx.image, quote: q.quote, anchorType: q.anchorType, anchorValue: q.anchorValue }
              }));
            }
          });
        }
        list.appendChild(item);
      });
      box.appendChild(list);
    } else {
      box.appendChild(el('p', {
        class: 'lf-work-quotes-empty',
        text: uiText('احفظ أجمل السطور التي مرّت بك هنا وشاركها كبطاقة أنيقة في أي وقت.', 'Save memorable lines from this work and share them as a clean card anytime.')
      }));
    }
    hydrate(box);
  }

  /* Also inject 1-tap "شارك بطاقة العمل" into open ••• menu */
  function enhanceOverflowShareCard(page, ctx) {
    var menu = page.querySelector('.lf-chapter-more-menu');
    if (!menu || menu.querySelector('.lf-work-share-card-action')) return;
    var label = uiText('شارك بطاقة العمل', 'Share work card');
    var btn = el('button', { type: 'button', class: 'lf-work-share-card-action', role: 'menuitem', 'aria-label': label }, [
      icon('sparkles', 18),
      el('span', { text: label })
    ]);
    btn.addEventListener('click', function () {
      var more = page.querySelector('.lf-chapter-more');
      if (more) more.click(); else menu.remove();
      openWorkShareCard(ctx);
    });
    menu.appendChild(btn);
    hydrate(btn);
  }

  /* ------------------------------------------------------------------------
     7. Live Cast Carousel inside Overview Tab (.lf-work-cast-rail)
     ------------------------------------------------------------------------ */
  function characterInitials(name) {
    var base = String(name || '?').trim();
    var parts = base.split(/\s+/).filter(Boolean);
    return (parts.length > 1 ? parts[0][0] + parts[1][0] : base.slice(0, 2)).toUpperCase();
  }

  // The same artwork as the cast rail, with the cover wash underneath while it loads.
  function castBackdrop(page, cast) {
    var hero=page.querySelector('.lf-detail-hero');
    if(!hero)return;
    hero.querySelector('.lf-ensemble')?.remove();
    if(!cast || global.LorefyRightsSafeMedia?.enabled())return;
    var urls=cast.map(function(c){return c.image||c.img;}).filter(Boolean).slice(0,4);
    if(urls.length<3)return;
    var strip=el('span',{class:'lf-ensemble','aria-hidden':'true'});
    urls.forEach(function(src){
      var img=el('img',{alt:'',decoding:'async',referrerpolicy:'no-referrer'});
      img.onload=function(){img.classList.add('loaded');};
      var panel=el('span',{},[img]);
      img.onerror=function(){panel.remove();if(strip.children.length<3)strip.remove();};
      strip.appendChild(panel);img.src=src;
    });
    hero.querySelector('.lf-work-hero-scrim')?.before(strip);
  }

  function renderCastRail(storyPanel, page, cast) {
    var rail = storyPanel.querySelector('.lf-work-cast-rail');
    if (!Array.isArray(cast) || !cast.length) {
      if (rail) rail.remove();
      castBackdrop(page,null);
      return;
    }
    var sig = cast.length + ':' + cast.slice(0, 8).map(function (c) { return c.id || c.name; }).join(',') + ':' + (isEn() ? 'en' : 'ar');
    if (rail && rail.getAttribute('data-cast-sig') === sig) return;
    if (!rail) {
      rail = el('section', { class: 'lf-work-cast-rail', 'aria-label': uiText('الشخصيات', 'Characters') });
      var anchor = storyPanel.querySelector('.lf-work-moods') || storyPanel.querySelector('.lf-work-story');
      if (anchor && anchor.nextSibling) storyPanel.insertBefore(rail, anchor.nextSibling);
      else storyPanel.appendChild(rail);
    }
    castBackdrop(page,cast);
    rail.setAttribute('data-cast-sig', sig);
    rail.textContent = '';

    function openRateStudio() {
      var btn = page.querySelector('.lf-detail-actions .lf-character-action-button:not(.lf-topchars-action-button)');
      if (btn && typeof btn.click === 'function') { btn.click(); return; }
      if (global.LorefyGrowth && typeof global.LorefyGrowth.openCharacterPage === 'function') {
        global.LorefyGrowth.openCharacterPage({});
      }
    }
    function openTop10Studio() {
      var btn = page.querySelector('.lf-detail-actions .lf-topchars-action-button');
      if (btn && typeof btn.click === 'function') btn.click();
    }

    var top10Btn = el('button', { type: 'button', class: 'lf-work-cast-top10-btn' }, [
      icon('trophy', 12),
      el('span', { text: uiText('أفضل 10', 'Top 10') })
    ]);
    top10Btn.addEventListener('click', openTop10Studio);

    var allBtn = el('button', { type: 'button', class: 'lf-work-cast-all-btn' }, [
      el('span', { text: uiText('عرض الكل', 'See all') }),
      icon(isEn() ? 'chevron-right' : 'chevron-left', 14)
    ]);
    allBtn.addEventListener('click', openRateStudio);

    rail.appendChild(el('header', { class: 'lf-work-cast-head' }, [
      el('div', { class: 'lf-work-cast-title' }, [
        el('h3', { text: uiText('الشخصيات', 'Characters') }),
        el('span', { class: 'lf-work-cast-count', text: String(cast.length) })
      ]),
      el('div', { class: 'lf-work-cast-links' }, [top10Btn, allBtn])
    ]));

    var list = el('div', { class: 'lf-work-cast-list' });
    cast.slice(0, 8).forEach(function (c) {
      var name = c.name || c.latin || '—';
      var imgUrl = c.image || c.img || '';
      var avatar = el('span', { class: 'lf-work-cast-avatar' }, [
        el('span', { text: characterInitials(name) })
      ]);
      if (imgUrl) {
        var img = el('img', { src: imgUrl, alt: name, loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' });
        img.addEventListener('error', function () { try { img.remove(); } catch (e) {} });
        avatar.appendChild(img);
      }
      var card = el('button', { type: 'button', class: 'lf-work-cast-card' }, [
        avatar,
        el('span', { class: 'lf-work-cast-name', dir: 'auto', text: name })
      ]);
      card.addEventListener('click', openRateStudio);
      list.appendChild(card);
    });
    rail.appendChild(list);
    hydrate(rail);
  }

  function enhanceCastRail(page, ctx) {
    var storyPanel = page.querySelector('.lf-work-story-panel');
    if (!storyPanel || !ctx.workId || !global.LorefyCharacterSystem) return;
    var sys = global.LorefyCharacterSystem;
    var workObj = ctx.work || { id: ctx.workId, title: ctx.title, type: ctx.format.split('·')[0] || '' };
    try { if (typeof sys.isNormalBook === 'function' && sys.isNormalBook(workObj)) return; } catch (e) {}

    var cacheKey = String(ctx.workId);
    if (castCache.has(cacheKey)) {
      var cached = castCache.get(cacheKey);
      renderCastRail(storyPanel, page, cached);
      return;
    }
    if (typeof sys.loadCast !== 'function') return;
    if (castCache.size >= 64) castCache.delete(castCache.keys().next().value);
    castCache.set(cacheKey, 'loading');
    renderCastRail(storyPanel, page, null);
    Promise.resolve(sys.loadCast(workObj, { allowNetwork: true, onPartial: function (rows) {
      castCache.set(cacheKey, rows);
      schedule();
    } })).then(function (res) {
      var list = Array.isArray(res) ? res : (res && Array.isArray(res.cast) ? res.cast : []);
      castCache.set(cacheKey, list);
      // The reader may have moved to another work meanwhile; the next pass renders the current one.
      schedule();
    }).catch(function () {
      global.setTimeout(function () { castCache.delete(cacheKey); schedule(); }, 30000);
    });
  }

  /* ------------------------------------------------------------------------
     8. Reading Pace & Completion Calculator (.lf-work-pace-strip)
     ------------------------------------------------------------------------ */
  function formatDuration(totalMinutes) {
    var mins = Math.max(1, Math.round(totalMinutes));
    var hours = Math.floor(mins / 60);
    var rem = mins % 60;
    if (hours <= 0) return uiText('~' + rem + ' د', '~' + rem + 'm');
    if (rem === 0) return uiText('~' + hours + ' س', '~' + hours + 'h');
    return uiText('~' + hours + ' س ' + rem + ' د', '~' + hours + 'h ' + rem + 'm');
  }

  function computeReadingPace(current, total, isNovel) {
    var cur = Math.max(0, Number(current) || 0);
    var max = Math.max(0, Number(total) || 0);
    if (!max || cur < 0) return null;
    var clamped = Math.min(cur, max);
    var pct = Math.min(100, Math.round((clamped / max) * 100));
    var remaining = Math.max(0, max - clamped);
    var minutesPerUnit = isNovel ? 12 : 5;
    return {
      pct: pct,
      remaining: remaining,
      minutes: remaining * minutesPerUnit,
      completed: remaining === 0 && max > 0
    };
  }

  function enhanceReadingPace(page, ctx) {
    var checkpoint = page.querySelector('.lf-work-log-checkpoint');
    if (!checkpoint) return;
    var existing = checkpoint.querySelector('.lf-work-pace-strip');
    var rawText = '';
    Array.prototype.forEach.call(checkpoint.children, function (child) {
      if (child !== existing) rawText += ' ' + String(child.textContent || '');
    });
    var m = rawText.match(/(\d+)\s*\/\s*(\d+)/);
    var pace = null;
    var pctOnly = null;
    if (m) {
      pace = computeReadingPace(Number(m[1]), Number(m[2]), ctx.isNovel);
    } else {
      var prog = checkpoint.querySelector('progress');
      var pVal = prog ? Number(prog.value || prog.getAttribute('value') || 0) : 0;
      var pMax = prog ? Number(prog.max || prog.getAttribute('max') || 0) : 0;
      if (pMax > 0 && pVal > 0) pctOnly = Math.min(100, Math.round((pVal / pMax) * 100));
    }
    if (!pace && pctOnly === null) {
      if (existing) existing.remove();
      return;
    }
    var sig = pace ? [pace.pct, pace.remaining, pace.minutes, isEn() ? 'en' : 'ar'].join(':') : ['pct', pctOnly, isEn() ? 'en' : 'ar'].join(':');
    if (existing && existing.getAttribute('data-pace-sig') === sig) return;
    if (!existing) {
      existing = el('div', { class: 'lf-work-pace-strip' });
      checkpoint.appendChild(existing);
    }
    existing.setAttribute('data-pace-sig', sig);
    existing.textContent = '';
    if ((pace && pace.completed) || pctOnly === 100) {
      existing.appendChild(el('span', { class: 'lf-work-pace-pill is-done' }, [
        icon('check-circle-2', 13),
        el('span', { text: uiText('100% · أتممت العمل بالكامل', '100% · Completed') })
      ]));
    } else if (pace) {
      existing.appendChild(el('span', { class: 'lf-work-pace-pill is-pct', text: uiText(pace.pct + '% مكتمل', pace.pct + '% done') }));
      existing.appendChild(el('span', { class: 'lf-work-pace-pill', text: uiText('متبقي ' + arabicCount(pace.remaining, 'فصل واحد', 'فصلان', 'فصول', 'فصلاً'), pace.remaining + ' left') }));
      existing.appendChild(el('span', { class: 'lf-work-pace-pill is-time' }, [
        icon('clock', 12),
        el('span', { text: formatDuration(pace.minutes) })
      ]));
    } else {
      existing.appendChild(el('span', { class: 'lf-work-pace-pill is-pct', text: uiText(pctOnly + '% مكتمل', pctOnly + '% done') }));
    }
    hydrate(existing);
  }

  /* ------------------------------------------------------------------------
     9. App Store Rating Histogram & Reviews Filter Toolbar (With Dislikes=0!)
     ------------------------------------------------------------------------ */
  function parseReviewScore(card) {
    var attr = card.getAttribute('data-review-rating');
    if (attr !== null && attr !== '') {
      var parsed = parseFloat(attr);
      if (Number.isFinite(parsed)) return parsed;
    }
    return null;
  }

  // Only real reviews draw bars; a public average alone never becomes a made-up spread.
  function computeRatingHistogram(scores) {
    var buckets = [0, 0, 0, 0, 0];
    var list = Array.isArray(scores) ? scores.filter(function (n) { return n > 0; }) : [];
    if (!list.length) return null;
    list.forEach(function (val) {
      var star = Math.max(1, Math.min(5, Math.round(val)));
      buckets[5 - star] += 1;
    });
    return {
      avg: list.reduce(function (a, b) { return a + b; }, 0) / list.length,
      count: list.length,
      pcts: buckets.map(function (c) { return Math.round((c / list.length) * 100); })
    };
  }

  function enhanceRatingSummary(page, ctx) {
    var panel = page.querySelector('.lf-work-reviews-panel');
    if (!panel) return;
    var cards = Array.prototype.slice.call(panel.querySelectorAll('.lf-review-card'));
    var scores = cards.map(parseReviewScore).filter(function (n) { return n > 0; });
    var hist = computeRatingHistogram(scores);
    var box = panel.querySelector('.lf-work-rating-summary');
    if (!hist) {
      if (box) box.remove();
      return;
    }
    var sig = [hist.avg.toFixed(1), hist.count, ctx.dislikes, hist.pcts.join(','), isEn() ? 'en' : 'ar'].join('|');
    if (box && box.getAttribute('data-hist-sig') === sig) return;
    if (!box) {
      box = el('section', { class: 'lf-work-rating-summary', 'aria-label': uiText('ملخص التقييمات', 'Ratings summary') });
      var heading = panel.querySelector('.lf-work-panel-heading');
      if (heading && heading.nextSibling) panel.insertBefore(box, heading.nextSibling);
      else panel.insertBefore(box, panel.firstChild || null);
    }
    box.setAttribute('data-hist-sig', sig);
    box.textContent = '';

    var subLabel = uiText(arabicCount(hist.count, 'مراجعة واحدة', 'مراجعتان', 'مراجعات', 'مراجعة'), hist.count + (hist.count === 1 ? ' review' : ' reviews'));

    var barsWrap = el('div', { class: 'lf-work-rating-bars' });
    [5, 4, 3, 2, 1].forEach(function (star, i) {
      var fill = el('span', { class: 'lf-work-rating-bar-fill' });
      fill.style.setProperty('--bar-pct', hist.pcts[i] + '%');
      barsWrap.appendChild(el('div', { class: 'lf-work-rating-bar-row' }, [
        el('span', { text: String(star) }),
        el('span', { class: 'lf-work-rating-bar-track' }, [fill])
      ]));
    });

    box.appendChild(el('div', { class: 'lf-work-rating-big' }, [
      el('strong', { dir: 'ltr', text: hist.avg.toFixed(1) }),
      el('small', { text: subLabel }),
      ctx.dislikes > 0 ? el('span', { class: 'lf-work-rating-dislikes lf-score' }, [icon('thumbs-down'), uiText(ctx.dislikes + ' دس لايك', ctx.dislikes + ' dislikes')]) : null
    ]));
    box.appendChild(barsWrap);
    hydrate(box);
  }

  function enhanceReviewsFilter(page) {
    var panel = page.querySelector('.lf-work-reviews-panel');
    if (!panel) return;
    var list = panel.querySelector('.lf-work-review-list');
    var cards = list ? Array.prototype.slice.call(list.querySelectorAll('.lf-review-card')) : [];
    var bar = panel.querySelector('.lf-work-reviews-toolbar');
    var activeFilter = panel.getAttribute('data-review-filter') || 'all';
    if (!bar) {
      bar = el('div', { class: 'lf-work-reviews-toolbar', role: 'group', 'aria-label': uiText('تصفية المراجعات', 'Filter reviews') });
      var writeBtn = el('button', { type: 'button', class: 'lf-work-reviews-write-btn' }, [
        icon('pen-line', 13),
        el('span', { text: uiText('اكتب مراجعة', 'Write review') })
      ]);
      writeBtn.addEventListener('click', function () {
        var trigger = page.querySelector('.lf-chapter-quick-review, [data-lorefy-action="write-review"]');
        if (trigger && typeof trigger.click === 'function') trigger.click();
      });
      var intro=el('div',{class:'lf-review-invite'},[
        icon('feather',30),
        el('strong',{text:uiText('كيف كانت تجربتك؟','How was it?')}),
        el('span',{text:uiText('قيّم العمل أو شارك أكثر ما علق ببالك.','Rate this work or share what stayed with you.')})
      ]);
      bar.appendChild(intro);
      bar.appendChild(writeBtn);
      var modes = [
        { key: 'all', label: uiText('الكل', 'All') },
        { key: 'safe', label: uiText('بدون حرق', 'Spoiler-free') },
        { key: 'top', label: uiText('الأعلى تقييماً', 'Top rated') },
        { key: 'dislikes', label: uiText('دس لايك', 'Dislikes') }
      ];
      modes.forEach(function (mode) {
        var btn = el('button', {
          type: 'button',
          class: 'lf-work-review-chip' + (mode.key === 'dislikes' ? ' is-dislike-filter' : ''),
          'data-filter-key': mode.key,
          'aria-pressed': String(mode.key === activeFilter),
          text: mode.label
        });
        btn.addEventListener('click', function () {
          panel.setAttribute('data-review-filter', mode.key);
          Array.prototype.forEach.call(bar.querySelectorAll('.lf-work-review-chip'), function (b) {
            b.setAttribute('aria-pressed', String(b.getAttribute('data-filter-key') === mode.key));
          });
          var current = panel.querySelector('.lf-work-review-list');
          if (current) applyReviewTags(panel, current, bar);
        });
        bar.appendChild(btn);
      });
      bar.appendChild(el('span', { class: 'lf-work-review-count', 'data-no-translate': '1' }));
      if (list) panel.insertBefore(bar, list);
      else panel.appendChild(bar);
      hydrate(bar);
    }
    var hasReviews = !!(list && cards.length >= 1);
    bar.classList.toggle('is-inviting',!!list&&!hasReviews);
    Array.prototype.forEach.call(bar.querySelectorAll('.lf-work-review-chip, .lf-work-review-count'), function (node) {
      node.hidden = !hasReviews;
    });
    bar.hidden = false;
    if (hasReviews) applyReviewTags(panel, list, bar);
  }

  function applyReviewTags(panel, list, bar) {
    var mode = panel.getAttribute('data-review-filter') || 'all';
    var cards = Array.prototype.slice.call(list.querySelectorAll('.lf-review-card'));
    var visible = 0;
    cards.forEach(function (card, idx) {
      var hasSpoiler = !!card.querySelector('.lf-spoiler-gate');
      var score = parseReviewScore(card);
      var isDislikeCard = score === 0;
      card.setAttribute('data-review-spoiler', hasSpoiler ? '1' : '0');
      card.setAttribute('data-review-dislike', isDislikeCard ? '1' : '0');
      card.style.order = mode === 'top' ? String(-Math.round(score * 100)) : String(idx);
      var hidden = (mode === 'safe' && hasSpoiler) || (mode === 'dislikes' && !isDislikeCard);
      card.hidden = hidden;
      if (!hidden) visible++;
    });
    var badge = bar.querySelector('.lf-work-review-count');
    // Writing the same text still counts as a page change and would wake the observer every frame.
    if (badge && badge.textContent !== String(visible)) badge.textContent = String(visible);
    var emptyNote = panel.querySelector('.lf-work-reviews-filter-empty');
    if (visible === 0 && cards.length > 0) {
      if (!emptyNote) {
        emptyNote = el('p', { class: 'lf-work-reviews-filter-empty', text: uiText('لا توجد مراجعات تطابق هذا الفلتر حالياً.', 'No reviews match this filter yet.') });
        list.parentNode.insertBefore(emptyNote, list.nextSibling);
      }
      emptyNote.hidden = false;
    } else if (emptyNote) {
      emptyNote.hidden = true;
    }
  }

  /* ------------------------------------------------------------------------
     10. Visual Score Fill Bars & 1-Tap Bulk Chapter Read
     ------------------------------------------------------------------------ */
  function enhanceScoreBars(page) {
    var tiles = page.querySelectorAll('.lf-detail-scores > div');
    if (!tiles || !tiles.length) return;
    Array.prototype.forEach.call(tiles, function (tile) {
      var bar = tile.querySelector('.lf-score-bar');
      var txt = '';
      Array.prototype.forEach.call(tile.childNodes, function (n) {
        if (n !== bar) txt += ' ' + String(n.textContent || '');
      });
      var m = txt.match(/([0-5](?:\.\d{1,2})?)/);
      var score = m ? Math.max(0, Math.min(5, parseFloat(m[1]))) : 0;
      var pct = Math.round((score / 5) * 100) + '%';
      if (bar && bar.getAttribute('data-score-pct') === pct) return;
      if (!bar) {
        bar = el('span', { class: 'lf-score-bar', 'aria-hidden': 'true' }, [
          el('span', { class: 'lf-score-bar-fill' })
        ]);
        tile.appendChild(bar);
      }
      bar.setAttribute('data-score-pct', pct);
      var fill = bar.querySelector('.lf-score-bar-fill');
      if (fill) fill.style.setProperty('--score-pct', pct);
    });
  }

  function enhanceBulkChapterRead(page) {
    var expandedItem = page.querySelector('.lf-chapter-item.is-expanded');
    if (!expandedItem) return;
    var editor = expandedItem.querySelector('.lf-chapter-editor');
    var row = expandedItem.querySelector('.lf-chapter-row');
    var markBtn = expandedItem.querySelector('.lf-chapter-read-mark');
    if (!editor || !row || !markBtn) return;
    var num = Number(row.getAttribute('data-chapter') || 0);
    var alreadyRead = expandedItem.classList.contains('is-read') || markBtn.getAttribute('aria-pressed') === 'true';
    var existing = editor.querySelector('.lf-chapter-bulk-read');
    if (alreadyRead || !(num > 1)) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    var bulkBtn = el('button', { type: 'button', class: 'lf-chapter-bulk-read' }, [
      icon('check-check', 15),
      el('span', { text: uiText('وصلت هنا · تحديد الفصول 1–' + num + ' كمقروء', 'Caught up here · Mark ch. 1–' + num + ' read') })
    ]);
    bulkBtn.addEventListener('click', function () {
      flashConfirm(bulkBtn, uiText('تم التحديث', 'Updated'));
      markBtn.click();
    });
    editor.insertBefore(bulkBtn, editor.firstChild || null);
    hydrate(bulkBtn);
  }

  /* ------------------------------------------------------------------------
     11. Community Discussions Strip & Quick Quote Sheet
     ------------------------------------------------------------------------ */
  function matchingCommunityPosts(ctx) {
    var posts = [];
    try {
      if (typeof global.__lorefyCommunityPostsSnapshot === 'function') {
        posts = global.__lorefyCommunityPostsSnapshot() || [];
      }
    } catch (e) {}
    var wid = String(ctx.workId || '').toLowerCase();
    var titleLower = String(ctx.title || '').toLowerCase();
    return posts.filter(function (p) {
      if (!p || typeof p !== 'object') return false;
      var att = p.attachment || {};
      if (wid && String(att.workId || '').toLowerCase() === wid) return true;
      if (titleLower && !att.workId && String(att.title || '').trim().toLowerCase() === titleLower) return true;
      var body = String(p.body || '').toLowerCase();
      return titleLower.length >= 4 && body.indexOf(titleLower) >= 0;
    }).slice(0, 3);
  }

  function dispatchWorkCompose(ctx) {
    if (global && typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      global.dispatchEvent(new global.CustomEvent('lorefy:compose-work', {
        detail: { kind: 'work', workId: ctx.workId, title: ctx.title, image: ctx.image, chapter: ctx.chapter }
      }));
    }
  }

  function enhanceCommunityBuzz(page, ctx) {
    var storyPanel = page.querySelector('.lf-work-story-panel');
    if (!storyPanel || !ctx.title) return;
    var posts = matchingCommunityPosts(ctx);
    var sig = [ctx.workId, ctx.title, posts.length, posts.map(function (p) { return p.id; }).join(','), isEn() ? 'en' : 'ar'].join('|');
    var box = storyPanel.querySelector('.lf-work-community-buzz');
    if (box && box.getAttribute('data-buzz-sig') === sig) return;
    if (!box) {
      box = el('section', { class: 'lf-work-community-buzz', 'aria-label': uiText('مناقشات المجتمع', 'Community discussions') });
      storyPanel.appendChild(box);
    }
    box.setAttribute('data-buzz-sig', sig);
    box.textContent = '';

    var quoteBtn = el('button', { type: 'button', class: 'lf-work-buzz-quote-btn', title: uiText('حفظ اقتباس سريع', 'Save quick quote') }, [
      icon('quote', 14),
      el('span', { text: uiText('اقتباس', 'Quote') })
    ]);
    quoteBtn.addEventListener('click', function () { openQuickQuoteSheet(ctx); });

    var postBtn = el('button', { type: 'button', class: 'lf-work-buzz-compose-btn' }, [
      icon('message-square-plus', 14),
      el('span', { text: uiText('أضف رأيك', 'Discuss') })
    ]);
    postBtn.addEventListener('click', function () { dispatchWorkCompose(ctx); });

    box.appendChild(el('header', { class: 'lf-work-buzz-head' }, [
      el('div', { class: 'lf-work-buzz-title' }, [
        el('h3', { text: uiText('مناقشات المجتمع', 'Community Buzz') }),
        posts.length ? el('span', { class: 'lf-work-buzz-count', text: String(posts.length) }) : null
      ]),
      el('div', { class: 'lf-work-buzz-actions' }, [quoteBtn, postBtn])
    ]));

    if (posts.length) {
      var list = el('div', { class: 'lf-work-buzz-list' });
      posts.forEach(function (post) {
        var author = (post.profile && (post.profile.name || post.profile.username)) || uiText('قارئ Lorefy', 'Lorefy reader');
        var flair = post.attachment && post.attachment.flair && post.attachment.flair.label;
        var snippet = post.attachment && post.attachment.spoilerBody ? uiText('منشور يحتوي على حرق', 'Contains spoilers') : String(post.body || '').replace(/\|\|[^|]+\|\|/g, uiText(' [حرق] ', ' [spoiler] ')).trim();
        var item = el('article', { class: 'lf-work-buzz-item' }, [
          el('div', { class: 'lf-work-buzz-meta' }, [
            el('strong', { text: author }),
            flair ? el('span', { class: 'lf-work-buzz-flair', text: flair }) : null
          ]),
          el('p', { dir: 'auto', text: snippet.slice(0, 140) + (snippet.length > 140 ? '…' : '') })
        ]);
        list.appendChild(item);
      });
      box.appendChild(list);
    } else {
      box.appendChild(el('p', {
        class: 'lf-work-buzz-empty',
        text: uiText('كن أول من يفتح نقاشاً أو يشارك اقتباساً حول هذا العمل مع قرّاء Lorefy.', 'Be the first to start a discussion or share a quote about this work.')
      }));
    }
    hydrate(box);
  }

  function saveQuickQuoteToDiary(ctx, quoteText, chapterNum, spoiler) {
    // Same record the diary itself writes; any other shape is dropped on the diary's next save.
    var core = global.LorefyReadingDiaryCore;
    var entry = core && core.quoteEntry({
      id: String(ctx.workId || ''), quote: quoteText, anchorType: ctx.isNovel ? 'page' : 'chapter', anchorValue: chapterNum,
      spoiler: spoiler, at: Date.now(),
      entryId: global.crypto && global.crypto.randomUUID ? global.crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2)
    });
    if (!entry || !writeJson(DIARY_KEY, core.merge(readJson(DIARY_KEY, []), [entry]))) return null;
    try {
      if (global && typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
        global.dispatchEvent(new global.CustomEvent('lorefy:diary-changed', { detail: entry }));
      }
    } catch (e) {}
    return entry;
  }

  function openQuickQuoteSheet(ctx) {
    if (doc.querySelector('.lf-quick-quote-overlay')) return;
    var host = doc.querySelector('.lf-app') || doc.body;
    var returnFocus = doc.activeElement;
    var textarea = el('textarea', {
      class: 'lf-quick-quote-text',
      rows: '4',
      maxlength: '280',
      dir: 'auto',
      placeholder: uiText('اكتب الاقتباس الذي لفتك من هذا العمل…', 'Write the quote that stood out to you…'),
      'aria-label': uiText('نص الاقتباس', 'Quote text')
    });
    var chapterInput = el('input', {
      type: 'number',
      min: '1',
      max: '1000000',
      inputmode: 'numeric',
      class: 'lf-quick-quote-anchor',
      value: ctx.chapter && !ctx.isNovel ? String(ctx.chapter) : '',
      placeholder: ctx.isNovel ? uiText('رقم الصفحة', 'Page number') : uiText('رقم الفصل', 'Chapter number'),
      'aria-label': ctx.isNovel ? uiText('رقم الصفحة', 'Page number') : uiText('رقم الفصل', 'Chapter number')
    });
    var spoilerToggle = el('input', { type: 'checkbox', class: 'lf-quick-quote-spoiler-check' });
    var saveBtn = el('button', { type: 'button', class: 'lf-quick-quote-save', text: uiText('حفظ في اقتباساتي', 'Save to my quotes') });
    var shareBtn = el('button', { type: 'button', class: 'lf-quick-quote-share', text: uiText('حفظ ومشاركة في المجتمع', 'Save & share in Community') });
    saveBtn.disabled = true;
    shareBtn.disabled = true;
    var closeBtn = el('button', { type: 'button', class: 'lf-quick-quote-close', 'aria-label': uiText('إغلاق', 'Close'), text: uiText('إلغاء', 'Cancel') });

    function dismiss() {
      if (!overlay.isConnected) return;
      overlay.remove();
      if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
    }
    function validate() {
      var position = Number(chapterInput.value);
      saveBtn.disabled = !textarea.value.trim() || !Number.isInteger(position) || position < 1 || position > 1000000;
      shareBtn.disabled = saveBtn.disabled || spoilerToggle.checked;
    }
    function saveFailed() {
      toast(uiText('تعذر حفظ الاقتباس. بقي النص هنا، حاول مجددًا.', 'Could not save the quote. Your text is kept here; try again.'));
    }
    [textarea, chapterInput, spoilerToggle].forEach(function (input) { input.addEventListener('input', validate); });
    closeBtn.addEventListener('click', dismiss);

    saveBtn.addEventListener('click', function () {
      var entry = saveQuickQuoteToDiary(ctx, textarea.value, chapterInput.value, spoilerToggle.checked);
      if (!entry) { saveFailed(); return; }
      saveBtn.disabled = shareBtn.disabled = true;
      flashConfirm(saveBtn, uiText('تم الحفظ', 'Saved'));
      toast(uiText('حُفظ الاقتباس في مذكراتك', 'Quote saved to your diary'));
      global.setTimeout(dismiss, 420);
    });
    shareBtn.addEventListener('click', function () {
      var entry = saveQuickQuoteToDiary(ctx, textarea.value, chapterInput.value, false);
      if (!entry) { saveFailed(); return; }
      dismiss();
      if (global && typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
        global.dispatchEvent(new global.CustomEvent('lorefy:compose-quote', {
          detail: { kind: 'quote', workId: ctx.workId, title: ctx.title, image: ctx.image, quote: entry.quote, anchorType: entry.anchorType, anchorValue: entry.anchorValue }
        }));
      }
    });

    var sheet = el('section', { class: 'lf-quick-quote-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': uiText('حفظ اقتباس سريع', 'Save quick quote') }, [
      el('header', { class: 'lf-quick-quote-head' }, [
        closeBtn,
        el('strong', { text: uiText('اقتباس سريع', 'Quick quote') }),
        el('span', { class: 'lf-quick-quote-work-chip', dir: 'auto', text: (ctx.title || '').slice(0, 26) })
      ]),
      el('div', { class: 'lf-quick-quote-body' }, [
        textarea,
        el('div', { class: 'lf-quick-quote-meta-row' }, [
          chapterInput,
          el('label', { class: 'lf-quick-quote-spoiler-label' }, [
            spoilerToggle,
            el('span', { text: uiText('يحتوي حرقاً', 'Contains spoiler') })
          ])
        ])
      ]),
      el('footer', { class: 'lf-quick-quote-footer' }, [saveBtn, shareBtn])
    ]);
    var overlay = el('div', { class: 'lf-quick-quote-overlay' }, [sheet]);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) dismiss(); });
    overlay.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); dismiss(); }
      if (e.key !== 'Tab') return;
      var controls = [closeBtn, textarea, chapterInput, spoilerToggle, saveBtn, shareBtn].filter(function (node) { return !node.disabled; });
      var edge = e.shiftKey ? controls[0] : controls[controls.length - 1];
      if (doc.activeElement === edge) { e.preventDefault(); (e.shiftKey ? controls[controls.length - 1] : controls[0]).focus(); }
    });
    host.appendChild(overlay);
    hydrate(overlay);
    global.setTimeout(function () { if (textarea.isConnected) textarea.focus({ preventScroll: true }); }, 40);
  }

  /* ------------------------------------------------------------------------
     Lifecycle Observer
     ------------------------------------------------------------------------ */
  var scheduled = false;
  function runEnhance() {
    scheduled = false;
    var page = doc.querySelector('.lf-detail-page');
    if (!page) return;
    var ctx = currentWorkContext(page);
    // These are built once, so a language change rebuilds them.
    var lang = isEn() ? 'en' : 'ar';
    if (page.getAttribute('data-enh-lang') !== lang) {
      page.setAttribute('data-enh-lang', lang);
      Array.prototype.forEach.call(page.querySelectorAll('.lf-work-sticky-host, .lf-work-reviews-toolbar, .lf-work-reviews-filter-empty, .lf-chapter-bulk-read'), function (node) { node.remove(); });
    }
    enhanceEmptyChrome(page);
    enhanceTasteMatch(page, ctx);
    enhanceStickyHeader(page, ctx);
    enhanceInfoStrip(page, ctx);
    enhanceWorkMoods(page, ctx);
    enhanceCastRail(page, ctx);
    enhanceRereadTracker(page, ctx);
    enhanceReadingPace(page, ctx);
    enhanceScoreBars(page);
    enhanceRatingSummary(page, ctx);
    enhanceReviewsFilter(page);
    enhanceBulkChapterRead(page);
    enhanceQuotesCard(page, ctx);
    enhanceCommunityBuzz(page, ctx);
    enhanceOverflowShareCard(page, ctx);
  }
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    if (typeof global.requestAnimationFrame === 'function') global.requestAnimationFrame(runEnhance);
    else global.setTimeout(runEnhance, 16);
  }

  function boot() {
    if (!doc || !doc.body) return;
    global.addEventListener('lorefy:quick-quote', function (e) {
      var page = doc.querySelector('.lf-detail-page');
      var ctx = Object.assign(currentWorkContext(page), (e && e.detail) || {});
      openQuickQuoteSheet(ctx);
    });
    global.addEventListener('lorefy:community-post-changed', schedule);
    global.addEventListener('lorefy:diary-changed', schedule);
    var observer = new global.MutationObserver(schedule);
    observer.observe(doc.body, { childList: true, subtree: true });
    schedule();
  }

  var api = {
    MOOD_DEFS: MOOD_DEFS,
    computeReadingPace: computeReadingPace,
    computeRatingHistogram: computeRatingHistogram,
    computeTasteMatch: computeTasteMatch,
    readWorkMoods: readWorkMoods,
    toggleWorkMood: toggleWorkMood,
    readWorkReread: readWorkReread,
    saveWorkReread: saveWorkReread,
    openWorkShareCard: openWorkShareCard,
    formatDuration: formatDuration,
    saveQuickQuoteToDiary: saveQuickQuoteToDiary,
    openQuickQuoteSheet: openQuickQuoteSheet,
    enhanceEmptyChrome: enhanceEmptyChrome,
    enhanceTasteMatch: enhanceTasteMatch,
    enhanceStickyHeader: enhanceStickyHeader,
    enhanceInfoStrip: enhanceInfoStrip,
    enhanceWorkMoods: enhanceWorkMoods,
    enhanceCastRail: enhanceCastRail,
    enhanceRereadTracker: enhanceRereadTracker,
    enhanceReadingPace: enhanceReadingPace,
    enhanceScoreBars: enhanceScoreBars,
    enhanceRatingSummary: enhanceRatingSummary,
    enhanceReviewsFilter: enhanceReviewsFilter,
    enhanceBulkChapterRead: enhanceBulkChapterRead,
    enhanceQuotesCard: enhanceQuotesCard,
    enhanceCommunityBuzz: enhanceCommunityBuzz
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  global.LorefyWorkEnhancements = api;

  if (doc && doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else if (typeof global.MutationObserver === 'function') boot();
})(typeof window !== 'undefined' ? window : globalThis, typeof document !== 'undefined' ? document : null);
