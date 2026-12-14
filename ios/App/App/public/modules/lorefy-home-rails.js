/* Home tab: a Home / Community switch in the header. Home shows discovery rails (new releases,
   trending now, friends' ratings, latest reviews); Community shows the feed. The rails decorate the
   React home screen the same way lorefy-community.js does: nodes are added next to React's, never inside. */
(function (global) {
  "use strict";
  var doc = global.document;
  var VIEW_KEY = "lorefy.home.view.v1";
  var MONTHS = {
    ar: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
    en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
  };
  var GENRES = { Action:"أكشن", Adventure:"مغامرة", Comedy:"كوميدي", Drama:"دراما", Fantasy:"فانتازيا", Horror:"رعب",
    "Mahou Shoujo":"فتيات سحريات", Mecha:"ميكا", Music:"موسيقى", Mystery:"غموض", Psychological:"نفسي", Romance:"رومانسي",
    "Sci-Fi":"خيال علمي", "Slice of Life":"شريحة من الحياة", Sports:"رياضي", Supernatural:"خوارق", Thriller:"إثارة" };
  var RANK_KEY = "lorefy.home.trend-ranks.v1";
  var rails = { fresh:null, trending:null }, moves = {}, requested = {}, waits = {}, scheduled = false;
  var paintedRows = new WeakMap();

  function en() { return doc.documentElement.lang === "en"; }
  function t(ar, english) { return en() ? english : ar; }
  function el(tag, attrs, kids) {
    var node = doc.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      var value = attrs[key];
      if (value == null || value === false) return;
      if (key === "text") node.textContent = value;
      else if (key === "class") node.className = value;
      else node.setAttribute(key, value === true ? "" : String(value));
    });
    (kids || []).forEach(function (kid) { if (kid) node.appendChild(typeof kid === "string" ? doc.createTextNode(kid) : kid); });
    return node;
  }
  var explicitView = null;
  try {
    var initParams = global.location && global.location.search ? new global.URLSearchParams(global.location.search) : null;
    var paramView = initParams && initParams.get("view");
    if (paramView === "community" || paramView === "home") explicitView = paramView;
  } catch (_) {}
  function currentView() {
    if (explicitView) return explicitView;
    try { return global.localStorage.getItem(VIEW_KEY) === "community" ? "community" : "home"; } catch (_) { return "home"; }
  }
  function tier(score) { return score >= 4.25 ? "top" : score >= 3.5 ? "high" : score >= 2.5 ? "mid" : "low"; }
  function title(work) { return String(en() ? work.title || work.ar : work.ar || work.title || ""); }
  function cover(work) {
    var raw = String(work && (work.sourceCoverUrl || work.cover || work.coverImage) || "");
    try { return global.LorefyCoverAPI && global.LorefyCoverAPI.displayUrl ? global.LorefyCoverAPI.displayUrl(raw) || raw : raw; } catch (_) { return raw; }
  }
  function formatName(work) { return en() ? ({"ويب تون":"Webtoon","رواية خفيفة":"Light novel","مانجا":"Manga","مانهوا":"Manhwa","مانها":"Manhua","رواية":"Novel","كتاب":"Book","كوميكس":"Comics"}[work.type] || work.type) : work.type; }
  function genres(list) {
    return (list || []).map(function (name) { return en() ? (GENRES[name] ? name : "") : GENRES[name] || ""; }).filter(Boolean).slice(0, 2).join(" · ");
  }
  function openWork(work) {
    if (global.__lorefyOpenWork && global.__lorefyOpenWork(work.id)) return;
    var message = t("تعذر فتح العمل", "Could not open this work");
    if (global.LorefyUI && global.LorefyUI.toast) global.LorefyUI.toast(message);
    else global.dispatchEvent(new global.CustomEvent("lorefy:toast", { detail:{ message:message } }));
  }
  function image(src, className) {
    var img = el("img", { class:className, src:src || null, alt:"", loading:"lazy", decoding:"async", referrerpolicy:"no-referrer" });
    img.addEventListener("error", function () {
      img.style.visibility = "hidden";
      if (className === "lf-hr-spot-cover") img.parentElement?.classList.add("is-coverless");
    });
    return img;
  }

  function header(text, note, action) {
    return el("header", { class:"lf-hr-head" }, [el("div", null, [el("h2", { text:text }), note && el("small", { text:note })]), action]);
  }

  // Keep native scroll snapping and provide the same navigation without a swipe.
  function releases(rows, fromCatalog) {
    var cards = rows.slice(0, 8).map(spotCard), rail = track(cards);
    var count = el("span", { class:"lf-release-count", dir:"ltr", "aria-live":"polite", "aria-atomic":"true", text:"1 / " + cards.length });
    var position = 0;
    function step(delta) {
      var next = (position + delta + cards.length) % cards.length;
      var reduced = doc.documentElement.dataset.lorefyMotion === "reduced" || global.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      rail.scrollTo({left:cards[next].offsetLeft - cards[0].offsetLeft, behavior:reduced ? "instant" : "smooth"});
      position = next;
    }
    function arrow(delta, label) {
      var control = el("button", { type:"button", "aria-label":label, class:"lf-release-step" });
      control.addEventListener("click", function () { step(delta); });
      return control;
    }
    var controls = cards.length > 1 && el("div", { class:"lf-release-controls" }, [
      arrow(-1, t("العمل السابق", "Previous work")), count, arrow(1, t("العمل التالي", "Next work"))
    ]);
    if (controls) {
      var timer;
      rail.addEventListener("scroll", function () {
        global.clearTimeout(timer);
        timer = global.setTimeout(function () {
          var stride = Math.abs(cards[1].offsetLeft - cards[0].offsetLeft);
          if (!stride) return;
          position = Math.min(cards.length - 1, Math.round(Math.abs(rail.scrollLeft) / stride));
          var label = (position + 1) + " / " + cards.length;
          // Rewriting the same text still restyles the whole page (:has rules on the app root).
          if (count.textContent !== label) count.textContent = label;
        }, 70);
      }, {passive:true});
    }
    return [header(fromCatalog ? t("من الكتالوج", "From the catalog") : t("إصدارات جديدة", "New releases"), null, controls), rail];
  }

  function catalogPicks() {
    var items = global.LorefyMangaData || [], picked = global.LorefyTasteMix?.saved(), rows = [];
    for (var i = 0; i < items.length && rows.length < 8; i++) {
      var work = items[i];
      if (!work?.id || !title(work) || (picked?.size && !picked.has(work.type))) continue;
      if (work.sourceCoverUrl || work.cover || work.coverImage) rows.push({work:work, genres:Array.isArray(work.genres) ? work.genres : []});
    }
    return rows;
  }

  // The foreground cover keeps its aspect ratio over a crop of the same art.
  function spotCard(row, index) {
    var work = row.work, start = row.start || {};
    var since = start.month ? MONTHS[en() ? "en" : "ar"][start.month - 1] + " " + start.year : start.year || "";
    var meta = [since && t("بدأت ", "Started ") + since, work.ch ? work.ch + t(" فصل", " ch.") : ""].filter(Boolean).join(" · ");
    var type = formatName(work), tags = genres(row.genres);
    var artwork = cover(work);
    var card = el("button", { type:"button", class:"lf-hr-spot" + (artwork ? "" : " is-coverless"), "aria-label":t("فتح ", "Open ") + [type,title(work),tags,meta].filter(Boolean).join(" ") }, [
      image(artwork, "lf-hr-spot-wash"),
      el("span", { class:"lf-hr-spot-index", "aria-hidden":"true", dir:"auto", text:Array.from(title(work))[0] || "" }),
      image(artwork, "lf-hr-spot-cover"),
      el("span", { class:"lf-hr-spot-text" }, [
        el("span", { class:"lf-hr-type", text:type || "" }), " ",
        el("strong", { dir:"auto", "data-no-translate":"1", text:title(work) }), " ",
        tags && el("span", { class:"lf-hr-genres", text:tags }), " ",
        meta && el("span", { class:"lf-hr-meta", text:meta })
      ])
    ]);
    if (!index) {
      var coverImage = card.querySelector(".lf-hr-spot-cover");
      if (coverImage) { coverImage.loading = "eager"; coverImage.fetchPriority = "high"; }
    }
    card.addEventListener("click", function () { openWork(work); });
    return card;
  }

  // Rank change of each trending work since the list last changed: {id: steps up (+) or down (-), or "new"}.
  // Empty on the very first visit, when there is nothing to compare with.
  function rankMoves(rows) {
    var ids = rows.map(function (row) { return String(row.work.id); }), store = null, result = {};
    try { store = JSON.parse(global.localStorage.getItem(RANK_KEY) || "null"); } catch (_) {}
    if (!store || !Array.isArray(store.current)) store = { previous:null, current:ids };
    else if (store.current.join() !== ids.join()) store = { previous:store.current, current:ids };
    try { global.localStorage.setItem(RANK_KEY, JSON.stringify(store)); } catch (_) {}
    if (Array.isArray(store.previous)) ids.forEach(function (id, index) {
      var before = store.previous.indexOf(id);
      result[id] = before === -1 ? "new" : before - index;
    });
    return result;
  }
  function moveBadge(move) {
    if (move === "new") return { kind:"new", text:t("جديد", "New"), label:t("جديد في القائمة", "new on the list") };
    if (!move) return null;
    return move > 0 ? { kind:"up", text:"▲" + move, label:t("صعد " + move, "up " + move) }
      : { kind:"down", text:"▼" + -move, label:t("نزل " + -move, "down " + -move) };
  }

  // Trending: a numbered chart, three rows per column, swiped sideways.
  function chartRow(row, index) {
    var work = row.work, info = [formatName(work), genres(row.genres)].filter(Boolean).join(" · ");
    var badge = moveBadge(moves[String(work.id)]);
    var label = t("فتح ", "Open ") + [index+1, title(work), info, badge && badge.label].filter(Boolean).join(" ");
    var card = el("button", { type:"button", class:"lf-hr-chart-row", "aria-label":label }, [
      el("span", { class:"lf-hr-chart-place", "aria-hidden":"true" }, [
        el("span", { class:"lf-hr-chart-rank", dir:"ltr", text:String(index + 1) }),
        badge && el("span", { class:"lf-hr-chart-move", "data-move":badge.kind, dir:"ltr", text:badge.text })
      ]),
      image(cover(work), "lf-hr-chart-cover"), " ",
      el("span", { class:"lf-hr-chart-text" }, [
        el("strong", { dir:"auto", "data-no-translate":"1", text:title(work) }), " ",
        info && el("small", { text:info })
      ])
    ]);
    card.addEventListener("click", function () { openWork(work); });
    return card;
  }
  function rankings(rows) {
    var rail = chart(rows.slice(0, 12));
    var toggle = el("button",{type:"button",class:"lf-ranking-toggle","aria-expanded":"false",text:t("عرض الكل","See all")});
    toggle.addEventListener("click",function(){
      var open = !rail.classList.contains("is-full");
      rail.classList.toggle("is-full",open);
      toggle.setAttribute("aria-expanded",String(open));
      toggle.textContent = open ? t("اختصار","Show less") : t("عرض الكل","See all");
      rail.scrollLeft=0;
    });
    return [header(t("رائج الآن","Trending now"), null, rows.length>3 && toggle), rail];
  }

  function chart(rows) {
    var columns = [];
    for (var i = 0; i < rows.length; i += 3) {
      columns.push(el("div", { class:"lf-hr-chart-column" }, rows.slice(i, i + 3).map(function (row, j) { return chartRow(row, i + j); })));
    }
    return el("div", { class:"lf-hr-track lf-hr-chart" }, columns);
  }

  // Latest reviews: quote cards read from the review cards React already rendered in the feed.
  function quoteCards(page, screen) {
    return Array.prototype.slice.call(page.querySelectorAll("article.lf-community-review-post[data-review-id]"), 0, 10).map(function (review) {
      var copy = review.querySelector(".lf-community-review-copy"), author = review.querySelector(".lf-community-author-row > span");
      var workCard = review.querySelector(".lf-community-work-card"), workName = workCard && (workCard.getAttribute("data-work-title") || ""), art = review.querySelector(".lf-community-work-card img");
      var score = Number(review.getAttribute("data-review-rating")), mark = review.querySelector(".lf-cinema-rating svg");
      if (!copy || !copy.textContent.trim()) return null;
      var card = el("button", { type:"button", class:"lf-hr-quote", "data-tier":Number.isFinite(score) ? tier(score) : null }, [
        el("span", { class:"lf-hr-quote-mark", "aria-hidden":"true", text:"”" }),
        el("span", { class:"lf-hr-quote-copy", dir:"auto", "data-no-translate":"1", text:copy.textContent.trim() }),
        el("span", { class:"lf-hr-quote-foot" }, [
          image(art && art.getAttribute("src"), "lf-hr-quote-cover"),
          el("span", { class:"lf-hr-quote-who" }, [el("b", { dir:"auto", text:author ? author.textContent : "" }),
            el("small", { dir:"auto", "data-no-translate":"1", text:workName || "" })]),
          Number.isFinite(score) && el("span", { class:"lf-hr-score", dir:"ltr", text:String(score) }, [mark && mark.cloneNode(true)])
        ])
      ]);
      card.addEventListener("click", function () {
        setView(screen, "community");
        global.requestAnimationFrame(function () {
          review.scrollIntoView({ block:"center" });
          review.focus({ preventScroll:true });
        });
      });
      return card;
    }).filter(Boolean);
  }

  function track(cards) { return el("div", { class:"lf-hr-track" }, cards); }

  function load(kind) {
    var catalog = global.LorefyApiCatalog, mixer = global.LorefyTasteMix;
    // Phones keep the app open for days: ask again each hour, or when the reading types change.
    var types = mixer ? Array.from(mixer.saved()).sort().join("|") : "", last = requested[kind];
    if (last && Date.now() - last.at < 3600000 && last.types === types) return;
    if (!catalog || !catalog.homeRail) {
      // The catalog script loads after first paint; nothing else wakes us when it arrives.
      waits[kind] = (waits[kind] || 0) + 1;
      if (waits[kind] > 10) { requested[kind] = { at:Date.now(), types:types }; rails[kind] = false; schedule(); }
      else global.setTimeout(schedule, 1000);
      return;
    }
    var request = requested[kind] = { at:Date.now(), types:types };
    function show(rows) {
      if (requested[kind] !== request) return;
      rails[kind] = rows;
      if (kind === "trending") moves = rankMoves(rows);
      schedule();
    }
    catalog.homeRail(kind, show).then(show, function () {
      if (requested[kind] !== request) return;
      rails[kind] = false;
      schedule();
    });
  }

  function railFeedback(kind, rows) {
    if (rows === null) return kind === "fresh" ? t("جارٍ تحميل الإصدارات الجديدة…", "Loading new releases…")
      : t("جارٍ تحميل الأعمال الرائجة…", "Loading trending works…");
    if (rows === false) return kind === "fresh" ? t("تعذر تحميل الإصدارات الجديدة.", "Could not load new releases.")
      : t("تعذر تحميل الأعمال الرائجة.", "Could not load trending works.");
    return "";
  }

  function paintRails(screen, page) {
    var head = screen.querySelector(":scope > .lf-hr-rails");
    if (!head) {
      head = el("div", { class:"lf-hr-rails" });
      head.addEventListener("focusout", schedule);
      var anchor = screen.querySelector(":scope > .lf-home-reading-strip") || screen.querySelector(":scope > .lf-home-community-heading") || screen.querySelector(":scope > .lf-social-header");
      anchor.insertAdjacentElement("afterend", head);
    }
    var resume = screen.querySelector(":scope > .lf-home-reading-strip");
    if (resume && resume.nextElementSibling !== head) resume.insertAdjacentElement("afterend", head);
    // One slot per rail, so a rail that arrives late never redraws (and re-animates) the one above it.
    ["fresh", "trending"].forEach(function (kind, index) {
      var rows = rails[kind], slot = head.children[index];
      var lang = doc.documentElement.lang;
      if (!slot) {
        slot = el("div", { class:"lf-hr-slot", tabindex:"-1" }, [el("p", { class:"lf-hr-status", role:"status" })]);
        head.appendChild(slot);
      }
      var focused = doc.activeElement;
      if (focused !== slot && slot.contains(focused)) return;
      if (paintedRows.get(slot) === rows && slot.dataset.lang === lang) return;
      var status = slot.children[0], current = slot.children[1], next;
      slot.dataset.lang = lang;
      slot.dataset.state = rows === false ? "error" : "content";
      paintedRows.set(slot, rows);
      status.textContent = railFeedback(kind, rows);
      if (rows === null) next = el("div", { class:"lf-hr-skeleton", "data-rail":kind, "aria-hidden":"true" });
      else if (rows === false) {
        var retryLabel = kind === "fresh" ? t("إعادة تحميل الإصدارات الجديدة", "Retry new releases")
          : t("إعادة تحميل الأعمال الرائجة", "Retry trending works");
        next = el("button", { type:"button", class:"lf-hr-retry", "aria-label":retryLabel, text:t("إعادة المحاولة", "Retry") });
        next.addEventListener("click", function () {
          if (slot.contains(doc.activeElement)) slot.focus({ preventScroll:true });
          rails[kind] = null;
          delete requested[kind];
          waits[kind] = 0;
          enhance();
        });
        var picks = kind === "fresh" && catalogPicks();
        if (picks && picks.length) {
          next = el("div", { class:"lf-hr-recovery" }, [
            next, el("section", { class:"lf-hr-section", "data-rail":"fresh" }, releases(picks, true))
          ]);
        }
      } else if (rows.length) {
        next = el("section", { class:"lf-hr-section", "data-rail":kind }, kind === "fresh"
          ? releases(rows)
          : rankings(rows));
      }
      if (current && next) current.replaceWith(next);
      else if (current) current.remove();
      else if (next) slot.appendChild(next);
      if (focused === slot && rows !== null) {
        (slot.querySelector("button") || screen.querySelector('.lf-home-switch [data-view="home"]'))?.focus({ preventScroll:true });
      }
    });
    var tail = screen.querySelector(":scope > .lf-hr-tail");
    if (!tail) { tail = el("div", { class:"lf-hr-tail" }); page.insertAdjacentElement("afterend", tail); }
    else if (tail.previousElementSibling !== page) page.insertAdjacentElement("afterend", tail);
    var ids = Array.prototype.map.call(page.querySelectorAll("article.lf-community-review-post[data-review-id]"), function (node) {
      return node.getAttribute("data-review-id");
    }).slice(0, 10).join(",") + "|" + doc.documentElement.lang;
    if (tail.dataset.key !== ids) {
      tail.dataset.key = ids;
      var quotes = quoteCards(page, screen);
      var more = el("button", { type:"button", class:"lf-hr-more", text:t("عرض المزيد", "See more") });
      more.addEventListener("click", function () {
        setView(screen, "community");
        screen.querySelector('.lf-home-switch [data-view="community"]')?.focus({ preventScroll:true });
      });
      tail.replaceChildren(quotes.length ? el("section", { class:"lf-hr-section", "data-rail":"reviews" },
        [header(t("آخر مراجعات المجتمع", "Latest community reviews"), null, more), track(quotes)]) : "");
    }
    // Friends' ratings and review cards come from React; only their score colour is added here.
    page.querySelectorAll(".lf-friend-item, article.lf-community-review-post").forEach(function (item) {
      var value = item.querySelector(".lf-friend-score-value");
      var raw = item.hasAttribute("data-review-rating") ? item.getAttribute("data-review-rating") : value && value.textContent;
      var score = raw === null || raw === "" ? NaN : Number(raw);
      var next = Number.isFinite(score) ? tier(score) : "";
      if (item.dataset.tier !== next) item.dataset.tier = next;
    });
  }

  function paintSwitch(screen) {
    var heading = screen.querySelector(".lf-social-header .lf-cinema-heading");
    if (!heading) return;
    var bar = heading.querySelector(".lf-home-switch");
    if (!bar) {
      bar = el("div", { class:"lf-home-switch", role:"tablist" }, [
        el("button", { type:"button", role:"tab", "data-view":"home" }),
        el("button", { type:"button", role:"tab", "data-view":"community" })
      ]);
      bar.addEventListener("click", function (event) {
        var button = event.target.closest("[data-view]");
        if (button) setView(screen, button.getAttribute("data-view"));
      });
      bar.addEventListener("keydown", function (event) {
        if (!/^Arrow(Left|Right)$/.test(event.key)) return;
        event.preventDefault();
        var next = currentView() === "home" ? "community" : "home";
        setView(screen, next);
        bar.querySelector('[data-view="' + next + '"]').focus();
      });
      heading.appendChild(bar);
    }
    var view = currentView();
    bar.setAttribute("aria-label", t("أقسام الرئيسية", "Home sections"));
    bar.dataset.active = view;
    bar.querySelectorAll("[data-view]").forEach(function (button) {
      var name = button.getAttribute("data-view"), label = name === "home" ? t("الرئيسية", "Home") : t("المجتمع", "Community");
      if (button.textContent !== label) button.textContent = label;
      button.setAttribute("aria-selected", String(name === view));
      button.tabIndex = name === view ? 0 : -1;
    });
  }

  function paintShield(screen,page) {
    var heading=screen.querySelector(".lf-home-community-heading");
    if(!heading)return;
    var button=heading.querySelector(".lf-feed-shield");
    if(!button){
      button=el("button",{type:"button",class:"lf-feed-shield"});
      button.addEventListener("click",function(){
        screen.toggleAttribute("data-hide-spoilers");
        paintShield(screen,screen.querySelector(".lf-community-page"));
      });
      heading.appendChild(button);
    }
    var active=screen.hasAttribute("data-hide-spoilers");
    var filter=page && page.dataset.contentFilter;
    var count=active && page ? Array.from(page.querySelectorAll("article.lf-community-post-card:has(.lf-post-spoiler-wrap)")).filter(function(card){
      var kind=card.dataset.communityPostKind;
      return !filter || filter==="all" || kind===filter || (filter==="list" && kind==="top");
    }).length : 0;
    var label=active ? (count ? t("مخفي","Hidden")+" · "+count : t("الحماية مفعّلة","Filter on")) : t("إخفاء الحرق","Hide spoilers");
    button.setAttribute("aria-pressed",String(active));
    button.setAttribute("aria-label",active ? label + " · " + t("عرض المنشورات المخفية","Show hidden posts") : label);
    if(button.textContent!==label)button.textContent=label;
  }

  function setView(screen, view) {
    var old=currentView();
    var offsets=screen.__viewOffsets || (screen.__viewOffsets={});
    offsets[old]=screen.scrollTop;
    explicitView = view;
    try { global.localStorage.setItem(VIEW_KEY, view); } catch (_) {}
    enhance();
    screen.scrollTo({ top:old===view ? 0 : offsets[view]||0, behavior:"instant" });
  }

  function enhance() {
    scheduled = false;
    var screen = doc.querySelector(".lf-screen-scroll.lf-home-screen");
    var page = screen && screen.querySelector(":scope > .lf-community-page");
    if (!screen || !page) return;
    var view = currentView();
    if (screen.dataset.homeView !== view) screen.dataset.homeView = view;
    paintSwitch(screen);
    if(view==="community") paintShield(screen,page);
    if (view === "home") { load("fresh"); load("trending"); }
    paintRails(screen, page);
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    global.requestAnimationFrame(enhance);
  }

  function boot() {
    new MutationObserver(function (mutations) {
      // Our own nodes changing must not wake us again.
      var foreign = mutations.some(function (mutation) {
        var target = mutation.target;
        return !(target.closest && target.closest(".lf-hr-rails,.lf-hr-tail,.lf-home-switch"));
      });
      if (foreign) schedule();
    }).observe(doc.documentElement, { childList:true, subtree:true });
    global.addEventListener("lorefy:routechange", schedule);
    schedule();
  }

  global.LorefyHomeRails = { tier:tier, rankMoves:rankMoves, enhance:enhance };
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", boot); else boot();
})(window);
