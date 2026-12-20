(function (global) {
  "use strict";

  var doc = global.document;
  if (!doc) return;

  var LOCAL_POSTS_KEY = "lorefy.user.communityPosts.v1";
  var LOCAL_REACTIONS_KEY = "lorefy.user.communityReactions.v1";
  var SAVED_POSTS_KEY = "lorefy.user.savedCommunityPosts.v1";
  var LISTS_KEY = "lorefy.customLists.v1";
  var TOPS_KEY = "lorefy.charTopLists.v1";
  var DIARY_KEY = "lorefy.user.readingDiary.v1";
  var POLL_VOTES_KEY = "lorefy.user.pollVotes.v1";
  var DRAFTS_KEY = "lorefy.user.communityDrafts.v1";
  var PROGRESS_KEY = "lorefy.user.progress.v2";
  var LIBRARY_KEY = "lorefy.user.library.v2";
  var state = { page:null, posts:[], loaded:false, loading:false, attachment:null, composeSheet:null, unsubscribe:null, refreshTimer:0, legacySeedAttempted:false, filter:"all", contentFilter:"all", followedIds:[], followsLoaded:false };
  var composerDrafts = new Map();
  var composerViewportCleanup = null;
  var composerReturnFocus = null;
  var replyActivityRows = [], replyActivityRoots = [], replyActivityAccount = '', replyActivityAt = 0;

  function uiText(ar, en) { return doc.documentElement.lang === 'en' ? en : ar; }

  function read(key, fallback) {
    try {
      var value = JSON.parse(global.localStorage.getItem(key) || "null");
      return value == null ? fallback : value;
    } catch (error) { return fallback; }
  }

  function write(key, value) {
    try { global.localStorage.setItem(key, JSON.stringify(value)); }
    catch (error) {}
  }

  function el(tag, attrs, children) {
    var node = doc.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (key) {
      var value = attrs[key];
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else if (key === "html") node.innerHTML = value;
      else if (key === "hidden") node.hidden = !!value;
      else if (key.indexOf("on") === 0 && typeof value === "function") node.addEventListener(key.slice(2), value);
      else if (value != null) node.setAttribute(key, value);
    });
    (Array.isArray(children) ? children : children ? [children] : []).forEach(function (child) {
      if (child) node.appendChild(child);
    });
    return node;
  }

  function icon(name, size) {
    return el("i", { "data-lucide":name, width:String(size || 18), height:String(size || 18), "aria-hidden":"true" });
  }

  function hydrateIcons(root) {
    try {
      if (global.lucide && global.lucide.createIcons) global.lucide.createIcons({ root:root || doc });
    } catch (error) {}
  }

  function toast(message) {
    try {
      if (global.LorefyUI && global.LorefyUI.toast) return global.LorefyUI.toast(message);
      global.dispatchEvent(new global.CustomEvent("lorefy:toast", { detail:{ message:message } }));
    } catch (error) {}
  }

  function communityOverlayHost() {
    return doc.querySelector(".lf-app") || doc.getElementById("screen") || doc.body;
  }
  var communityIsolationLocks = new WeakMap(), communityOverlayReleases = new Map();
  function isolateCommunityOverlay(overlay) {
    var locked=[],node=overlay,released=false;
    // Nested community layers share locks so closing either cannot expose the background.
    while(node&&node!==doc.body&&node.parentElement){
      Array.from(node.parentElement.children).forEach(function(sibling){
        if(sibling===node||/^(SCRIPT|STYLE)$/.test(sibling.tagName))return;
        var lock=communityIsolationLocks.get(sibling);
        if(!lock){lock={count:0,previous:sibling.inert};communityIsolationLocks.set(sibling,lock);}
        lock.count++;sibling.inert=true;locked.push(sibling);
      });node=node.parentElement;
    }
    function release(){
      if(released)return;released=true;communityOverlayReleases.delete(overlay);
      locked.forEach(function(sibling){var lock=communityIsolationLocks.get(sibling);if(!lock)return;
        if(--lock.count===0){sibling.inert=lock.previous;communityIsolationLocks.delete(sibling);}
      });
    }
    communityOverlayReleases.set(overlay,release);return release;
  }
  function releaseDetachedCommunityOverlays(){
    communityOverlayReleases.forEach(function(release,overlay){if(!overlay.isConnected)release();});
  }
  var replyDrafts = new Map();

  function isDemo() {
    var params = new URLSearchParams(global.location.search || "");
    return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(global.location.hostname) && params.get("preview") === "demo";
  }

  function uuid() {
    if (global.crypto && global.crypto.randomUUID) return global.crypto.randomUUID();
    return "00000000-0000-4000-8000-" + String(Date.now()).slice(-12);
  }

  function identity() {
    var raw = read("lorefy.identity.v1", {}) || {};
    var session = read("lorefy.session.v1", {}) || {};
    return {
      id:session.userId || raw.id || "00000000-0000-4000-8000-000000000099",
      name:raw.name || raw.displayName || uiText("قارئ Lorefy", "Lorefy reader"),
      username:String(raw.un || raw.username || "lorefy_reader").replace(/^@/, ""),
      avatar:raw.avatar || raw.av || ""
    };
  }

  function communitySession() {
    var backend=global.LorefyBackend,client=backend&&backend.client,mode=backend&&backend.mode,
      epoch=backend&&backend._communityEpoch,owner=identity().id,active=global.localStorage.getItem('lorefy.activeUser.v1');
    return function(){return global.LorefyBackend===backend&&(!backend||backend.client===client&&backend.mode===mode&&backend._communityEpoch===epoch)
      &&identity().id===owner&&global.localStorage.getItem('lorefy.activeUser.v1')===active;};
  }

  function works() {
    if (Array.isArray(global.LorefyMangaData) && global.LorefyMangaData.length) return global.LorefyMangaData;
    var seen = {};
    return Array.prototype.map.call(doc.querySelectorAll(".lf-review-card"), function (card, index) {
      var paragraphs = card.querySelectorAll("p");
      var images = card.querySelectorAll("img");
      var title = String(paragraphs.length > 1 ? paragraphs[paragraphs.length - 1].textContent : "").trim();
      if (!title || seen[title]) return null;
      seen[title] = true;
      return {
        id:"community-visible-work-" + index,
        title:title,
        cover:images.length ? images[images.length - 1].src : ""
      };
    }).filter(Boolean);
  }

  function workById(id) {
    id = String(id || "");
    var rows = works();
    for (var i=0; i<rows.length; i++) if (String(rows[i].id) === id) return rows[i];
    return null;
  }

  function workTitle(work) {
    return String(work && (work.titleEnglish || work.english || work.title || work.ar) || "عمل على Lorefy");
  }

  function workCover(work) {
    return String(work && (work.sourceCoverUrl || work.cover || work.coverImage) || "");
  }

  function timeLabel(value) {
    var age = Date.now() - new Date(value || Date.now()).getTime();
    if (age < 60000) return uiText("الآن", "Now");
    if (age < 3600000) return Math.max(1, Math.floor(age / 60000)) + uiText("د", "m");
    if (age < 86400000) return Math.floor(age / 3600000) + uiText("س", "h");
    return Math.floor(age / 86400000) + uiText("ي", "d");
  }

  var communityNumbers = {
    full:new Intl.NumberFormat('en-US'),
    compact:new Intl.NumberFormat('en-US', {notation:'compact', maximumFractionDigits:1}),
    plural:new Intl.PluralRules('ar')
  };
  function communityCount(kind, value, lang) {
    var n = Number(value);
    n = Number.isFinite(n) ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(n))) : 0;
    var full = communityNumbers.full.format(n), word;
    if (lang === 'en') {
      word = kind === 'reply' ? (n === 1 ? 'reply' : 'replies') : kind === 'dislike' ? (n === 1 ? 'dislike' : 'dislikes') : (n === 1 ? 'like' : 'likes');
      full += ' ' + word;
    } else {
      var forms = kind === 'reply' ? ['ردّ واحد', 'ردّان', 'ردود', 'ردًّا', 'ردّ'] :
        kind === 'dislike' ? ['حالة عدم إعجاب واحدة', 'حالتا عدم إعجاب', 'حالات عدم إعجاب', 'حالة عدم إعجاب', 'حالة عدم إعجاب'] :
        ['إعجاب واحد', 'إعجابان', 'إعجابات', 'إعجابًا', 'إعجاب'];
      var plural = communityNumbers.plural.select(n);
      full = n === 1 ? forms[0] + ' (1)' : n === 2 ? forms[1] + ' (2)' :
        full + ' ' + forms[plural === 'few' || plural === 'zero' ? 2 : plural === 'many' ? 3 : 4];
    }
    return {display:n >= 1000 ? communityNumbers.compact.format(n) : String(n), full:full};
  }
  function updatePostCounter(button, kind, value, compact) {
    if (!button) return;
    var count = communityCount(kind, value, doc.documentElement.lang);
    var action = kind === 'reply' ? (compact ? uiText('الرد على الرد', 'Reply') : uiText('فتح الردود', 'Open replies')) :
      kind === 'dislike' ? uiText('عدم إعجاب', 'Dislike') : uiText('إعجاب', 'Like');
    var label = action + ' · ' + count.full;
    if(button.getAttribute('data-zero')!==String(count.display==='0'))button.setAttribute('data-zero',String(count.display==='0'));
    if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
    if (button.getAttribute('title') !== label) button.setAttribute('title', label);
    var span = button.querySelector('span');
    if (span && span.textContent !== count.display) span.textContent = count.display;
  }

  function avatar(profile, size) {
    var wrap = el("span", { class:"lf-community-post-avatar", style:"--avatar-size:" + (size || 42) + "px" });
    if (profile && profile.avatar) {
      var image = el("img", { src:profile.avatar, alt:"", loading:"lazy", decoding:"async", referrerpolicy:"no-referrer" });
      image.addEventListener("error", function () { image.remove(); wrap.textContent = String((profile.name || profile.username || "L")).slice(0, 1); });
      wrap.appendChild(image);
    } else wrap.textContent = String(profile && (profile.name || profile.username) || "L").slice(0, 1);
    return wrap;
  }

  function openProfile(profile, conversation) {
    if (!profile || !profile.id) return;
    global.dispatchEvent(new global.CustomEvent("lorefy:open-reader-profile", {
      detail:conversation ? Object.assign({},profile,{conversation:conversation}) : profile
    }));
  }

  // Server mentions use the same pattern (notify_text_mentions), so a highlighted @name is one that notifies.
  var TEXT_TOKENS = /#[\p{L}\p{N}_]{2,40}|@[A-Za-z0-9_]{3,24}(?![A-Za-z0-9_])/gu;
  function hashtags(text) {
    var found = [];
    String(text || "").replace(TEXT_TOKENS, function (match, offset, whole) {
      if (match[0] === "#" && !/[\p{L}\p{N}_#@]/u.test(whole[offset - 1] || "")) found.push(match.slice(1).toLowerCase());
      return match;
    });
    return Array.from(new Set(found));
  }
  function knownReaders() {
    var readers = new Map();
    function add(profile, id) {
      var username = String(profile && profile.username || "").replace(/^@/, "");
      if (!username || readers.has(username.toLowerCase())) return;
      readers.set(username.toLowerCase(), { id:String(id || profile.id || ""), name:profile.name || username, username:username, avatar:profile.avatar || "" });
    }
    state.posts.concat(state.seenReplies || []).forEach(function (post) { add(post.profile, post.user_id); });
    // Review cards belong to React; read their author handle without touching them.
    Array.prototype.forEach.call(doc.querySelectorAll(".lf-review-card[data-user-id]"), function (card) {
      var id = card.getAttribute("data-user-id");
      if (!id || id === "me") return;
      var handle = Array.prototype.find.call(card.querySelectorAll("span[data-no-translate]"), function (node) { return /^@[A-Za-z0-9_]{3,24}$/.test(node.textContent); });
      if (handle) add({ username:handle.textContent.slice(1), name:handle.parentElement && handle.parentElement.firstChild && handle.parentElement.firstChild.textContent }, id);
    });
    var me = identity();
    if (me.username) readers.delete(String(me.username).replace(/^@/, "").toLowerCase());
    return Array.from(readers.values());
  }
  function openMention(username, onProfile, anchor) {
    var reader = knownReaders().find(function (row) { return row.username.toLowerCase() === String(username).toLowerCase(); });
    if (reader && reader.id) return onProfile ? onProfile(reader, anchor) : openProfile(reader);
    global.dispatchEvent(new global.CustomEvent("lorefy:find-readers", { detail:{ query:username } }));
  }
  function openWork(id) {
    if (global.__lorefyOpenWork && global.__lorefyOpenWork(id)) return true;
    toast(uiText("تعذر فتح العمل", "Could not open this work"));
    return false;
  }
  // For places that show a post without the tap-to-reveal control: previews, shares and quoted copies.
  function hideInlineSpoilers(text) { return String(text || "").replace(/\|\|[^|]+\|\|/g, "•••"); }
  // Text with tappable #tags, @mentions, and ||inline spoilers||; everything else stays plain text.
  function richText(node, text, onProfile) {
    text = String(text || "");
    function appendTokens(target, segment) {
      var last = 0;
      segment.replace(TEXT_TOKENS, function (match, offset) {
        if (/[\p{L}\p{N}_#@]/u.test(segment[offset - 1] || "")) return match;
        if (offset > last) target.appendChild(doc.createTextNode(segment.slice(last, offset)));
        var tag = match[0] === "#";
        var link = el("button", { type:"button", class:tag ? "lf-post-tag" : "lf-post-mention", dir:"auto", "data-no-translate":"1", text:match });
        link.addEventListener("click", function (event) {
          event.stopPropagation();
          if (tag) openTopic(match.slice(1).toLowerCase()); else openMention(match.slice(1), onProfile, link);
        });
        target.appendChild(link);
        last = offset + match.length;
        return match;
      });
      if (last < segment.length) target.appendChild(doc.createTextNode(segment.slice(last)));
    }
    if (text.indexOf("||") === -1) {
      appendTokens(node, text);
      return node;
    }
    var parts = text.split(/(\|\|[^|]+\|\|)/g);
    parts.forEach(function (part) {
      if (!part) return;
      if (part.length > 4 && part.slice(0, 2) === "||" && part.slice(-2) === "||") {
        var secret = part.slice(2, -2);
        var revealLabel = uiText("حرق مخفي · اضغط للكشف", "Hidden spoiler · Tap to reveal");
        var secretNode = el("span", { class:"lf-inline-spoiler-text", "aria-hidden":"true", text:secret });
        var btn = el("button", { type:"button", class:"lf-inline-spoiler", "aria-expanded":"false", "aria-label":revealLabel, title:revealLabel }, [secretNode]);
        btn.addEventListener("click", function (event) {
          event.stopPropagation();
          var open = btn.classList.toggle("is-revealed");
          btn.setAttribute("aria-expanded", String(open));
          if (open) { secretNode.removeAttribute("aria-hidden"); btn.removeAttribute("aria-label"); btn.removeAttribute("title"); }
          else { secretNode.setAttribute("aria-hidden", "true"); btn.setAttribute("aria-label", revealLabel); btn.setAttribute("title", revealLabel); }
        });
        node.appendChild(btn);
      } else {
        appendTokens(node, part);
      }
    });
    return node;
  }
  function fullDate(value) {
    var date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "";
    return new Intl.DateTimeFormat(uiText("ar-SA-u-nu-latn", "en-GB"), { hour:"numeric", minute:"2-digit", day:"numeric", month:"long", year:"numeric" }).format(date);
  }
  function countWord(n, one, two, few, many, en) {
    if (doc.documentElement.lang === "en") return n + " " + en + (n === 1 ? "" : "s");
    return n === 1 ? one : n === 2 ? two : n <= 10 ? n + " " + few : n + " " + many;
  }

  // Trending: tags from loaded posts and the works most discussed across loaded cards.
  function trendingSignals() {
    var page = state.page, tags = new Map(), worksSeen = new Map();
    visibleCommunityPosts().forEach(function (post) {
      hashtags(post.body).forEach(function (tag) { tags.set(tag, (tags.get(tag) || 0) + 1); });
    });
    if (page) Array.prototype.forEach.call(page.querySelectorAll("[data-feed-work-id]"), function (card) {
      var id = card.getAttribute("data-feed-work-id");
      if (!id) return;
      var row = worksSeen.get(id) || { id:id, count:0, time:0 };
      row.count++; row.time = Math.max(row.time, Number(card.dataset.reviewTimestamp || card.dataset.postTimestamp) || 0);
      worksSeen.set(id, row);
    });
    return {
      tags:Array.from(tags.entries()).sort(function (a, b) { return b[1] - a[1] || a[0].localeCompare(b[0]); }).slice(0, 6),
      works:Array.from(worksSeen.values()).filter(function (row) { return row.count > 1 && workById(row.id); })
        .sort(function (a, b) { return b.count - a.count || b.time - a.time; }).slice(0, 6)
    };
  }
  function trendingSection(host, signals) {
    var key = JSON.stringify([signals, doc.documentElement.lang]);
    if (host.__lorefyTrending && host.__lorefyTrending.key === key) return host.__lorefyTrending.node;
    var row = el("div", { class:"lf-trending-row" });
    var allPosts = visibleCommunityPosts();
    function tagCover(tag) {
      for (var i = 0; i < allPosts.length; i++) {
        var p = allPosts[i];
        if (p.attachment && p.attachment.spoilerBody === true || !hashtags(p.body).includes(tag)) continue;
        var q = quoteAttachment(p.attachment);
        if (q && q.image) return q.image;
        if (p.attachment && Array.isArray(p.attachment.items)) {
          var hit = p.attachment.items.find(function (it) { return it && it.image; });
          if (hit) return hit.image;
        }
      }
      return "";
    }
    signals.tags.forEach(function (entry) {
      var art = el("span", { class:"lf-trending-cover", "aria-hidden":"true" });
      var cover = tagCover(entry[0]);
      if (cover) {
        var img = el("img", { src:cover, alt:"", loading:"lazy", decoding:"async", referrerpolicy:"no-referrer" });
        img.addEventListener("error", function () { img.remove(); });
        art.appendChild(img);
      } else {
        art.appendChild(icon("book-open", 18));
      }
      var chip = el("button", { type:"button", class:"lf-trending-tag", "data-no-translate":"1" }, [
        el("span", { class:"lf-trending-copy" }, [
          el("strong", { dir:"auto", text:"#" + entry[0] }),
          el("small", { class:"lf-trending-stat" }, [
            icon("users", 12),
            el("span", { text:countWord(entry[1], "منشور واحد", "منشوران", "منشورات", "منشورًا", "post") })
          ])
        ]),
        art
      ]);
      chip.addEventListener("click", function () { openTopic(entry[0]); });
      row.appendChild(chip);
    });
    signals.works.forEach(function (entry) {
      var work = workById(entry.id), cover = workCover(work), art = el("span", { class:"lf-trending-cover", "aria-hidden":"true" });
      if (cover) { var image = el("img", { src:cover, alt:"", loading:"lazy", decoding:"async", referrerpolicy:"no-referrer" }); image.addEventListener("error", function () { image.remove(); }); art.appendChild(image); }
      var chip = el("button", { type:"button", class:"lf-trending-work" }, [
        el("span", { class:"lf-trending-copy" }, [
          el("strong", { dir:"auto", "data-no-translate":"1", text:work.title || workTitle(work) }),
          el("span", { class:"lf-trending-sub", text:uiText("نقاش المجتمع", "Community talk") }),
          el("small", { class:"lf-trending-stat" }, [
            icon("users", 12),
            el("span", { text:countWord(entry.count, "نقاش واحد", "نقاشان", "نقاشات", "نقاشًا", "discussion") })
          ])
        ]),
        art
      ]);
      chip.addEventListener("click", function () { openWork(entry.id); });
      row.appendChild(chip);
    });
    var node = el("section", { class:"lf-community-trending", "aria-label":uiText("الرائج في المجتمع", "Trending in the community") }, [
      el("header", null, [icon("trending-up", 16), el("strong", { text:uiText("الرائج الآن", "Trending now") })]), row
    ]);
    hydrateIcons(node);
    host.__lorefyTrending = { key:key, node:node };
    return node;
  }

  // A topic collects every loaded post with one hashtag, and invites a new one.
  function openTopic(tag) {
    tag = String(tag || "").replace(/^#/, "").toLowerCase();
    if (!tag || doc.querySelector(".lf-community-topic")) return;
    var previousFocus = doc.activeElement, dismissed = false;
    var rows = state.posts.filter(function (post) { return !post.parent_id && hashtags(post.body).indexOf(tag) >= 0; });
    var overlay = el("div", { class:"lf-community-thread lf-community-topic", role:"dialog", "aria-modal":"true", "aria-label":"#" + tag });
    var close = el("button", { type:"button", class:"lf-community-thread-close", "aria-label":uiText("إغلاق", "Close") }, icon("x", 20));
    var write = el("button", { type:"button", class:"lf-topic-compose" }, [icon("pen-line", 18), el("span", { text:uiText("اكتب عن هذا الوسم", "Post about this tag") })]);
    var list = el("div", { class:"lf-community-thread-replies" });
    var releaseIsolation;
    function dismiss() {
      if (dismissed) return; dismissed = true;
      overlay.remove(); if (releaseIsolation) releaseIsolation();
      if (previousFocus && previousFocus.isConnected) previousFocus.focus({ preventScroll:true });
    }
    rows.forEach(function (post) { list.appendChild(postCard(post, false, null, dismiss)); });
    if (!rows.length) list.appendChild(el("p", { class:"lf-community-thread-empty", text:uiText("لا توجد منشورات بهذا الوسم بعد", "No posts with this tag yet") }));
    overlay.appendChild(el("section", null, [
      el("header", { class:"lf-community-thread-head" }, [close, el("strong", { dir:"auto", "data-no-translate":"1", text:"#" + tag }), el("span", { class:"lf-topic-count", text:countWord(rows.length, "منشور واحد", "منشوران", "منشورات", "منشورًا", "post") })]),
      el("div", { class:"lf-community-thread-body" }, [list]),
      el("footer", { class:"lf-topic-footer" }, [write])
    ]));
    close.addEventListener("click", dismiss);
    write.addEventListener("click", function () { dismiss(); openComposerSheet({ initialText:"#" + tag + " " }); });
    overlay.addEventListener("keydown", function (event) { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); dismiss(); } });
    communityOverlayHost().appendChild(overlay);
    releaseIsolation = isolateCommunityOverlay(overlay);
    hydrateIcons(overlay);
    close.focus({ preventScroll:true });
  }

  function normalizePost(row) {
    row = row || {};
    var sourceReactions = row.reactions || {};
    var sourceMine = sourceReactions.mine;
    var mine = typeof sourceMine === "object" && sourceMine ? sourceMine : { like:!!sourceMine, dislike:false };
    return {
      id:String(row.id || uuid()),
      user_id:String(row.user_id || row.userId || ""),
      kind:["text", "list", "top"].indexOf(row.kind) >= 0 ? row.kind : "text",
      body:String(row.body || ""),
      attachment:row.attachment && typeof row.attachment === "object" ? row.attachment : {},
      parent_id:row.parent_id || null,
      is_deleted:!!row.is_deleted,
      created_at:row.created_at || new Date().toISOString(),
      profile:row.profile || { id:row.user_id || row.userId, name:row.user || uiText("قارئ Lorefy", "Lorefy reader"), username:row.un || "lorefy_reader", avatar:row.av || "" },
      reactions:{
        like:Number(sourceReactions.like != null ? sourceReactions.like : row.likes || 0),
        dislike:Number(sourceReactions.dislike != null ? sourceReactions.dislike : row.dislikes || 0),
        mine:{ like:!!mine.like, dislike:!!mine.dislike }
      },
      replyCount:Number(row.replyCount || 0),
      demoReplies:Array.isArray(row.demoReplies) ? row.demoReplies : []
    };
  }

  function applyLocalReaction(post) {
    var saved = read(LOCAL_REACTIONS_KEY, {}) || {};
    var reaction = saved[post.id];
    if (!reaction || typeof reaction !== "object") return post;
    var mine = reaction.mine || {};
    post.reactions = {
      like:Math.max(0, Number(reaction.like || 0)),
      dislike:Math.max(0, Number(reaction.dislike || 0)),
      mine:{ like:!!mine.like, dislike:!!mine.dislike }
    };
    return post;
  }

  function mergedDemoReplies(post, local) {
    var replies = new Map((post.demoReplies || []).concat(local).map(normalizePost).map(function (row) { return [row.id,row]; }));
    return Array.from(replies.values()).filter(function (row) { return !row.is_deleted; });
  }

  function demoPosts() {
    var seeded = [];
    if (global.LorefyDemoCommunity && global.LorefyDemoCommunity.buildPosts) {
      seeded = global.LorefyDemoCommunity.buildPosts(works().slice(0, 30).map(function (work) { return work.id; }));
    } else if (global.location && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(global.location.hostname || "") && /(?:^|[?&])preview=demo(?:&|$)/.test(global.location.search || "")) {
      var now = Date.now();
      var sampleWorks = works().slice(0, 6);
      var w0 = sampleWorks[0] || { id:"demo-hxh", title:"Hunter x Hunter", ar:"القناص", cover:"" };
      var w1 = sampleWorks[1] || { id:"demo-vs", title:"Vinland Saga", ar:"فينلاند ساغا", cover:"" };
      var w2 = sampleWorks[2] || { id:"demo-berserk", title:"Berserk", ar:"بيرسيرك", cover:"" };
      var w3 = sampleWorks[3] || { id:"demo-lotm", title:"Lord of the Mysteries", ar:"سيد الغموض", cover:"" };
      seeded = [
        {
          id:"demo-community-1", user_id:"demo-reader-sara", kind:"text",
          body:"إعادة قراءة أرك يوركشين في #هنتر تثبت إن توغاشي يبني التوتر النفسي بطريقة ما تتكرر أبداً في #مانجا الشونين. كل حوار فيه وزن حقيقي!",
          attachment:{ threadParts:[
            "اللي يميّز يوركشين فعلاً إن الصراع مو مجرد قتال قوة ضد قوة — كورابيكا والعناكب يتحركون بعقلية شطرنج كاملة، وأي خطأ صغير ثمنه حياة.",
            "وحتى نهاية الأرك كانت أذكى كسر لتوقعات الشونين: لا انتصار ساحق ولا هزيمة مطلقة، بل تبادل رهائن بارد يترك أثره لنهاية القصة."
          ] },
          created_at:new Date(now - 1000 * 60 * 35).toISOString(),
          profile:{ id:"demo-reader-sara", name:"سارة عبد الرحمن", username:"sara_reads", avatar:"" },
          reactions:{ like:42, dislike:1, mine:{ like:false, dislike:false } },
          demoReplies:[
            { id:"demo-reply-1", parent_id:"demo-community-1", user_id:"demo-reader-fahad", kind:"text", body:"اتفق مليون بالمية، خاصة مشهد كورابيكا والمزادات!", created_at:new Date(now - 1000 * 60 * 20).toISOString(), profile:{ id:"demo-reader-fahad", name:"فهد", username:"fahad", avatar:"" }, reactions:{ like:11, dislike:0, mine:{ like:false, dislike:false } } },
            { id:"demo-reply-2", parent_id:"demo-community-1", user_id:"demo-reader-noura", kind:"text", body:"وأرك النمل بعده رفع السقف لمستوى ثاني تماماً.", attachment:{ replyTo:{ id:"demo-reply-1", username:"fahad" } }, created_at:new Date(now - 1000 * 60 * 12).toISOString(), profile:{ id:"demo-reader-noura", name:"نورة", username:"noura_ink", avatar:"" }, reactions:{ like:7, dislike:0, mine:{ like:false, dislike:false } } },
            { id:"demo-reply-3", parent_id:"demo-community-1", user_id:"demo-reader-khalid", kind:"text", body:"أحلى شيء في يوركشين إن حتى عصابة العناكب حسّيت إنهم أبطال قصتهم الخاصة، مو مجرد أشرار عابرين.", created_at:new Date(now - 1000 * 60 * 6).toISOString(), profile:{ id:"demo-reader-khalid", name:"خالد المنصور", username:"khalid_reads", avatar:"" }, reactions:{ like:19, dislike:0, mine:{ like:false, dislike:false } } }
          ]
        },
        {
          id:"demo-community-2", user_id:"demo-reader-ahmed", kind:"text",
          body:"المشهد الأخير في الفصل 400 من #هنتر قلب كل التوقعات حول القارة المظلمة وورثة كاكين — تحوّل مجنون في توازن القوى!",
          attachment:{ kind:"work", workId:String(w0.id || "demo-hxh"), title:workTitle(w0) || "Hunter x Hunter", image:workCover(w0) || "", type:w0.type || "مانجا", chapter:400, authorProgress:{ status:"reading", chapter:400 }, spoilerBody:true, spoilerLabel:(workTitle(w0) || "Hunter x Hunter") + " · الفصل 400" },
          created_at:new Date(now - 1000 * 60 * 95).toISOString(),
          profile:{ id:"demo-reader-ahmed", name:"أحمد الرويلي", username:"ahmed_manga", avatar:"" },
          reactions:{ like:28, dislike:0, mine:{ like:false, dislike:false } },
          demoReplies:[]
        },
        {
          id:"demo-community-5", user_id:"demo-reader-khalid", kind:"text",
          body:"تصويت سريع لقرّاء #هنتر و #مانجا: أي أرك تعتبره القمة الحقيقية في كتابة توغاشي؟",
          attachment:{ kind:"poll", options:[
            { id:"opt-1", text:"أرك يوركشين (عصابة العناكب)", votes:68 },
            { id:"opt-2", text:"أرك نمل الكيميرا", votes:94 },
            { id:"opt-3", text:"أرك حرب الخلافة (القارة المظلمة)", votes:37 },
            { id:"opt-4", text:"أرك جزيرة الطمع", votes:19 }
          ] },
          created_at:new Date(now - 1000 * 60 * 140).toISOString(),
          profile:{ id:"demo-reader-khalid", name:"خالد المنصور", username:"khalid_reads", avatar:"" },
          reactions:{ like:51, dislike:0, mine:{ like:false, dislike:false } },
          demoReplies:[]
        },
        {
          id:"demo-community-6", user_id:"demo-reader-fahad", kind:"text",
          body:"كلام سارة يختصر ليش يوركشين ما ينمل منه حتى بعد عشرين سنة — الإخراج الصامت في مشهد المطر وحده تحفة.",
          attachment:{ kind:"repost", postId:"demo-community-1", authorName:"سارة عبد الرحمن", authorUsername:"sara_reads", body:"إعادة قراءة أرك يوركشين في #هنتر تثبت إن توغاشي يبني التوتر النفسي بطريقة ما تتكرر أبداً في #مانجا الشونين. كل حوار فيه وزن حقيقي!", createdAt:new Date(now - 1000 * 60 * 35).toISOString() },
          created_at:new Date(now - 1000 * 60 * 62).toISOString(),
          profile:{ id:"demo-reader-fahad", name:"فهد", username:"fahad", avatar:"" },
          reactions:{ like:34, dislike:0, mine:{ like:false, dislike:false } },
          demoReplies:[]
        },
        {
          id:"demo-community-3", user_id:"demo-reader-noura", kind:"text",
          body:"مقطع علّق في بالي من #روايات الفانتازيا والمانجا هذه السنة:",
          attachment:{ kind:"quote", workId:String(w1.id || "demo-vs"), title:workTitle(w1) || "Vinland Saga", image:workCover(w1) || "", quote:"ليس لديك أعداء.. لا أحد في هذا العالم يستحق أن تؤذيه.", anchorType:"chapter", anchorValue:"191", spoiler:false, authorProgress:{ status:"done", chapter:212 } },
          created_at:new Date(now - 1000 * 60 * 190).toISOString(),
          profile:{ id:"demo-reader-noura", name:"نورة", username:"noura_ink", avatar:"" },
          reactions:{ like:64, dislike:0, mine:{ like:true, dislike:false } },
          demoReplies:[]
        },
        {
          id:"demo-community-4", user_id:"demo-reader-fahad", kind:"list",
          body:"قائمتي الذهبية لأفضل أعمال #مانجا و #روايات لازم تقرأها هالسنة:",
          attachment:{ kind:"list", title:"قائمة فهد المفضلة", accent:"#7b2fd6", items:[w0, w1, w2, w3].map(function(w){ return { id:String(w.id), name:workTitle(w), image:workCover(w) }; }) },
          created_at:new Date(now - 1000 * 60 * 320).toISOString(),
          profile:{ id:"demo-reader-fahad", name:"فهد", username:"fahad", avatar:"" },
          reactions:{ like:39, dislike:2, mine:{ like:false, dislike:false } },
          demoReplies:[]
        }
      ];
    }
    var mine = read(LOCAL_POSTS_KEY, []);
    var all = mine.concat(seeded).map(normalizePost);
    var byId = new Map(all.map(function (row) { return [row.id,row]; }));
    var replies = new Map();
    all.forEach(function (row) {
      if (!row.parent_id) return;
      var id = String(row.parent_id), group = replies.get(id) || [];
      group.push(row); replies.set(id,group);
    });
    var rows = all.filter(function (row) {
      var parent = byId.get(String(row.parent_id));
      return !row.is_deleted && (!parent || !parent.is_deleted);
    }).map(applyLocalReaction);
    return rows.map(function (row) {
      row.replyCount = mergedDemoReplies(row,replies.get(row.id) || []).length;
      return row;
    }).sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
  }

  async function loadFollowedProfileIds(force, current) {
    if (state.followsLoaded && !force) return state.followedIds;
    var ids = [];
    var backend = global.LorefyBackend;
    try {
      if (backend && backend.getFollowedProfileIds) ids = await backend.getFollowedProfileIds();
    } catch (error) {
      if (!isDemo()) throw error;
      console.warn("[Lorefy] followed profiles:", error);
    }
    if (isDemo() && (!Array.isArray(ids) || !ids.length) && global.LorefyDemoCommunity && global.LorefyDemoCommunity.buildReaders) {
      ids = global.LorefyDemoCommunity.buildReaders(works().slice(0, 30).map(function (work) { return work.id; }))
        .filter(function (profile) { return profile.is_following === true; })
        .map(function (profile) { return profile.id; });
    }
    if (current && !current()) return [];
    state.followedIds = Array.from(new Set((Array.isArray(ids) ? ids : []).map(String)));
    state.followsLoaded = true;
    return state.followedIds;
  }

  function loadPosts(force, older, context) {
    if (state.postJob && state.postJob.current()) {
      if (state.postJob.targeted && !(context && Array.isArray(context.postIds))) {
        var queuedPage=state.page,queuedBackend=global.LorefyBackend,queuedOwner=queuedBackend && queuedBackend.user && queuedBackend.user.id;
        return state.postJob.promise.then(function () {
          if (queuedPage!==state.page || queuedBackend!==global.LorefyBackend || queuedOwner!==(queuedBackend && queuedBackend.user && queuedBackend.user.id) || context && context.active && !context.active()) return false;
          return loadPosts(force,older,context);
        });
      }
      return state.postJob.promise;
    }
    if (state.loaded && !force) return Promise.resolve(true);
    state.loading = true;
    state.error = false;
    var request = state.feedRequest = (state.feedRequest || 0) + 1;
    var updatesAtStart = state.updateVersion || 0;
    var feedPage = state.page;
    var backend = global.LorefyBackend;
    var accountId = String(backend && backend.user && backend.user.id || '');
    var expired = false, timer, job = {};
    var reactionStart=new Map(state.posts.map(function (post) { return [String(post.id),{post:post,reactions:post.reactions}]; }));
    function loadedPost(row) {
      var post=normalizePost(row),previous=reactionStart.get(String(post.id));
      // An older read must not undo a reaction changed after that read began.
      if (previous && previous.post.reactions!==previous.reactions) post.reactions=previous.post.reactions;
      return post;
    }
    var targetIds=!older && context && Array.isArray(context.postIds) && context.postIds.length<=3 ?
      Array.from(new Set(context.postIds.map(String))).filter(function (id) { return state.posts.some(function (post) { return String(post.id)===id; }); }) : null;
    job.targeted=!!targetIds;
    function ownRequest() { return request === state.feedRequest && feedPage === state.page; }
    job.current = function () { return !expired && ownRequest() && backend === global.LorefyBackend
      && accountId === String(backend && backend.user && backend.user.id || '') && (!context || !context.active || context.active()); };
    var deadline = new Promise(function (_, reject) { timer = global.setTimeout(function () {
      expired = true; reject(new Error('Community refresh timeout'));
    }, 14000); });
    var follows = targetIds ? Promise.resolve() : loadFollowedProfileIds(!!force, job.current);
    var work = Promise.all([(async function () {
      if (!isDemo() && backend && backend.mode === "live" && backend.listCommunityPosts) {
        if (targetIds) {
          var changes=await Promise.all(targetIds.map(function (id) { return backend.listCommunityPosts({postId:id,limit:1}); }));
          if (!job.current()) return false;
          var updated=new Map();
          targetIds.forEach(function (id,index) {
            var row=changes[index][0];
            if (row && String(row.id)!==id) throw new Error('Post response does not match the requested post.');
            updated.set(id,row && !row.parent_id ? loadedPost(row) : null);
          });
          state.posts=state.posts.map(function (post) { return updated.has(String(post.id)) ? updated.get(String(post.id)) : post; }).filter(Boolean);
        } else {
        var cursor = older && state.posts[state.posts.length - 1];
        var boundary = !older && state.posts[state.posts.length - 1];
        if (boundary && (!boundary.id || !Number.isFinite(Date.parse(boundary.created_at)))) boundary=null;
        function compare(left,right) {
          var difference=Date.parse(left.created_at)-Date.parse(right.created_at);
          return difference || (String(left.id)>String(right.id)?1:String(left.id)<String(right.id)?-1:0);
        }
        var rows=[],hasMore=false;
        // Revalidate the loaded range, not just its newest page or stale cache.
        while (job.current()) {
          var chunk=(await backend.listCommunityPosts({limit:60,before:cursor || null})).map(loadedPost);
          if (!job.current()) return false;
          if (boundary && !rows.length && chunk.length && compare(chunk[0],boundary)<0) boundary=null;
          var kept=boundary?chunk.filter(function (row) { return compare(row,boundary)>=0; }):chunk;
          rows=rows.concat(kept);hasMore=chunk.length===60 || kept.length<chunk.length;
          var last=chunk[chunk.length-1];
          if (last && cursor && compare(last,cursor)>=0) throw new Error('Post pagination did not advance.');
          if (!last || older || !boundary || chunk.length<60 || compare(last,boundary)<=0) break;
          if (!last.id || !Number.isFinite(Date.parse(last.created_at)) || cursor && compare(last,cursor)>=0) throw new Error('Post pagination did not advance.');
          cursor=last;
        }
        state.hasMore = hasMore;
        var merged = older ? state.posts.concat(rows) : rows;
        state.posts = Array.from(new Map(merged.map(function (row) { return [row.id, row]; })).values());
        }
      }
      else if (isDemo()) state.posts = demoPosts();
      else throw new Error('Community connection is unavailable.');
      if (job.current()) renderPostFeed();
    })(), follows]).then(function () {
      if (!job.current()) return false;
      state.loaded = true;
      state.loadedAt = Date.now();
      if (!older && !targetIds && (state.updateVersion || 0) === updatesAtStart) state.updatesPending = false;
      return true;
    });
    job.promise = Promise.race([work, deadline]).catch(function () {
      if (ownRequest()) { state.error = true; state.loaded = true; }
      return false;
    }).finally(function () {
      expired = true; global.clearTimeout(timer);
      if (state.postJob === job) state.postJob = null;
      if (ownRequest()) { state.loading = false; renderPostFeed(); }
    });
    state.postJob = job;
    return job.promise;
  }

  function localSavePost(input) {
    var me = identity();
    var rows = read(LOCAL_POSTS_KEY, []);
    var post = normalizePost({
      id:uuid(), user_id:me.id, kind:input.kind, body:input.body, attachment:input.attachment,
      parent_id:input.parentId || null, created_at:new Date().toISOString(), profile:me,
      reactions:{ like:0, dislike:0, mine:{ like:false, dislike:false } }, replyCount:0
    });
    rows.unshift(post);
    write(LOCAL_POSTS_KEY, rows.slice(0, 200));
    return post;
  }

  function savedPosts() { return read(SAVED_POSTS_KEY, {}) || {}; }
  function toggleSavedPost(post, button) {
    var rows = savedPosts(), active = !!rows[post.id];
    if (active) delete rows[post.id]; else rows[post.id] = Object.assign({},post);
    write(SAVED_POSTS_KEY, rows);
    if (button) {
      button.setAttribute('aria-pressed', String(!active));
      button.classList.toggle('is-active', !active);
    }
    global.dispatchEvent(new global.CustomEvent('lorefy:community-post-changed'));
  }
  async function mutatePost(post, changes) {
    if (post.user_id !== identity().id) throw new Error(uiText('لا يمكنك تعديل هذا المنشور', 'You cannot edit this post'));
    var backend = global.LorefyBackend;
    if (!isDemo()) {
      if (!backend || backend.mode !== 'live' || !backend.mutateCommunityPost) throw new Error(uiText('تعذر الاتصال', 'Connection unavailable'));
      var updated = await backend.mutateCommunityPost(post.id, changes);
      Object.assign(post, normalizePost(Object.assign({},post,updated)));
    } else {
      var rows = read(LOCAL_POSTS_KEY, []), found = false;
      rows.forEach(function (row) { if (String(row.id) === post.id) { Object.assign(row, changes); found = true; } });
      if (!found) throw new Error(uiText('المنشور غير متوفر', 'Post unavailable'));
      write(LOCAL_POSTS_KEY, rows);
      Object.assign(post, changes);
    }
    var saved = savedPosts();
    if (saved[post.id]) { if (post.is_deleted) delete saved[post.id]; else saved[post.id] = Object.assign({},post); write(SAVED_POSTS_KEY,saved); }
    replyActivityAt = 0;
    global.dispatchEvent(new global.CustomEvent('lorefy:community-post-changed', {detail:{postId:post.id}}));
    state.loaded = false;
    await loadPosts(true);
    return post;
  }
  function editPost(post) {
    if (doc.querySelector('.lf-community-edit')) return;
    var returnFocus = doc.activeElement;
    var ownsSession=communitySession(),stopAuth;
    var modal = el('div', {class:'lf-community-edit',role:'dialog','aria-modal':'true','aria-label':uiText('تعديل المنشور','Edit post')});
    var input = el('textarea', {rows:'5',maxlength:'500','aria-label':uiText('نص المنشور','Post text')});
    input.value = post.body;
    var close = el('button', {type:'button','aria-label':uiText('إغلاق','Close')}, icon('x',20));
    var save = el('button', {type:'button',class:'lf-community-edit-save',text:uiText('حفظ التغييرات','Save changes')});
    var status = el('p', {role:'status','aria-live':'polite'});
    var releaseIsolation,saving=false,dismissed=false;
    function current(){return !dismissed&&modal.isConnected&&ownsSession();}
    function available(){if(current())return true;dismiss();return false;}
    function dismiss() { if(dismissed)return;var connected=modal.isConnected;dismissed=true;if(stopAuth){stopAuth();stopAuth=null;}modal.remove();if(releaseIsolation)releaseIsolation(); if (connected&&returnFocus && returnFocus.isConnected) returnFocus.focus({preventScroll:true}); }
    function valid() { save.disabled = saving || !input.value.trim() && !Object.keys(post.attachment || {}).length; }
    input.addEventListener('input',valid);
    close.addEventListener('click',dismiss);
    modal.addEventListener('keydown',function (event) {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape') {event.preventDefault();event.stopPropagation();dismiss();}
      if (event.key === 'Tab') {
        var controls = [close,input,save].filter(function (node) { return !node.disabled; });
        if (event.shiftKey && doc.activeElement === controls[0]) { event.preventDefault(); controls[controls.length-1].focus(); }
        else if (!event.shiftKey && doc.activeElement === controls[controls.length-1]) { event.preventDefault(); controls[0].focus(); }
      }
    });
    save.addEventListener('click',async function () {
      if (save.disabled||saving||!available()) return;
      saving=true;input.disabled=true;valid();close.focus({preventScroll:true});
      try { await mutatePost(post,{body:input.value.trim()}); if(available())dismiss(); }
      catch (error) { if(available())status.textContent = uiText('تعذر الحفظ. بقي النص هنا؛ حاول مجددًا.','Could not save. Your text is kept here; try again.'); }
      finally {saving=false;if(current()){input.disabled=false;valid();}}
    });
    modal.appendChild(el('section',null,[el('header',null,[el('strong',{text:uiText('تعديل المنشور','Edit post')}),close]),input,status,save]));
    communityOverlayHost().appendChild(modal);
    releaseIsolation=isolateCommunityOverlay(modal);
    var sessionBackend=global.LorefyBackend;
    if(sessionBackend&&sessionBackend.onAuth)stopAuth=sessionBackend.onAuth(function(){if(!ownsSession())dismiss();});
    valid(); hydrateIcons(modal); input.focus();
  }
  async function removePost(post, button) {
    button.disabled = true;
    try {
      await mutatePost(post,{is_deleted:true});
      var undo = el('div', {class:'lf-community-undo',role:'status'}, [el('span',{text:uiText('حُذف المنشور','Post deleted')})]);
      var restore = el('button', {type:'button',text:uiText('تراجع','Undo')});
      var close = el('button',{type:'button','aria-label':uiText('إغلاق','Close')},icon('x',18));
      restore.addEventListener('click',async function () {
        restore.disabled = true;
        try { await mutatePost(post,{is_deleted:false}); undo.remove(); }
        catch (_) { restore.disabled = false; toast(uiText('تعذر التراجع. حاول مجددًا.','Could not undo. Try again.')); }
      });
      close.addEventListener('click',function () { undo.remove(); });
      undo.appendChild(restore); undo.appendChild(close);
      communityOverlayHost().appendChild(undo); hydrateIcons(undo);
    } catch (_) { button.disabled = false; toast(uiText('تعذر حذف المنشور','Could not delete post')); }
  }
  function replyActivity() {
    var me = identity().id;
    var rows = isDemo() ? demoPosts() : replyActivityAccount === me ? replyActivityRows : [];
    var roots = new Map((isDemo() ? rows : state.posts.concat(replyActivityRoots)).map(function (row) { return [row.id,row]; }));
    return rows.filter(function (row) {
      var parent = roots.get(String(row.parent_id));
      return row.parent_id && !row.is_deleted && (!parent || !parent.is_deleted) && (row.user_id === me || parent && parent.user_id === me);
    }).map(function (row) {
      var parent = roots.get(String(row.parent_id));
      return {id:row.id,kind:row.user_id === me ? 'outgoing' : 'incoming',body:hideInlineSpoilers(row.body),
        postId:row.parent_id,author:((row.user_id === me ? parent && parent.profile : row.profile) || {}).name || uiText('قارئ','Reader'),
        work:uiText('محادثة مجتمع','Community conversation'),createdAt:row.created_at};
    });
  }
  async function refreshReplyActivity() {
    if (isDemo()) return replyActivity();
    var me = identity().id, backend = global.LorefyBackend;
    if (!backend || backend.mode !== 'live') return [];
    if (replyActivityAccount === me && Date.now()-replyActivityAt < 30000) return replyActivity();
    var ownPosts = await backend.listCommunityPosts({userId:me,limit:60});
    if (identity().id !== me) return [];
    replyActivityRoots = ownPosts.map(normalizePost);
    var roots = replyActivityRoots.map(function (row) { return row.id; });
    var rows = await backend.listCommunityPosts({replyActivity:true,userId:me,parentIds:roots,limit:100});
    if (identity().id !== me) return [];
    replyActivityRows = rows.map(normalizePost); replyActivityAccount = me; replyActivityAt = Date.now();
    return replyActivity();
  }
  async function openThreadById(id, replyId) {
    var ownsSession=communitySession();
    var post = (isDemo() ? demoPosts() : state.posts).find(function (row) { return row.id === String(id); });
    if (!post && !isDemo() && global.LorefyBackend) {
      var rows = await global.LorefyBackend.listCommunityPosts({postId:id,limit:1});
      post = rows[0] && normalizePost(rows[0]);
    }
    if(!ownsSession())return;
    if (post && !post.is_deleted) return openThread(post,replyId);
    toast(uiText('المنشور غير متوفر','Post unavailable'));
  }

  function attachmentItems(kind, source) {
    if (kind === "list") {
      return (source.works || []).slice(0, 10).map(function (id) {
        var work = workById(id);
        var customCovers = read("lorefy.user.customCovers.v2", {}) || {};
        return { id:String(id), name:workTitle(work), image:customCovers[id] || workCover(work) };
      });
    }
    var customImages = read("lorefy.characterCustomImages.v1", {}) || {};
    var cachedImages = read("lorefy.characterBoardImages.v1", {}) || {};
    return (source.chars || []).slice(0, 10).map(function (character) {
      var id = String(character.id || character.key || character.name || "");
      return { id:id, name:String(character.name || "شخصية"), image:String(customImages[id] || cachedImages[id] || character.img || character.image || character.cover || "") };
    });
  }

  function savedAttachments() {
    var lists = (read(LISTS_KEY, []) || []).map(function (list) {
      return { kind: "list", id:list.id, title:list.name || "قائمة أعمال", items:attachmentItems("list", list), accent:list.accent || "#007aff" };
    });
    var tops = (read(TOPS_KEY, []) || []).map(function (top) {
      var work = workById(top.mid);
      return { kind: "top", id:top.id, title:top.title ? "أفضل شخصيات " + top.title : "أفضل شخصيات " + workTitle(work), items:attachmentItems("top", top), accent:top.accent || "#7b2fd6" };
    });
    var quoteCore = global.LorefyReadingDiaryCore;
    var diary = read(DIARY_KEY, []);
    var quotes = (Array.isArray(diary) ? diary : []).filter(function (event) { return event && event.type === "quote" && !event.spoiler; }).map(function (event) {
      var work = workById(event.id);
      return quoteCore && quoteCore.communityQuote(event, { title:workTitle(work), cover:workCover(work) });
    }).filter(Boolean);
    return lists.concat(tops).filter(function (item) { return item.items.length; }).concat(quotes);
  }

  function quoteAttachment(source) {
    var core = global.LorefyReadingDiaryCore;
    if (!core || !source || source.kind !== "quote") return null;
    return core.communityQuote({ id:source.workId, type:"quote", quote:source.quote, anchorType:source.anchorType, anchorValue:source.anchorValue, spoiler:source.spoiler }, { title:source.title, cover:source.image });
  }

  function workTagAttachment(source) {
    if (!source || source.kind !== "work" || !(source.workId || source.title)) return null;
    var chapter = Number(source.chapter);
    var qr = Number(source.quickRating), image = String(source.image || "");
    var out = {
      kind:"work",
      workId:String(source.workId || "").slice(0, 120),
      title:String(source.title || "عمل على Lorefy").slice(0, 140),
      // An embedded custom cover can pass the server's 32 KB attachment limit and fail the whole post.
      image:image.length <= 2048 ? image : "",
      type:String(source.type || "").slice(0, 40),
      chapter:Number.isFinite(chapter) && chapter > 0 ? Math.floor(chapter) : null
    };
    if (Number.isFinite(qr) && qr >= 1 && qr <= 5) out.quickRating = Math.round(qr);
    return out;
  }

  function pollAttachment(source) {
    if (!source || source.kind !== "poll" || !Array.isArray(source.options)) return null;
    var clean = source.options.map(function (opt, idx) {
      var text = String(opt && opt.text || "").trim().slice(0, 90);
      if (!text) return null;
      return { id:String(opt.id || ("opt-" + (idx + 1))), text:text, votes:Math.max(0, Number(opt.votes || 0) || 0) };
    }).filter(Boolean).slice(0, 4);
    return clean.length >= 2 ? { kind:"poll", options:clean } : null;
  }

  function postFlairs() {
    return [
      { id:"theory", icon:"sparkles", label:uiText("نظرية", "Theory") },
      { id:"impression", icon:"flame", label:uiText("انطباع", "Impression") },
      { id:"question", icon:"help-circle", label:uiText("سؤال", "Question") },
      { id:"recommend", icon:"bookmark-check", label:uiText("توصية", "Recommendation") },
      { id:"compare", icon:"scale", label:uiText("مقارنة", "Comparison") }
    ];
  }
  // Only the id is trusted: the label follows the reader's language, not the author's.
  function postFlairOf(source) {
    return source && postFlairs().find(function (flair) { return flair.id === source.id; }) || null;
  }

  function readerProgressChapter(workId) {
    if (!workId) return null;
    var progress = read(PROGRESS_KEY, {}) || {};
    var entry = progress[String(workId)];
    if (!entry) return null;
    var ch = Number(typeof entry === "object" ? (entry.chapter || entry.ch || 0) : entry);
    return Number.isFinite(ch) && ch > 0 ? ch : null;
  }

  function libraryStatus(workId) {
    var entry = (read(LIBRARY_KEY, {}) || {})[String(workId)];
    return String(entry && typeof entry === "object" ? entry.st || entry.status || "" : entry || "");
  }

  function readerWorkProgress(workId) {
    if (!workId) return null;
    var ch = readerProgressChapter(workId);
    var isDone = /^تم|مكتمل|أنهيت|انتهيت|done|completed|finished/i.test(libraryStatus(workId));
    if (!isDone && !ch) return null;
    return { status:isDone ? "done" : "reading", chapter:ch || null };
  }

  function formatReadingBadge(progress) {
    if (!progress || typeof progress !== "object") return null;
    if (progress.status === "done") return { kind:"done", text:uiText("أنهى العمل", "Finished") };
    var ch = Number(progress.chapter);
    if (Number.isFinite(ch) && ch > 0) return { kind:"reading", text:uiText("عند الفصل " + Math.floor(ch), "At Ch. " + Math.floor(ch)) };
    return null;
  }

  function repostAttachment(source) {
    if (!source || source.kind !== "repost" || !(source.body || source.postId)) return null;
    var spoiler = source.spoiler === true;
    return {
      kind:"repost",
      postId:String(source.postId || ""),
      authorName:String(source.authorName || uiText("قارئ Lorefy", "Lorefy reader")).slice(0, 80),
      authorUsername:String(source.authorUsername || "lorefy_reader").replace(/^@/, "").slice(0, 60),
      body:spoiler ? "" : hideInlineSpoilers(source.body).slice(0, 260),
      spoiler:spoiler,
      createdAt:String(source.createdAt || "")
    };
  }

  // The copy to quote: a hidden or chapter-shielded post never carries its text out of its own spoiler gate.
  function repostOf(post, hidden) {
    var profile = post.profile || {};
    return repostAttachment({ kind:"repost", postId:String(post.id), authorName:profile.name || profile.username, authorUsername:profile.username, body:post.body,
      spoiler:!!hidden || !!(post.attachment && post.attachment.spoilerBody === true), createdAt:post.created_at || "" });
  }

  function renderRepostPreview(attachment, removable) {
    var repost = repostAttachment(attachment);
    if (!repost) return null;
    // The loaded original wins over the copy stored in the quoting post.
    var original = state.posts.find(function (p) { return String(p.id) === repost.postId; });
    if (original) repost = repostOf(original, repost.spoiler);
    var initial = Array.from(repost.authorName || "L")[0] || "L";
    var card = el("div", { class:"lf-community-repost-card" + (removable ? " is-removable" : "") }, [
      el("div", { class:"lf-community-repost-head" }, [
        el("span", { class:"lf-community-repost-avatar", "aria-hidden":"true", text:initial }),
        el("strong", { dir:"auto", text:repost.authorName }),
        el("small", { dir:"ltr", "data-no-translate":"1", text:"@" + repost.authorUsername }),
        repost.createdAt && Number.isFinite(Date.parse(repost.createdAt)) ? el("time", { text:timeLabel(repost.createdAt) }) : null
      ]),
      el("p", { class:"lf-community-repost-body", dir:"auto", text:repost.spoiler ? uiText("يحتوي على حرق · افتح المنشور لعرضه", "Contains spoilers · Open the post to see it") : repost.body })
    ]);
    if (!removable && repost.postId) {
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", uiText("فتح المنشور المقتبس", "Open quoted post"));
      function openOrigin(event) {
        event.stopPropagation();
        openThreadById(repost.postId).catch(function () { toast(uiText("تعذر فتح المنشور", "Could not open the post")); });
      }
      card.addEventListener("click", openOrigin);
      card.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openOrigin(e); } });
    }
    if (removable) {
      var remove = el("button", { type:"button", class:"lf-community-attachment-remove", "aria-label":uiText("إزالة الاقتباس", "Remove quoted post") }, icon("x", 15));
      remove.addEventListener("click", function () { state.attachment = null; syncComposerAttachment(); });
      card.appendChild(remove);
    }
    hydrateIcons(card);
    return card;
  }

  function threadPartsOf(attachment) {
    if (!attachment || !Array.isArray(attachment.threadParts)) return [];
    return attachment.threadParts.map(function (p) { return String(p || "").trim().slice(0, 500); }).filter(Boolean).slice(0, 4);
  }

  function skeletonFeedCards() {
    var list = el("div", { class:"lf-community-skeleton-list", role:"status", "aria-label":uiText("جارٍ تحميل المنشورات…", "Loading posts…") });
    for (var i = 0; i < 3; i++) {
      list.appendChild(el("div", { class:"lf-community-skeleton-card", "aria-hidden":"true" }, [
        el("div", { class:"lf-skel-head" }, [
          el("span", { class:"lf-skel-avatar" }),
          el("div", { class:"lf-skel-meta" }, [el("span", { class:"lf-skel-line is-name" }), el("span", { class:"lf-skel-line is-handle" })])
        ]),
        el("span", { class:"lf-skel-line is-body" }),
        el("span", { class:"lf-skel-line is-body is-mid" }),
        el("span", { class:"lf-skel-line is-body is-short" }),
        el("div", { class:"lf-skel-actions" }, [el("span"), el("span"), el("span"), el("span"), el("span")])
      ]));
    }
    return list;
  }

  // shortcut: votes stay on this device and readers do not see each other's; live polls need a server vote table first.
  function pollVotes() {
    var map = read(POLL_VOTES_KEY, {}) || {};
    return map && typeof map === "object" && !Array.isArray(map) ? map : {};
  }

  function renderWorkTagPreview(attachment, removable) {
    var art = el("span", { class:"lf-community-work-tag-cover" });
    var imageUrl = attachment.image && (global.LorefyArtwork ? global.LorefyArtwork.display(attachment.image) : attachment.image);
    if (imageUrl && /^(https?:|data:image\/|\/)/.test(imageUrl)) {
      var img = el("img", { src:imageUrl, alt:"", loading:"lazy", decoding:"async", referrerpolicy:"no-referrer" });
      img.addEventListener("error", function () { img.remove(); art.appendChild(icon("book-open", 18)); hydrateIcons(art); });
      art.appendChild(img);
    } else {
      art.appendChild(icon("book-open", 18));
    }
    var metaParts = [attachment.type, attachment.chapter ? uiText("الفصل ", "Ch. ") + attachment.chapter : ""].filter(Boolean);
    var qrVal = Number(attachment.quickRating);
    var hasRating = Number.isFinite(qrVal) && qrVal >= 1 && qrVal <= 5;
    var ratingPill = hasRating ? el("span", { class:"lf-work-tag-rating", "data-no-translate":"1" }, [icon("feather", 12), el("span", { text:Math.round(qrVal) + "/5" })]) : null;
    var copy = el("span", { class:"lf-community-work-tag-copy" }, [
      el("strong", { dir:"auto", "data-no-translate":"1", text:attachment.title }),
      metaParts.length ? el("small", { text:metaParts.join(" · ") }) : null
    ]);
    var tagName = removable ? "div" : "button";
    var attrs = removable ? { class:"lf-community-work-tag is-removable" } : { type:"button", class:"lf-community-work-tag", "aria-label":uiText("فتح ", "Open ") + attachment.title };
    var card = el(tagName, attrs, [art, copy, ratingPill, removable ? null : icon(uiText("chevron-left", "chevron-right"), 16)]);
    if (!removable && attachment.workId) {
      card.addEventListener("click", function (event) { event.stopPropagation(); openWork(attachment.workId); });
    }
    if (removable) {
      var remove = el("button", { type:"button", class:"lf-community-attachment-remove", "aria-label":uiText("إزالة العمل", "Remove work") }, icon("x", 15));
      remove.addEventListener("click", function () { state.attachment = null; syncComposerAttachment(); });
      card.appendChild(remove);
      var rateWrap = el("div", { class:"lf-composer-quick-rating", role:"group", "aria-label":uiText("تقييم سريع اختياري", "Optional quick rating") });
      var rateLabel = el("span", { class:"lf-composer-quick-rating-label", text:uiText("تقييم سريع:", "Quick rating:") });
      var starsRow = el("div", { class:"lf-composer-quick-rating-stars" });
      [1, 2, 3, 4, 5].forEach(function (score) {
        var active = hasRating && Math.round(qrVal) >= score;
        var starBtn = el("button", { type:"button", class:"lf-composer-rate-star" + (active ? " is-filled" : ""), "aria-pressed":String(active), "aria-label":uiText(score + " من 5", score + " of 5") }, icon("feather", 14));
        starBtn.addEventListener("click", function () {
          if (!state.attachment || state.attachment.kind !== "work") return;
          state.attachment.quickRating = state.attachment.quickRating === score ? null : score;
          syncComposerAttachment();
        });
        starsRow.appendChild(starBtn);
      });
      rateWrap.appendChild(rateLabel);
      rateWrap.appendChild(starsRow);
      var outer = el("div", { class:"lf-composer-work-bundle" }, [card, rateWrap]);
      hydrateIcons(outer);
      return outer;
    }
    hydrateIcons(card);
    return card;
  }

  function renderPollPreview(attachment, removable, postId) {
    var poll = pollAttachment(attachment);
    if (!poll) return null;
    var wrap = el("div", { class:"lf-community-poll" + (removable ? " is-preview" : "") });
    function paint() {
      wrap.textContent = "";
      var savedVotes = pollVotes();
      var chosen = !removable && postId ? String(savedVotes[String(postId)] || "") : "";
      var total = poll.options.reduce(function (sum, opt) { return sum + opt.votes + (chosen === opt.id ? 1 : 0); }, 0);
      var list = el("div", { class:"lf-community-poll-options", role:"group", "aria-label":uiText("خيارات التصويت", "Poll options") });
      poll.options.forEach(function (opt) {
        var count = opt.votes + (chosen === opt.id ? 1 : 0);
        var pct = chosen && total > 0 ? Math.round((count / total) * 100) : 0;
        var isPicked = chosen === opt.id;
        var btn = el("button", { type:"button", class:"lf-community-poll-option" + (chosen ? " is-voted" : "") + (isPicked ? " is-selected" : ""), "aria-pressed":String(isPicked) }, [
          el("span", { class:"lf-community-poll-fill", "aria-hidden":"true" }),
          el("span", { class:"lf-community-poll-label" }, [
            isPicked ? el("span", { class:"lf-community-poll-check", "aria-hidden":"true" }, icon("check", 14)) : null,
            el("span", { dir:"auto", text:opt.text })
          ]),
          chosen ? el("strong", { class:"lf-community-poll-pct", dir:"ltr", "data-no-translate":"1", text:pct + "%" }) : null
        ]);
        btn.style.setProperty("--poll-pct", pct + "%");
        if (!removable && postId) {
          btn.addEventListener("click", function (event) {
            event.stopPropagation();
            var next = pollVotes();
            next[String(postId)] = opt.id;
            write(POLL_VOTES_KEY, next);
            paint();
          });
        }
        list.appendChild(btn);
      });
      wrap.appendChild(list);
      var footText = removable
        ? uiText("تصويت · " + poll.options.length + " خيارات", "Poll · " + poll.options.length + " options")
        : chosen
          ? countWord(total, "صوت واحد", "صوتان", "أصوات", "صوتًا", "vote") + " · " + uiText("محفوظ على جهازك", "Saved on this device")
          : (total > 0 ? countWord(total, "صوت واحد", "صوتان", "أصوات", "صوتًا", "vote") + " · " : "") + uiText("اضغط للتصويت", "Tap an option to vote");
      wrap.appendChild(el("div", { class:"lf-community-poll-foot" }, [
        icon("bar-chart-2", 13),
        el("span", { text:footText })
      ]));
      if (removable) {
        var remove = el("button", { type:"button", class:"lf-community-attachment-remove", "aria-label":uiText("إزالة التصويت", "Remove poll") }, icon("x", 15));
        remove.addEventListener("click", function () { state.attachment = null; syncComposerAttachment(); });
        wrap.appendChild(remove);
      }
      hydrateIcons(wrap);
    }
    paint();
    return wrap;
  }

  function renderQuotePreview(attachment, removable) {
    var position = { chapter:"الفصل", page:"الصفحة", volume:"المجلد" }[attachment.anchorType] + " " + attachment.anchorValue;
    var art = el("span", { class:"lf-community-quote-cover" });
    if (attachment.image && /^(https?:|data:image\/|\/)/.test(attachment.image)) art.appendChild(el("img", { src:attachment.image, alt:"", loading:"lazy", decoding:"async", referrerpolicy:"no-referrer" }));
    else art.appendChild(icon("book-open", 20));
    var source = el("div", { class:"lf-community-quote-source" }, [art, el("span", null, [el("strong", { text:attachment.title, dir:"auto" }), el("small", { text:position })])]);
    var passage = el("blockquote", { text:attachment.quote, dir:"auto" });
    var preview = el("div", { class:"lf-community-quote-attachment" }, [passage, source]);
    if (removable) {
      var remove = el("button", { type:"button", class:"lf-community-attachment-remove", "aria-label":"إزالة الاقتباس" }, icon("x", 16));
      remove.addEventListener("click", function () { state.attachment = null; syncComposerAttachment(); });
      preview.appendChild(remove);
    }
    hydrateIcons(preview);
    return preview;
  }

  // Community attachments are JSON with a 32 KiB limit. Keep headroom for thread fields.
  var POSTER_LIMIT = 24576;
  function posterAttachment(value) {
    if (!value || value.kind !== 'poster' || typeof value.image !== 'string' || value.image.length > POSTER_LIMIT) return null;
    if (!/^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(value.image)) return null;
    return {kind:'poster', image:value.image, title:String(value.title || 'Lorefy').slice(0, 100)};
  }
  async function composeImage(file, title, stillCurrent, spoiler, origin) {
    if (state.composeSheet?.isConnected) throw Error('Composer already open');
    var owner = communitySession(), source = global.URL.createObjectURL(file);
    try {
      var image = new global.Image();
      image.src = source;
      await image.decode();
      var canvas = doc.createElement('canvas'), context = canvas.getContext('2d'), encoded;
      var scale = Math.min(1, 900/image.naturalWidth, 1700/image.naturalHeight);
      for (var step=0; step<9; step++,scale*=.82) {
        if (!owner() || !stillCurrent()) return;
        canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
        canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
        context.imageSmoothingQuality='high';
        context.drawImage(image,0,0,canvas.width,canvas.height);
        for (var quality of [.88,.72,.57]) {
          encoded=canvas.toDataURL('image/webp',quality);
          if (!encoded.startsWith('data:image/webp;')) encoded=canvas.toDataURL('image/jpeg',quality);
          if (encoded.length<=POSTER_LIMIT) break;
        }
        if (encoded.length<=POSTER_LIMIT) break;
        await new Promise(function(resolve){global.setTimeout(resolve,0);});
      }
      var attachment=posterAttachment({kind:'poster',image:encoded,title:title});
      if (!attachment || state.composeSheet?.isConnected) throw Error('Image unavailable');
      if(owner() && stillCurrent()) openComposerSheet({attachment:attachment,spoiler:!!spoiler,origin:origin});
    } finally {global.URL.revokeObjectURL(source);}
  }
  function posterPreview(value, removable) {
    var poster=posterAttachment(value);
    if(!poster)return null;
    var image=el('img',{src:poster.image,alt:poster.title,loading:'lazy',decoding:'async'});
    var zoom=el('button',{type:'button',class:'lf-post-zoom','aria-label':uiText('تكبير الصورة','Enlarge image')},[image]);
    zoom.addEventListener('click',function(event){
      event.stopPropagation();
      var close=el('button',{type:'button','aria-label':uiText('إغلاق','Close')},[icon('x',22)]);
      var viewer=el('dialog',{class:'lf-post-picture','aria-label':poster.title},[close,el('img',{src:poster.image,alt:poster.title})]);
      doc.body.appendChild(viewer);
      viewer.addEventListener('close',function(){viewer.remove();zoom.focus({preventScroll:true});});
      viewer.addEventListener('click',function(e){e.stopPropagation();viewer.close();});
      hydrateIcons(viewer);viewer.showModal();
    });
    var box=el('div',{class:'lf-post-poster'},[zoom]);
    if(removable){
      var remove=el('button',{type:'button',class:'lf-post-remove','aria-label':uiText('إزالة الصورة','Remove image')},[icon('x',18)]);
      remove.addEventListener('click',function(){state.attachment=null;syncComposerAttachment();});
      box.appendChild(remove);
    }
    return box;
  }

  function renderAttachmentPreview(attachment, removable, postId) {
    if (attachment && attachment.kind==='poster') return posterPreview(attachment,removable);
    if (attachment && attachment.kind === "quote") {
      var validQuote = quoteAttachment(attachment);
      return validQuote ? renderQuotePreview(validQuote, removable) : null;
    }
    if (attachment && attachment.kind === "work") {
      var validWork = workTagAttachment(attachment);
      return validWork ? renderWorkTagPreview(validWork, removable) : null;
    }
    if (attachment && attachment.kind === "poll") {
      return renderPollPreview(attachment, removable, postId);
    }
    if (attachment && attachment.kind === "repost") {
      return renderRepostPreview(attachment, removable);
    }
    if (!attachment || !Array.isArray(attachment.items)) return null;
    var grid = el("div", { class:"lf-community-attachment-grid" });
    attachment.items.slice(0, 4).forEach(function (item, index) {
      var cell = el("span", { class:"lf-community-attachment-item" });
      var image = global.LorefyArtwork ? global.LorefyArtwork.display(item.image) : item.image;
      if (image) cell.appendChild(el("img", { src:image, alt:item.name || "", loading:"lazy", decoding:"async", referrerpolicy:"no-referrer" }));
      else cell.appendChild(el("b", { class:"lf-community-attachment-fallback", text:String(item.name || "عمل بلا غلاف") }));
      cell.appendChild(el("small", { text:(index + 1) + "" }));
      grid.appendChild(cell);
    });
    var card = el("div", { class:"lf-community-attachment lf-community-attachment-" + attachment.kind }, [
      el("header", null, [
        el("span", { class:"lf-community-attachment-type", text:attachment.kind === "top" ? "ترتيب الشخصيات" : "قائمة" }),
        el("strong", { text:attachment.title || "مشاركة من Lorefy" })
      ]),
      grid
    ]);
    card.style.setProperty("--attachment-accent", attachment.accent || "#007aff");
    if (removable) {
      var remove = el("button", { type:"button", class:"lf-community-attachment-remove", "aria-label":"إزالة المرفق" }, icon("x", 15));
      remove.addEventListener("click", function () { state.attachment = null; syncComposerAttachment(); });
      card.appendChild(remove);
    }
    hydrateIcons(card);
    return card;
  }

  function openAttachmentPicker(preferredKind) {
    var composer=state.composeSheet;
    if(!composer||!composer.__current||!composer.__current())return;
    var options = savedAttachments().filter(function (item) { return !preferredKind || item.kind === preferredKind; });
    var previous=doc.activeElement;
    var overlay = el("div", { class:"lf-community-picker", role:"dialog", "aria-modal":"true", "aria-label":"اختر ما تريد مشاركته" });
    var sheet = el("section", null, [
      el("header", null, [
        el("div", null, [el("strong", { text:"إرفاق بالمشاركة" }), el("p", { text:preferredKind === "quote" ? "اختر اقتباسًا من سجل القراءة" : "اختر عنصرًا محفوظًا" })]),
        el("button", { type:"button", "aria-label":"إغلاق" }, icon("x", 19))
      ])
    ]);
    var close=sheet.querySelector("button");
    var releaseIsolation;
    function dismissPicker(){overlay.remove();if(composer.__dismissPicker===dismissPicker)composer.__dismissPicker=null;if(releaseIsolation)releaseIsolation();if(previous&&previous.isConnected)previous.focus({preventScroll:true});}
    composer.__dismissPicker=dismissPicker;
    close.addEventListener("click", dismissPicker);
    var body = el("div", { class:"lf-community-picker-list" });
    if (!options.length) body.appendChild(el("div", { class:"lf-community-picker-empty" }, [
      icon("list-plus", 26), el("strong", { text:"لا توجد عناصر جاهزة" }),
      el("p", { text:preferredKind === "quote" ? "احفظ اقتباسًا غير معلّم بالحرق في سجل القراءة أولًا." : "أضف عنصرًا إلى سجلك أو قوائمك أولًا." })
    ]));
    options.forEach(function (item) {
      var button = el("button", { type:"button", class:"lf-community-picker-option" }, [renderAttachmentPreview(item, false)]);
      button.addEventListener("click", function () { if(!composer.__current()){dismissPicker();return;}state.attachment = item; dismissPicker(); syncComposerAttachment(); });
      body.appendChild(button);
    });
    sheet.appendChild(body);
    overlay.appendChild(sheet);
    overlay.addEventListener("click", function (event) { if (event.target === overlay) dismissPicker(); });
    overlay.addEventListener('keydown',function(event){
      if(event.key === 'Escape'){event.preventDefault();event.stopPropagation();dismissPicker();return;}
      if(event.key !== 'Tab')return;
      var controls=Array.from(overlay.querySelectorAll('button:not(:disabled)')),first=controls[0],last=controls[controls.length-1];
      if(event.shiftKey&&doc.activeElement===first){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&doc.activeElement===last){event.preventDefault();first.focus();}
    });
    communityOverlayHost().appendChild(overlay);
    releaseIsolation=isolateCommunityOverlay(overlay);
    hydrateIcons(overlay);
    close.focus({preventScroll:true});
  }

  function syncComposerAttachment() {
    var scope = state.composeSheet || doc;
    var host = scope.querySelector(".lf-community-composer-attachment");
    if (!host) return;
    host.textContent = "";
    // A poll is edited inline. Its voting controls belong only on a published post.
    host.hidden = !state.attachment || state.attachment.kind === "poll";
    if (!host.hidden) host.appendChild(renderAttachmentPreview(state.attachment, true));
    try { if (global.lucide && global.lucide.createIcons) global.lucide.createIcons({ nodes:[host] }); } catch (error) {}
    var quoteMode = !!(state.attachment && (state.attachment.kind === "quote" || state.attachment.kind === "repost"));
    scope.classList.toggle("is-quote-composer", quoteMode);
    var heading = scope.querySelector(".lf-community-compose-head strong");
    if (heading) heading.textContent = state.attachment && state.attachment.kind === "repost" ? uiText("اقتباس منشور", "Quote post") : quoteMode ? uiText("مشاركة اقتباس", "Share a quote") : uiText("منشور جديد", "New post");
    var submit = scope.querySelector(".lf-community-compose-submit");
    var textarea = scope.querySelector(".lf-community-compose-text");
    if (textarea) {
      textarea.placeholder = state.attachment && state.attachment.kind === "repost" ? uiText("أضف رأيك على هذا المنشور…", "Add your thoughts on this post…") : quoteMode ? uiText("ما الذي لفتك في هذا المقطع؟", "What stood out in this passage?") : uiText("اكتب منشورك", "Write your post");
      textarea.rows = quoteMode ? 3 : 8;
    }
    if (submit) submit.disabled = !(String(textarea && textarea.value || "").trim() || state.attachment);
    if (scope && typeof scope.__onAttachmentSync === "function") scope.__onAttachmentSync();
  }

  function closeComposerSheet(clearDraft) {
    var sheet = state.composeSheet;
    if (sheet) {
      if(sheet.__dismissPicker)sheet.__dismissPicker();
      if(sheet.__stopAuth){sheet.__stopAuth();sheet.__stopAuth=null;}
      var key = sheet.dataset.draftOwner, draft = clearDraft !== true && sheet.__draft && sheet.__draft();
      if (!sheet.__keepDraft && draft && (draft.body.trim() || draft.attachment || draft.threadParts.length || draft.pollOptions && draft.pollOptions.some(function (v) { return v.trim(); }))) composerDrafts.set(key, draft);
      else if(!sheet.__keepDraft)composerDrafts.delete(key);
      if (composerDrafts.size > 20) composerDrafts.delete(composerDrafts.keys().next().value);
    }
    if (composerViewportCleanup) composerViewportCleanup();
    composerViewportCleanup = null;
    if (state.composeSheet) {state.composeSheet.remove();if(state.composeSheet.__releaseIsolation)state.composeSheet.__releaseIsolation();}
    state.composeSheet = null;
    state.attachment = null;
    if (composerReturnFocus && composerReturnFocus.isConnected) composerReturnFocus.focus({preventScroll:true});
  }

  function openWorkTagPicker() {
    var composer = state.composeSheet;
    if (!composer || !composer.__current || !composer.__current()) return;
    var previous = doc.activeElement;
    var overlay = el("div", { class:"lf-community-picker lf-community-work-picker", role:"dialog", "aria-modal":"true", "aria-label":uiText("ربط المنشور بعمل", "Tag a work") });
    var search = el("input", { type:"search", class:"lf-work-picker-search", dir:"auto", placeholder:uiText("ابحث باسم المانجا أو الرواية…", "Search manga or novel…"), "aria-label":uiText("بحث عن عمل", "Search works") });
    var chapterInput = el("input", { type:"number", min:"1", max:"9999", inputmode:"numeric", class:"lf-work-picker-chapter", placeholder:uiText("رقم الفصل (اختياري)", "Chapter # (optional)"), "aria-label":uiText("رقم الفصل", "Chapter number") });
    var listHost = el("div", { class:"lf-community-picker-list" });
    var close = el("button", { type:"button", "aria-label":uiText("إغلاق", "Close") }, icon("x", 19));
    var sheet = el("section", null, [
      el("header", null, [
        el("div", null, [el("strong", { text:uiText("ربط المنشور بعمل", "Tag a work") }), el("p", { text:uiText("اختر عملاً وأضف رقم الفصل إن وُجد لحماية القرّاء من الحرق", "Pick a work and optional chapter to protect readers") })]),
        close
      ]),
      el("div", { class:"lf-work-picker-controls" }, [search, chapterInput]),
      listHost
    ]);
    var releaseIsolation;
    function dismissPicker() {
      overlay.remove();
      if (composer.__dismissPicker === dismissPicker) composer.__dismissPicker = null;
      if (releaseIsolation) releaseIsolation();
      if (previous && previous.isConnected) previous.focus({ preventScroll:true });
    }
    composer.__dismissPicker = dismissPicker;
    close.addEventListener("click", dismissPicker);
    function paintWorks() {
      var q = String(search.value || "").trim().toLowerCase();
      var rows = works().filter(function (w) {
        if (!q) return true;
        return [w.title, w.ar, w.titleEnglish, w.english].some(function (f) { return String(f || "").toLowerCase().indexOf(q) >= 0; });
      }).slice(0, 24);
      listHost.textContent = "";
      if (!rows.length) {
        listHost.appendChild(el("div", { class:"lf-community-picker-empty" }, [icon("book-open", 24), el("strong", { text:uiText("لا توجد نتائج مطابقة", "No matching works") })]));
      }
      rows.forEach(function (w) {
        var cover = workCover(w), title = workTitle(w);
        var btn = el("button", { type:"button", class:"lf-community-picker-option lf-work-picker-row" }, [
          el("span", { class:"lf-community-work-tag-cover" }, cover ? el("img", { src:cover, alt:"", loading:"lazy", decoding:"async", referrerpolicy:"no-referrer" }) : icon("book-open", 18)),
          el("span", { class:"lf-community-work-tag-copy" }, [el("strong", { dir:"auto", "data-no-translate":"1", text:title }), w.type ? el("small", { text:w.type }) : null])
        ]);
        btn.addEventListener("click", function () {
          if (!composer.__current()) { dismissPicker(); return; }
          var ch = Number(chapterInput.value);
          var baseWork = workTagAttachment({ kind:"work", workId:String(w.id), title:title, image:cover, type:w.type || "", chapter:Number.isFinite(ch) && ch > 0 ? Math.floor(ch) : null });
          var myProg = readerWorkProgress(w.id);
          if (baseWork && myProg) baseWork.authorProgress = myProg;
          state.attachment = baseWork;
          dismissPicker();
          syncComposerAttachment();
          if (composer.__syncSpoilerHint) composer.__syncSpoilerHint();
        });
        listHost.appendChild(btn);
      });
      hydrateIcons(listHost);
    }
    search.addEventListener("input", paintWorks);
    overlay.appendChild(sheet);
    overlay.addEventListener("click", function (event) { if (event.target === overlay) dismissPicker(); });
    overlay.addEventListener("keydown", function (event) { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); dismissPicker(); } });
    communityOverlayHost().appendChild(overlay);
    releaseIsolation = isolateCommunityOverlay(overlay);
    paintWorks();
    hydrateIcons(overlay);
    search.focus({ preventScroll:true });
  }

  function openComposerSheet(initialText) {
    if (state.composeSheet && state.composeSheet.isConnected) return;
    if(state.composeSheet)closeComposerSheet();
    var options = initialText && typeof initialText === "object" && !Array.isArray(initialText) ? initialText : {};
    state.attachment = (options.attachment?.kind==='poster' && posterAttachment(options.attachment)) || quoteAttachment(options.attachment) || (typeof repostAttachment === "function" ? repostAttachment(options.attachment) : null) || (typeof workTagAttachment === "function" ? workTagAttachment(options.attachment) : null) || null;
    var me = identity();
    var ownsSession=communitySession();
    var draftOwner = String(me.id || me.username || 'guest');
    var draft = !options.attachment && !options.initialText && typeof initialText !== 'string' && composerDrafts.get(draftOwner);
    var demoOnly = isDemo();
    function restoreAttachment(item) {
      var attachment = item && item.attachment;
      state.attachment = attachment && attachment.kind !== "poll" ? attachment : null;
      if (!demoOnly || state.attachment) return null;
      var choices = item && item.pollOptions;
      if (!Array.isArray(choices) && attachment && Array.isArray(attachment.options)) {
        choices = attachment.options.map(function (option) { return option && option.text; });
      }
      return Array.isArray(choices) && choices.length >= 2
        ? choices.slice(0, 4).map(function (value) { return String(value || "").slice(0, 90); }) : null;
    }
    var draftPoll = draft && restoreAttachment(draft);
    composerReturnFocus = options.origin?.isConnected ? options.origin : doc.activeElement;
    var textarea = el("textarea", { class:"lf-community-compose-text", dir:"auto", maxlength:"500", rows:"8", placeholder:uiText("اكتب منشورك", "Write your post"), "aria-label":uiText("اكتب منشورًا", "Write a post") });
    textarea.value = typeof initialText === "string" ? initialText.slice(0, 500) : String(options.initialText || draft && draft.body || "").slice(0, 500);
    var count = el("span", { class:"lf-community-compose-count", text:textarea.value.length + "/500" });
    var meter = el('progress', {class:'lf-community-compose-meter',max:'500',value:String(textarea.value.length),'aria-label':doc.documentElement.lang === 'en' ? 'Post length' : 'طول المنشور'});
    var progressRing = el("span", { class:"lf-compose-ring", "aria-hidden":"true" });
    function syncLengthRing(len) {
      var clamped = Math.max(0, Math.min(500, Number(len) || 0));
      count.textContent = clamped + "/500";
      meter.value = clamped;
      if (progressRing.style && typeof progressRing.style.setProperty === "function") {
        progressRing.style.setProperty("--lf-char-pct", Math.round((clamped / 500) * 100) + "%");
      }
      if (progressRing.dataset) {
        progressRing.dataset.state = clamped >= 480 ? "limit" : clamped >= 420 ? "warn" : clamped > 0 ? "active" : "idle";
      }
    }
    syncLengthRing(textarea.value.length);
    var submit = el("button", { type:"button", class:"lf-community-compose-submit", text:uiText("نشر", "Publish") });
    submit.disabled = !(textarea.value.trim() || state.attachment);
    var close = el("button", { type:"button", class:"lf-community-compose-close", "aria-label":uiText("إلغاء النشر", "Cancel post"), title:uiText("إلغاء النشر", "Cancel post"), text:uiText("إلغاء", "Cancel") });
    var headTitle = el("strong", { text:uiText("منشور جديد", "New post") });
    var attachmentHost = el("div", { class:"lf-community-composer-attachment", hidden:true });
    var suggestions = el("div", { class:"lf-compose-suggestions", role:"listbox", "aria-label":uiText("اقتراحات", "Suggestions"), hidden:true });
    var spoilerOn = !!(options.spoiler || draft && draft.spoiler);
    var spoilerLabelInput = el("input", { type:"text", class:"lf-community-spoiler-context-input", maxlength:"80", dir:"auto", placeholder:uiText("سياق الحرق (اختياري) — مثلاً: هنتر · الفصل 400", "Spoiler context (optional) — e.g. Hunter x Hunter · Ch. 400"), "aria-label":uiText("سياق الحرق", "Spoiler context") });
    if (draft && draft.spoilerLabel) spoilerLabelInput.value = String(draft.spoilerLabel);
    var spoilerContextWrap = el("div", { class:"lf-community-spoiler-context", hidden:!spoilerOn }, [
      el("span", { class:"lf-community-spoiler-context-badge" }, [icon("alert-triangle", 14), el("span", { text:uiText("سياق الحرق", "Spoiler label") })]),
      spoilerLabelInput
    ]);
    var pollActive = !!draftPoll;
    var pollOptionsState = draftPoll || ["", ""];
    var pollBuilder = el("div", { class:"lf-community-poll-builder", hidden:!pollActive });

    // 1. Post Flair (Optional Quiet Pill beside Audience)
    var selectedFlair = postFlairOf(draft && draft.flair);
    var flairBtn = el("button", { type:"button", class:"lf-composer-flair-btn", "aria-expanded":"false" });
    var flairPopover = el("div", { class:"lf-composer-flair-popover", hidden:true, role:"group", "aria-label":uiText("تصنيف المنشور", "Post flair") });
    function appendIf(parent, child) { if (parent && child) parent.appendChild(child); }
    function syncFlairUi() {
      flairBtn.textContent = "";
      flairBtn.className = "lf-composer-flair-btn" + (selectedFlair ? " is-selected is-" + selectedFlair.id : "");
      appendIf(flairBtn, icon(selectedFlair ? selectedFlair.icon : "tag", 12));
      flairBtn.appendChild(el("span", { text:selectedFlair ? selectedFlair.label : uiText("تصنيف", "Flair") }));
      hydrateIcons(flairBtn);
    }
    postFlairs().forEach(function (opt) {
      var optBtn = el("button", { type:"button", class:"lf-composer-flair-opt is-" + opt.id }, [icon(opt.icon, 13), el("span", { text:opt.label })]);
      optBtn.addEventListener("click", function () {
        selectedFlair = selectedFlair && selectedFlair.id === opt.id ? null : opt;
        flairPopover.hidden = true;
        flairBtn.setAttribute("aria-expanded", "false");
        syncFlairUi();
        if (previewMode) renderLivePreview();
      });
      flairPopover.appendChild(optBtn);
    });
    var clearFlairBtn = el("button", { type:"button", class:"lf-composer-flair-opt is-clear", text:uiText("بدون", "None") });
    clearFlairBtn.addEventListener("click", function () {
      selectedFlair = null;
      flairPopover.hidden = true;
      flairBtn.setAttribute("aria-expanded", "false");
      syncFlairUi();
      if (previewMode) renderLivePreview();
    });
    flairPopover.appendChild(clearFlairBtn);
    flairBtn.addEventListener("click", function () {
      audiencePopover.hidden = true; audienceBtn.setAttribute("aria-expanded", "false");
      draftsTray.hidden = true; draftsBtn.setAttribute("aria-expanded", "false");
      flairPopover.hidden = !flairPopover.hidden;
      flairBtn.setAttribute("aria-expanded", String(!flairPopover.hidden));
    });
    syncFlairUi();

    // 2. Interactive Audience / Reply Policy Pill + Multi-Drafts Tray + Quiet In-Place Morph
    // The server does not enforce a reply limit or count poll votes yet, so a live account is not offered either.
    function replyPolicyOf(source) { return demoOnly && source && source.replyPolicy === "following" ? "following" : "everyone"; }
    var replyPolicy = replyPolicyOf(draft);
    function loadSavedDrafts() {
      try {
        var byOwner = read(DRAFTS_KEY, {}), list = byOwner && byOwner[draftOwner];
        return Array.isArray(list) ? list.slice(0, 8) : [];
      } catch (e) { return []; }
    }
    function persistSavedDrafts(list) {
      try {
        var byOwner = Object.assign({}, read(DRAFTS_KEY, {}));
        byOwner[draftOwner] = list.slice(0, 8);
        global.localStorage.setItem(DRAFTS_KEY, JSON.stringify(byOwner));
        return true;
      } catch (e) { return false; }
    }
    var savedDraftsList = loadSavedDrafts();
    var draftsBtn = el("button", { type:"button", class:"lf-composer-drafts-btn", hidden:!savedDraftsList.length, "aria-expanded":"false", "aria-live":"polite" });
    var draftsTray = el("div", { class:"lf-composer-drafts-tray", hidden:true });
    var draftConfirmTimer;
    function updateDraftCount() {
      draftsBtn.textContent = uiText("المسودات (" + savedDraftsList.length + ")", "Drafts (" + savedDraftsList.length + ")");
    }
    function renderDraftsTray() {
      draftsBtn.hidden = !savedDraftsList.length;
      updateDraftCount();
      draftsTray.textContent = "";
      if (!savedDraftsList.length) { draftsTray.hidden = true; draftsBtn.setAttribute("aria-expanded", "false"); return; }
      draftsTray.appendChild(el("div", { class:"lf-composer-drafts-head" }, [
        el("strong", { text:uiText("المسودات المحفوظة", "Saved drafts") }),
        el("button", { type:"button", class:"lf-composer-drafts-close", "aria-label":uiText("إغلاق المسودات", "Close drafts") }, icon("x", 14))
      ]));
      draftsTray.querySelector(".lf-composer-drafts-close").addEventListener("click", function () {
        draftsTray.hidden = true; draftsBtn.setAttribute("aria-expanded", "false");
      });
      savedDraftsList.forEach(function (item, idx) {
        var snippet = String(item.body || "").trim() || (item.attachment && item.attachment.title) || uiText("مسودة بدون نص", "Untitled draft");
        var meta = (item.threadParts && item.threadParts.length ? uiText("سلسلة · ", "Thread · ") : "") +
          (item.flair && item.flair.label ? item.flair.label : uiText("مسودة", "Draft"));
        var restoreBtn = el("button", { type:"button", class:"lf-composer-draft-item-open" }, [
          el("span", { class:"lf-composer-draft-snippet", dir:"auto", text:snippet.slice(0, 72) }),
          el("small", { text:meta })
        ]);
        restoreBtn.addEventListener("click", function () {
          if (!available()) return;
          textarea.value = String(item.body || "").slice(0, 500);
          syncLengthRing(textarea.value.length);
          var savedPoll = restoreAttachment(item);
          selectedFlair = postFlairOf(item.flair);
          replyPolicy = replyPolicyOf(item);
          pollActive = !!savedPoll;
          pollOptionsState = savedPoll || ["", ""];
          if (pollActive) syncPollAttachment();
          if (toolButtons[5]) toolButtons[5].setAttribute("aria-pressed", String(pollActive));
          renderPollBuilder();
          spoilerOn = !!item.spoiler;
          spoilerLabelInput.value = String(item.spoilerLabel || "");
          spoilerContextWrap.hidden = !spoilerOn;
          if (toolButtons && toolButtons[3]) toolButtons[3].setAttribute("aria-pressed", String(spoilerOn));
          threadPartsState = Array.isArray(item.threadParts) ? item.threadParts.slice(0, 4) : [];
          renderThreadBuilder();
          syncFlairUi();
          syncAudienceUi();
          syncComposerAttachment();
          draftsTray.hidden = true;
          draftsBtn.setAttribute("aria-expanded", "false");
          textarea.focus();
        });
        var delBtn = el("button", { type:"button", class:"lf-composer-draft-item-del", "aria-label":uiText("حذف المسودة", "Delete draft") }, icon("x", 13));
        delBtn.addEventListener("click", function () {
          if (!available()) return;
          var remaining = savedDraftsList.filter(function (_, index) { return index !== idx; });
          if (!persistSavedDrafts(remaining)) {
            toast(uiText("تعذر حذف المسودة من الجهاز", "Could not delete the draft on this device"));
            return;
          }
          savedDraftsList = remaining;
          renderDraftsTray();
          if (!remaining.length) textarea.focus();
          else draftsTray.querySelectorAll(".lf-composer-draft-item-open")[Math.min(idx, remaining.length - 1)].focus();
        });
        draftsTray.appendChild(el("div", { class:"lf-composer-draft-item" }, [restoreBtn, delBtn]));
      });
      hydrateIcons(draftsTray);
    }
    draftsBtn.addEventListener("click", function () {
      audiencePopover.hidden = true; audienceBtn.setAttribute("aria-expanded", "false");
      flairPopover.hidden = true; flairBtn.setAttribute("aria-expanded", "false");
      draftsTray.hidden = !draftsTray.hidden;
      draftsBtn.setAttribute("aria-expanded", String(!draftsTray.hidden));
    });
    function saveCurrentToDraftsTray() {
      if (!available()) return;
      var cleanBody = textarea.value.trim();
      var extra = threadPartsState.map(function (p) { return String(p || "").trim(); }).filter(Boolean);
      if (!cleanBody && !state.attachment && !extra.length && !(pollActive && pollOptionsState.some(hasText))) {
        toast(uiText("اكتب شيئاً أولاً لحفظه كمسودة", "Write something first to save a draft"));
        return;
      }
      var nextDrafts = [{
        id:"d-" + Date.now(),
        body:textarea.value.slice(0, 500),
        attachment:state.attachment || null,
        flair:selectedFlair || null,
        replyPolicy:replyPolicy,
        spoiler:spoilerOn,
        spoilerLabel:spoilerLabelInput.value.trim().slice(0, 80),
        pollOptions:pollActive ? pollOptionsState.slice() : null,
        threadParts:extra.slice(0, 4),
        savedAt:new Date().toISOString()
      }].concat(savedDraftsList.slice(0, 7));
      if (!persistSavedDrafts(nextDrafts)) {
        toast(uiText("تعذر حفظ المسودة على الجهاز", "Could not save the draft on this device"));
        return;
      }
      savedDraftsList = nextDrafts;
      renderDraftsTray();
      draftsBtn.textContent = uiText("حُفظت المسودة", "Draft saved");
      if (draftConfirmTimer) global.clearTimeout(draftConfirmTimer);
      draftConfirmTimer = global.setTimeout(updateDraftCount, 1600);
    }

    var audienceBtn = el("button", { type:"button", class:"lf-community-compose-audience", "aria-expanded":"false" });
    var audiencePopover = el("div", { class:"lf-composer-audience-popover", hidden:true, role:"menu" });
    function syncAudienceUi() {
      audienceBtn.textContent = "";
      appendIf(audienceBtn, icon(replyPolicy === "following" ? "users" : "globe", 13));
      audienceBtn.appendChild(el("span", { text:replyPolicy === "following" ? uiText("المتابَعون يردون", "Following") : (doc.documentElement.lang === "en" ? "Public" : "عام") }));
      appendIf(audienceBtn, icon("chevron-down", 12));
      hydrateIcons(audienceBtn);
    }
    [
      { key:"everyone", icon:"globe", label:uiText("عام · الكل يقدر يرد", "Public · Everyone can reply") },
      demoOnly ? { key:"following", icon:"users", label:uiText("المتابَعون فقط يردون", "Only people you follow") } : null,
      { key:"save-draft", icon:"bookmark-plus", label:uiText("حفظ كمسودة الآن", "Save as draft now") }
    ].filter(Boolean).forEach(function (opt) {
      var item = el("button", { type:"button", class:"lf-composer-audience-opt", role:"menuitem" }, [icon(opt.icon, 14), el("span", { text:opt.label })]);
      item.addEventListener("click", function () {
        audiencePopover.hidden = true;
        audienceBtn.setAttribute("aria-expanded", "false");
        if (opt.key === "save-draft") { saveCurrentToDraftsTray(); return; }
        replyPolicy = opt.key;
        syncAudienceUi();
        if (previewMode) renderLivePreview();
      });
      audiencePopover.appendChild(item);
    });
    audienceBtn.addEventListener("click", function () {
      flairPopover.hidden = true; flairBtn.setAttribute("aria-expanded", "false");
      draftsTray.hidden = true; draftsBtn.setAttribute("aria-expanded", "false");
      audiencePopover.hidden = !audiencePopover.hidden;
      audienceBtn.setAttribute("aria-expanded", String(!audiencePopover.hidden));
    });
    syncAudienceUi();
    renderDraftsTray();

    // 3. Currently Reading 1-Tap Context Strip ("أقرأ حالياً")
    var readingStrip = el("div", { class:"lf-composer-reading-strip", hidden:true });
    function collectCurrentlyReading() {
      var found = [];
      try {
        Object.keys(read(LIBRARY_KEY, {}) || {}).some(function (id) {
          var work = /^أقرأ|reading|current/i.test(libraryStatus(id)) && workById(id);
          if (work) found.push(workTagAttachment({ kind:"work", workId:id, title:workTitle(work), image:workCover(work), type:work.type, chapter:readerProgressChapter(id) }));
          return found.length === 2;
        });
      } catch (e) {}
      return found;
    }
    var readingSuggestions = collectCurrentlyReading();
    function syncReadingStrip() {
      readingStrip.textContent = "";
      if (!readingSuggestions.length || (state.attachment && state.attachment.kind === "work") || previewMode) {
        readingStrip.hidden = true;
        return;
      }
      readingStrip.hidden = false;
      readingSuggestions.forEach(function (w) {
        var chip = el("button", { type:"button", class:"lf-composer-reading-chip" }, [
          icon("book-open", 13),
          el("span", { text:uiText("أقرأ الآن: ", "Reading: ") + w.title + (w.chapter ? uiText(" · ف ", " · Ch. ") + w.chapter : "") })
        ]);
        chip.addEventListener("click", function () {
          pollActive = false; renderPollBuilder();
          if (toolButtons && toolButtons[5]) toolButtons[5].setAttribute("aria-pressed", "false");
          state.attachment = Object.assign({}, w);
          syncComposerAttachment();
          syncSpoilerHint();
        });
        readingStrip.appendChild(chip);
      });
      hydrateIcons(readingStrip);
    }

    // 4. Inline Spoiler Wrapper (||text||) & Quick Trending Hashtag Bar
    function insertAtCaret(snippet, selectFrom, selectTo) {
      var val = String(textarea.value || "");
      var start = typeof textarea.selectionStart === "number" ? textarea.selectionStart : val.length;
      var end = typeof textarea.selectionEnd === "number" ? textarea.selectionEnd : start;
      var next = (val.slice(0, start) + snippet + val.slice(end)).slice(0, 500);
      textarea.value = next;
      syncLengthRing(textarea.value.length);
      syncSubmit();
      if (typeof textarea.setSelectionRange === "function") {
        var s = Math.min(500, start + (selectFrom !== undefined ? selectFrom : snippet.length));
        var e = Math.min(500, start + (selectTo !== undefined ? selectTo : snippet.length));
        textarea.setSelectionRange(s, e);
      }
      textarea.focus();
    }
    var inlineSpoilerBtn = el("button", { type:"button", class:"lf-composer-inline-spoiler-btn", title:uiText("إخفاء النص المحدد كحرق جزئي", "Wrap selected text in ||spoiler||") }, [
      icon("eye-off", 13),
      el("span", { text:uiText("حرق جزئي ||", "Inline ||spoiler||") })
    ]);
    inlineSpoilerBtn.addEventListener("click", function () {
      var val = String(textarea.value || "");
      var start = typeof textarea.selectionStart === "number" ? textarea.selectionStart : val.length;
      var end = typeof textarea.selectionEnd === "number" ? textarea.selectionEnd : start;
      var picked = val.slice(start, end);
      // Cutting the closing || at the limit would publish the spoiler in the open.
      if (val.length + (picked.trim() ? 4 : 12) > 500) { toast(uiText("لا توجد مساحة كافية لإخفاء هذا النص", "Not enough room to hide this text")); return; }
      if (picked.trim()) {
        insertAtCaret("||" + picked + "||");
      } else {
        var placeholderWord = uiText("نص الحرق", "spoiler text");
        insertAtCaret("||" + placeholderWord + "||", 2, 2 + placeholderWord.length);
      }
    });
    function topQuickTags() {
      var counts = new Map();
      (state.posts || []).forEach(function (p) {
        if (p && p.body) hashtags(p.body).forEach(function (t) { counts.set(t, (counts.get(t) || 0) + 1); });
      });
      var sorted = Array.from(counts.entries()).sort(function (a, b) { return b[1] - a[1]; }).map(function (e) { return e[0]; }).slice(0, 4);
      if (sorted.length < 3) {
        (doc.documentElement.lang === "en" ? ["manga", "novels", "discussion", "review"] : ["مانجا", "روايات", "هنتر", "توصيات"]).forEach(function (fallback) {
          if (sorted.length < 4 && sorted.indexOf(fallback) === -1) sorted.push(fallback);
        });
      }
      return sorted;
    }
    var quickAssistBar = el("div", { class:"lf-composer-quick-assist" }, [inlineSpoilerBtn].concat(topQuickTags().map(function (tag) {
      var chip = el("button", { type:"button", class:"lf-composer-tag-chip", "data-no-translate":"1", text:"#" + tag });
      chip.addEventListener("click", function () {
        var prefix = textarea.value && !/\s$/.test(textarea.value.slice(0, textarea.selectionStart || textarea.value.length)) ? " " : "";
        insertAtCaret(prefix + "#" + tag + " ");
      });
      return chip;
    })));

    // 5. Thread Parts Builder with Independent Per-Part Character Counter + Part 1/N Badge
    var threadPartsState = draft && draft.threadParts ? draft.threadParts.slice(0, 4) : [];
    var mainPartBadge = el("span", { class:"lf-composer-main-part-badge", hidden:true });
    var threadBuilder = el("div", { class:"lf-compose-thread-parts", hidden:true });
    var addThreadGhostNode = el("button", { type:"button", class:"lf-compose-thread-ghost-node", "aria-label":uiText("أضف جزءاً للسلسلة", "Add a thread part") }, icon("plus", 14));
    var addThreadPartBtn = el("button", { type:"button", class:"lf-compose-thread-add" }, [icon("plus", 14), el("span", { text:uiText("أضف جزءاً للسلسلة…", "Add to thread…") })]);
    var addThreadTriggerRow = el("div", { class:"lf-compose-thread-trigger-row" }, [addThreadGhostNode, addThreadPartBtn]);
    function hasText(part) { return !!String(part || "").trim(); }
    function canPublish() {
      if (pollActive) return !!(state.attachment && state.attachment.kind === "poll");
      return !!(hasText(textarea.value) || state.attachment || threadPartsState.some(hasText));
    }
    function renderThreadBuilder() {
      syncSubmit();
      threadBuilder.hidden = !threadPartsState.length;
      mainPartBadge.hidden = !threadPartsState.length;
      mainPartBadge.textContent = "1/" + (threadPartsState.length + 1);
      threadBuilder.textContent = "";
      threadPartsState.forEach(function (val, idx) {
        var partCount = el("span", { class:"lf-compose-thread-part-count", "data-no-translate":"1", text:String(val || "").length + "/500" });
        function syncPartCount(len) {
          partCount.textContent = len + "/500";
          if (partCount.dataset) partCount.dataset.state = len >= 480 ? "limit" : len >= 420 ? "warn" : "idle";
        }
        syncPartCount(String(val || "").length);
        var partArea = el("textarea", { rows:"3", maxlength:"500", dir:"auto", placeholder:uiText("الجزء " + (idx + 2) + " من السلسلة…", "Part " + (idx + 2) + " of thread…"), "aria-label":uiText("الجزء " + (idx + 2), "Thread part " + (idx + 2)) });
        partArea.value = val;
        partArea.addEventListener("input", function () { threadPartsState[idx] = partArea.value; syncPartCount(partArea.value.length); syncSubmit(); });
        var removePart = el("button", { type:"button", class:"lf-compose-thread-remove", "aria-label":uiText("حذف الجزء", "Remove part") }, icon("x", 14));
        removePart.addEventListener("click", function () { threadPartsState.splice(idx, 1); renderThreadBuilder(); });
        threadBuilder.appendChild(el("div", { class:"lf-compose-thread-part" }, [
          el("div", { class:"lf-compose-thread-part-rail" }, [
            el("span", { class:"lf-compose-thread-part-step", text:String(idx + 2) }),
            el("span", { class:"lf-composer-thread-spine", "aria-hidden":"true" })
          ]),
          el("div", { class:"lf-compose-thread-part-body" }, [
            el("div", { class:"lf-compose-thread-part-head" }, [
              el("span", { text:uiText("الجزء " + (idx + 2) + "/" + (threadPartsState.length + 1), "Part " + (idx + 2) + "/" + (threadPartsState.length + 1)) }),
              el("div", { class:"lf-compose-thread-part-actions" }, [partCount, removePart])
            ]),
            partArea
          ])
        ]));
      });
      var maxed = threadPartsState.length >= 4;
      addThreadPartBtn.hidden = maxed;
      addThreadTriggerRow.hidden = maxed;
      hydrateIcons(threadBuilder);
    }
    function appendThreadPart() {
      if (threadPartsState.length >= 4) return;
      threadPartsState.push("");
      renderThreadBuilder();
      var areas = threadBuilder.querySelectorAll("textarea");
      if (areas.length) areas[areas.length - 1].focus();
    }
    addThreadPartBtn.addEventListener("click", appendThreadPart);
    addThreadGhostNode.addEventListener("click", appendThreadPart);
    renderThreadBuilder();

    // 6. Live Card Preview Mode Toggle
    var previewMode = false;
    var previewHost = el("div", { class:"lf-composer-live-preview", hidden:true });
    var previewToggleBtn = el("button", { type:"button", class:"lf-composer-preview-toggle", "aria-pressed":"false" }, [
      icon("eye", 14),
      el("span", { text:uiText("معاينة", "Preview") })
    ]);
    function renderLivePreview() {
      previewHost.textContent = "";
      var bodyVal = textarea.value.trim();
      var bodyEl = el("p", { class:"lf-community-post-body", dir:"auto" });
      if (bodyVal) {
        if (typeof richText === "function" && typeof doc.createTextNode === "function") richText(bodyEl, bodyVal);
        else bodyEl.textContent = bodyVal;
      } else {
        bodyEl.textContent = uiText("اكتب نصاً لمعاينة شكل منشورك في المجتمع…", "Write something to preview your post…");
        if (bodyEl.classList) bodyEl.classList.add("is-empty");
      }
      var badges = [];
      if (selectedFlair) badges.push(el("span", { class:"lf-post-flair is-" + selectedFlair.id }, [icon(selectedFlair.icon, 12), el("span", { text:selectedFlair.label })]));
      if (replyPolicy === "following") badges.push(el("span", { class:"lf-post-policy-badge" }, [icon("users", 12), el("span", { text:uiText("المتابَعون يردون", "Following can reply") })]));
      var cardNodes = [
        el("div", { class:"lf-composer-preview-head" }, [
          avatar(me, 36),
          el("div", { class:"lf-composer-preview-author" }, [
            el("strong", { text:me.name }),
            el("small", { text:uiText("الآن · معاينة حية", "Just now · Live preview") })
          ])
        ]),
        badges.length ? el("div", { class:"lf-post-meta-badges" }, badges) : null
      ];
      var maskedPoster=spoilerOn&&state.attachment?.kind==='poster';
      if (spoilerOn && (bodyVal||maskedPoster)) {
        var ctx = spoilerLabelInput.value.trim() || (state.attachment && state.attachment.kind === "work" ? state.attachment.title : "");
        if (ctx) cardNodes.push(el("div", { class:"lf-post-spoiler-context" }, [icon("alert-triangle", 13), el("span", { text:uiText("حرق · ", "Spoiler · ") + ctx })]));
        cardNodes.push(el("div", { class:"lf-post-spoiler-wrap is-masked" }, [
          bodyEl,
          el("span", { class:"lf-post-spoiler-pill" }, [icon("alert-triangle", 15), el("span", { text:uiText("حرق للأحداث · اضغط للمشاهدة", "Spoiler alert · Tap to reveal") })])
        ]));
      } else {
        cardNodes.push(bodyEl);
      }
      if (state.attachment&&!maskedPoster) cardNodes.push(renderAttachmentPreview(state.attachment, false));
      var cleanExtra = threadPartsState.map(function (p) { return String(p || "").trim(); }).filter(Boolean);
      if (cleanExtra.length) {
        cardNodes.push(el("div", { class:"lf-post-thread-parts" }, cleanExtra.map(function (pText, idx) {
          var pNode = el("p", { class:"lf-community-post-body", dir:"auto" });
          if (typeof richText === "function" && typeof doc.createTextNode === "function") richText(pNode, pText);
          else pNode.textContent = pText;
          return el("div", { class:"lf-post-thread-part" }, [
            el("span", { class:"lf-post-thread-num", text:(idx + 2) + "/" + (cleanExtra.length + 1) }),
            pNode
          ]);
        })));
      }
      previewHost.appendChild(el("article", { class:"lf-composer-preview-card" }, cardNodes));
      hydrateIcons(previewHost);
    }
    function syncPreviewToggle() {
      previewToggleBtn.setAttribute("aria-pressed", String(previewMode));
      previewToggleBtn.textContent = "";
      appendIf(previewToggleBtn, icon(previewMode ? "pen-line" : "eye", 14));
      previewToggleBtn.appendChild(el("span", { text:previewMode ? uiText("تعديل", "Edit") : uiText("معاينة", "Preview") }));
      editorBodyWrap.hidden = previewMode;
      previewHost.hidden = !previewMode;
      if (previewMode) renderLivePreview();
      syncReadingStrip();
      hydrateIcons(previewToggleBtn);
    }
    previewToggleBtn.addEventListener("click", function () {
      previewMode = !previewMode;
      syncPreviewToggle();
    });

    function syncPollAttachment() {
      var clean = pollOptionsState.map(function (t, i) { var v = String(t || "").trim(); return v ? { id:"opt-" + (i + 1), text:v, votes:0 } : null; }).filter(Boolean);
      if (pollActive && clean.length >= 2) state.attachment = { kind:"poll", options:clean };
      else if (pollActive && state.attachment && state.attachment.kind === "poll") state.attachment = null;
      syncSubmit();
    }
    function renderPollBuilder() {
      pollBuilder.hidden = !pollActive;
      pollBuilder.textContent = "";
      if (!pollActive) return;
      var head = el("div", { class:"lf-community-poll-builder-head" }, [
        el("strong", { text:uiText("خيارات التصويت", "Poll options") }),
        el("button", { type:"button", class:"lf-community-poll-builder-close", "aria-label":uiText("إلغاء التصويت", "Remove poll") }, icon("x", 15))
      ]);
      head.querySelector("button").addEventListener("click", function () {
        pollActive = false;
        if (state.attachment && state.attachment.kind === "poll") state.attachment = null;
        if (toolButtons && toolButtons[5]) toolButtons[5].setAttribute("aria-pressed", "false");
        renderPollBuilder();
        syncComposerAttachment();
      });
      pollBuilder.appendChild(head);
      pollOptionsState.forEach(function (val, idx) {
        var inp = el("input", { type:"text", maxlength:"90", dir:"auto", value:val, placeholder:uiText("الخيار " + (idx + 1), "Option " + (idx + 1)), "aria-label":uiText("خيار التصويت " + (idx + 1), "Poll option " + (idx + 1)) });
        inp.value = val;
        inp.addEventListener("input", function () { pollOptionsState[idx] = inp.value; syncPollAttachment(); });
        var row = el("div", { class:"lf-community-poll-builder-row" }, [inp]);
        if (pollOptionsState.length > 2) {
          var del = el("button", { type:"button", "aria-label":uiText("حذف الخيار", "Remove option") }, icon("x", 14));
          del.addEventListener("click", function () { pollOptionsState.splice(idx, 1); renderPollBuilder(); syncPollAttachment(); });
          row.appendChild(del);
        }
        pollBuilder.appendChild(row);
      });
      if (pollOptionsState.length < 4) {
        var addBtn = el("button", { type:"button", class:"lf-community-poll-builder-add" }, [icon("plus", 14), el("span", { text:uiText("إضافة خيار", "Add option") })]);
        addBtn.addEventListener("click", function () {
          pollOptionsState.push("");
          renderPollBuilder();
          pollBuilder.querySelectorAll("input")[pollOptionsState.length - 1].focus();
        });
        pollBuilder.appendChild(addBtn);
      }
      hydrateIcons(pollBuilder);
    }

    var editorBodyWrap = el("div", { class:"lf-composer-editor-body" }, [
      readingStrip,
      el("div", { class:"lf-composer-studio-row" }, [
        el("div", { class:"lf-composer-rail" }, [
          el("div", { class:"lf-composer-rail-avatar" }, avatar(me, 40)),
          el("span", { class:"lf-composer-thread-spine", "aria-hidden":"true" })
        ]),
        el("div", { class:"lf-community-composer-copy" }, [
          el("div", { class:"lf-community-composer-author" }, [
            el("div", { class:"lf-community-composer-byline" }, [
              el("div", { class:"lf-community-composer-identity" }, [el("strong", { text:me.name }), el("small", { text:"@" + me.username, dir:"ltr" }), mainPartBadge]),
              audienceBtn,
              flairBtn
            ])
          ]),
          audiencePopover,
          flairPopover,
          textarea,
          spoilerContextWrap,
          pollBuilder,
          attachmentHost
        ])
      ]),
      threadBuilder,
      addThreadTriggerRow,
      quickAssistBar
    ]);
    var composeHead = el("header", { class:"lf-community-compose-head" }, [
      close,
      el("div", { class:"lf-community-compose-head-center" }, [headTitle, draftsBtn]),
      submit
    ]);
    var composeSection = el("section", null, [
      composeHead,
      draftsTray,
      el("div", { class:"lf-community-composer-main" }, [editorBodyWrap, previewHost]),
      el("footer", { class:"lf-community-compose-footer" }, [
        el("div", { class:"lf-community-compose-tools lf-community-compose-modes", role:"group", "aria-label":uiText("نوع المرفق", "Attachment type") }, [
          el("button", { type:"button", class:"lf-community-compose-list", "aria-label":uiText("إرفاق قائمة", "Attach a list"), title:uiText("إرفاق قائمة", "Attach a list") }, [icon("list", 16), el("span", { text:uiText("قائمة", "List") })]),
          el("button", { type:"button", class:"lf-community-compose-top", "aria-label":uiText("إرفاق ترتيب الشخصيات", "Attach character rankings"), title:uiText("إرفاق ترتيب الشخصيات", "Attach character rankings") }, [icon("trophy", 16), el("span", { text:uiText("ترتيب الشخصيات", "Character rankings") })]),
          el("button", { type:"button", class:"lf-community-compose-quote", "aria-label":uiText("إرفاق اقتباس", "Attach a quote"), title:uiText("إرفاق اقتباس", "Attach a quote") }, [icon("quote", 16), el("span", { text:uiText("اقتباس", "Quote") })]),
          el("button", { type:"button", class:"lf-community-compose-spoiler", "aria-pressed":"false", "aria-label":uiText("حماية حرق", "Spoiler"), title:uiText("حماية حرق", "Spoiler") }, [icon("alert-triangle", 16), el("span", { text:uiText("حماية حرق", "Spoiler") })]),
          el("button", { type:"button", class:"lf-community-compose-work", "aria-label":uiText("ربط بعمل", "Tag work"), title:uiText("ربط بعمل", "Tag work") }, [icon("book-open", 16), el("span", { text:uiText("ربط بعمل", "Tag work") })]),
          !demoOnly ? null : el("button", { type:"button", class:"lf-community-compose-poll", "aria-pressed":String(pollActive), "aria-label":uiText("إضافة تصويت", "Add a poll"), title:uiText("تصويت", "Poll") }, [icon("bar-chart-2", 16), el("span", { text:uiText("تصويت", "Poll") })])
        ]),
        el("div", { class:"lf-community-compose-status-row" }, [
          previewToggleBtn,
          el('div',{class:'lf-community-compose-length'},[meter,count,progressRing])
        ])
      ]),
      suggestions
    ]);
    var composer = el("div", { class:"lf-community-compose-sheet lf-community-compose-glass lf-composer-thread-studio", role:"dialog", "aria-modal":"true", "aria-label":uiText("إنشاء منشور", "Create post") }, [composeSection]);
    composer.__draft = function () {
      return { body:textarea.value, attachment:state.attachment, spoiler:spoilerOn, spoilerLabel:spoilerLabelInput.value, flair:selectedFlair, replyPolicy:replyPolicy,
        pollOptions:pollActive ? pollOptionsState.slice() : null, threadParts:threadPartsState.filter(hasText) };
    };
    composer.__onAttachmentSync = function () {
      if (pollActive && state.attachment && state.attachment.kind !== "poll") {
        pollActive = false;
        renderPollBuilder();
        if (toolButtons[5]) toolButtons[5].setAttribute("aria-pressed", "false");
      }
      syncSubmit();
      syncReadingStrip();
      if (previewMode) renderLivePreview();
    };

    // 7. Swipe-to-Dismiss on Top Grabber / Header (Spring Settle or Dismiss)
    var dragStartY = 0, dragDeltaY = 0, dragStartAt = 0, draggingSheet = false;
    composeHead.addEventListener("pointerdown", function (event) {
      if (publishing) return;
      if (event.target && typeof event.target.closest === "function" && event.target.closest("button")) return;
      draggingSheet = true;
      dragStartY = Number(event.clientY || 0);
      dragDeltaY = 0;
      dragStartAt = Date.now();
      if (composeSection.style) composeSection.style.transition = "none";
      try { if (composeHead.setPointerCapture && event.pointerId != null) composeHead.setPointerCapture(event.pointerId); } catch (e) {}
    });
    composeHead.addEventListener("pointermove", function (event) {
      if (!draggingSheet) return;
      dragDeltaY = Math.max(0, Number(event.clientY || 0) - dragStartY);
      if (composeSection.style) composeSection.style.transform = "translate3d(0," + dragDeltaY + "px,0)";
    });
    function finishSheetDrag() {
      if (!draggingSheet) return;
      draggingSheet = false;
      var elapsed = Math.max(1, Date.now() - dragStartAt);
      if (dragDeltaY > 96 || (dragDeltaY > 48 && elapsed < 220)) {
        closeComposerSheet();
        return;
      }
      if (composeSection.style) {
        composeSection.style.transition = "transform 240ms cubic-bezier(0.22, 1.12, 0.36, 1)";
        composeSection.style.transform = "translate3d(0,0,0)";
      }
    }
    composeHead.addEventListener("pointerup", finishSheetDrag);
    composeHead.addEventListener("pointercancel", finishSheetDrag);
    syncReadingStrip();
    state.composeSheet = composer;
    composer.dataset.draftOwner = draftOwner;
    if(state.attachment?.kind==='poster'){
      composer.classList.add('lf-compose-poster');
      composer.__keepDraft=composerDrafts.has(draftOwner);
    }
    function current(){return state.composeSheet===composer&&composer.isConnected&&ownsSession();}
    function available(){if(current())return true;if(state.composeSheet===composer)closeComposerSheet();return false;}
    composer.__current=current;
    function fitComposerViewport() {
      var viewport = global.visualViewport;
      var host = composer.parentElement;
      if (!host) return;
      var height = Math.min(host.clientHeight, viewport ? viewport.height : global.innerHeight);
      composer.style.setProperty('--composer-viewport-height', height + 'px');
      composer.style.setProperty('--composer-viewport-top', Math.max(0,(viewport ? viewport.offsetTop : 0) - host.getBoundingClientRect().top) + 'px');
      composer.classList.toggle('is-keyboard-open', !!viewport && global.innerHeight - viewport.height > 120);
    }
    global.addEventListener('resize',fitComposerViewport);
    if (global.visualViewport) {
      global.visualViewport.addEventListener('resize',fitComposerViewport);
      global.visualViewport.addEventListener('scroll',fitComposerViewport);
    }
    composerViewportCleanup = function () {
      global.removeEventListener('resize',fitComposerViewport);
      if (global.visualViewport) {
        global.visualViewport.removeEventListener('resize',fitComposerViewport);
        global.visualViewport.removeEventListener('scroll',fitComposerViewport);
      }
    };
    var toolButtons = composer.querySelectorAll(".lf-community-compose-tools button");
    var publishing = false;
    function syncSubmit() { submit.disabled = publishing || !canPublish(); }
    toolButtons[0].addEventListener("click", function () { if(available())openAttachmentPicker("list"); });
    toolButtons[1].addEventListener("click", function () { if(available())openAttachmentPicker("top"); });
    toolButtons[2].addEventListener("click", function () { if(available())openAttachmentPicker("quote"); });
    toolButtons[3].setAttribute("aria-pressed", String(spoilerOn));
    function syncSpoilerHint() {
      if (spoilerOn && !spoilerLabelInput.value.trim() && state.attachment && state.attachment.kind === "work") {
        spoilerLabelInput.value = state.attachment.title + (state.attachment.chapter ? uiText(" · الفصل ", " · Ch. ") + state.attachment.chapter : "");
      }
    }
    composer.__syncSpoilerHint = syncSpoilerHint;
    toolButtons[3].addEventListener("click", function () {
      if(!available())return;
      spoilerOn = !spoilerOn;
      toolButtons[3].setAttribute("aria-pressed", String(spoilerOn));
      spoilerContextWrap.hidden = !spoilerOn;
      syncSpoilerHint();
      toast(spoilerOn ? uiText("سيُخفى النص حتى يختار القارئ عرضه", "Text stays hidden until a reader taps it") : uiText("أُلغي إخفاء الحرق", "Spoiler hiding off"));
    });
    if (toolButtons[4]) toolButtons[4].addEventListener("click", function () {
      if (!available()) return;
      openWorkTagPicker();
    });
    if (toolButtons[5]) toolButtons[5].addEventListener("click", function () {
      if (!available()) return;
      pollActive = !pollActive;
      toolButtons[5].setAttribute("aria-pressed", String(pollActive));
      if (!pollActive && state.attachment && state.attachment.kind === "poll") state.attachment = null;
      else if (pollActive) { state.attachment = null; syncComposerAttachment(); }
      renderPollBuilder();
      syncPollAttachment();
      if (pollActive) pollBuilder.querySelector("input").focus();
    });
    if (pollActive) syncPollAttachment();
    renderPollBuilder();
    // Suggest readers after @ and known tags after #, from what is already loaded.
    function suggest() {
      var before = textarea.value.slice(0, textarea.selectionStart || 0), match = before.match(/(^|\s)([@#])([\p{L}\p{N}_]{0,24})$/u);
      suggestions.textContent = "";
      if (!match) { suggestions.hidden = true; return; }
      var prefix = match[3].toLowerCase(), options = [];
      if (match[2] === "@") options = knownReaders().filter(function (reader) { return reader.username.toLowerCase().indexOf(prefix) === 0 || String(reader.name).toLowerCase().indexOf(prefix) === 0; })
        .slice(0, 5).map(function (reader) { return { insert:"@" + reader.username, node:[avatar(reader, 24), el("span", null, [el("strong", { dir:"auto", text:reader.name }), el("small", { dir:"ltr", text:"@" + reader.username })])] }; });
      else {
        var tags = new Map();
        state.posts.forEach(function (post) { hashtags(post.body).forEach(function (tag) { tags.set(tag, (tags.get(tag) || 0) + 1); }); });
        options = Array.from(tags.entries()).filter(function (entry) { return entry[0].indexOf(prefix) === 0 && entry[0] !== prefix; })
          .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 5).map(function (entry) { return { insert:"#" + entry[0], node:[el("strong", { dir:"auto", text:"#" + entry[0] })] }; });
      }
      options.forEach(function (option) {
        var button = el("button", { type:"button", role:"option", "data-no-translate":"1" }, option.node);
        button.addEventListener("mousedown", function (event) { event.preventDefault(); });
        button.addEventListener("click", function () {
          var start = before.length - match[2].length - match[3].length, after = textarea.value.slice(textarea.selectionStart || 0);
          textarea.value = (textarea.value.slice(0, start) + option.insert + " " + after.replace(/^\s+/, "")).slice(0, 500);
          var caret = Math.min(500, start + option.insert.length + 1);
          textarea.setSelectionRange(caret, caret);
          textarea.dispatchEvent(new global.Event("input"));
          textarea.focus();
        });
        suggestions.appendChild(button);
      });
      suggestions.hidden = !options.length;
    }
    close.addEventListener("click", closeComposerSheet);
    composer.addEventListener("click", function (event) { if (event.target === composer && !publishing) closeComposerSheet(); });
    composer.addEventListener('keydown', function (event) {
      if (publishing || event.defaultPrevented) return;
      if (event.key === 'Escape' && !doc.querySelector('.lf-community-picker')) { event.preventDefault();event.stopPropagation(); closeComposerSheet(); }
      if (event.key === 'Tab') {
        var controls = Array.prototype.slice.call(composer.querySelectorAll('button:not(:disabled),textarea:not(:disabled)'));
        var first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });
    textarea.addEventListener("input", function () {
      syncLengthRing(textarea.value.length);
      syncSubmit();
      suggest();
    });
    textarea.addEventListener("blur", function () { global.setTimeout(function () { if (doc.activeElement !== textarea) suggestions.hidden = true; }, 120); });
    submit.addEventListener("click", async function () {
      if (publishing || !available()) return;
      var body = textarea.value.trim();
      if (!canPublish()) return;
      var attachment = state.attachment && state.attachment.kind === "quote" ? quoteAttachment(state.attachment) : state.attachment;
      if (state.attachment && !attachment) { toast(uiText("تعذر إرفاق الاقتباس", "Could not attach the quote")); return; }
      publishing = true;
      editorBodyWrap.inert = true;
      draftsTray.inert = true;
      draftsBtn.disabled = true;
      close.disabled = true;
      textarea.disabled = true;
      toolButtons.forEach(function (button) { button.disabled = true; });
      submit.disabled = true;
      var kind = attachment && (attachment.kind === "list" || attachment.kind === "top") ? attachment.kind : "text";
      var spoilerLabel = spoilerOn ? String(spoilerLabelInput.value || "").trim().slice(0, 80) : "";
      var extraParts = threadPartsState.map(function (p) { return String(p || "").trim().slice(0, 500); }).filter(Boolean).slice(0, 4);
      if (!body && extraParts.length) body = extraParts.shift();
      var mergedAttachment = Object.assign({}, attachment || {});
      if (spoilerOn && (body || mergedAttachment.kind==='poster')) { mergedAttachment.spoilerBody = true; if (spoilerLabel) mergedAttachment.spoilerLabel = spoilerLabel; }
      if (extraParts.length) mergedAttachment.threadParts = extraParts;
      if (selectedFlair) mergedAttachment.flair = { id:selectedFlair.id };
      if (replyPolicy === "following") mergedAttachment.replyPolicy = "following";
      var input = { body:body, kind:kind, attachment:mergedAttachment };
      try {
        var backend = global.LorefyBackend;
        var post;
        if (!isDemo() && backend && backend.mode === "live" && backend.publishCommunityPost) post = normalizePost(await backend.publishCommunityPost(input));
        else if (isDemo()) post = localSavePost(input);
        else throw new Error('تعذر الاتصال بالمجتمع. أعد المحاولة.');
        if(!available())return;
        state.posts.unshift(post);
        renderPostFeed();
        closeComposerSheet(true);
        global.dispatchEvent(new global.CustomEvent('lorefy:community-post-changed'));
        global.LorefyAlive?.runtime?.sent();
        toast(isDemo() ? uiText("حُفظ المنشور في المعاينة", "Post saved in preview") : uiText("تم نشر المنشور", "Post published"));
      } catch (error) {
        if(!available())return;
        console.warn("[Lorefy] publish post:", error);
        toast(error && error.message || uiText("تعذر نشر المنشور", "Could not publish the post"));
      } finally {
        publishing = false;
        if(current()){
          editorBodyWrap.inert = false;
          draftsTray.inert = false;
          draftsBtn.disabled = false;
          close.disabled = false;
          textarea.disabled = false;
          toolButtons.forEach(function (button) { button.disabled = false; });
          syncSubmit();
        }
      }
    });
    communityOverlayHost().appendChild(composer);
    composer.__releaseIsolation=isolateCommunityOverlay(composer);
    fitComposerViewport();
    hydrateIcons(composer);
    syncComposerAttachment();
    var backend=global.LorefyBackend;
    if(backend&&backend.onAuth)composer.__stopAuth=backend.onAuth(function(){if(state.composeSheet===composer&&!ownsSession())closeComposerSheet();});
    global.setTimeout(function () { if (current()) textarea.focus({preventScroll:true}); }, 40);
  }

  function createComposerFab() {
    var label = uiText("إنشاء منشور", "Create post");
    var button = el("button", { type:"button", class:"lf-community-compose-fab", "aria-label":label, title:label }, icon("plus", 22));
    button.addEventListener("click", openComposerSheet);
    hydrateIcons(button);
    return button;
  }

  function setPostReaction(post, kind, button, peerButton) {
    if (button.dataset.busy === "1" || peerButton && peerButton.dataset.busy === "1") return;
    post.reactions = post.reactions || { like:0, dislike:0, mine:{ like:false, dislike:false } };
    post.reactions.mine = post.reactions.mine || { like:false, dislike:false };
    var before = post.reactions;
    var active = !post.reactions.mine[kind];
    var other = kind === "like" ? "dislike" : "like";
    var optimistic = Object.assign({},before,{mine:Object.assign({},before.mine)});
    optimistic[kind] = Math.max(0, Number(before[kind] || 0) + (active ? 1 : -1));
    optimistic.mine[kind] = active;
    if (active && optimistic.mine[other]) {
      optimistic[other] = Math.max(0, Number(optimistic[other] || 0) - 1);
      optimistic.mine[other] = false;
    }
    post.reactions = optimistic;
    function paint() {
      button.classList.toggle("is-active", !!post.reactions.mine[kind]);
      button.setAttribute("aria-pressed", String(!!post.reactions.mine[kind]));
      updatePostCounter(button, kind, post.reactions[kind], false);
      if (peerButton) {
        peerButton.classList.toggle("is-active", !!post.reactions.mine[other]);
        peerButton.setAttribute("aria-pressed", post.reactions.mine[other] ? "true" : "false");
        updatePostCounter(peerButton, other, post.reactions[other], false);
      }
    }
    function pending(busy) {
      [button,peerButton].filter(Boolean).forEach(function (control) {
        control.dataset.busy = busy ? "1" : "0";
        control.setAttribute("aria-busy", String(busy));
        control.setAttribute("aria-disabled", String(busy));
      });
    }
    paint();
    var backend = global.LorefyBackend;
    if (!isDemo() && backend && backend.mode === "live" && backend.setCommunityPostReaction) {
      var owner = backend.user && backend.user.id, epoch = backend._communityEpoch;
      function current() { return global.LorefyBackend === backend && (backend.user && backend.user.id) === owner && backend._communityEpoch === epoch; }
      pending(true);
      function failed() {
        if (!current()) return;
        // A newer realtime snapshot is authoritative, not the optimistic copy.
        if (post.reactions === optimistic) post.reactions = before;
        paint();
        toast(uiText("تعذر حفظ التفاعل. حاول مجددًا.", "Could not save your reaction. Please try again."));
      }
      try {
        var timer;
        return Promise.race([Promise.resolve(backend.setCommunityPostReaction(post.id, kind, active)),new Promise(function (_,reject) {
          timer=global.setTimeout(function () { reject(new Error('Post reaction timeout')); },14000);
        })]).then(function () { if (current()) paint(); }).catch(failed).finally(function () { global.clearTimeout(timer); pending(false); });
      } catch (error) { failed(); pending(false); }
    } else {
      pending(false);
      var savedReactions = read(LOCAL_REACTIONS_KEY, {}) || {};
      savedReactions[post.id] = post.reactions;
      write(LOCAL_REACTIONS_KEY, savedReactions);
      var rows = read(LOCAL_POSTS_KEY, []);
      var mine = rows.find(function (row) { return String(row.id) === post.id; });
      if (mine) { mine.reactions = post.reactions; write(LOCAL_POSTS_KEY, rows); }
    }
  }

  async function sharePost(post) {
    var publicBody = hideInlineSpoilers(post.body);
    if(post.attachment?.kind==='poster' && !post.attachment.spoilerBody && posterAttachment(post.attachment)){
      return openComposerSheet({attachment:posterAttachment(post.attachment)});
    }
    if(global.LorefyShareComposer&&post.kind!=='text'&&post.attachment){var attachment=post.attachment;return global.LorefyShareComposer.open({kind:post.kind==='top'?'top':'list',subject:post.kind==='top'?'characters':'works',title:attachment.title,text:attachment.spoilerBody===true?'':publicBody,items:attachment.items||[],profile:post.profile||{}});}
    // Posts and quotes share as an image card too: a quote carries its work cover, a post its words.
    if(global.LorefyShareComposer){
      var shared=quoteAttachment(post.attachment),hidden=!!(post.attachment&&post.attachment.spoilerBody===true);
      if(shared&&!hidden)return global.LorefyShareComposer.open({kind:'quote',title:shared.title,text:'«'+shared.quote+'»',items:[{name:shared.title,image:shared.image}],profile:post.profile||{}});
      return global.LorefyShareComposer.open({kind:'post',title:uiText('من مجتمع Lorefy','From the Lorefy community'),text:hidden?uiText('يحتوي على حرق · افتحه في Lorefy','Contains spoilers · Open it in Lorefy'):publicBody,items:[],profile:post.profile||{}});
    }
    var quote = quoteAttachment(post.attachment);
    var text = (post.body && !(post.attachment && post.attachment.spoilerBody === true) ? publicBody + "\n" : "") + (quote ? "«" + quote.quote + "»\n" + quote.title + " · " + { chapter:"الفصل", page:"الصفحة", volume:"المجلد" }[quote.anchorType] + " " + quote.anchorValue + "\n" : post.attachment && post.attachment.title ? post.attachment.title + "\n" : "") + "#Lorefy";
    var studio = global.LorefyShareStudio;
    if (post.kind !== "text" && studio && studio.buildCommunityPostFile && studio.nativeFileShare) {
      try {
        var file = await studio.buildCommunityPostFile(post);
        await studio.nativeFileShare(file, post.attachment.title || "مشاركة من Lorefy", text);
        return;
      } catch (error) {
        if (error && error.name === "AbortError") return;
        toast(error && error.code === "LOREFY_SHARE_MEDIA_UNAVAILABLE" ? error.message : "تعذر تجهيز صورة المنشور. أعد المحاولة.");
        return;
      }
    }
    if (global.navigator.share) global.navigator.share({ title:"Lorefy", text:text }).catch(function () {});
    else if (global.navigator.clipboard) global.navigator.clipboard.writeText(text).then(function () { toast("تم نسخ المنشور"); });
  }

  function postCard(post, compact, onReply, beforeOverlay, onProfile) {
    var profile = post.profile || {};
    var author = el("button", { type:"button", class:"lf-community-post-author" }, [
      avatar(profile, compact ? 34 : 42),
      el("span", null, [el("strong", { dir:'auto', title:profile.name || profile.username || uiText('قارئ Lorefy', 'Lorefy reader'), text:profile.name || profile.username || uiText('قارئ Lorefy', 'Lorefy reader') }), el("small", { dir:'ltr', 'data-no-translate':'1', text:"@" + String(profile.username || "lorefy_reader") })])
    ]);
    author.addEventListener("click", function () { if (onProfile) onProfile(profile, author); else openProfile(profile); });
    var hasQuote = !!quoteAttachment(post.attachment);
    var workTag = typeof workTagAttachment === "function" ? workTagAttachment(post.attachment) : null;
    var pollData = typeof pollAttachment === "function" ? pollAttachment(post.attachment) : null;
    var repostData = typeof repostAttachment === "function" ? repostAttachment(post.attachment) : null;
    var postKindKey = hasQuote ? "quote" : pollData ? "poll" : post.kind;
    var typeLabel = hasQuote ? uiText('اقتباس', 'Quote') : pollData ? uiText('تصويت', 'Poll') : post.kind === "list" ? uiText('قائمة', 'List') : post.kind === "top" ? uiText('ترتيب الشخصيات', 'Character ranking') : uiText('منشور', 'Post');
    var header = el("header", {class:'lf-community-post-header'}, [author, el("span", { class:"lf-community-post-kind is-" + postKindKey, text:typeLabel })]);
    if(post.created_at && Number.isFinite(Date.parse(post.created_at)))header.appendChild(el('time',{class:'lf-post-time',datetime:post.created_at,text:timeLabel(post.created_at)}));
    if (!compact && post.body && typeof openComposerSheet === "function") {
      var quoteTrigger = el("button", { type:"button", class:"lf-community-quote-trigger", "aria-label":uiText("اقتباس المنشور", "Quote post"), title:uiText("اقتباس المنشور", "Quote post") }, icon("repeat-2", 16));
      quoteTrigger.addEventListener("click", function (event) {
        event.stopPropagation();
        if (beforeOverlay) beforeOverlay();
        openComposerSheet({ attachment:repostOf(post, spoiler) });
      });
      header.appendChild(quoteTrigger);
    }
    if (post.user_id === identity().id) {
      var menu = el('details', {class:'lf-community-post-menu'});
      var trigger = el('summary', {'aria-label':uiText('خيارات المنشور','Post options'),title:uiText('خيارات المنشور','Post options')},icon('ellipsis',20));
      var edit = el('button',{type:'button'},[icon('pencil',17),el('span',{text:uiText('تعديل المنشور','Edit post')})]);
      var remove = el('button',{type:'button',class:'is-destructive'},[icon('trash-2',17),el('span',{text:uiText('حذف المنشور','Delete post')})]);
      var items = el('div',null,[edit,remove]);
      edit.addEventListener('click',function () { menu.open = false; if (beforeOverlay) beforeOverlay(); editPost(post); });
      remove.addEventListener('click',function () { menu.open = false; if (beforeOverlay) beforeOverlay(); removePost(post,remove); });
      menu.addEventListener('keydown',function (event) { if (event.key === 'Escape') { menu.open = false; trigger.focus(); } });
      menu.addEventListener('toggle',function () {
        menu.closest('.lf-community-post-card')?.classList.toggle('has-open-post-menu',menu.open);
        if (!menu.open) { menu.classList.remove('opens-up'); return; }
        var anchor = trigger.getBoundingClientRect();
        var dock = doc.querySelector('.lf-bottom-nav');
        var dockBounds = dock && dock.getBoundingClientRect();
        var floor = dockBounds && dockBounds.height ? Math.min(global.innerHeight,dockBounds.top) : global.innerHeight;
        var scroll = menu.closest('.lf-screen-scroll');
        var pinned = scroll && scroll.querySelector('.lf-home-community-heading');
        var ceiling = pinned ? Math.max(0,pinned.getBoundingClientRect().bottom) : 0;
        var needed = items.offsetHeight + 8;
        var above = anchor.top - ceiling, below = floor - anchor.bottom;
        if (scroll && above < needed && below < needed) {
          var forward = needed - below, backward = needed - above;
          if (backward < forward && scroll.scrollTop >= backward) scroll.scrollTop -= Math.ceil(backward);
          else scroll.scrollTop += Math.ceil(forward);
          anchor = trigger.getBoundingClientRect();
          above = anchor.top - ceiling;
          below = floor - anchor.bottom;
        }
        menu.classList.toggle('opens-up', below < needed && above > below);
      });
      menu.appendChild(trigger); menu.appendChild(items); header.appendChild(menu);
    } else if (post.user_id && post.id) {
      var safetyButton = el("button", { type:"button", class:"lf-community-quote-trigger lf-community-safety", "aria-label":uiText("خيارات المنشور", "Post options") }, icon("ellipsis", 18));
      safetyButton.addEventListener("click", function (event) {
        event.stopPropagation();
        var tools = global.LorefyProductTools;
        if (!tools || !tools.openCommunitySafety) return toast(uiText("تعذّر فتح الخيارات", "Could not open options"));
        if (post.user_id !== identity().id) tools.openCommunitySafety(post, card);
      });
      header.appendChild(safetyButton);
    }
    var fullText=String(post.body||''), preview=fullText;
    if(!compact && (fullText.length>240 || fullText.split('\n',4).length>3)){
      var firstLines=fullText.split('\n',3).join('\n'), chars=Array.from(firstLines);
      preview=(chars.length>240?chars.slice(0,240).join('').replace(/\s+\S*$/u,''):firstLines).trimEnd();
      // A cut between the two || marks would leave the start of the spoiler in plain sight.
      if(preview.split('||').length%2===0)preview=preview.slice(0,preview.lastIndexOf('||')).trimEnd();
    }
    var abbreviated=preview!==fullText;
    var body = richText(el("p", { class:"lf-community-post-body", dir:"auto" }), abbreviated?preview+'…':fullText, onProfile);
    var readerCh = workTag && workTag.chapter && typeof readerProgressChapter === "function" ? readerProgressChapter(workTag.workId) : null;
    var smartShield = !!(workTag && workTag.chapter && readerCh !== null && readerCh < workTag.chapter && post.user_id !== identity().id);
    var spoiler = !!((post.body || post.attachment?.kind==='poster') && (post.attachment && post.attachment.spoilerBody === true || smartShield));
    var spoilerContext = String(post.attachment && post.attachment.spoilerLabel || "").trim()
      || (workTag ? workTag.title + (workTag.chapter ? uiText(" · الفصل ", " · Ch. ") + workTag.chapter : "") : "");
    var feedWorkId = hasQuote ? post.attachment.workId : workTag ? workTag.workId : null;
    var card = el("article", { dir:uiText('rtl','ltr'), class:"lf-community-post-card" + (compact ? " is-compact" : ""), "data-community-post-id":post.id, "data-community-post-kind":postKindKey,
      "data-user-id":post.user_id, "data-feed-work-id":feedWorkId }, [header]);
    var readingProg = post.attachment && post.attachment.authorProgress
      || (feedWorkId && post.user_id === identity().id && typeof readerWorkProgress === "function" ? readerWorkProgress(feedWorkId) : null);
    var readingBadge = typeof formatReadingBadge === "function" ? formatReadingBadge(readingProg) : null;
    var postFlair = postFlairOf(post.attachment && post.attachment.flair);
    var followingOnly = isDemo() && post.attachment && post.attachment.replyPolicy === "following";
    if (readingBadge || postFlair || followingOnly) {
      var metaChips = [];
      if (postFlair) {
        metaChips.push(el("span", { class:"lf-post-flair is-" + postFlair.id }, [
          icon(postFlair.icon, 12),
          el("span", { text:postFlair.label })
        ]));
      }
      if (readingBadge) {
        metaChips.push(el("span", { class:"lf-post-reading-badge is-" + readingBadge.kind }, [
          icon(readingBadge.kind === "done" ? "check-circle-2" : "book-open", 13),
          el("span", { text:readingBadge.text })
        ]));
      }
      if (followingOnly) {
        metaChips.push(el("span", { class:"lf-post-policy-badge" }, [
          icon("users", 12),
          el("span", { text:uiText("المتابَعون يردون", "Following can reply") })
        ]));
      }
      card.appendChild(el("div", { class:"lf-post-meta-badges" }, metaChips));
    }
    var replyTo = post.attachment && post.attachment.replyTo;
    if (replyTo && replyTo.id) {
      var reference = el('button',{type:'button',class:'lf-community-reply-reference',text:uiText('ردًا على @','Replying to @') + String(replyTo.username || uiText('قارئ','reader'))});
      reference.addEventListener('click',function () {
        var parent = Array.from(doc.querySelectorAll('[data-community-post-id]')).find(function (node) { return node.getAttribute('data-community-post-id') === String(replyTo.id); });
        if (parent) { parent.scrollIntoView({block:'center',behavior:'auto'}); parent.setAttribute('tabindex','-1'); parent.focus({preventScroll:true}); }
        else toast(uiText('الرد السابق غير متوفر في هذه الصفحة','The earlier reply is not on this page'));
      });
      card.appendChild(reference);
    }
    // What a spoiler post keeps out of the card until the reader asks for it.
    var veiled = [];
    function addContent(node) { if (!node) return; if (spoiler) veiled.push(node); else card.appendChild(node); }
    if (spoiler) {
      body.setAttribute('aria-hidden', 'true');
      body.setAttribute('inert', '');
      var spoilerCtx = (spoilerContext || smartShield) ? el('div', { class:'lf-post-spoiler-context' }, [
        icon(smartShield ? 'shield-alert' : 'alert-triangle', 13),
        el('span', { dir:'auto', text:(smartShield ? uiText('حماية تلقائية · ', 'Auto-shield · ') : uiText('حرق · ', 'Spoiler · ')) + (spoilerContext || uiText('أحداث متقدمة', 'Later events')) })
      ]) : null;
      var spoilerWrap = el('div', { class:'lf-post-spoiler-wrap is-masked' }, [body]);
      var gate = el('button',{type:'button',class:'lf-post-spoiler-gate'},[el('span',{class:'lf-post-spoiler-pill'},[icon('alert-triangle',16),el('span',{text:uiText('حرق للأحداث · اضغط للمشاهدة','Spoiler alert · Tap to reveal')})])]);
      gate.addEventListener('click',function(event){event.stopPropagation();spoilerWrap.classList.remove('is-masked');body.removeAttribute('aria-hidden');body.removeAttribute('inert');if(more)more.hidden=false;gate.remove();veiled.forEach(function(node){card.insertBefore(node,actions);});});
      spoilerWrap.appendChild(gate);
      if (spoilerCtx) card.appendChild(spoilerCtx);
      card.appendChild(spoilerWrap);
    } else if (post.body) {
      card.appendChild(body);
    }
    if(abbreviated){
      var more=el('button',{type:'button',class:'lf-post-read-more',text:uiText('قراءة المنشور كاملًا','Read full post'),hidden:spoiler});
      more.addEventListener('click',function(){if(beforeOverlay)beforeOverlay();openThread(post);});
      card.appendChild(more);
    }
    if (workTag) card.appendChild(renderAttachmentPreview(post.attachment, false, post.id));
    else if (hasQuote || pollData || repostData || post.attachment?.kind==='poster') addContent(renderAttachmentPreview(post.attachment, false, post.id));
    else if (post.attachment && Array.isArray(post.attachment.items)) card.appendChild(renderAttachmentPreview(Object.assign({ kind:post.kind }, post.attachment), false, post.id));
    var threadParts = typeof threadPartsOf === "function" ? threadPartsOf(post.attachment) : [];
    if (threadParts.length) {
      if (!compact) {
        var totalParts = threadParts.length + 1;
        var threadBtn = el("button", { type:"button", class:"lf-post-thread-preview" }, [
          el("span", { class:"lf-post-thread-badge", text:uiText("سلسلة · " + (totalParts === 2 ? "جزءان" : totalParts + (totalParts > 10 ? " جزءًا" : " أجزاء")), "Thread · " + totalParts + " parts") }),
          el("span", { class:"lf-post-thread-excerpt", dir:"auto", text:hideInlineSpoilers(threadParts[0]) })
        ]);
        threadBtn.addEventListener("click", function (event) { event.stopPropagation(); if (beforeOverlay) beforeOverlay(); openThread(post); });
        addContent(threadBtn);
      } else {
        var partsList = el("div", { class:"lf-post-thread-parts" }, threadParts.map(function (partText, idx) {
          return el("div", { class:"lf-post-thread-part" }, [
            el("span", { class:"lf-post-thread-num", "data-no-translate":"1", text:(idx + 2) + "/" + (threadParts.length + 1) }),
            richText(el("p", { class:"lf-community-post-body", dir:"auto" }), partText, onProfile)
          ]);
        }));
        addContent(partsList);
      }
    }
    var mine = post.reactions && post.reactions.mine || {};
    var reply = el("button", { type:"button", class:"lf-community-post-replies" }, [icon("message-circle", 18), el("span", { 'aria-hidden':'true', dir:'ltr', text:'' })]);
    var like = el("button", { type:"button", class:"lf-community-post-like" + (mine.like ? " is-active" : ""), "aria-pressed":mine.like ? "true" : "false" }, [icon("heart", 18), el("span", { 'aria-hidden':'true', dir:'ltr', text:'' })]);
    var dislike = el("button", { type:"button", class:"lf-community-post-dislike" + (mine.dislike ? " is-active" : ""), "aria-pressed":mine.dislike ? "true" : "false" }, [icon("thumbs-down", 18), el("span", { 'aria-hidden':'true', dir:'ltr', text:'' })]);
    updatePostCounter(reply, 'reply', post.replyCount, compact);
    updatePostCounter(like, 'like', post.reactions && post.reactions.like, compact);
    updatePostCounter(dislike, 'dislike', post.reactions && post.reactions.dislike, compact);
    var share = el("button", { type:"button", "aria-label":uiText('مشاركة المنشور', 'Share post'), title:uiText('مشاركة المنشور', 'Share post') }, [icon("share-2", 18)]);
    var saved = !!savedPosts()[post.id];
    var bookmark = el('button',{type:'button','aria-label':uiText('حفظ المنشور','Save post'),'aria-pressed':String(saved),class:saved ? 'is-active' : ''},icon('bookmark',18));
    function pulseActionMorph(btn, holdMs) {
      if (!btn || !btn.classList) return;
      btn.classList.remove("is-morphed");
      btn.classList.add("is-morphed");
      if (global && typeof global.setTimeout === "function") {
        global.setTimeout(function () { if (btn.classList) btn.classList.remove("is-morphed"); }, holdMs || 1800);
      }
    }
    bookmark.addEventListener('click',function () { toggleSavedPost(post,bookmark); pulseActionMorph(bookmark, 520); });
    reply.addEventListener("click", function () { if (onReply) onReply(post); else { if (beforeOverlay) beforeOverlay(); openThread(post); } });
    like.addEventListener("click", function () { setPostReaction(post, "like", like, dislike); pulseActionMorph(like, 420); });
    dislike.addEventListener("click", function () { setPostReaction(post, "dislike", dislike, like); });
    share.addEventListener("click", function () { pulseActionMorph(share, 1800); if (beforeOverlay) beforeOverlay(); sharePost(post); });
    var actions = el("footer", { class:"lf-community-post-actions" }, [reply, like, dislike, bookmark, share]);
    card.appendChild(actions);
    if (!compact) {
      card.tabIndex = 0;
      function activateThread() { if (beforeOverlay) beforeOverlay(); openThread(post); }
      card.addEventListener('click',function(event){
        if(event.target.closest('button,a,input,textarea,summary,details'))return;
        if(global.getSelection && String(global.getSelection()))return;
        activateThread();
      });
      card.addEventListener('keydown',function(event){
        if(event.target===card && (event.key==='Enter' || event.key===' ')){event.preventDefault();activateThread();}
      });
    }
    hydrateIcons(card);
    return card;
  }

  async function threadReplies(post, replyBefore) {
    var backend = global.LorefyBackend;
    if (!isDemo() && backend && backend.mode === "live" && backend.listCommunityPosts) return (await backend.listCommunityPosts({ parentId:post.id, limit:40, latestReplies:true, before:replyBefore })).map(normalizePost).reverse();
    var local = read(LOCAL_POSTS_KEY, []).filter(function (row) { return String(row.parent_id || "") === post.id; });
    return mergedDemoReplies(post,local).filter(function (row) { return !replyBefore || row.created_at < replyBefore.created_at || row.created_at === replyBefore.created_at && row.id < replyBefore.id; }).sort(function (a, b) { return new Date(a.created_at) - new Date(b.created_at) || a.id.localeCompare(b.id); }).slice(-40);
  }

  function replyContext(post) {
    return post ? {id:String(post.id),username:String(post.profile && post.profile.username || '').slice(0,80)} : null;
  }
  async function openThread(post, notificationReplyId) {
    if (doc.querySelector('.lf-community-thread')) return;
    var sending = false,dismissed=false,ownsSession=communitySession(),stopAuth;
    var repliesRequest = 0, replyRows = [], hasOlderReplies = false, linkedReply=null, linkedReplyLoaded=false, linkedReplyFocused=false;
    var previousFocus = doc.activeElement;
    var overlay = el("div", { class:"lf-community-thread", role:"dialog", "aria-modal":"true", "aria-label":uiText('محادثة المنشور', 'Post conversation') });
    var close = el("button", { type:"button", class:"lf-community-thread-close", "aria-label":uiText('إغلاق', 'Close') }, icon("x", 20));
    var repliesHost = el("div", { class:"lf-community-thread-replies" }, [el("p", { class:"lf-community-thread-loading", text:uiText('جارٍ تحميل الردود…', 'Loading replies…') })]);
    var input = el("textarea", { rows:"1", dir:"auto", maxlength:"500", placeholder:uiText('اكتب ردًا…', 'Write a reply…'), "aria-label":uiText('اكتب ردًا', 'Write a reply') });
    var replyTarget = null;
    var targetLabel = el('span');
    var clearTarget = el('button',{type:'button','aria-label':uiText('إلغاء الرد المحدد','Cancel reply target')},icon('x',18));
    var targetBar = el('div',{class:'lf-community-reply-target',hidden:true},[targetLabel,clearTarget]);
    clearTarget.addEventListener('click',function () { if(!availableThread())return; replyTarget = null; targetBar.hidden = true; rememberDraft(); input.focus(); });
    var send = el("button", { type:"button", disabled:"disabled", "aria-label":uiText('إرسال الرد', 'Send reply') }, icon("send", 18));
    var draftKey = String(identity().id || identity().username) + ':' + post.id;
    var sortMode = 'oldest', sortBar = el('div',{class:'lf-thread-sort',role:'group','aria-label':uiText('ترتيب الردود','Sort replies')});
    [['oldest',uiText('بالترتيب','In order')],['top',uiText('الأهم','Top')]].forEach(function (choice) {
      var button = el('button',{type:'button','aria-pressed':String(choice[0]===sortMode),'data-sort':choice[0],text:choice[1]});
      button.addEventListener('click',function () {
        if(sortMode===choice[0]||!availableThread())return;
        sortMode=choice[0];
        sortBar.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed',String(b.dataset.sort===sortMode)); });
        drawReplies();
      });
      sortBar.appendChild(button);
    });
    function originCard() {
      var card = postCard(post, true, targetReply, null, visitProfile);
      card.classList.add('is-focus');
      var stamp = fullDate(post.created_at), actions = card.querySelector('.lf-community-post-actions');
      var likes = Number(post.reactions && post.reactions.like || 0), replyTotal = Number(post.replyCount || 0);
      if ((stamp || likes > 0 || replyTotal > 0) && actions) {
        var meta = el('div', { class:'lf-post-focus-meta' });
        if (stamp) meta.appendChild(el('span', { class:'lf-post-focus-date', text:stamp }));
        if (likes > 0 || replyTotal > 0) {
          var stats = el('span', { class:'lf-post-focus-stats' });
          if (likes > 0) stats.appendChild(el('span', { 'data-no-translate':'1', text:communityCount('like', likes, doc.documentElement.lang).full }));
          if (replyTotal > 0) stats.appendChild(el('span', { 'data-no-translate':'1', text:communityCount('reply', replyTotal, doc.documentElement.lang).full }));
          meta.appendChild(stats);
        }
        card.insertBefore(meta, actions);
      }
      return card;
    }
    var draft=replyDrafts.get(draftKey);
    input.value = draft ? draft.body : '';
    if(draft && draft.target){
      replyTarget={id:draft.target.id,profile:{username:draft.target.username}};
      targetLabel.textContent=uiText('ردًا على @','Replying to @')+draft.target.username;
      targetBar.hidden=false;
    }
    send.disabled = !input.value.trim();
    function rememberDraft(){
      if(input.value)replyDrafts.set(draftKey,{body:input.value,target:replyContext(replyTarget)});
      else replyDrafts.delete(draftKey);
      if(replyDrafts.size>30)replyDrafts.delete(replyDrafts.keys().next().value);
    }
    function targetReply(replyPost) {
      if(!availableThread())return;
      var username = String(replyPost && replyPost.profile && replyPost.profile.username || "");
      replyTarget = replyPost.id === post.id ? null : replyPost;
      targetBar.hidden = !replyTarget;
      targetLabel.textContent = uiText('ردًا على @','Replying to @') + username;
      rememberDraft();
      input.focus();
    }
    var sheet = el("section", null, [
      el("header", { class:"lf-community-thread-head" }, [close, el("strong", { text:uiText('المحادثة', 'Conversation') }), el("span", { "aria-hidden":"true" })]),
      el("div", { class:"lf-community-thread-body" }, [el("div", { class:"lf-community-thread-origin" }, [originCard()]), el('div',{class:'lf-post-replies-bar'},[el('h2',{class:'lf-post-replies-heading'},[el('span',{text:uiText('الردود','Replies')}),el('span', { class:'lf-post-replies-count', 'data-no-translate':'1', hidden:true })]),sortBar]), repliesHost]),
      targetBar, el("footer", { class:"lf-community-thread-compose" }, [avatar(identity(), 36), input, send])
    ]);
    var repliesCountBadge = sheet.querySelector('.lf-post-replies-count');
    function currentThread(){return !dismissed&&overlay.isConnected&&ownsSession();}
    function availableThread(){if(currentThread())return true;dismiss();return false;}
    function visitProfile(profile, author) {
      if (!profile || !profile.id || overlay.hidden || !availableThread()) return;
      var body = sheet.querySelector('.lf-community-thread-body'), scroll = body.scrollTop;
      overlay.hidden = true;
      overlay.inert = true;
      releaseIsolation();
      openProfile(profile, {
        resume:function () {
          if (!availableThread()) return;
          overlay.hidden = false;
          overlay.inert = false;
          releaseIsolation = isolateCommunityOverlay(overlay);
          body.scrollTop = scroll;
          (author.isConnected ? author : close).focus({preventScroll:true});
        },
        discard:dismiss
      });
    }
    function dismiss() {
      if(dismissed)return;var connected=overlay.isConnected;dismissed=true;
      if(stopAuth){stopAuth();stopAuth=null;}
      repliesRequest++;
      global.removeEventListener('lorefy:community-post-changed',changed);
      overlay.remove();
      if(releaseIsolation)releaseIsolation();
      if (global.visualViewport) {
        global.visualViewport.removeEventListener('resize', fitViewport);
        global.visualViewport.removeEventListener('scroll', fitViewport);
      }
      if (!overlay.hidden && connected && previousFocus && previousFocus.isConnected) previousFocus.focus({preventScroll:true});
    }
    function fitViewport() {
      var viewport = global.visualViewport;
      if (!viewport) return;
      overlay.style.height = viewport.height + 'px';
      overlay.style.top = viewport.offsetTop + 'px';
    }
    close.addEventListener("click", dismiss);
    overlay.addEventListener("click", function (event) { if (event.target === overlay) dismiss(); });
    overlay.addEventListener('keydown', function(event) {
      if(event.defaultPrevented)return;
      if (event.key === 'Escape') {event.preventDefault();event.stopPropagation();dismiss();}
      if (event.key !== 'Tab') return;
      var controls = Array.from(overlay.querySelectorAll('button:not(:disabled), textarea, a[href]')).filter(function(node){return node.getClientRects().length&&node.tabIndex>=0;});
      var first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    input.addEventListener("input", function () {
      if(!availableThread())return;
      rememberDraft();
      send.disabled = sending || !input.value.trim();
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight,110) + 'px';
    });
    async function paintReplies(older) {
      if(!availableThread())return;
      var request = ++repliesRequest;
      var replyBefore = older && replyRows[0] || null;
      var scrollBody = sheet.querySelector('.lf-community-thread-body');
      var scrollHeight = scrollBody.scrollHeight, scrollTop = scrollBody.scrollTop;
      try {
        var chunk = await threadReplies(post, replyBefore);
        if (!overlay.isConnected || request !== repliesRequest || !availableThread()) return;
        if(notificationReplyId&&!linkedReplyLoaded&&!chunk.some(function(row){return row.id===notificationReplyId;})){
          var api=global.LorefyBackend;
          if(!isDemo()&&api?.listCommunityPosts){
            var linkedRows=await api.listCommunityPosts({postId:notificationReplyId,limit:1});
            if(request!==repliesRequest||!availableThread())return;
            linkedReply=linkedRows.find(function(row){return row.id===notificationReplyId&&row.parent_id===post.id&&!row.is_deleted;});
            if(linkedReply)linkedReply=normalizePost(linkedReply);
          }
          linkedReplyLoaded=true;
        }
        hasOlderReplies = chunk.length === 40;
        replyRows = Array.from(new Map((older ? chunk.concat(replyRows) : chunk).map(function (row) { return [row.id, row]; })).values()).sort(function (a,b) { return new Date(a.created_at)-new Date(b.created_at) || a.id.localeCompare(b.id); });
        if (!older && chunk.length < 40) {
          post.replyCount = chunk.length;
          var replyButton = sheet.querySelector('.lf-community-thread-origin .lf-community-post-replies');
          updatePostCounter(replyButton, 'reply', post.replyCount, true);
        }
        state.seenReplies = replyRows;
        drawReplies();
        hydrateIcons(repliesHost);
        if(notificationReplyId&&!linkedReplyFocused){
          var linkedNode=Array.from(repliesHost.querySelectorAll('[data-community-post-id]')).find(function(node){return node.getAttribute('data-community-post-id')===notificationReplyId;});
          if(linkedNode && !overlay.hidden){linkedNode.classList.add('lf-notification-target');linkedNode.setAttribute('tabindex','-1');linkedNode.scrollIntoView({block:'center',behavior:'auto'});linkedNode.focus({preventScroll:true});linkedReplyFocused=true;}
        }
        if (older) scrollBody.scrollTop = scrollTop + scrollBody.scrollHeight - scrollHeight;
      } catch (error) {
        if (!overlay.isConnected || request !== repliesRequest || !availableThread()) return;
        var retry = el('button', { type:'button', class:'lf-community-retry', text:uiText('تعذر تحميل الردود · إعادة المحاولة', 'Could not load replies · Retry') });
        retry.addEventListener('click', function () { retry.remove(); paintReplies(older); }); repliesHost.appendChild(retry);
      }
    }
    // Replies to a reply sit under the reply they answer, one level deep, like a conversation.
    function drawReplies() {
      var replies = replyRows, byId = new Map(replies.map(function (row) { return [String(row.id), row]; })), groups = new Map();
      function rootOf(row) {
        for (var depth = 0, node = row; depth < 20; depth++) {
          var to = node.attachment && node.attachment.replyTo && String(node.attachment.replyTo.id || '');
          var parent = to && to !== String(post.id) && byId.get(to);
          if (!parent || parent === node) return node;
          node = parent;
        }
        return node;
      }
      replies.forEach(function (row) {
        var root = rootOf(row), group = groups.get(root.id);
        if (!group) { group = { root:root, children:[] }; groups.set(root.id, group); }
        if (root !== row) group.children.push(row);
      });
      var ordered = Array.from(groups.values());
      function weight(group) { return Number(group.root.reactions && group.root.reactions.like || 0) * 2 + group.children.length; }
      if (sortMode === 'top') ordered.sort(function (a, b) { return weight(b) - weight(a) || new Date(a.root.created_at) - new Date(b.root.created_at); });
      repliesHost.textContent = "";
      if(linkedReply&&!replyRows.some(function(row){return row.id===linkedReply.id;})){
        var linkedHost=el('section',{class:'lf-notification-linked-reply','aria-label':uiText('الرد المشار إليه','Linked reply')},[postCard(linkedReply,true,targetReply,null,visitProfile)]);
        repliesHost.appendChild(linkedHost);
      }
      if (hasOlderReplies) {
        var previous = el('button', { type:'button', class:'lf-community-load-more', text:uiText('عرض الردود السابقة', 'Older replies') });
        previous.addEventListener('click', function () { previous.disabled = true; paintReplies(true); }); repliesHost.appendChild(previous);
      }
      sortBar.hidden = groups.size < 2;
      repliesCountBadge.hidden = !replies.length;
      repliesCountBadge.textContent = replies.length ? String(replies.length) : '';
      if (!replies.length) repliesHost.appendChild(el("div", { class:"lf-community-thread-empty" }, [
        el("span", { class:"lf-thread-empty-icon", "aria-hidden":"true" }, icon("message-circle", 22)),
        el("strong", { text:uiText('كن أول من يرد', 'Be the first to reply') }),
        el("p", { text:uiText('شارك رأيك أو أضف تعليقًا لتبدأ النقاش حول هذا المنشور.', 'Share a thought to start the conversation.') })
      ]));
      ordered.forEach(function (group) {
        var childCount = group.children.length;
        [group.root].concat(group.children).forEach(function (replyPost, index) {
          var cls = "lf-community-thread-reply"
            + (index ? " is-child" : " is-root")
            + (!index && childCount ? " has-children" : "")
            + (index && index === childCount ? " is-last-child" : "");
          var row = el("div", { class:cls }, [
            el("span", { class:"lf-community-thread-rail", "aria-hidden":"true" }),
            postCard(replyPost, true, targetReply, null, visitProfile)
          ]);
          repliesHost.appendChild(row);
        });
      });
      hydrateIcons(repliesHost);
    }
    send.addEventListener("click", async function () {
      var body = input.value.trim();
      if (!body || sending || !availableThread()) return;
      sending = true;
      send.disabled = true;
      input.focus({preventScroll:true});
      try {
        var backend = global.LorefyBackend;
        var attachment = {replyTo:replyContext(replyTarget)};
        if (!isDemo() && backend && backend.mode === "live" && backend.replyCommunityPost) await backend.replyCommunityPost(post.id, body,attachment);
        else localSavePost({ kind:"text", body:body, attachment:{replyTo:replyContext(replyTarget)}, parentId:post.id });
        if (!availableThread()) return;
        post.replyCount += 1;
        replyActivityAt = 0;
        if (input.value.trim() === body) input.value = "";
        replyTarget = null; targetBar.hidden = true;
        input.dispatchEvent(new global.Event('input'));
        input.style.height = 'auto';
        await paintReplies();
        if (!availableThread()) return;
        var scrollBody = sheet.querySelector('.lf-community-thread-body');
        scrollBody.scrollTop = scrollBody.scrollHeight;
        renderPostFeed();
      } catch (error) { if(availableThread())toast(error && error.message || uiText('تعذر إرسال الرد', 'Could not send reply')); }
      finally { sending = false; if(currentThread())send.disabled = !input.value.trim(); }
    });
    overlay.appendChild(sheet);
    communityOverlayHost().appendChild(overlay);
    var releaseIsolation=isolateCommunityOverlay(overlay);
    fitViewport();
    if (global.visualViewport) {
      global.visualViewport.addEventListener('resize', fitViewport);
      global.visualViewport.addEventListener('scroll', fitViewport);
    }
    hydrateIcons(overlay);
    close.focus({preventScroll:true});
    function changed() {
      if (!availableThread()) return;
      if (post.is_deleted) { dismiss(); return; }
      var origin = sheet.querySelector('.lf-community-thread-origin');
      origin.textContent = ''; origin.appendChild(originCard());
      paintReplies();
    }
    global.addEventListener('lorefy:community-post-changed',changed);
    var sessionBackend=global.LorefyBackend;
    if(sessionBackend&&sessionBackend.onAuth)stopAuth=sessionBackend.onAuth(function(){if(!ownsSession())dismiss();});
    await paintReplies();
  }

  function renderPostFeed() {
    var host = doc.querySelector(".lf-community-post-feed");
    if (!host) return;
    var list = host.querySelector(".lf-community-post-list");
    if (!list) return;
    var posts = visibleCommunityPosts(), viewer=identity(), saved=savedPosts();
    var cardContext=JSON.stringify([viewer.id,viewer.username,doc.documentElement.lang]);
    function postFingerprint(post){var content=Object.assign({},post);delete content.reactions;delete content.replyCount;return JSON.stringify([content,cardContext,!!saved[post.id]]);}
    // Normalize fresh response objects before the unchanged-feed early return.
    var canonical=new Map(), cachedCards=host.__lorefyPostCards;
    if(cachedCards){
      posts=posts.map(function(post){var previous=cachedCards.get(String(post.id));
        if(previous&&previous.fingerprint===postFingerprint(post)&&previous.post!==post){Object.assign(previous.post,post);canonical.set(post,previous.post);return previous.post;}return post;
      });
      if(canonical.size)state.posts=state.posts.map(function(post){return canonical.get(post)||post;});
    }
    var timelinePage = state.page && state.page.closest && state.page.closest('.lf-home-screen');
    var trending = state.filter === 'all' && timelinePage ? trendingSignals() : null;
    if (trending && !trending.tags.length && !trending.works.length) trending = null;
    var signature = JSON.stringify([cardContext, saved, posts, state.filter, state.contentFilter, trending, !!state.error, !!state.loading,
      !!state.hasMore, !!state.updatesPending, state.reviewFeed || {}, doc.documentElement.lang, Math.floor(Date.now() / 60000)]);
    if (host.__lorefyFeedSignature === signature && host.__lorefyFeedList === list) return;
    var page=state.page,scrollRoot=page && (page.closest && page.closest('.lf-screen-scroll') || page),anchors=[];
    if (page && page.dataset) page.dataset.contentFilter = state.contentFilter || "all";
    // Empty timeline/status controls sort after reviews and cannot move their cards.
    var mayShiftCards=posts.length || cachedCards && cachedCards.size || state.error ||
      list.querySelector('.lf-community-retry') || !(page && page.matches && page.matches('.lf-social-timeline'));
    // Reading scrollTop after mounting the feed forces layout of the entire screen.
    var canAnchor = scrollRoot && (!state.scrolledRoots || state.scrolledRoots.has(scrollRoot));
    if (mayShiftCards && canAnchor && scrollRoot.scrollTop>1 && scrollRoot.getBoundingClientRect && page.querySelectorAll) {
      var viewport=scrollRoot.getBoundingClientRect();
      Array.prototype.some.call(page.querySelectorAll('[data-post-timestamp], [data-review-timestamp]'),function (card) {
        var bounds=card.getBoundingClientRect();
        if (bounds.bottom>viewport.top && bounds.top<viewport.bottom) anchors.push({card:card,top:bounds.top});
        return anchors.length===2;
      });
    }
    host.__lorefyFeedSignature = signature;
    host.__lorefyFeedList = list;
    var desired=[], previousCards=host.__lorefyPostCards || new Map(), nextCards=new Map();
    function append(node){desired.push(node);return node;}
    if (trending) append(trendingSection(host, trending));
    if (timelinePage && host.insertBefore) {
      var filterDefs = [
        ["all", uiText("الكل", "All")],
        ["text", uiText("نقاشات", "Discussions")],
        ["review", uiText("مراجعات", "Reviews")],
        ["quote", uiText("اقتباسات", "Quotes")],
        ["list", uiText("قوائم", "Lists")],
        ["poll", uiText("تصويتات", "Polls")]
      ].filter(function (def) { return def[0] !== "poll" || state.contentFilter === "poll" || posts.some(function (post) { return pollAttachment(post.attachment); }); });
      var filterBar = host.__lorefyFilterBar;
      if (!filterBar) {
        filterBar = el("div", { class:"lf-community-content-filters", role:"group", "aria-label":uiText("تصفية المحتوى", "Filter content") });
        host.__lorefyFilterBar = filterBar;
      }
      filterBar.textContent = "";
      filterDefs.forEach(function (def) {
        var active = (state.contentFilter || "all") === def[0];
        var chip = el("button", { type:"button", class:"lf-content-filter-chip" + (active ? " is-active" : ""), "aria-pressed":String(active), "data-filter":def[0], text:def[1] });
        chip.addEventListener("click", function () {
          if (state.contentFilter === def[0]) return;
          state.contentFilter = def[0];
          if (page && page.dataset) page.dataset.contentFilter = def[0];
          renderPostFeed();
        });
        filterBar.appendChild(chip);
      });
      if (filterBar.parentNode !== host) host.insertBefore(filterBar, list);
    }

    if (state.updatesPending || state.reviewFeed && state.reviewFeed.updates) {
      var updates = el('button', {type:'button',class:'lf-community-updates'},[icon('arrow-up',16),el('span',{text:uiText('عرض الجديد','Show new activity')})]);
      updates.disabled = !!state.loading || !!(state.reviewFeed && state.reviewFeed.loading);
      updates.addEventListener('click', function () {
        var current=communitySession(),filter=state.filter;
        loadPosts(true).then(function(loaded){
          if(loaded&&current()&&state.page===page&&state.filter===filter&&page.isConnected&&!state.error&&scrollRoot&&scrollRoot.scrollTo)
            scrollRoot.scrollTo({top:0,behavior:'instant'});
        });
        global.dispatchEvent(new global.CustomEvent('lorefy:community-refresh'));
      });
      append(updates);
    }
    if (state.error) {
      var retry = el('button', { type:'button', class:'lf-community-retry', text:uiText('تعذر تحميل المنشورات · إعادة المحاولة', 'Could not load posts · Retry') });
      retry.disabled = state.loading;
      retry.addEventListener('click', function () { loadPosts(true); }); append(retry);
    }
    var status = host.querySelector(":scope > header > span");
    if (status) status.textContent = state.filter === "friends" ? uiText('المتابَعون', 'Following') : state.filter === "mine" ? uiText('محتواك', 'Your posts') : state.filter === "popular" ? uiText('الأكثر تفاعلاً', 'Popular') : uiText('الأحدث', 'Latest');
    if (!posts.length && !state.error && state.loading) append(typeof skeletonFeedCards === "function" ? skeletonFeedCards() : el('p',{class:'lf-community-post-empty',role:'status',text:uiText('جارٍ تحميل المنشورات…','Loading posts…')}));
    if (!posts.length && !state.error && !state.loading) {
      var emptyTitle = state.filter === "friends" ? uiText('لا توجد منشورات من الحسابات التي تتابعها', 'No posts from people you follow yet') : state.filter === "mine" ? uiText('لا توجد منشورات لك بعد', 'You have not posted yet') : uiText('ابدأ أول محادثة', 'Start the first conversation');
      var emptyBody = state.filter === "friends" ? uiText('تابع قرّاء جدد لتظهر منشوراتهم هنا.', 'Follow new readers to see their posts here.') : uiText('اكتب فكرة أو شارك قائمة من حسابك.', 'Share a thought or a list from your profile.');
      var emptyArt = el("img", { class:"lf-community-empty-art", src:"assets/home/community-feather-empty.jpg", alt:"", loading:"lazy", decoding:"async" });
      var emptyCard = el("div", { class:"lf-community-post-empty" }, [emptyArt, el("strong", { text:emptyTitle }), el("p", { text:emptyBody })]);
      if(state.filter==="friends"){
        var findReaders=el('button',{type:'button',class:'lf-community-load-more lf-community-empty-cta',text:doc.documentElement.lang==='en'?'Find readers':'اكتشف قرّاء'});
        findReaders.addEventListener('click',function(){global.dispatchEvent(new CustomEvent('lorefy:find-readers'));});
        emptyCard.appendChild(findReaders);
      } else {
        var startPost=el('button',{type:'button',class:'lf-community-empty-cta'},[icon('pen-line',16),el('span',{text:uiText('اكتب أول منشور','Write first post')})]);
        startPost.addEventListener('click',function(){openComposerSheet();});
        emptyCard.appendChild(startPost);
      }
      append(emptyCard);
    }
    posts.forEach(function (post) {
      var fingerprint=postFingerprint(post), previous=previousCards.get(String(post.id)),card;
      if(previous&&previous.fingerprint===fingerprint){
        card=previous.card;
      }else card=postCard(post,false);
      [ ["like",".lf-community-post-like"],["dislike",".lf-community-post-dislike"] ].forEach(function(entry){
        var button=card.querySelector(entry[1]);if(!button)return;
        var reactions=post.reactions||{},mine=reactions.mine||{},active=!!mine[entry[0]];
        button.classList.toggle("is-active",active);button.setAttribute("aria-pressed",String(active));
        updatePostCounter(button, entry[0], reactions[entry[0]], false);
      });
      var replyButton=card.querySelector('.lf-community-post-replies');
      updatePostCounter(replyButton, 'reply', post.replyCount, false);
      nextCards.set(String(post.id),{post:post,fingerprint:fingerprint,card:card});
      var timestamp=card.querySelector(".lf-post-time");
      if(timestamp){var label=timeLabel(post.created_at);if(timestamp.textContent!==label)timestamp.textContent=label;}
      card.dataset.postTimestamp = String(Date.parse(post.created_at) || 0);
      append(card);
    });
    var filterKinds = { text:["text"], quote:["quote"], list:["list", "top"], poll:["poll"] }[timelinePage ? state.contentFilter : "all"];
    if (posts.length && filterKinds && !Array.from(nextCards.values()).some(function (row) { return filterKinds.indexOf(row.card.getAttribute("data-community-post-kind")) >= 0; }))
      append(el("p", { class:"lf-community-filter-empty", role:"status", text:uiText("لا يوجد من هذا النوع في المنشورات المعروضة.", "Nothing of this kind in the loaded posts.") }));
    if (state.hasMore) {
      var more = el('button', { type:'button', class:'lf-community-load-more', text:state.loading ? uiText('جارٍ التحميل…', 'Loading...') : uiText('عرض منشورات أقدم', 'Older posts') });
      more.disabled = state.loading; more.addEventListener('click', function () { loadPosts(true, true); }); append(more);
    }
    var reviewFeed = state.reviewFeed || {};
    if (reviewFeed.hasMore || reviewFeed.error) {
      var reviewMore = el('button', { type:'button', class:'lf-community-load-more', 'data-review-pagination':'true',
        text:reviewFeed.loading ? uiText('جار التحميل...', 'Loading...') : reviewFeed.error ? uiText('إعادة تحميل المراجعات', 'Retry reviews') : uiText('عرض مراجعات أقدم', 'Older reviews') });
      reviewMore.disabled = !!reviewFeed.loading;
      reviewMore.addEventListener('click', function () {
        global.dispatchEvent(new global.CustomEvent(reviewFeed.error ? 'lorefy:community-refresh' : 'lorefy:load-more-reviews'));
      });
      append(reviewMore);
    }
    var wanted=new Set(desired);
    Array.prototype.slice.call(list.children).forEach(function(node){if(!wanted.has(node))node.remove();});
    desired.forEach(function(node,index){if(list.children[index]!==node)list.insertBefore(node,list.children[index]||null);});
    host.__lorefyPostCards=nextCards;
    orderCommunityFeed();
    var anchor=anchors.find(function (value) { return value.card.isConnected; });
    if (anchor) scrollRoot.scrollTop+=anchor.card.getBoundingClientRect().top-anchor.top;
    hydrateIcons(list);
  }

  var homeSignalCache;
  function homeTimelineSignals() {
    var account=identity().id, library='', favorites='', followed=state.followedIds;
    try {
      library=global.localStorage.getItem('lorefy.user.library.v2')||'{}';
      favorites=global.localStorage.getItem('lorefy.user.favorites.v2')||'[]';
    } catch (_) {}
    var previous=homeSignalCache;
    if(previous&&previous.account===account&&previous.library===library&&previous.favorites===favorites&&previous.followed===followed)return previous.signals;
    var signals={library:new Set(),favorites:new Set(),following:new Set((followed||[]).map(String))};
    try {
      var works=JSON.parse(library);
      Object.keys(works||{}).forEach(function(id){if(!/dropped|متروك|توقفت نهائي/i.test(works[id]))signals.library.add(id);});
      var pinned=JSON.parse(favorites);
      if(Array.isArray(pinned))pinned.forEach(function(id){if(typeof id==='string')signals.favorites.add(id);});
    } catch (_) {}
    homeSignalCache={account:account,library:library,favorites:favorites,followed:followed,signals:signals};
    return signals;
  }

  function orderCommunityFeed() {
    var page = state.page;
    if (!page || !page.isConnected) return;
    page.classList.add('lf-social-timeline');
    var cards = Array.prototype.slice.call(page.querySelectorAll('[data-post-timestamp], [data-review-timestamp]'));
    var score=state.filter==='all'&&page.closest?.('.lf-home-screen')&&global.LorefyHomeCinema?.timelineScore;
    var signals=score?homeTimelineSignals():null;
    cards.map(function(card){
      var d=card.dataset,time=Number(d.postTimestamp||d.reviewTimestamp)||0;
      return {card:card,time:time,score:score?score({time:time,userId:d.userId,workId:d.feedWorkId},signals):time};
    }).sort(function(a,b){return b.score-a.score||b.time-a.time;}).forEach(function(row,index){
      var order=String(index);if(row.card.style.order!==order)row.card.style.order=order;
    });
    var empty = page.querySelector('.lf-community-post-empty');
    if (empty) empty.hidden = cards.length > 0;
  }

  function visibleCommunityPosts() {
    var me = identity();
    var followed = new Set(state.followedIds.map(String));
    var rows = state.posts.filter(function (post) { return !post.parent_id; });
    if (state.filter === "friends") rows = rows.filter(function (post) { return followed.has(String(post.user_id || "")); });
    else if (state.filter === "mine") rows = rows.filter(function (post) {
      return String(post.user_id || "") === String(me.id || "") || String(post.profile && post.profile.username || "").replace(/^@/, "").toLowerCase() === String(me.username || "").replace(/^@/, "").toLowerCase();
    });
    else if (state.filter === "popular") rows = rows.slice().sort(function (left, right) {
      var leftScore = Number(left.replyCount || 0) * 2 + Number(left.reactions && left.reactions.like || 0) + Number(left.reactions && left.reactions.dislike || 0);
      var rightScore = Number(right.replyCount || 0) * 2 + Number(right.reactions && right.reactions.like || 0) + Number(right.reactions && right.reactions.dislike || 0);
      return rightScore - leftScore || new Date(right.created_at) - new Date(left.created_at);
    });
    return rows;
  }

  function createPostFeed() {
    return el("section", { class:"lf-community-post-feed", "aria-label":"منشورات المجتمع" }, [
      el("header", null, [el("div", null, [el("strong", { text:"المنشورات" })]), el("span", { text:"الأحدث" })]),
      el("div", { class:"lf-community-post-list" })
    ]);
  }

  function postsForReader(profile) {
    var id = String(profile && profile.id || "");
    var username = String(profile && profile.username || "").replace(/^@/, "").toLowerCase();
    var available = state.posts.length ? state.posts : (isDemo() ? demoPosts() : state.posts);
    return available.filter(function (post) {
      return (id && String(post.user_id || "") === id) || (username && String(post.profile && post.profile.username || "").toLowerCase() === username);
    });
  }

  function openReaderPosts(profile) {
    profile = profile || identity();
    var previous=doc.activeElement,releaseIsolation;
    var overlay = el("div", { class:"lf-community-profile-posts", role:"dialog", "aria-modal":"true", "aria-label":"منشورات القارئ" });
    var close = el("button", { type:"button", "aria-label":"إغلاق" }, icon("x", 19));
    var list = el("div", { class:"lf-community-profile-posts-list" });
    var rows = postsForReader(profile);
    if (rows.length) rows.forEach(function (post) { list.appendChild(postCard(post, false)); });
    else list.appendChild(el("div", { class:"lf-community-post-empty" }, [icon("messages-square", 28), el("strong", { text:"لا توجد منشورات بعد" }), el("p", { text:"ستظهر منشورات هذا القارئ هنا." })]));
    overlay.appendChild(el("section", null, [
      el("header", null, [close, el("div", null, [el("strong", { text:"المنشورات" }), el("small", { text:"@" + String(profile.username || "lorefy_reader").replace(/^@/, ""), dir:"ltr" })]), el("span", { text:String(rows.length) })]),
      list
    ]));
    function dismiss(){overlay.remove();if(releaseIsolation)releaseIsolation();if(previous&&previous.isConnected)previous.focus({preventScroll:true});}
    close.addEventListener("click", dismiss);
    overlay.addEventListener("click", function (event) { if (event.target === overlay) dismiss(); });
    overlay.addEventListener('keydown',function(event){
      if(event.defaultPrevented)return;
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();dismiss();return;}
      if(event.key!=='Tab')return;
      var controls=Array.from(overlay.querySelectorAll('button:not(:disabled),a[href]')).filter(function(node){return node.getClientRects().length&&node.tabIndex>=0;});
      var first=controls[0],last=controls[controls.length-1];
      if(event.shiftKey&&doc.activeElement===first){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&doc.activeElement===last){event.preventDefault();first.focus();}
    });
    communityOverlayHost().appendChild(overlay);
    releaseIsolation=isolateCommunityOverlay(overlay);
    hydrateIcons(overlay);
    close.focus({preventScroll:true});
  }

  async function readProfilePosts(profile, before) {
    var backend = global.LorefyBackend;
    if (!profile || !profile.id) return [];
    if (!isDemo() && backend && backend.mode === 'live') {
      return (await backend.listCommunityPosts({ userId:profile.id, limit:50, before:before || null })).map(normalizePost);
    }
    if (!isDemo()) throw new Error(uiText('تعذر الاتصال بالمجتمع', 'Community is unavailable'));
    var rows = demoPosts().filter(function(post) {
      return String(post.user_id) === String(profile.id) && !post.parent_id && !post.is_deleted;
    });
    if (before) rows = rows.filter(function(post) {
      return post.created_at < before.created_at || post.created_at === before.created_at && post.id < before.id;
    });
    return rows.slice(0,50);
  }

  function metricLeaf(page, label) {
    var labels = Array.isArray(label) ? label : [label];
    var nodes = page.querySelectorAll("span,p,small,strong");
    for (var i=0; i<nodes.length; i++) if (labels.indexOf(String(nodes[i].textContent || "").trim()) >= 0) return nodes[i];
    return null;
  }

  function metricItem(leaf) {
    var node = leaf && leaf.parentElement;
    for (var i=0; node && i<4; i++, node=node.parentElement) {
      if (node.parentElement && node.parentElement.children.length >= 3 && node.parentElement.children.length <= 7) return node;
    }
    return leaf && leaf.parentElement;
  }

  function ensureOwnerPostMetric() {
    var page = doc.querySelector(".lf-profile-page:not(.lf-public-profile-page), .lf-profile-screen, [data-lf-owner-profile]");
    if (!page) return false;
    var me = identity();
    var count = postsForReader(me).filter(function (post) { return !post.parent_id; }).length;
    var existing = page.querySelector(".lf-owner-post-metric");
    if (existing) {
      var existingCount = existing.querySelector("strong");
      if (existingCount && existingCount.textContent !== String(count)) existingCount.textContent = String(count);
      var existingLabel = existing.querySelector('span');
      var label = uiText('منشور', count === 1 ? 'Post' : 'Posts');
      if (existingLabel && existingLabel.textContent !== label) existingLabel.textContent = label;
      if(existing.getAttribute('data-no-translate')!=='1')existing.setAttribute('data-no-translate','1');
      var accessibleLabel=uiText('عرض منشوراتي','View my posts');
      if(existing.getAttribute('aria-label')!==accessibleLabel)existing.setAttribute('aria-label',accessibleLabel);
      return true;
    }
    var reviewLeaf = metricLeaf(page, ["مراجعة", "Review", "Reviews"]);
    var completedLeaf = metricLeaf(page, ["مكتملة", "مكتمل", "Completed"]);
    if (!reviewLeaf || !completedLeaf) return false;
    var reviewItem = metricItem(reviewLeaf);
    var completedItem = metricItem(completedLeaf);
    if (!reviewItem || !completedItem || reviewItem.parentElement !== completedItem.parentElement) return false;
    var button = el("button", { type:"button", class:"lf-owner-post-metric", "data-no-translate":"1", "data-profile-stat":"MessagesSquare", "aria-label":uiText("عرض منشوراتي", "View my posts") }, [
      icon("messages-square", 21), el("strong", { text:String(count) }), el("span", { text:uiText("منشور", count === 1 ? "Post" : "Posts") })
    ]);
    button.addEventListener("click", function () {
      if (global.LorefyProfileSections) global.dispatchEvent(new global.CustomEvent('lorefy:open-profile-section', {detail:{tab:'posts'}}));
      else openReaderPosts(me);
    });
    reviewItem.parentElement.insertBefore(button, completedItem);
    reviewItem.parentElement.classList.add("lf-owner-metrics-with-posts");
    hydrateIcons(button);
    return true;
  }

  function markLegacyCommunitySections(page) {
    var children = Array.prototype.slice.call(page.children);
    var tabs = page.querySelector(":scope > .lf-community-tabs");
    children.forEach(function (child) {
      if (child === tabs || child.classList.contains("lf-community-compose-fab") || child.classList.contains("lf-community-post-feed")) return;
      if (child.matches("article.lf-community-card")) child.classList.add("lf-community-review-post");
      else if (/أشخاص قد تعرفهم/.test(child.textContent || "")) child.classList.add("lf-community-people-rail");
      else if (/أوصي بها/.test(child.textContent || "")) child.classList.add("lf-community-recommendation-rail");
    });
  }

  function filterForCommunityTab(button) {
    var identity = button && button.dataset && button.dataset.communityFilter;
    if (/^(all|friends|mine|popular)$/.test(identity || "")) return identity;
    var label = String(button && button.textContent || "").trim();
    if (/الأصدقاء|أتابعهم|^Friends$|^Following$/.test(label)) return "friends";
    if (/مراجعاتي|منشوراتي|^My reviews$|^My posts$/.test(label)) return "mine";
    if (/المشهورة|الأكثر تفاعلاً|^Popular$/.test(label)) return "popular";
    return "all";
  }

  function syncCommunityTabSemantics(tabs) {
    if (!tabs) return;
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", uiText("تصفية منشورات المجتمع", "Community filters"));
    Array.prototype.forEach.call(tabs.querySelectorAll("button"), function (button) {
      var filter = filterForCommunityTab(button);
      button.dataset.communityFilter = filter;
      var labels = doc.documentElement.lang === "en"
        ? { all:"For You", friends:"Following", mine:"My posts", popular:"Popular" }
        : { all:"لك", friends:"أتابعهم", mine:"منشوراتي", popular:"الأكثر تفاعلاً" };
      if (button.textContent !== labels[filter]) button.textContent = labels[filter];
      var selected = filter === state.filter;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-selected", selected ? "true" : "false");
      button.setAttribute("aria-controls", "lf-community-post-feed");
      button.tabIndex = selected ? 0 : -1;
      button.classList.toggle("is-active", selected);
      if (button.dataset.communityFilterBound !== "1") {
        button.dataset.communityFilterBound = "1";
        button.addEventListener("click", function () {
          state.filter = filterForCommunityTab(button);
          syncCommunityTabSemantics(tabs);
          renderPostFeed();
        });
        button.addEventListener('keydown', function (event) {
          if (!/^(ArrowLeft|ArrowRight|Home|End)$/.test(event.key)) return;
          event.preventDefault();
          var buttons = Array.prototype.slice.call(tabs.querySelectorAll('button'));
          var index = buttons.indexOf(button);
          var next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + 1) % buttons.length;
          buttons[next].click(); buttons[next].focus({preventScroll:true});
        });
      }
    });
  }

  function communityFilterTabs(page) {
    var home=page.closest('.lf-home-screen'), pinned=home&&home.querySelector('.lf-home-feed-tabs');
    if(pinned)return pinned;
    return Array.prototype.find.call(page.children, function (child) {
      var buttons = child.querySelectorAll(":scope > button");
      return buttons.length === 2 && buttons[0].dataset.communityFilter === 'all' && buttons[1].dataset.communityFilter === 'friends';
    }) || null;
  }

  function enhance() {
    var page = doc.querySelector(".lf-community-page");
    var reset = !state.feedScope || !state.feedScope();
    if (reset) {
      state.feedScope = communitySession();
      state.feedRequest = (state.feedRequest || 0) + 1;
      state.posts = []; state.loaded = false; state.loadedAt = 0;
      state.loading = false; state.hasMore = false; state.error = false; state.updatesPending = false;
      state.feedElement = null;
      state.followedIds = []; state.followsLoaded = false; state.legacySeedAttempted = false;
    }
    if (!page) {
      var staleFab = doc.querySelector(".lf-community-compose-fab");
      if (staleFab) staleFab.remove();
      doc.querySelectorAll(".lf-community-post-feed").forEach(function (feed) { feed.remove(); });
      state.page = null;
      return false;
    }
    if (state.page !== page || reset) {
      state.feedRequest = (state.feedRequest || 0) + 1; state.loading = false; state.error = false; state.page = page;
      // Keep the same session's loaded window while a stale return refreshes behind it.
      if (!state.loadedAt || Date.now() - state.loadedAt >= 60000) state.loaded = false;
      var openingTabs=communityFilterTabs(page);
      var selectedTab = openingTabs&&openingTabs.querySelector('[data-community-filter][aria-selected="true"]');
      state.filter = selectedTab ? filterForCommunityTab(selectedTab) : "all";
    }
    page.classList.add("lf-community-v2");
    var tabs = communityFilterTabs(page);
    if (tabs) { tabs.classList.add("lf-community-tabs"); syncCommunityTabSemantics(tabs); }
    var legacyComposer = page.querySelector(":scope > .lf-community-composer");
    if (legacyComposer) legacyComposer.remove();
    var home = page.closest(".lf-home-screen");
    var composerRow = home && home.querySelector(".lf-social-header .lf-greeting-row");
    if (composerRow && !composerRow.querySelector(".lf-community-compose-fab")) composerRow.appendChild(createComposerFab());
    var feed = page.querySelector(":scope > .lf-community-post-feed");
    if (reset && feed) { feed.remove(); feed = null; }
    var activity = page.querySelector(":scope > .lf-friend-activity");
    var feedAnchor = activity || (tabs&&tabs.parentElement===page ? tabs : null);
    if (!feed) {
      feed = state.feedElement || createPostFeed();
      feed.id = "lf-community-post-feed";
      if (feedAnchor && feedAnchor.nextSibling) page.insertBefore(feed, feedAnchor.nextSibling); else if (feedAnchor) page.appendChild(feed); else page.insertBefore(feed, page.firstChild);
    } else if (!feed.id) feed.id = "lf-community-post-feed";
    state.feedElement = feed;
    markLegacyCommunitySections(page);
    orderCommunityFeed();
    if (state.loaded && !state.legacySeedAttempted && state.posts.length === 0 && page.querySelector(".lf-review-card")) {
      state.legacySeedAttempted = true;
      state.loaded = false;
    }
    if (feedAnchor && feed.previousElementSibling !== feedAnchor) feedAnchor.insertAdjacentElement('afterend', feed);
    renderPostFeed();
    loadPosts(false);
    return true;
  }

  function scheduleRefresh(payload, resume) {
    if (payload && payload.table && !/^(community_posts|community_post_reactions|profile_follows)$/.test(payload.table)) return;
    if (!state.page || !state.page.isConnected) { state.loaded=false; return; }
    var page=state.page,backend=global.LorefyBackend,owner=backend && backend.user && backend.user.id;
    var inserted=payload && payload.table==='community_posts' && payload.eventType==='INSERT' && payload.new;
    if (inserted && !inserted.parent_id && String(inserted.user_id || '')!==String(owner || '') && !state.posts.some(function(post){return String(post.id)===String(inserted.id);})) {
      state.updateVersion=(state.updateVersion || 0)+1;state.updatesPending=true; renderPostFeed(); return;
    }
    var queue=state.postInvalidation;
    if (!queue || queue.page!==page || queue.backend!==backend || queue.owner!==owner) {
      global.clearTimeout(state.refreshTimer);state.refreshTimer=0;
      queue=state.postInvalidation={page:page,backend:backend,owner:owner,full:false,ids:new Set()};
    }
    if (!resume) {
      var row=payload && (payload.new && Object.keys(payload.new).length ? payload.new : payload.old),id;
      if (payload && payload.table==='community_post_reactions' && row && row.post_id) id=String(row.post_id);
      else if (payload && payload.table==='community_posts' && row) id=String(row.parent_id || row.id || '');
      var known=id && state.posts.some(function (post) { return String(post.id)===id; });
      if (known) queue.ids.add(id);
      else if (id && payload && (payload.table==='community_post_reactions' || row.parent_id)) return;
      else queue.full=true;
      if (queue.ids.size>3) { queue.full=true;queue.ids.clear(); }
    }
    if (state.refreshTimer || !queue.full && !queue.ids.size) return;
    function current() { return page===state.page && page.isConnected && backend===global.LorefyBackend && owner===(backend && backend.user && backend.user.id); }
    state.refreshTimer = global.setTimeout(function () {
      state.refreshTimer=0;
      if (!current()) return;
      var pending=state.postJob;
      if (pending && pending.current()) {
        if (state.refreshQueued!==pending) {
          state.refreshQueued=pending;
          pending.promise.finally(function () {
            if (state.refreshQueued===pending) state.refreshQueued=null;
            if (current()) scheduleRefresh(null,true);
          });
        }
        return;
      }
      var targets=queue.full?null:Array.from(queue.ids);queue.full=false;queue.ids.clear();
      state.loaded=false; loadPosts(true,false,targets?{postIds:targets}:undefined);
    },180);
  }

  function boot() {
    // Capture nested scroll views, including restored positions, without reading geometry.
    state.scrolledRoots = new WeakSet();
    doc.addEventListener('scroll', function (event) {
      state.scrolledRoots.add(event.target);
    }, {capture:true, passive:true});
    if (global.LorefyPageRefresh) global.LorefyPageRefresh.register('community-posts', function (context) { return loadPosts(true, false, context); });
    global.__lorefyCommunityPostsSnapshot = function () { return state.posts.filter(function (post) { return !post.is_deleted; }); };
    global.addEventListener('lorefy:compose-work', function (event) {
      var detail = event && event.detail;
      if (!detail || !(detail.workId || detail.title)) return;
      var ch = detail.workId && typeof readerProgressChapter === 'function' ? readerProgressChapter(detail.workId) : null;
      openComposerSheet({ attachment: Object.assign({ kind:'work', chapter:ch || null }, detail) });
    });
    global.addEventListener('lorefy:compose-quote', function (event) {
      var detail = event && event.detail;
      if (!detail || !detail.quote) return;
      openComposerSheet({ attachment: Object.assign({ kind:'quote' }, detail) });
    });
    enhance();
    ensureOwnerPostMetric();
    if (!state.loaded) loadPosts(false).then(ensureOwnerPostMetric);
    var refreshScheduled = false;
    function scheduleEnhance() {
      if (refreshScheduled) return;
      refreshScheduled = true;
      global.requestAnimationFrame(function () {
        refreshScheduled = false;
        releaseDetachedCommunityOverlays();
        enhance();
        ensureOwnerPostMetric();
      });
    }
    var observer = new MutationObserver(function (mutations) {
      if (!mutations.some(function (mutation) {
        return Array.prototype.some.call(mutation.addedNodes, function (node) { return node.nodeType === 1; }) ||
          Array.prototype.some.call(mutation.removedNodes, function (node) { return node.nodeType === 1; });
      })) return;
      scheduleEnhance();
    });
    observer.observe(doc.documentElement, { childList:true, subtree:true });
    global.addEventListener("lorefy:routechange", scheduleEnhance);
    global.addEventListener('online',scheduleRefresh);
    // Coming back within a minute keeps the loaded feed; realtime already kept it current.
    doc.addEventListener('visibilitychange',function () { if (!doc.hidden && (state.error || !state.loadedAt || Date.now() - state.loadedAt >= 60000)) scheduleRefresh(); });
    var backend = global.LorefyBackend;
    if (!isDemo() && backend && backend.subscribeCommunity) backend.subscribeCommunity(scheduleRefresh).then(function (unsubscribe) { state.unsubscribe = unsubscribe; }).catch(function () {});
    global.addEventListener("lorefy:open-reader-posts", function (event) { openReaderPosts(event.detail || identity()); });
    global.addEventListener("lorefy:profile-follow-changed", function (event) {
      var detail = event.detail || {};
      var id = String(detail.profileId || "");
      var followed = new Set(state.followedIds.map(String));
      if (detail.following === true) followed.add(id); else followed.delete(id);
      state.followedIds = Array.from(followed);
      state.followsLoaded = true;
      if (state.filter === "friends") renderPostFeed();
    });
  }

  global.addEventListener('lorefy:review-feed-state', function (event) {
    state.reviewFeed = Object.assign({}, state.reviewFeed || {}, event.detail || {});
    renderPostFeed();
  });
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", boot); else boot();
  global.LorefyCommunity = {
    openTopic: openTopic,
    hashtags: hashtags, enhance:enhance, openThread:openThread, openThreadById:openThreadById, replyActivity:replyActivity,
    refreshReplyActivity:refreshReplyActivity, savedPosts:savedPosts, toggleSavedPost:toggleSavedPost, postCard:postCard,
    composeImage:composeImage, openComposer:openComposerSheet, openReaderPosts:openReaderPosts, readProfilePosts:readProfilePosts, refresh:function () { state.loaded = false; return loadPosts(true); } };
})(typeof window !== "undefined" ? window : this);
