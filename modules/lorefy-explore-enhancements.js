(function (root) {
  'use strict';

  function isShortWork(work) {
    if (!work) return false;
    var pages = Number(work.pages || work.pageCount) || 0;
    var chapters = Number(work.ch || work.chapters) || 0;
    return (pages > 0 && pages <= 250) || (chapters > 0 && chapters <= 40);
  }

  function realRating(work) {
    var r = Number(work && work.r);
    return work && work.rSrc && Number.isFinite(r) && r > 0 && r <= 5 ? r : 0;
  }

  function computeTasteMatch(work, preferences, library, getWork) {
    if (!work) return 0;
    if (root.LorefyWorkEnhancements && typeof root.LorefyWorkEnhancements.computeTasteMatch === 'function') {
      var pct = root.LorefyWorkEnhancements.computeTasteMatch(work, preferences || {}, realRating(work));
      return Number.isFinite(pct) ? pct : 0;
    }
    var prefGenres = new Set(((preferences && preferences.genres) || []).map(function (g) { return String(g || '').toLowerCase(); }));
    var workGenres = (work.genres || []).map(function (g) { return String(g || '').toLowerCase(); });
    if (!prefGenres.size || !workGenres.length) return 0;
    var hits = workGenres.filter(function (g) { return prefGenres.has(g); }).length;
    if (!hits) return 0;
    return Math.min(98, 72 + hits * 9 + (realRating(work) >= 4.2 ? 5 : 0));
  }

  function isDislikeReview(row) {
    if (!row) return false;
    var r = Number(Object.prototype.hasOwnProperty.call(row, 'r') ? row.r : row.rating);
    var neg = row.recVal !== undefined ? row.recVal === 'no' : row.recommend !== undefined ? row.recommend === false : row.rec === false;
    return Number.isFinite(r) && r === 0 && neg;
  }

  function deriveCommunityTrending(reviews, getWork, options) {
    options = options || {};
    var aliases = root.LorefyCatalogAliases || {};
    var policy = root.LorefyCatalogPolicy;
    var groups = new Map();
    function canonical(id) {
      var k = String(id || ''), seen = new Set();
      while (aliases[k] && !seen.has(k)) { seen.add(k); k = String(aliases[k]); }
      return k;
    }
    (reviews || []).forEach(function (row) {
      if (!row || row.is_public === false) return;
      var wid = canonical(row.mid || row.work_id);
      if (!wid) return;
      var raw = Object.prototype.hasOwnProperty.call(row, 'r') ? row.r : row.rating;
      var rating = Number(raw);
      var disliked = isDislikeReview(row);
      if (!disliked && (!Number.isFinite(rating) || rating <= 0 || rating > 5)) return;
      var g = groups.get(wid);
      if (!g) { g = { id: wid, count: 0, ratedCount: 0, total: 0, dislikes: 0, latest: 0 }; groups.set(wid, g); }
      g.count++;
      if (disliked) g.dislikes++;
      else { g.ratedCount++; g.total += rating; }
      var ts = Number(row.ts) || Date.parse(row.created_at) || 0;
      if (ts > g.latest) g.latest = ts;
    });
    var rows = [];
    groups.forEach(function (g) {
      var work = typeof getWork === 'function' ? getWork(g.id) : null;
      if (!work) return;
      if (policy && (policy.isExcludedWork(work) || policy.isExplicitWork(work) || policy.isAiGeneratedWork(work))) return;
      var avg = g.ratedCount > 0 ? g.total / g.ratedCount : 0;
      rows.push({ work: work, count: g.count, avg: avg, dislikes: g.dislikes, latest: g.latest });
    });
    rows.sort(function (a, b) {
      return (b.count - a.count) || (b.avg - a.avg) || (b.latest - a.latest) || String(a.work.id).localeCompare(String(b.work.id));
    });
    return rows.slice(0, options.limit || 12);
  }

  var arabicPlural = new Intl.PluralRules('ar');
  function reviewCount(n, en) {
    if (en) return n + (n === 1 ? ' review' : ' reviews');
    if (n === 1) return 'مراجعة واحدة';
    if (n === 2) return 'مراجعتان';
    return n + (arabicPlural.select(n) === 'few' ? ' مراجعات' : ' مراجعة');
  }

  function iconEl(h, name, size) {
    var comp = root.NenIcons && root.NenIcons[name];
    return comp ? h(comp, { size: size || 16, 'aria-hidden': true }) : null;
  }

  // A rating is always the feather and its number.
  function scoreEl(h, value) { return h('span', { className: 'lf-score', dir: 'ltr' }, iconEl(h, 'Feather', 12), value); }

  function QuickFilterRail(props) {
    var React = root.React, h = React.createElement;
    var en = props.language === 'en';
    var t = function (ar, eng) { return en ? eng : ar; };
    var active = props.filters || {};
    var searching = !!props.searching;
    var rating = Number(active.rating) || 0;
    var status = active.status || 'all';
    var isShort = !!active.short;

    function togglePatch(patch) {
      if (typeof props.onPatch === 'function') props.onPatch(patch);
    }

    var pills = [];
    if (searching && Array.isArray(props.types)) {
      var formats = props.types.filter(function (tp) { return tp !== props.allType; });
      pills.push(h('button', {
        key: 'fmt-all',
        type: 'button',
        className: 'lf-exp-pill' + (!active.format ? ' is-active' : ''),
        'aria-pressed': !active.format,
        onClick: function () { togglePatch({ format: '' }); }
      }, t('الكل', 'All')));
      formats.slice(0, 6).forEach(function (tp) {
        var on = active.format === tp;
        pills.push(h('button', {
          key: 'fmt-' + tp,
          type: 'button',
          className: 'lf-exp-pill' + (on ? ' is-active' : ''),
          'aria-pressed': on,
          onClick: function () { togglePatch({ format: on ? '' : tp }); }
        }, props.typeLabel ? props.typeLabel(tp) : tp));
      });
    }

    var presets = [
      { key: 'r4', label: scoreEl(h, '4.0+'), on: rating >= 4 && rating < 4.5, patch: { rating: rating >= 4 && rating < 4.5 ? 0 : 4 } },
      { key: 'r45', label: scoreEl(h, '4.5+'), on: rating >= 4.5, patch: { rating: rating >= 4.5 ? 0 : 4.5 } },
      { key: 'completed', label: t('مكتمل', 'Completed'), on: status === 'completed', patch: { status: status === 'completed' ? 'all' : 'completed' } },
      { key: 'ongoing', label: t('مستمر', 'Ongoing'), on: status === 'ongoing', patch: { status: status === 'ongoing' ? 'all' : 'ongoing' } },
      { key: 'short', label: t('قراءة قصيرة', 'Short read'), on: isShort, patch: { short: !isShort } }
    ];

    presets.forEach(function (preset) {
      pills.push(h('button', {
        key: preset.key,
        type: 'button',
        className: 'lf-exp-pill' + (preset.on ? ' is-active' : ''),
        'aria-pressed': preset.on,
        onClick: function () { togglePatch(preset.patch); }
      }, preset.label));
    });

    return h('div', {
      className: 'lf-exp-quick-rail',
      role: 'group',
      'aria-label': t('فلاتر سريعة', 'Quick filters')
    }, pills);
  }

  function InteractiveSurpriseCard(props) {
    var React = root.React, h = React.createElement;
    var pool = Array.isArray(props.pool) ? props.pool : [];
    var idxState = React.useState(0), idx = idxState[0], setIdx = idxState[1];
    if (!pool.length) return null;
    var en = props.language === 'en';
    var t = function (ar, eng) { return en ? eng : ar; };
    var work = pool[idx % pool.length];
    if (!work) return null;
    var rating = realRating(work);
    var inLib = !!(props.library && props.library[work.id]);
    var match = computeTasteMatch(work, props.preferences, props.library, props.getWork);
    var src = props.cover ? props.cover(work) : '';
    var fallback = props.fallback ? props.fallback(work) : '';

    function nextPick() {
      if (pool.length <= 1) return;
      setIdx(function (n) {
        var step = Math.max(1, Math.floor(Math.random() * Math.min(7, pool.length - 1)));
        return (n + step) % pool.length;
      });
    }

    return h('div', { className: 'lf-exp-surprise-card', 'data-surprise-work': work.id },
      h('div', { className: 'lf-exp-surprise-head' },
        h('span', { className: 'lf-exp-surprise-eyebrow' }, iconEl(h, 'Sparkles', 13), t('اقتراح فوري لك', 'Instant pick for you')),
        match >= 70 && h('span', { className: 'lf-exp-match-chip', dir: 'ltr' }, match + '% ' + t('تطابق', 'match'))
      ),
      h('div', { className: 'lf-exp-surprise-body', key: work.id },
        h('button', {
          type: 'button',
          className: 'lf-exp-surprise-cover',
          'aria-label': t('فتح ', 'Open ') + work.title,
          onClick: function () { props.onOpen && props.onOpen(work); }
        }, h('img', { src: src, alt: '', loading: 'lazy', decoding: 'async', onError: props.onCoverError, 'data-fallback': fallback })),
        h('div', { className: 'lf-exp-surprise-copy' },
          h('strong', { dir: 'auto', 'data-no-translate': '1' }, work.title),
          work.auth && h('small', { dir: 'auto', 'data-no-translate': '1' }, work.auth),
          h('div', { className: 'lf-exp-surprise-meta' },
            h('span', null, props.typeLabel ? props.typeLabel(work.type) : work.type),
            rating > 0 && h('span', { className: 'lf-exp-gold-badge', dir: 'ltr' }, scoreEl(h, rating.toFixed(1))),
            isShortWork(work) && h('span', null, t('قراءة قصيرة', 'Short'))
          ),
          h('div', { className: 'lf-exp-surprise-actions' },
            h('button', {
              type: 'button',
              className: 'lf-exp-surprise-open',
              onClick: function () { props.onOpen && props.onOpen(work); }
            }, t('افتح العمل', 'Open')),
            h('button', {
              type: 'button',
              className: 'lf-exp-surprise-shuffle',
              'aria-label': t('اقتراح آخر', 'Another pick'),
              onClick: nextPick
            }, iconEl(h, 'Shuffle', 15), t('اقتراح آخر', 'Another')),
            props.onAdd && h('button', {
              type: 'button',
              className: 'lf-exp-surprise-add' + (inLib ? ' is-saved' : ''),
              'aria-label': (inLib ? t('في مكتبتك: ', 'In library: ') : t('إضافة إلى مكتبتي: ', 'Add to library: ')) + work.title,
              onClick: function () { props.onAdd(work); }
            }, iconEl(h, inLib ? 'Check' : 'Plus', 16))
          )
        )
      )
    );
  }

  function TrendingCommunityShelf(props) {
    var React = root.React, h = React.createElement;
    var items = deriveCommunityTrending(props.reviews, props.getWork, { limit: 12 });
    if (items.length < 2) return null;
    var en = props.language === 'en';
    var t = function (ar, eng) { return en ? eng : ar; };
    var title = t('المتداول في مجتمع Lorefy', 'Trending in Lorefy');

    return h('section', { className: 'lf-explore-shelf lf-exp-trending-shelf', 'data-shelf': 'community-trending' },
      h('header', { className: 'lf-explore-section-head' },
        h('div', null,
          h('small', { className: 'lf-explore-section-eyebrow' }, t('الأكثر مراجعة', 'Most reviewed')),
          h('h2', null, title)
        ),
        props.onSeeAll && h('button', {
          type: 'button',
          onClick: function () { props.onSeeAll(title, items.map(function (row) { return row.work; })); }
        }, t('عرض الكل', 'See all'), iconEl(h, en ? 'ChevronRight' : 'ChevronLeft', 16))
      ),
      h('div', { className: 'lf-explore-rail lf-exp-trending-rail' }, items.map(function (row, i) {
        var work = row.work;
        var inLib = !!(props.library && props.library[work.id]);
        return h('article', { key: work.id, className: 'lf-explore-work lf-exp-trending-card' },
          h('button', {
            type: 'button',
            className: 'lf-explore-work-open',
            'data-no-translate': '1',
            'aria-label': work.title,
            onClick: function () { props.onOpen && props.onOpen(work); }
          },
            h('span', { className: 'lf-exp-cover-wrap' },
              h('img', { src: props.cover ? props.cover(work) : '', alt: '', loading: 'lazy', decoding: 'async', onError: props.onCoverError, 'data-fallback': props.fallback ? props.fallback(work) : '' }),
              h('span', { className: 'lf-exp-rank-badge', dir: 'ltr' }, '#' + (i + 1)),
              row.avg > 0 && h('span', { className: 'lf-exp-card-rating', dir: 'ltr' }, scoreEl(h, row.avg.toFixed(1))),
              inLib && h('span', { className: 'lf-exp-card-inlib', 'aria-label': t('في مكتبتك', 'In library') }, iconEl(h, 'Check', 11))
            ),
            h('strong', { className: 'lf-explore-work-caption', dir: 'auto', 'data-no-translate': '1' }, work.title),
            h('small', { className: 'lf-explore-work-author lf-exp-trending-stats' },
              reviewCount(row.count, en),
              row.dislikes > 0 && h(React.Fragment, null, ' · ', h('span', { className: 'lf-score', dir: 'ltr', 'aria-label': t('دس لايك ', 'Dislikes ') + row.dislikes }, iconEl(h, 'ThumbsDown', 12), row.dislikes))
            )
          )
        );
      }))
    );
  }

  function FilterPillSection(props) {
    var React = root.React, h = React.createElement;
    return h('div', { className: 'lf-exp-sheet-group' },
      h('span', { className: 'lf-exp-sheet-label' }, props.label),
      h('div', { className: 'lf-exp-sheet-pills', role: 'group', 'aria-label': props.label },
        (props.options || []).map(function (opt) {
          var active = opt.value === props.value;
          return h('button', {
            key: String(opt.value),
            type: 'button',
            className: 'lf-exp-sheet-pill' + (active ? ' is-active' : ''),
            'aria-pressed': active,
            onClick: function () { props.onChange && props.onChange(opt.value); }
          }, opt.label);
        })
      )
    );
  }

  function TastePillGroup(props) {
    var React = root.React, h = React.createElement;
    var selected = Array.isArray(props.selected) ? props.selected : [];
    return h('div', { className: 'lf-exp-sheet-group' },
      h('div', { className: 'lf-exp-sheet-label-row' },
        h('span', { className: 'lf-exp-sheet-label' }, props.label),
        h('span', { className: 'lf-exp-sheet-count', dir: 'ltr' }, selected.length)
      ),
      h('div', { className: 'lf-exp-sheet-pills is-wrap' },
        (props.items || []).map(function (entry) {
          var on = selected.includes(entry.value);
          return h('button', {
            key: entry.value,
            type: 'button',
            className: 'lf-exp-sheet-pill' + (on ? ' is-active' : ''),
            'aria-pressed': on,
            onClick: function () { props.onToggle && props.onToggle(entry.value); }
          }, on ? iconEl(h, 'Check', 13) : null, entry.label);
        })
      )
    );
  }

  var HERO_AUTOPLAY_MS = 5500;

  function HeroAutoAdvance(props) {
    var React = root.React;
    var active = !!(props.active && props.count > 1 && !props.reducedMotion);
    var onAdvanceRef = React.useRef(props.onAdvance);
    onAdvanceRef.current = props.onAdvance;
    React.useEffect(function () {
      if (!active) return;
      var timer = root.setInterval(function () {
        if (root.document && root.document.hidden) return;
        var host = props.heroRef && props.heroRef.current;
        if (host && host.matches && host.matches(':hover')) return;
        if (host && root.document && host.contains(root.document.activeElement) && root.document.activeElement !== host) return;
        if (typeof onAdvanceRef.current === 'function') onAdvanceRef.current();
      }, props.interval || HERO_AUTOPLAY_MS);
      return function () { root.clearInterval(timer); };
    }, [active, props.count, props.slide, props.interval]);
    return null;
  }

  function BrowseCollections(props) {
    var React = root.React, h = React.createElement;
    var en = props.language === 'en';
    var t = function (ar, eng) { return en ? eng : ar; };
    var cards = [
      { key: 'finished', title: t('أعمال مكتملة', 'Completed stories'), sub: t('نهايات كاملة جاهزة للقراءة', 'Full stories from start to end'), icon: 'CheckCircle2' },
      { key: 'awards', title: t('حائزة على جوائز', 'Award winners'), sub: t('أعمال مختارة نالت تقديراً', 'Critically acclaimed picks'), icon: 'Award' },
      { key: 'series-start', title: t('بدايات السلاسل', 'Series starters'), sub: t('الجزء الأول لرحلات طويلة', 'Book one of great series'), icon: 'BookMarked' },
      { key: 'short', title: t('قراءات قصيرة', 'Short reads'), sub: t('تُنهيها في جلسة أو جلستين', 'Finish in a sitting or two'), icon: 'Hourglass' },
      { key: 'classics', title: t('كلاسيكيات خالدة', 'Timeless classics'), sub: t('روايات تركت أثراً عبر الزمن', 'Enduring literary classics'), icon: 'Landmark' },
      { key: 'new-voices', title: t('أصوات جديدة لك', 'New voices for you'), sub: t('مؤلفون لم تقرأ لهم بعد', 'Authors beyond your shelf'), icon: 'Sparkles' }
    ];
    return h('div', { className: 'lf-exp-browse-section lf-exp-collections-block' },
      h('header', { className: 'lf-explore-section-head' },
        h('div', null,
          h('small', { className: 'lf-explore-section-eyebrow' }, t('مجموعات منسّقة', 'Curated shelves')),
          h('h2', null, t('تصفّح حسب الفكرة', 'Curated collections'))
        )
      ),
      h('div', { className: 'lf-exp-collection-grid' }, cards.map(function (c) {
        return h('button', {
          key: c.key,
          type: 'button',
          className: 'lf-exp-collection-tile',
          onClick: function () { props.onOpenShelf && props.onOpenShelf({ key: c.key }, c.title); }
        },
          h('span', { className: 'lf-exp-collection-icon', 'aria-hidden': true }, iconEl(h, c.icon, 18)),
          h('span', { className: 'lf-exp-collection-copy' },
            h('strong', null, c.title),
            h('small', null, c.sub)
          ),
          iconEl(h, en ? 'ChevronRight' : 'ChevronLeft', 16)
        );
      }))
    );
  }

  function BrowseGenres(props) {
    var React = root.React, h = React.createElement;
    var genres = Array.isArray(props.genres) ? props.genres.slice(0, 16) : [];
    if (!genres.length) return null;
    var en = props.language === 'en';
    var t = function (ar, eng) { return en ? eng : ar; };
    return h('div', { className: 'lf-exp-browse-section lf-exp-genres-block' },
      h('header', { className: 'lf-explore-section-head' },
        h('div', null,
          h('small', { className: 'lf-explore-section-eyebrow' }, t('دخول سريع للتصنيف', 'Jump straight in')),
          h('h2', null, t('التصنيفات الشائعة', 'Popular genres'))
        )
      ),
      h('div', { className: 'lf-exp-genre-cloud' }, genres.map(function (genre) {
        var label = props.genreLabel ? props.genreLabel(genre) : genre;
        return h('button', {
          key: genre,
          type: 'button',
          className: 'lf-exp-genre-chip',
          onClick: function () { props.onPickGenre && props.onPickGenre(genre, label); }
        }, label);
      }))
    );
  }

  function FormatGenreStrip(props) {
    var React = root.React, h = React.createElement;
    var genres = Array.isArray(props.genres) ? props.genres.slice(0, 12) : [];
    if (!genres.length) return null;
    var active = Array.isArray(props.activeGenres) ? props.activeGenres : [];
    var en = props.language === 'en';
    var t = function (ar, eng) { return en ? eng : ar; };
    return h('div', { className: 'lf-exp-genre-strip', role: 'group', 'aria-label': t('التصنيفات', 'Genres') },
      h('button', {
        type: 'button',
        className: 'lf-exp-pill' + (!active.length ? ' is-active' : ''),
        'aria-pressed': !active.length,
        onClick: function () { props.onSelect && props.onSelect([]); }
      }, t('كل التصنيفات', 'All genres')),
      genres.map(function (genre) {
        var on = active.includes(genre);
        var label = props.genreLabel ? props.genreLabel(genre) : genre;
        return h('button', {
          key: genre,
          type: 'button',
          className: 'lf-exp-pill' + (on ? ' is-active' : ''),
          'aria-pressed': on,
          onClick: function () { props.onSelect && props.onSelect(on ? active.filter(function (g) { return g !== genre; }) : active.concat(genre)); }
        }, label);
      })
    );
  }

  var api = {
    HERO_AUTOPLAY_MS: HERO_AUTOPLAY_MS,
    HeroAutoAdvance: HeroAutoAdvance,
    BrowseCollections: BrowseCollections,
    BrowseGenres: BrowseGenres,
    FormatGenreStrip: FormatGenreStrip,
    isShortWork: isShortWork,
    realRating: realRating,
    computeTasteMatch: computeTasteMatch,
    deriveCommunityTrending: deriveCommunityTrending,
    reviewCount: reviewCount,
    QuickFilterRail: QuickFilterRail,
    InteractiveSurpriseCard: InteractiveSurpriseCard,
    TrendingCommunityShelf: TrendingCommunityShelf,
    FilterPillSection: FilterPillSection,
    TastePillGroup: TastePillGroup
  };

  root.LorefyExploreEnhancements = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
