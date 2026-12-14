/* Small, finite motion for every screen: press, arrival, rail depth, rolling numbers, filling bars,
   icon gestures and a burst when something turns on. Nothing loops and nothing moves without a cause.
   Reuses the springs and the one-effect-per-element owner in lorefy-interface-continuity.js. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.LorefyAlive = api; api.runtime = api.mount(root, root.LorefyContinuity); }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  var PRESS = 'button,a[href],summary,[role="button"],[role="tab"],[role="menuitem"],[role="option"]';
  var LAYER = '.lf-app,[role="dialog"],[role="menu"],.nc-sheet';
  // Things that arrive one by one. Order inside a container is the reading order.
  var ITEMS = [
    '.lf-hr-spot,.lf-hr-chart-row,.lf-hr-quote,.lf-friend-item,.lf-trending-row > *',
    '.lf-community-page > article',
    '.lf-explore-pick,.lf-explore-mood,.lf-explore-work,.lf-explore-section-head',
    '.lf-library-grid > .lf-library-card,.lf-shelf-now',
    '.lf-work-info-cell,.lf-work-story,.lf-work-cast-card,.lf-work-score-details,.lf-work-readers',
    '.lf-profile-checklist,.lf-profile-journey,.lf-profile-recent-item,.lf-profile-overview-book,.lf-profile-community-action,.lf-extras-row > *',
    '.lf-chapter-item,.lf-work-relation,.lf-work-rating-summary,.lf-work-review-list > *',
    '.lf-author-stat,.lf-author-work-tile,.lf-author-peer,.lf-author-about,.lf-author-community',
    '.lf-shop-product,.lf-store-story,.lf-store-arrivals,.lf-settings-group,.lf-inbox-group > *',
    '.lf-community-poll-option,.lf-community-compose-tools > *,.lf-empty-state,.lf-portrait-start > *',
    '.lf-status-choices > *,.lf-work-reread-box,.lf-export-templates > *,.lf-product-action,.lf-interface-entry',
    '.lf-community-thread-reply,.lf-post-thread-part,.lf-character-rating-row,.lf-rv-metric,.lf-rv-more,.lf-pe-card,.lf-interface-section',
    '.lf-reader-library-card,.lf-public-profile-library-rail > *'
  ].join(',');
  var BARS = '.lf-score-bar-fill,.lf-work-rating-bar-fill,.lf-community-poll-fill,.lf-library-progress > i,.lf-cinema-progress > i,.lf-store-ink-progress > progress';
  // Profile totals stay exact from first paint, including during navigation.
  var COUNTS = '.lf-rc-total > strong';
  var RAILS = '.lf-hr-track,.lf-explore-rail,.lf-work-cast-list,.lf-profile-recent-rail,.lf-trending-row,.lf-author-similar-rail,.lf-public-profile-library-rail';
  var BELL = '.lf-icon-button > i';
  // The vane of the rating feather drawn in index.html.
  var FEATHER = 'M21 3C16 3.2 11.4 5.2 8.6 8.3 6.3 10.9 5.7 14 6.6 17.4c2.3.6 4.4.4 6.3-.6l-.7-1.7c1.7 0 3.3-.6 4.7-1.9l-.9-1.5C18.9 10.5 20.6 7.5 21 3z';
  var REWARD = /(^|[\s-])(like|save|follow|vote|pin|favorite|favourite)(-button)?(\s|$)/;
  var WATCHED = [ITEMS, BARS, COUNTS, BELL].join(',');
  var MAX_WAITING = 120;

  function clamp(min, value, max) { return Math.max(min, Math.min(max, value)); }
  // About the same few pixels for an icon and for a wide card, so neither looks squashed.
  function pressScale(width, height) { return 1 - clamp(.022, 7 / Math.max(width, height, 1), .07); }
  // A large card leans toward the finger; x and y run 0..1 across it.
  function tilt(width, height, x, y) {
    if (width < 100 || height < 90) return null;
    return { x:(.5 - clamp(0, y, 1)) * 10, y:(clamp(0, x, 1) - .5) * 10 };
  }
  function tiltCss(lean, amount) { return 'perspective(700px) rotateX(' + (lean.x * amount).toFixed(2) + 'deg) rotateY(' + (lean.y * amount).toFixed(2) + 'deg)'; }
  function parseCount(text) {
    var found = /^(\s*)(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(\s*)$/.exec(text || '');
    if (!found) return null;
    var value = Number(found[2].replace(/,/g, '') + (found[3] || ''));
    return value > 0 ? { value:value, decimals:found[3] ? found[3].length - 1 : 0, grouped:found[2].indexOf(',') > 0 } : null;
  }
  function formatCount(count, value) {
    var parts = value.toFixed(count.decimals).split('.');
    if (count.grouped) parts[0] = parts[0].replace(/\B(?=(\d{3})+$)/g, ',');
    return parts.join('.');
  }
  // 1 when fully inside the rail, smaller as a card leaves its edge.
  function railScale(start, width, view) {
    var seen = width > 0 ? clamp(0, (Math.min(start + width, view) - Math.max(start, 0)) / width, 1) : 1;
    return seen > .985 ? 1 : +(.88 + .12 * seen).toFixed(3);
  }
  function rewards(className) { return REWARD.test(className) && !/dislike/.test(className); }

  function mount(env, continuity) {
    var doc = env.document;
    if (!doc || !doc.body || !continuity || !env.MutationObserver || !env.IntersectionObserver || !env.Element.prototype.animate) return;
    var motion = continuity.animator(env), spring = continuity.spring;
    var still = function () { return continuity.reduced(env); };
    function animate(node, keys, spec) {
      return node.animate(keys, { duration:spec.duration, easing:spec.easing, fill:spec.fill || 'none' });
    }

    /* What an action feels and sounds like, for the few things that really happen. Reduced motion does
       not silence it; each has its own switch. Builds without the plugin stay still. */
    var success = -1e4;
    function feel(touch, sound, step) {
      if (sound && env.LorefySound) env.LorefySound.play(sound, step);
      try {
        var haptics = env.Capacitor && env.Capacitor.Plugins && env.Capacitor.Plugins.Haptics;
        if (!touch || !haptics || env.localStorage.getItem('lorefy.ui.haptics.v1') === 'off') return;
        if (touch === 'SUCCESS') { if (env.performance.now() - success < 900) return; success = env.performance.now(); }
        (touch === 'SUCCESS' || touch === 'ERROR' ? haptics.notification({ type:touch }) : haptics.impact({ style:touch })).catch(function () {});
      } catch (error) { /* feedback only */ }
    }

    /* Press: sinks on touch-down, springs back on release from wherever it is. */
    var held = null;
    function pressHost(target) {
      if (target.matches('.lf-nav-item')) return target.querySelector('.lf-nav-icon');
      if (target.matches('.lf-jacket-zoom')) return target.parentElement.querySelector('.lf-work-poster') || target;
      // An empty button laid over a card: the card is what the finger touches.
      var parent = target.parentElement, a = target.getBoundingClientRect(), b = parent && parent.getBoundingClientRect();
      if (b && b.width * b.height <= a.width * a.height * 1.3 && !parent.matches('.nc-screen') && env.getComputedStyle(target).position === 'absolute') return parent;
      return target;
    }
    function sink(press) {
      press.timer = 0;
      var node = press.node, r = node.getBoundingClientRect();
      if (!node.isConnected || !r.width || r.height > env.innerHeight * .7) return;
      press.sunk = true;
      // A card at the edge of a row already rests smaller than 1.
      var rest = Number(node.style.scale) || 1;
      press.scale = animate(node, [{ scale:String(rest) }, { scale:String(rest * pressScale(r.width, r.height)) }], { duration:130, easing:'cubic-bezier(.2,.8,.3,1)', fill:'forwards' });
      // Snapping measures the leaning card, so the row would creep under a held finger.
      var rail = node.parentElement; if (rail && rail.matches(RAILS)) { press.rail = rail; rail.style.scrollSnapType = 'none'; }
      // Only where the card has no transform of its own: an additive one is recalculated on the main thread every frame.
      press.lean = env.getComputedStyle(node).transform === 'none' ? tilt(r.width, r.height, (press.x - r.x) / r.width, (press.y - r.y) / r.height) : null;
      if (press.lean) press.tilt = animate(node, [{ transform:tiltCss(press.lean, 0) }, { transform:tiltCss(press.lean, 1) }], { duration:180, easing:'cubic-bezier(.2,.8,.3,1)', fill:'forwards' });
    }
    function release(press, swiped) {
      if (press.timer) env.clearTimeout(press.timer);
      if (!press.sunk) return;
      press.sunk = false;
      if (press.rail) env.setTimeout(function () { press.rail.style.scrollSnapType = ''; }, swiped ? 0 : 400);
      var from = env.getComputedStyle(press.node).scale;
      // The finger turned into a scroll: settle quietly, the bounce belongs to a tap.
      var back = swiped ? { duration:140, easing:'ease-out' } : spring(.34, .6);
      var leaned = press.tilt ? press.tilt.effect.getComputedTiming().progress : 0;
      press.scale.cancel(); if (press.tilt) press.tilt.cancel();
      if (!press.node.isConnected || still()) return;
      animate(press.node, [{ scale:from === 'none' ? '1' : from }, { scale:press.node.style.scale || '1' }], back);
      if (press.lean) animate(press.node, [{ transform:tiltCss(press.lean, leaned) }, { transform:tiltCss(press.lean, 0) }], back);
    }
    function letGo(event) {
      var press = held; held = null;
      if (!press) return;
      // A tap shorter than the scroll guard still answers.
      if (press.timer && event.type === 'pointerup') { env.clearTimeout(press.timer); sink(press); env.setTimeout(release, 90, press); }
      else release(press, event.type === 'pointercancel');
    }
    doc.addEventListener('pointerdown', function (event) {
      if (held) { release(held); held = null; }
      var target = event.isPrimary && !event.button && event.target.closest && event.target.closest(PRESS);
      if (!target || target.disabled || target.getAttribute('aria-disabled') === 'true' || !target.closest(LAYER) || still()) return;
      var node = pressHost(target); if (!node) return;
      var press = held = { node:node, x:event.clientX, y:event.clientY, timer:0 };
      // A finger may be starting a scroll: wait a moment so lists do not flinch under every swipe.
      if (event.pointerType === 'touch') press.timer = env.setTimeout(sink, 55, press); else sink(press);
    }, { capture:true, passive:true });
    doc.addEventListener('pointerup', letGo, true);
    doc.addEventListener('pointercancel', letGo, true);

    /* Arrival: each item settles in once, when it first comes into view. */
    var known = new WeakSet(), waiting = new Map(), counting = new Set(), homes = new WeakMap(), queue = new Set(), frame = 0, pass = 0, quiet = 0;
    function screenOf(node) { return node.closest('.nc-screen') || node.closest(LAYER) || doc.body; }
    // The first batch of a kind arrives on this screen. After that only items still below the fold or
    // further along a row do: a re-render of what the reader is already looking at stays still.
    function arrives(node) {
      var screen = screenOf(node), seen = homes.get(screen), parent = node.parentElement, key = parent.className + '>' + node.classList[0];
      if (!seen) homes.set(screen, seen = new Map());
      if (!seen.has(key)) seen.set(key, pass);
      return seen.get(key) === pass || parent.matches(RAILS) || node.getBoundingClientRect().top >= env.innerHeight;
    }
    // Another script's effect owns the node; stylesheet entrances and colour transitions do not count.
    function busy(node) { return node.getAnimations().some(function (a) { return !a.transitionProperty && !a.animationName; }); }
    // Rows snap to a card's leading edge, and bars fill from it: scaling from there moves neither.
    function leading(node) { return env.getComputedStyle(node).direction === 'rtl' ? '100% 50%' : '0% 50%'; }
    function entrance(node) {
      // The reader button and score share a card. Keep their tap geometry stable.
      if (node.matches('.lf-friend-item')) return [{opacity:0}, {opacity:1}];
      var rail = node.parentElement && node.parentElement.matches(RAILS);
      var edge = rail && leading(node);
      return rail ? [{ opacity:0, scale:'.9', transformOrigin:edge }, { transformOrigin:edge }] : [{ opacity:0, translate:'0 20px', scale:'.975' }, { opacity:1, translate:'0 0', scale:'1' }];
    }
    // A paused first frame keeps an item unseen until its turn; cancelling it always shows the item.
    function wait(node) {
      if (waiting.size >= MAX_WAITING) return;
      var settle = spring(.46, .86), animation = node.animate(entrance(node), { duration:settle.duration, easing:settle.easing, fill:'backwards' });
      animation.pause(); waiting.set(node, animation);
    }
    function play(node, order) {
      var animation = waiting.get(node); waiting.delete(node);
      if (animation) { animation.effect.updateTiming({ delay:Math.min(order, 7) * 45 }); animation.play(); }
    }
    function fill(node, order) {
      var edge = leading(node);
      motion.play(node, [{ scale:'0 1', transformOrigin:edge }, { scale:'1 1', transformOrigin:edge }], { duration:560, easing:'cubic-bezier(.22,1,.36,1)', delay:120 + Math.min(order, 7) * 45 });
    }
    // Writes into the text node React already owns and ends on its exact text; gives up if anyone else writes.
    function countUp(node) {
      var text = node.childNodes.length === 1 && node.firstChild.nodeType === 3 && node.firstChild, final = text && text.nodeValue, count = parseCount(final);
      if (!count || node.closest('[aria-live]')) return;
      var began = 0, last = final, run = { finish:function () { if (text.nodeValue === last) text.nodeValue = final; counting.delete(run); } };
      counting.add(run);
      env.requestAnimationFrame(function step(now) {
        if (!counting.has(run)) return;
        if (text.nodeValue !== last) { counting.delete(run); return; }
        began = began || now;
        var t = Math.min(1, (now - began) / 700);
        if (t === 1 || !node.isConnected) return run.finish();
        text.nodeValue = last = formatCount(count, count.value * (1 - Math.pow(1 - t, 4)));
        env.requestAnimationFrame(step);
      });
    }
    // The bell swings when there is more to read than the last time it rang, not on every visit.
    var rung = 0;
    function ring(badge) {
      var count = parseInt(badge.textContent, 10) || 0, bell = badge.parentElement.querySelector('svg'), more = count > rung;
      rung = count;
      if (!more || !bell) return;
      motion.play(bell, [0, 16, -13, 9, -5, 0].map(function (turn) { return { rotate:turn + 'deg', transformOrigin:'50% 10%' }; }), { duration:600, easing:'ease-in-out' });
      motion.play(badge, [{ scale:'0' }, { scale:'1' }], spring(.36, .5));
    }
    var sight = new env.IntersectionObserver(function (entries) {
      var shown = entries.filter(function (e) { return e.isIntersecting; });
      shown.sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top; });
      var order = 0, rows = new Set();
      shown.forEach(function (entry) {
        var node = entry.target; sight.unobserve(node);
        if (waiting.has(node)) { play(node, order++); if (node.parentElement && node.parentElement.matches(RAILS)) rows.add(node.parentElement); }
        else if (still() || doc.hidden) return;
        else if (node.matches(BARS)) fill(node, order);
        else if (node.matches(COUNTS)) countUp(node);
        else if (node.matches(BELL)) ring(node);
      });
      rows.forEach(depth);
    });
    function admit() {
      frame = 0; pass++;
      waiting.forEach(function (a, n) { if (!n.isConnected) { a.cancel(); waiting.delete(n); sight.unobserve(n); } });
      var nodes = []; queue.forEach(function (n) {
        if (!n.isConnected) return;
        if (n.matches(WATCHED)) nodes.push(n);
        Array.prototype.push.apply(nodes, n.querySelectorAll(WATCHED));
      });
      queue.clear();
      if (!nodes.length || still() || doc.hidden) return;
      var calm = quiet > Date.now();
      nodes = nodes.filter(function (n) { if (known.has(n)) return false; known.add(n); return !!n.closest(LAYER) && !n.closest('.lf-continuity-exit'); });
      // Read everything first, then start animations, so one pass costs one layout.
      var fresh = nodes.map(function (n) { return (n.matches(BELL) || arrives(n) && !calm) && !busy(n); });
      nodes.forEach(function (n, i) {
        if (n.matches(ITEMS) && fresh[i]) wait(n);
        if (fresh[i]) sight.observe(n);
      });
    }
    new env.MutationObserver(function (records) {
      records.forEach(function (r) { r.addedNodes.forEach(function (n) { if (n.nodeType === 1) queue.add(n); }); });
      if (queue.size && !frame) frame = env.requestAnimationFrame(admit);
    }).observe(doc.body, { childList:true, subtree:true });

    /* Rail depth: cards leaving the edge of a row step back a little. */
    var rails = new Set(), railFrame = 0;
    function depth(rail) {
      if (still()) return;
      var view = rail.clientWidth, left = rail.scrollLeft, items = Array.from(rail.children);
      if (rail.scrollWidth <= view + 4) return;
      var scales = items.map(function (n) { return railScale(n.offsetLeft - (n.offsetParent === rail ? 0 : rail.offsetLeft) - left, n.offsetWidth, view); });
      var edge = leading(rail);
      items.forEach(function (n, i) { var next = scales[i] === 1 ? '' : String(scales[i]); if (n.style.scale !== next) { n.style.scale = next; n.style.transformOrigin = next && edge; } });
    }
    doc.addEventListener('scroll', function (event) {
      var rail = event.target;
      if (!rail.matches || !rail.matches(RAILS)) return;
      rails.add(rail);
      if (!railFrame) railFrame = env.requestAnimationFrame(function () { railFrame = 0; rails.forEach(depth); rails.clear(); });
    }, { capture:true, passive:true });

    /* A cover fades in when its file arrives, instead of popping. */
    var loaded = new Set();
    doc.addEventListener('load', function (event) {
      var img = event.target;
      if (img.tagName !== 'IMG' || loaded.has(img.currentSrc)) return;
      if (loaded.size > 600) loaded.clear();
      loaded.add(img.currentSrc);
      if (still() || doc.hidden || !img.closest('.lf-app') || img.offsetWidth < 40 || img.getAnimations().length) return;
      motion.play(img, [{ opacity:0 }, { opacity:env.getComputedStyle(img).opacity }], { duration:320, easing:'ease-out' });
    }, true);

    /* Taps: the tab's icon makes its own gesture, numbers roll, and turning something on sparkles. */
    var GESTURES = [
      [{ translate:'0 0' }, { translate:'0 -5px', offset:.4 }, { translate:'0 0' }],
      [{ rotate:'0deg' }, { rotate:'180deg' }],
      [{ scale:'1' }, { scale:'.62 1.06', offset:.4 }, { scale:'1' }],
      [{ rotate:'0deg' }, { rotate:'-12deg', offset:.3 }, { rotate:'10deg', offset:.65 }, { rotate:'0deg' }]
    ];
    // What each symbol does when its button is tapped, matched on the Lucide name.
    function swing(at, turns) { return turns.map(function (turn) { return { rotate:turn + 'deg', transformOrigin:at }; }); }
    function nudge(x, y) { return [{ translate:'0 0' }, { translate:x + 'px ' + y + 'px', offset:.4 }, { translate:'0 0' }]; }
    function pop(size) { return [{ scale:'1' }, { scale:String(size), offset:.4 }, { scale:'1' }]; }
    var SYMBOLS = [
      [/^(bell|shopping|gift|lamp|tag)/, swing('50% 10%', [0, 16, -13, 8, -4, 0])],
      [/^(settings|cog|compass|globe|sun|plus|x$)/, swing('50% 50%', [0, 90])],
      [/^(refresh|rotate|repeat|history)/, swing('50% 50%', [0, 360])],
      [/^(pencil|pen|squarepen|edit|feather|highlighter)/, [{ rotate:'0deg', translate:'0 0' }, { rotate:'-14deg', translate:'-2px 1px', offset:.3 }, { rotate:'6deg', translate:'2px 0', offset:.65 }, { rotate:'0deg', translate:'0 0' }]],
      [/^(trash|lock|shield|flag|alert|triangle)/, swing('50% 90%', [0, -9, 8, -5, 0])],
      [/^(moon|clock|timer|calendar|palette)/, swing('50% 50%', [0, -22, 10, 0])],
      [/^(share|upload|externallink|send|chevronup|arrowup)/, nudge(0, -5)],
      [/^(download|import|bookmark|pin|chevrondown|arrowdown|thumbsdown)/, nudge(0, 4)],
      [/^(chevronleft|arrowleft|undo)/, nudge(-5, 0)],
      [/^(chevronright|arrowright|redo|play|shuffle|sliders|filter|listfilter)/, nudge(5, 0)],
      [/^(message|reply|quote|users|search)/, swing('30% 80%', [0, -12, 9, -4, 0])],
      [/^(eye|book)/, [{ scale:'1' }, { scale:'1 .25', offset:.4 }, { scale:'1' }]],
      [/^(heart|thumbsup|star|sparkle|crown|flame|zap|check|camera|image|ellipsis|more|copy|minus|menu|layout|grid|list)/, pop(1.22)]
    ];
    function symbolName(svg) { return (svg.getAttribute('data-icon') || (/lucide-([\w-]+)/.exec(svg.getAttribute('class') || '') || [])[1] || '').toLowerCase().replace(/-/g, ''); }
    function symbolGesture(control) {
      var svgs = control.querySelectorAll('svg'), svg = svgs[0];
      if (!svg || svgs.length > 2 || control.closest('.lf-rv-scale,.lf-author-stars')) return;
      var name = symbolName(svg), found = name && SYMBOLS.find(function (s) { return s[0].test(name); });
      // A symbol that already rests turned or scaled keeps its own meaning.
      if (!found || ['rotate', 'scale', 'translate'].some(function (p) { return env.getComputedStyle(svg)[p] !== 'none'; })) return;
      motion.play(svg, found[1], { duration:440, easing:'cubic-bezier(.3,.1,.2,1)' });
    }
    function navGesture(item) {
      var svg = item.querySelector('.lf-nav-icon svg'), index = Array.prototype.indexOf.call(item.parentElement.children, item);
      if (svg && GESTURES[index]) motion.play(svg, GESTURES[index].map(function (k) { return Object.assign({ transformOrigin:'50% 50%' }, k); }), spring(.5, .72));
    }
    function burst(control) {
      var mark = control.querySelector('svg') || control, r = mark.getBoundingClientRect();
      if (!r.width) return;
      var host = doc.createElement('span'), color = env.getComputedStyle(mark).color, size = Math.max(18, Math.min(30, r.width));
      host.className = 'lf-alive-burst'; host.setAttribute('aria-hidden', 'true');
      Object.assign(host.style, { left:(r.x + r.width / 2) + 'px', top:(r.y + r.height / 2) + 'px', color:color });
      doc.body.appendChild(host);
      var ring = doc.createElement('i'); ring.className = 'is-ring'; host.appendChild(ring);
      motion.play(ring, [{ scale:'.2', opacity:.7 }, { scale:String(size / 11), opacity:0 }], { duration:420, easing:'cubic-bezier(.2,.7,.2,1)' });
      for (var i = 0; i < 8; i++) {
        var dot = doc.createElement('i'), angle = (i / 8) * Math.PI * 2 + .3, far = size * (i % 2 ? 1.05 : 1.4);
        host.appendChild(dot);
        motion.play(dot, [{ translate:'0 0', scale:'.4', opacity:1 }, { opacity:1, offset:.55 }, { translate:(Math.cos(angle) * far).toFixed(1) + 'px ' + (Math.sin(angle) * far).toFixed(1) + 'px', scale:i % 2 ? '.5' : '1', opacity:0 }], { duration:520, easing:'cubic-bezier(.15,.8,.3,1)' });
      }
      env.setTimeout(function () { host.remove(); }, 650);
    }
    // Feathers up to the chosen rating hop one after another.
    function wave(control) {
      var group = control.closest('.lf-rv-scale,.lf-author-stars'); if (!group) return;
      var row = group.matches('.lf-rv-scale'), marks = Array.from(group.querySelectorAll('svg'));
      var until = row ? Math.ceil(parseFloat(group.style.getPropertyValue('--rv-fill')) / 20) : Array.from(group.children).findIndex(function (n) { return n.getAttribute('aria-checked') === 'true'; }) + 1;
      if (!row && until) feel('LIGHT', 'rate', until);
      // The editor draws five outlines and five filled feathers on top of them.
      marks.forEach(function (mark, i) { if (i % 5 < until) motion.play(mark, [{ scale:'1', rotate:'0deg' }, { scale:'1.26', rotate:'-9deg', offset:.35 }, { scale:'1', rotate:'0deg' }], { duration:340, easing:'ease-out', delay:(i % 5) * 38 }); });
    }
    // Chapters by number, because marking one may draw the whole list again.
    function chapters(section, read) { return Array.from(section.querySelectorAll('.lf-chapter-item')).filter(function (n) { return n.classList.contains('is-read') === read && n.querySelector('.lf-chapter-row'); }); }
    function chapterNumber(item) { return item.querySelector('.lf-chapter-row').dataset.chapter; }
    // Chapters just marked as read turn over like pages, in order.
    function turnPages(items) {
      feel('LIGHT', 'page');
      if (still()) return;
      items.forEach(function (item, i) {
        motion.play(item.querySelector('.lf-chapter-art') || item, [{ rotate:'0 1 0 -88deg', opacity:.3 }, { rotate:'0 1 0 0deg', opacity:1 }], Object.assign(spring(.42, .7), { delay:Math.min(i, 9) * 45, fill:'backwards' }));
      });
    }
    function numbersNear(control) {
      var area = control.closest('article,section,.lf-work-log,[role="dialog"]') || control, found = [];
      var walker = doc.createTreeWalker(area, 4), text;
      while (found.length < 16 && (text = walker.nextNode())) {
        var node = text.parentElement;
        if (!node.childElementCount && /^\s*[\d.,]+\s*$/.test(text.nodeValue)) found.push({ node:node, was:node.textContent });
      }
      return found;
    }
    function pressed(control) { return control.getAttribute('aria-pressed') === 'true' || control.classList.contains('is-active'); }
    doc.addEventListener('click', function (event) {
      var control = event.target.closest && event.target.closest('button,a,[role="button"],.lf-rv-scale');
      if (!control || control.disabled || !control.closest(LAYER)) return;
      if (control.matches('.lf-navigation-back,.lf-work-sticky-back')) quiet = Date.now() + 900;
      var calm = still();
      if (touched && !calm && control.matches('button') && doc.querySelector('.lf-nav-item')) touched.cover = coverBeside(control);
      if (control.matches('.lf-nav-item')) { if (!calm) navGesture(control); return; }
      // One frame later, so the haptics switch itself is felt when turned on and silent when turned off.
      if (control.matches('[role="switch"]')) env.requestAnimationFrame(function () { feel('LIGHT'); });
      if (!calm) symbolGesture(control);
      var was = pressed(control), reward = rewards(control.className) || control.matches('[aria-label="حفظ المنشور"],[aria-label="Save post"]'), numbers = calm ? [] : numbersNear(control), ends = env.performance.now() + 700;
      var label = calm ? null : !control.childElementCount && numbers.length === 0 && control.textContent.length < 40 ? control : Array.from(control.querySelectorAll('span,strong')).find(function (n) { return !n.childElementCount && /\p{L}/u.test(n.textContent); }), said = label && label.textContent;
      var section = control.closest('.lf-chapter-section'), unread = section ? chapters(section, false).map(chapterNumber) : [];
      env.requestAnimationFrame(function () { wave(control); });
      var secret = !calm && control.matches('.lf-post-spoiler-gate,.lf-inline-spoiler') && (control.matches('.lf-inline-spoiler') ? control.firstElementChild : control.parentElement);
      if (secret) env.requestAnimationFrame(function () { uncover(secret, event.clientX, event.clientY); });
      env.requestAnimationFrame(function look() {
        if (reward && !was && control.isConnected && pressed(control)) { reward = false; feel('LIGHT', 'like'); if (!calm) burst(control); }
        if (unread.length) {
          var turned = chapters(section, true).filter(function (n) { return unread.indexOf(chapterNumber(n)) !== -1; });
          if (turned.length) { unread = []; turnPages(turned); }
        }
        numbers = numbers.filter(function (n) {
          if (!n.node.isConnected) return false;
          var now = n.node.textContent; if (now === n.was) return true;
          var up = parseFloat(now.replace(/,/g, '')) >= parseFloat(n.was.replace(/,/g, ''));
          motion.play(n.node, [{ translate:'0 ' + (up ? 70 : -70) + '%', opacity:0 }, { translate:'0 0', opacity:1 }], spring(.34, .72));
          return false;
        });
        // A button that says something new: the old word is gone, the new one comes into focus.
        if (label && label.isConnected && label.textContent !== said) { motion.play(label, [{ opacity:0, filter:'blur(4px)', translate:'0 5px' }, { opacity:1, filter:'blur(0)', translate:'0 0' }], spring(.36, .85)); label = null; }
        if ((numbers.length || reward || label || unread.length) && env.performance.now() < ends) env.requestAnimationFrame(look);
      });
    }, true);

    /* A field answers the moment it is ready for typing. */
    doc.addEventListener('focusin', function (event) {
      var field = event.target;
      if (still() || !field.matches('textarea,input:not([type="range"],[type="checkbox"],[type="radio"],[type="file"])') || !field.closest(LAYER)) return;
      var box = field.parentElement, host = box.offsetHeight <= 72 && box.offsetWidth >= field.offsetWidth ? box : field;
      motion.play(host, [{ scale:'.975' }, { scale:'1' }], spring(.4, .55));
    });

    /* Light and dark: the new look opens as a circle from the finger. */
    var touched = null;
    doc.addEventListener('pointerdown', function (event) { touched = { x:event.clientX, y:event.clientY, at:event.timeStamp, node:event.target }; }, { capture:true, passive:true });
    function reveal(change) {
      var recent = touched && env.performance.now() - touched.at < 1500;
      if (!doc.startViewTransition || !recent || still() || doc.hidden) return change();
      var x = touched.x, y = touched.y, r = Math.hypot(Math.max(x, env.innerWidth - x), Math.max(y, env.innerHeight - y)), html = doc.documentElement;
      html.classList.add('lf-alive-reveal');
      var transition = doc.startViewTransition(change), done = function () { html.classList.remove('lf-alive-reveal'); };
      transition.ready.then(function () {
        html.animate({ clipPath:['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)'] }, { duration:420, easing:'cubic-bezier(.3,.1,.2,1)', pseudoElement:'::view-transition-new(root)' });
      }, function () {});
      transition.finished.then(done, done);
    }

    /* A hidden spoiler opens as a circle of clear text from the finger. */
    function uncover(node, x, y) {
      var box = node.getBoundingClientRect(), at = ' at ' + (x - box.x).toFixed(0) + 'px ' + (y - box.y).toFixed(0) + 'px)';
      motion.play(node, [{ clipPath:'circle(12px' + at, filter:'blur(6px)' }, { clipPath:'circle(' + Math.ceil(box.width + box.height) + 'px' + at, filter:'blur(0)' }], { duration:560, easing:'cubic-bezier(.3,.1,.2,1)' });
    }

    /* The rating under the finger: one note, one tap and one hop each time it enters another feather. */
    function rated(value, before) {
      var step = Math.ceil(value);
      if (!step || step === Math.ceil(before || 0)) return;
      feel('LIGHT', 'rate', step);
      env.requestAnimationFrame(function () {
        var word = doc.querySelector('.lf-rv-word'), scale = touched && touched.node.closest && touched.node.closest('.lf-rv-scale');
        if (word) motion.play(word, [{ opacity:0, filter:'blur(4px)', translate:'0 5px' }, { opacity:1, filter:'blur(0)', translate:'0 0' }], spring(.3, .85));
        if (scale) scale.querySelectorAll('svg').forEach(function (mark, i) { if (i % 5 === step - 1) motion.play(mark, [{ scale:'1', translate:'0 0' }, { scale:'1.2', translate:'0 -5px', offset:.35 }, { scale:'1', translate:'0 0' }], { duration:300, easing:'ease-out' }); });
      });
    }

    // The cover beside a tapped button, read before a closing sheet takes it away.
    function coverBeside(node) {
      var sheet = node.closest('[role="dialog"]'), card = node, image = sheet && sheet.querySelector('img');
      for (var i = 0; !sheet && i < 6 && card && !image; i++, card = card.parentElement) image = card.querySelector('img');
      var box = onScreen(image);
      return box && { src:image.currentSrc || image.src, box:box };
    }
    function onScreen(node) { var r = node && node.getBoundingClientRect(); return r && r.width && r.bottom > 0 && r.top < env.innerHeight && r.right > 0 && r.left < env.innerWidth ? r : null; }
    /* One more work in the library: its cover flies to the library tab and lands with the sound of a book on
       a shelf. Where the tab is out of sight, the cover on the page lands in its place instead. */
    function shelve() {
      if (!touched || env.performance.now() - touched.at > 1500 || doc.hidden) return;
      var tab = doc.querySelector('.lf-nav-item[data-lorefy-tab="library"] svg'), to = onScreen(tab), cover = touched.cover;
      var page = doc.querySelector('.lf-work-poster'), land = function () { feel('LIGHT', 'shelf'); };
      if (page || !to || !cover || still()) {
        land();
        if (page && onScreen(page)) motion.play(page, [{ translate:'0 -14px', rotate:'-2deg' }, { translate:'0 0', rotate:'0deg' }], spring(.42, .5));
        return;
      }
      var from = cover.box, width = clamp(60, from.width, 96), height = width * 1.5, lane = doc.createElement('span'), book = doc.createElement('img');
      lane.className = 'lf-alive-book'; lane.setAttribute('aria-hidden', 'true'); book.alt = ''; book.src = cover.src;
      Object.assign(lane.style, { left:(from.x + (from.width - width) / 2) + 'px', top:(from.y + (Math.min(from.height, height) - height) / 2) + 'px', width:width + 'px', height:height + 'px' });
      lane.appendChild(book); doc.body.appendChild(lane);
      var start = lane.getBoundingClientRect(), x = to.x + to.width / 2 - start.x - width / 2, y = to.y + to.height / 2 - start.y - height / 2;
      // Sideways at an even pace, up then down on its own curve: together they make the throw.
      lane.animate({ translate:['0 0', x + 'px 0'] }, { duration:620, easing:'cubic-bezier(.35,.2,.6,1)', fill:'forwards' });
      var flight = book.animate([{ translate:'0 0', scale:'1', rotate:'0deg', easing:'cubic-bezier(.2,.7,.4,1)' }, { translate:'0 -46px', scale:'.86', rotate:(x < 0 ? -8 : 8) + 'deg', offset:.34, easing:'cubic-bezier(.5,0,.9,.6)' }, { translate:'0 ' + y + 'px', scale:'.16', rotate:(x < 0 ? -20 : 20) + 'deg', opacity:.9 }], { duration:620, fill:'forwards' });
      flight.finished.then(function () {
        lane.remove(); land();
        motion.play(tab, [{ scale:'1', translate:'0 0' }, { scale:'1.3 .8', translate:'0 3px', offset:.25 }, { scale:'.94 1.16', translate:'0 -3px', offset:.6 }, { scale:'1', translate:'0 0' }], { duration:420, easing:'ease-out' });
      }, function () { lane.remove(); });
    }

    // These feathers live on <body>, outside the themed app, so they read the theme's rating colour.
    function ratingColor() { var app = doc.querySelector('.lf-app'); return app && env.getComputedStyle(app).getPropertyValue('--ui-rating').trim() || '#f4b65e'; }

    /* Published: a feather leaves the hand and floats up out of sight. */
    function sent() {
      feel('SUCCESS', 'post');
      if (still() || doc.hidden) return;
      var host = doc.createElement('span'), x = touched ? touched.x : env.innerWidth / 2, y = touched ? Math.min(touched.y, env.innerHeight - 60) : env.innerHeight * .8, side = x > env.innerWidth / 2 ? -1 : 1;
      host.className = 'lf-alive-sent'; host.setAttribute('aria-hidden', 'true');
      Object.assign(host.style, { left:x + 'px', top:y + 'px', color:ratingColor() });
      host.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="' + FEATHER + '"/><path d="M6.6 17.4 2.8 21.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
      doc.body.appendChild(host);
      var rise = Math.max(y * .8, 220);
      host.firstChild.animate([
        { translate:'0 0', rotate:'0deg', scale:'.5', opacity:0 },
        { translate:side * 14 + 'px ' + -rise * .12 + 'px', rotate:side * -14 + 'deg', scale:'1.15', opacity:1, offset:.18 },
        { translate:side * 64 + 'px ' + -rise * .5 + 'px', rotate:side * 22 + 'deg', scale:'1', opacity:1, offset:.55 },
        { translate:side * 24 + 'px ' + -rise + 'px', rotate:side * -18 + 'deg', scale:'.7', opacity:0 }
      ], { duration:1100, easing:'cubic-bezier(.3,.4,.3,1)' }).finished.then(function () { host.remove(); }, function () { host.remove(); });
    }

    /* Finishing a work is the one big moment: a handful of feathers drifts down, once. */
    function celebrate() {
      var recent = touched && env.performance.now() - touched.at < 1500;
      if (!recent || doc.hidden) return;
      feel('SUCCESS', 'done');
      if (still()) return;
      var host = doc.createElement('span'), colors = ['currentColor', 'color-mix(in srgb,currentColor 72%,#fff)', 'color-mix(in srgb,currentColor 78%,#000)', 'color-mix(in srgb,currentColor 48%,#fff)'];
      host.style.color = ratingColor();
      host.className = 'lf-alive-feathers'; host.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < 16; i++) {
        var size = 16 + (i * 7) % 15, sway = (i % 2 ? 1 : -1) * (18 + (i * 11) % 26), turn = (i * 47) % 360;
        host.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" style="left:' + ((i * 61 + 7) % 96) + '%;color:' + colors[i % 4] + '"><path d="' + FEATHER + '" fill="currentColor"/><path d="M6.6 17.4 2.8 21.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M6.6 17.4C9 13.2 12.2 9.6 16.4 6.8" stroke="#0005" stroke-width="1.4" stroke-linecap="round" fill="none"/></svg>');
        host.lastChild.animate([
          { translate:'0 -40px', rotate:turn + 'deg', opacity:1 },
          { translate:sway + 'px 30vh', rotate:(turn + sway * 1.6) + 'deg', opacity:1, offset:.4 },
          { translate:-sway + 'px 62vh', rotate:(turn - sway) + 'deg', opacity:.9, offset:.75 },
          { translate:sway / 2 + 'px 86vh', rotate:(turn + sway) + 'deg', opacity:0 }
        ], { duration:1900 + (i * 130) % 700, delay:(i * 53) % 420, easing:'cubic-bezier(.3,.5,.5,1)', fill:'both' });
      }
      doc.body.appendChild(host);
      env.setTimeout(function () { host.remove(); }, 3100);
    }

    function clear() {
      doc.querySelectorAll('.lf-alive-feathers').forEach(function (host) { host.remove(); });
      if (held) { var press = held; held = null; release(press); }
      waiting.forEach(function (a) { a.cancel(); }); waiting.clear();
      Array.from(counting).forEach(function (run) { run.finish(); });
      motion.clear();
      doc.querySelectorAll(RAILS).forEach(function (rail) { Array.from(rail.children).forEach(function (n) { n.style.scale = n.style.transformOrigin = ''; }); });
    }
    env.addEventListener('popstate', function () { quiet = Date.now() + 900; });
    env.addEventListener('lorefy:motion-change', clear);
    env.addEventListener('pagehide', clear);
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) clear(); });
    if (env.matchMedia) env.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', clear);
    queue.add(doc.body); frame = env.requestAnimationFrame(admit);
    return { clear:clear, reveal:reveal, celebrate:celebrate, feel:feel, rated:rated, shelve:shelve, sent:sent, waiting:function () { return waiting.size; } };
  }
  return { mount:mount, pressScale:pressScale, tilt:tilt, parseCount:parseCount, formatCount:formatCount, railScale:railScale, rewards:rewards };
});
