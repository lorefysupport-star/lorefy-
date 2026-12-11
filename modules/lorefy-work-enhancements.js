/* Progressive Work Detail enhancements (v3):
   1. Spoiler-free & Top-rated Review Filter/Sort toolbar + inline Write Review CTA (CSS-only, zero React DOM moves)
   2. Reading Pace & Remaining Time Calculator inside reading checkpoint
   3. Visual score fill bars inside the 2x2 Detailed Scores Bento
   4. Community Discussions strip for the current work ("مناقشات المجتمع")
   5. 1-Tap Quick Quote bottom sheet saving directly to canonical Reading Diary + optional Community share */
(function (global, doc) {
  'use strict';

  var DIARY_KEY = 'lorefy.user.readingDiary.v1';
  var COMMUNITY_KEY = 'lorefy.community.posts.v1';
  var PROGRESS_KEY = 'lorefy.readingProgress.v1';

  function isEn() {
    return doc && doc.documentElement && doc.documentElement.lang === 'en';
  }
  function uiText(ar, en) {
    return isEn() ? en : ar;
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

  function currentWorkContext(page) {
    var params = new URLSearchParams(global.location ? global.location.search : '');
    var workId = String(params.get('novel') || params.get('work') || '').trim();
    var titleEl = page && page.querySelector('.lf-detail-content h1');
    var posterEl = page && page.querySelector('.lf-detail-content .lf-work-poster');
    var factsEl = page && page.querySelector('.lf-detail-content .lf-work-facts');
    var title = titleEl ? titleEl.textContent.trim() : '';
    var image = posterEl ? (posterEl.getAttribute('src') || '') : '';
    var factsText = factsEl ? factsEl.textContent : '';
    var isNovel = /رواية|كتاب|novel|book|light novel/i.test(factsText);
    var progress = readJson(PROGRESS_KEY, {}) || {};
    var progEntry = workId && progress[workId];
    var chapter = Number(progEntry && typeof progEntry === 'object' ? (progEntry.chapter || progEntry.ch || 0) : progEntry || 0);
    return {
      workId: workId,
      title: title,
      image: image,
      isNovel: isNovel,
      chapter: Number.isFinite(chapter) && chapter > 0 ? Math.floor(chapter) : null
    };
  }

  /* ------------------------------------------------------------------------
     1. Reading Pace & Completion Calculator (.lf-work-pace-strip)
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
    // Read actual chapter/page counts from progress text first (progress element uses 0..100%).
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
    if (pace && pace.completed || pctOnly === 100) {
      existing.appendChild(el('span', { class: 'lf-work-pace-pill is-done' }, [
        icon('check-circle-2', 13),
        el('span', { text: uiText('100% · أتممت العمل بالكامل', '100% · Completed') })
      ]));
    } else if (pace) {
      existing.appendChild(el('span', { class: 'lf-work-pace-pill is-pct', text: uiText(pace.pct + '% مكتمل', pace.pct + '% done') }));
      existing.appendChild(el('span', { class: 'lf-work-pace-pill', text: uiText('متبقي ' + pace.remaining + (ctx.isNovel ? ' صفحة' : ' فصلاً'), pace.remaining + ' left') }));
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
     2. Reviews Filter & Sort Toolbar (CSS-Only, Zero React DOM Mutation)
     ------------------------------------------------------------------------ */
  function parseReviewScore(card) {
    var scoreNode = card.querySelector('.lf-rating-display, [class*="rating"], [class*="score"]');
    var txt = scoreNode ? scoreNode.textContent : card.textContent;
    var m = String(txt || '').match(/([0-5](?:\.\d{1,2})?)/);
    return m ? parseFloat(m[1]) : 0;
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
      bar.appendChild(writeBtn);
      var modes = [
        { key: 'all', label: uiText('الكل', 'All') },
        { key: 'safe', label: uiText('بدون حرق', 'Spoiler-free') },
        { key: 'top', label: uiText('الأعلى تقييماً', 'Top rated') },
        { key: 'recommended', label: uiText('موصى بها', 'Recommended') }
      ];
      modes.forEach(function (mode) {
        var btn = el('button', {
          type: 'button',
          class: 'lf-work-review-chip',
          'data-filter-key': mode.key,
          'aria-pressed': String(mode.key === activeFilter),
          text: mode.label
        });
        btn.addEventListener('click', function () {
          panel.setAttribute('data-review-filter', mode.key);
          Array.prototype.forEach.call(bar.querySelectorAll('.lf-work-review-chip'), function (b) {
            b.setAttribute('aria-pressed', String(b.getAttribute('data-filter-key') === mode.key));
          });
          if (list) applyReviewTags(panel, list, bar);
        });
        bar.appendChild(btn);
      });
      bar.appendChild(el('span', { class: 'lf-work-review-count', 'data-no-translate': '1' }));
      if (list) panel.insertBefore(bar, list);
      else panel.appendChild(bar);
      hydrate(bar);
    }
    var hasReviews = !!(list && cards.length >= 1);
    Array.prototype.forEach.call(bar.querySelectorAll('.lf-work-review-chip, .lf-work-review-count'), function (node) {
      node.hidden = !hasReviews;
    });
    bar.hidden = false;
    if (hasReviews) applyReviewTags(panel, list, bar);
  }

  /* ------------------------------------------------------------------------
     2.5 Visual Score Fill Bars inside Detailed Scores Bento (.lf-score-bar)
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

  function applyReviewTags(panel, list, bar) {
    var mode = panel.getAttribute('data-review-filter') || 'all';
    var cards = Array.prototype.slice.call(list.querySelectorAll('.lf-review-card'));
    var visible = 0;
    cards.forEach(function (card, idx) {
      var text = String(card.textContent || '');
      var hasSpoiler = !!(card.querySelector('[class*="spoiler"], details') || /حرق|spoiler/i.test(text));
      var isRec = /يوصي بها|أنصح بها|موصى|recommend/i.test(text) && !/لا يوصي|not recommend/i.test(text);
      var score = parseReviewScore(card);
      card.setAttribute('data-review-spoiler', hasSpoiler ? '1' : '0');
      card.setAttribute('data-review-recommended', isRec ? '1' : '0');
      if (mode === 'top') {
        card.style.order = String(-Math.round(score * 100));
      } else {
        card.style.order = String(idx);
      }
      var hidden = (mode === 'safe' && hasSpoiler) || (mode === 'recommended' && !isRec);
      if (!hidden) visible++;
    });
    var badge = bar.querySelector('.lf-work-review-count');
    if (badge) badge.textContent = String(visible);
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
     3. Community Discussions Strip for This Work (.lf-work-community-buzz)
     ------------------------------------------------------------------------ */
  function matchingCommunityPosts(ctx) {
    var posts = [];
    try {
      if (typeof global.__lorefyCommunityPostsSnapshot === 'function') {
        posts = global.__lorefyCommunityPostsSnapshot() || [];
      }
    } catch (e) {}
    if (!posts.length) {
      var stored = readJson(COMMUNITY_KEY, []);
      if (Array.isArray(stored)) posts = stored;
    }
    var wid = String(ctx.workId || '').toLowerCase();
    var titleLower = String(ctx.title || '').toLowerCase();
    var firstWord = titleLower.split(/\s+/)[0] || '';
    return posts.filter(function (p) {
      if (!p || typeof p !== 'object') return false;
      var att = p.attachment || {};
      if (wid && String(att.workId || '').toLowerCase() === wid) return true;
      if (titleLower && String(att.title || '').toLowerCase().indexOf(titleLower) >= 0) return true;
      var body = String(p.body || '').toLowerCase();
      if (titleLower.length >= 4 && body.indexOf(titleLower) >= 0) return true;
      if (firstWord.length >= 5 && body.indexOf('#' + firstWord) >= 0) return true;
      return false;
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
        var snippet = String(post.body || '').replace(/\|\|[^|]+\|\|/g, uiText(' [حرق] ', ' [spoiler] ')).trim();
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

  /* ------------------------------------------------------------------------
     4. 1-Tap Quick Quote Bottom Sheet (.lf-quick-quote-sheet)
     ------------------------------------------------------------------------ */
  function saveQuickQuoteToDiary(ctx, quoteText, chapterNum, spoiler) {
    var clean = String(quoteText || '').trim().slice(0, 400);
    if (!clean) return null;
    var ch = Number(chapterNum);
    var entry = {
      eventId: 'q-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      id: String(ctx.workId || ''),
      type: 'quote',
      quote: clean,
      anchorType: ctx.isNovel ? 'page' : 'chapter',
      anchorValue: Number.isFinite(ch) && ch > 0 ? Math.floor(ch) : (ctx.chapter || null),
      spoiler: !!spoiler,
      at: new Date().toISOString()
    };
    var diary = readJson(DIARY_KEY, []);
    if (!Array.isArray(diary)) diary = [];
    diary.unshift(entry);
    writeJson(DIARY_KEY, diary.slice(0, 300));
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
    var textarea = el('textarea', {
      class: 'lf-quick-quote-text',
      rows: '4',
      maxlength: '400',
      dir: 'auto',
      placeholder: uiText('اكتب الاقتباس الذي لفتك من هذا العمل…', 'Write the quote that stood out to you…'),
      'aria-label': uiText('نص الاقتباس', 'Quote text')
    });
    var chapterInput = el('input', {
      type: 'number',
      min: '1',
      max: '9999',
      inputmode: 'numeric',
      class: 'lf-quick-quote-anchor',
      value: ctx.chapter ? String(ctx.chapter) : '',
      placeholder: ctx.isNovel ? uiText('رقم الصفحة (اختياري)', 'Page # (optional)') : uiText('رقم الفصل (اختياري)', 'Chapter # (optional)'),
      'aria-label': uiText('الموضع في العمل', 'Location in work')
    });
    var spoilerToggle = el('input', { type: 'checkbox', class: 'lf-quick-quote-spoiler-check' });
    var saveBtn = el('button', { type: 'button', class: 'lf-quick-quote-save', text: uiText('حفظ في اقتباساتي', 'Save to my quotes') });
    var shareBtn = el('button', { type: 'button', class: 'lf-quick-quote-share', text: uiText('حفظ ومشاركة في المجتمع', 'Save & share in Community') });
    saveBtn.disabled = true;
    shareBtn.disabled = true;
    var closeBtn = el('button', { type: 'button', class: 'lf-quick-quote-close', 'aria-label': uiText('إغلاق', 'Close'), text: uiText('إلغاء', 'Cancel') });

    function dismiss() {
      if (overlay.isConnected) overlay.remove();
    }
    textarea.addEventListener('input', function () {
      var empty = !textarea.value.trim();
      saveBtn.disabled = empty;
      shareBtn.disabled = empty;
    });
    closeBtn.addEventListener('click', dismiss);

    saveBtn.addEventListener('click', function () {
      var entry = saveQuickQuoteToDiary(ctx, textarea.value, chapterInput.value, spoilerToggle.checked);
      if (!entry) return;
      dismiss();
    });
    shareBtn.addEventListener('click', function () {
      var entry = saveQuickQuoteToDiary(ctx, textarea.value, chapterInput.value, false);
      if (!entry) return;
      dismiss();
      if (global && typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
        global.dispatchEvent(new global.CustomEvent('lorefy:compose-quote', {
          detail: {
            kind: 'quote',
            workId: ctx.workId,
            title: ctx.title,
            image: ctx.image,
            quote: entry.quote,
            anchorType: entry.anchorType,
            anchorValue: entry.anchorValue,
            spoiler: false
          }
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
    overlay.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); dismiss(); } });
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
    enhanceReadingPace(page, ctx);
    enhanceScoreBars(page);
    enhanceReviewsFilter(page);
    enhanceCommunityBuzz(page, ctx);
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
    var observer = new global.MutationObserver(schedule);
    observer.observe(doc.body, { childList: true, subtree: true });
    schedule();
  }

  var api = {
    computeReadingPace: computeReadingPace,
    formatDuration: formatDuration,
    saveQuickQuoteToDiary: saveQuickQuoteToDiary,
    openQuickQuoteSheet: openQuickQuoteSheet,
    enhanceReadingPace: enhanceReadingPace,
    enhanceScoreBars: enhanceScoreBars,
    enhanceReviewsFilter: enhanceReviewsFilter,
    enhanceCommunityBuzz: enhanceCommunityBuzz
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  global.LorefyWorkEnhancements = api;

  if (doc && doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else if (typeof global.MutationObserver === 'function') boot();
})(typeof window !== 'undefined' ? window : globalThis, typeof document !== 'undefined' ? document : null);
