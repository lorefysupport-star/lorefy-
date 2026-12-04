(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LorefyProductCore = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  var KEYS = {
    reports: "lorefy.safety.reports.v1",
    blocked: "lorefy.safety.blocked.v1",
    muted: "lorefy.safety.muted.v1",
    corrections: "lorefy.data.corrections.v1",
    visibility: "lorefy.privacy.listVisibility.v1",
    feedback: "lorefy.recommendations.feedback.v1"
  };
  var REPORT_REASONS = ["spam", "abuse", "harassment", "spoiler", "misinformation", "copyright"];
  var CORRECTION_ISSUES = ["cover", "characters", "metadata", "duplicate", "translation"];
  var VISIBILITIES = ["private", "unlisted", "public"];
  var FEEDBACK = ["not_interested", "more_like_this"];

  function createMemoryStore(seed) {
    var values = Object.assign({}, seed || {});
    return {
      getItem: function (key) { return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : null; },
      setItem: function (key, value) { values[key] = String(value); },
      removeItem: function (key) { delete values[key]; },
      key: function (index) { return Object.keys(values)[index] || null; },
      get length() { return Object.keys(values).length; },
      snapshot: function () { return Object.assign({}, values); }
    };
  }

  function readJson(store, key, fallback) {
    try {
      var value = store.getItem(key);
      return value == null ? fallback : JSON.parse(value);
    } catch (error) {
      return fallback;
    }
  }

  function writeJson(store, key, value) {
    store.setItem(key, JSON.stringify(value));
    return value;
  }

  function cleanText(value, max) {
    return String(value || "").replace(/\s+/g, " ").trim().slice(0, max || 500);
  }

  function createId(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function canonicalWorkKey(title) {
    return String(title || "")
      .toLowerCase()
      .normalize("NFKC")
      .replace(/\b(?:vol(?:ume)?|book|part|edition|ed)\.?\s*#?\s*[0-9٠-٩]+\b/gi, " ")
      .replace(/(?:\b(?:issue|number|no)\.?\s*#?\s*[0-9٠-٩]+\b|#\s*[0-9٠-٩]+\b)/gi, " ")
      .replace(/\(\s*(?:19|20)[0-9]{2}\s*(?:[-\u2013\u2014]\s*(?:(?:19|20)[0-9]{2})?)?\s*\)/g, " ")
      .replace(/(?:المجلد|مجلد|الجزء|جزء|الطبعة|طبعة)\s*[0-9٠-٩]+/g, " ")
      .replace(/[()[\]{}:;,.!?'"`~_\-/\\]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function isPortableKey(key) {
    if (!key || /(?:session|activeUser|onboarding\.draft|premium)/i.test(key)) return false;
    return key === "lorefy.identity.v1" ||
      key.indexOf("lorefy.user.") === 0 ||
      key.indexOf("lorefy.lists.") === 0 ||
      key.indexOf("lorefy.customLists.") === 0 ||
      key.indexOf("lorefy.charTopLists.") === 0 ||
      key.indexOf("lorefy.character") === 0 ||
      key.indexOf("lorefy.profile.") === 0 ||
      key.indexOf("lorefy.safety.") === 0 ||
      key.indexOf("lorefy.data.") === 0 ||
      key.indexOf("lorefy.privacy.") === 0 ||
      key.indexOf("lorefy.recommendations.") === 0;
  }

  function buildPortableExport(snapshot, now) {
    var data = {};
    Object.keys(snapshot || {}).sort().forEach(function (key) {
      if (!isPortableKey(key)) return;
      var raw = snapshot[key];
      try { data[key] = JSON.parse(raw); }
      catch (error) { data[key] = raw; }
    });
    return {
      schema: 1,
      product: "Lorefy",
      exportedAt: (now || new Date()).toISOString(),
      data: data
    };
  }

  function storageSnapshot(store) {
    var snapshot = {};
    for (var index = 0; index < Number(store.length || 0); index += 1) {
      var key = store.key(index);
      if (key) snapshot[key] = store.getItem(key);
    }
    return snapshot;
  }

  function createProductCore(store) {
    store = store || (typeof localStorage !== "undefined" ? localStorage : createMemoryStore());

    function safetyAccount(backend) {
      return [store.getItem('lorefy.activeUser.v1'), readJson(store, 'lorefy.session.v1', {}).userId,
        backend && backend.user && backend.user.id, backend && backend._pullGeneration];
    }
    function assertSafetyAccount(backend, owner) {
      if (JSON.stringify(safetyAccount(backend)) !== JSON.stringify(owner)) throw new Error('Safety account changed');
    }

    var safety = {
      getReports: function () { return readJson(store, KEYS.reports, []); },
      report: function (input) {
        input = input || {};
        var targetId = cleanText(input.targetId, 160);
        var reason = cleanText(input.reason, 40);
        if (!targetId) throw new Error("target is required");
        if (REPORT_REASONS.indexOf(reason) === -1) throw new Error("reason is not supported");
        var reports = safety.getReports();
        var report = {
          id: createId("report"),
          targetId: targetId,
          targetType: cleanText(input.targetType || "content", 40),
          reason: reason,
          note: cleanText(input.note, 800),
          status: "pending",
          createdAt: new Date().toISOString()
        };
        var backend = typeof window !== "undefined" && window.LorefyBackend;
        if (backend && backend.mode === "live" && typeof backend.submitReport === "function") {
          var owner = safetyAccount(backend), client = backend.client;
          return backend.submitReport({
            targetId: report.targetId,
            targetType: report.targetType === "content" ? "review" : report.targetType,
            reason: report.reason,
            note: report.note
          }).then(function (cloudReport) {
            assertSafetyAccount(backend, owner);
            if (window.LorefyBackend !== backend || backend.mode !== "live" || backend.client !== client) throw new Error('Safety account changed');
            report.id = cloudReport.id;
            report.status = cloudReport.status || "open";
            var currentReports = safety.getReports();
            currentReports.unshift(report);
            writeJson(store, KEYS.reports, currentReports.slice(0, 250));
            return report;
          });
        }
        reports.unshift(report);
        writeJson(store, KEYS.reports, reports.slice(0, 250));
        return report;
      },
      getBlockedUsers: function () { return readJson(store, KEYS.blocked, []); },
      getMutedUsers: function () { return readJson(store, KEYS.muted, []); },
      blockUser: function (userId) {
        var id = cleanText(userId, 120);
        if (!id) throw new Error("user is required");
        var backend = typeof window !== "undefined" && window.LorefyBackend;
        if (backend && backend.mode === "live" && typeof backend.setProfileBlock !== "function") throw new Error('Blocking service unavailable');
        if (backend && backend.mode === "live" && typeof backend.setProfileBlock === "function") {
          var owner = safetyAccount(backend);
          return backend.setProfileBlock(id, true).then(function () {
            assertSafetyAccount(backend, owner);
            var liveUsers = safety.getBlockedUsers();
            if (liveUsers.indexOf(id) === -1) liveUsers.push(id);
            writeJson(store, KEYS.blocked, liveUsers);
            return liveUsers;
          });
        }
        var users = safety.getBlockedUsers();
        if (users.indexOf(id) === -1) users.push(id);
        writeJson(store, KEYS.blocked, users);
        return users;
      },
      unblockUser: function (userId) {
        var id = String(userId);
        var backend = typeof window !== "undefined" && window.LorefyBackend;
        if (backend && backend.mode === "live") {
          if (typeof backend.setProfileBlock !== "function") throw new Error('Blocking service unavailable');
          var owner = safetyAccount(backend);
          return backend.setProfileBlock(id, false).then(function () {
            assertSafetyAccount(backend, owner);
            return writeJson(store, KEYS.blocked, safety.getBlockedUsers().filter(function (value) { return value !== id; }));
          });
        }
        return writeJson(store, KEYS.blocked, safety.getBlockedUsers().filter(function (value) { return value !== id; }));
      },
      muteUser: function (userId) {
        var id = cleanText(userId, 120);
        if (!id) throw new Error("user is required");
        var users = safety.getMutedUsers();
        if (users.indexOf(id) === -1) users.push(id);
        writeJson(store, KEYS.muted, users);
        return users;
      },
      unmuteUser: function (userId) {
        return writeJson(store, KEYS.muted, safety.getMutedUsers().filter(function (id) { return id !== String(userId); }));
      },
      filterCommunity: function (items) {
        var hidden = new Set(safety.getBlockedUsers().concat(safety.getMutedUsers()).map(String));
        return (items || []).filter(function (item) {
          var author = String(item && (item.userId || item.un || item.user) || "");
          return !hidden.has(author);
        });
      }
    };

    var corrections = {
      list: function () { return readJson(store, KEYS.corrections, []); },
      submit: function (input) {
        input = input || {};
        var workId = cleanText(input.workId, 180);
        var issue = cleanText(input.issue, 40);
        if (!workId) throw new Error("work is required");
        if (CORRECTION_ISSUES.indexOf(issue) === -1) throw new Error("issue is not supported");
        var items = corrections.list();
        var correction = {
          id: createId("correction"),
          workId: workId,
          issue: issue,
          note: cleanText(input.note, 1000),
          proposedValue: cleanText(input.proposedValue, 1000),
          status: "pending",
          createdAt: new Date().toISOString()
        };
        items.unshift(correction);
        writeJson(store, KEYS.corrections, items.slice(0, 250));
        return correction;
      }
    };

    var privacy = {
      getListVisibility: function (listId) {
        var map = readJson(store, KEYS.visibility, {});
        return map[String(listId)] || "private";
      },
      setListVisibility: function (listId, visibility) {
        if (VISIBILITIES.indexOf(visibility) === -1) throw new Error("visibility is not supported");
        var id = cleanText(listId, 180);
        if (!id) throw new Error("list is required");
        var map = readJson(store, KEYS.visibility, {});
        map[id] = visibility;
        writeJson(store, KEYS.visibility, map);
        return visibility;
      }
    };

    var recommendations = {
      getFeedback: function () { return readJson(store, KEYS.feedback, {}); },
      setFeedback: function (workId, value) {
        if (FEEDBACK.indexOf(value) === -1) throw new Error("feedback is not supported");
        var id = cleanText(workId, 180);
        if (!id) throw new Error("work is required");
        var map = recommendations.getFeedback();
        map[id] = { value: value, updatedAt: new Date().toISOString() };
        writeJson(store, KEYS.feedback, map);
        return map[id];
      },
      clearFeedback: function (workId) {
        var map = recommendations.getFeedback();
        delete map[String(workId)];
        return writeJson(store, KEYS.feedback, map);
      },
      filter: function (works) {
        var map = recommendations.getFeedback();
        return (works || []).filter(function (work) {
          return !(map[String(work && work.id)] && map[String(work.id)].value === "not_interested");
        });
      }
    };

    return {
      keys: KEYS,
      safety: safety,
      corrections: corrections,
      privacy: privacy,
      recommendations: recommendations,
      exportPortable: function (now) { return buildPortableExport(storageSnapshot(store), now); }
    };
  }

  function authorKey(value) {
    return String(value || '').normalize('NFKD').toLowerCase()
      .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g,'')
      .replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/[^\p{L}\p{N}]+/gu,' ')
      // Japanese long vowels are romanized several ways: Eiichirou = Eiichiro = Eiichirō, Yuuki = Yuki.
      .replace(/ou/g,'o').replace(/uu/g,'u').replace(/oo/g,'o')
      .trim().split(/\s+/).sort().join(' ');
  }
  function authorWorks(works, author, identity, aliases) {
    if (!author || /unknown|غير معروف|رواية|نوفل|novel/i.test(String(author))) return [];
    var key = authorKey(author), seen = new Set();
    var attributed = (works || []).filter(function (work) {
      if (!work || !work.id || seen.has(String(work.id))) return false;
      var names = Array.isArray(work.authors) ? work.authors : [work.auth || work.au || work.author];
      if (!names.some(function (name) { return authorKey(typeof name === 'object' && name ? name.name : name) === key; })) return false;
      seen.add(String(work.id)); return true;
    });
    if (identity) {
      var editions=new Map();
      attributed.forEach(function(work){
        var volume=/(?:\bvol(?:ume)?\.?|\bbook|\bpart|المجلد|الجزء)\s*(\d+)/i.exec(String(work.title || ''));
        var group=String(work.type || '')+'|'+(volume ? volume[1] : 'series');
        if (!editions.has(group)) editions.set(group,[]);
        editions.get(group).push(Object.assign({},work));
      });
      attributed=[];
      editions.forEach(function(group){ attributed=attributed.concat(identity.uniqueWorks(group,{aliases:Object.assign({},aliases || {})})); });
    }
    return attributed.sort(function (a,b) { return (Number(a.yr || a.year) || 9999) - (Number(b.yr || b.year) || 9999); });
  }
  // Two readers' taste: shared works (library or favorites) and how alike their genre mix is.
  // Each side needs 3+ works; the score is 0-100, favorites shared by both lead the list.
  function tasteMatch(mine, theirs, workById) {
    function ids(side) { return new Set(Object.keys(side && side.library || {}).concat(side && side.favorites || []).map(String)); }
    var a = ids(mine), b = ids(theirs);
    if (a.size < 3 || b.size < 3) return null;
    function genres(set) {
      var counts = {};
      set.forEach(function (id) { var w = workById(id); (w && w.genres || []).forEach(function (g) { counts[g] = (counts[g] || 0) + 1; }); });
      return counts;
    }
    var ga = genres(a), gb = genres(b), dot = 0, na = 0, nb = 0, genre = '', best = 0;
    Object.keys(ga).forEach(function (g) { na += ga[g] * ga[g]; if (gb[g]) { dot += ga[g] * gb[g]; if (Math.min(ga[g], gb[g]) > best) { best = Math.min(ga[g], gb[g]); genre = g; } } });
    Object.keys(gb).forEach(function (g) { nb += gb[g] * gb[g]; });
    var shared = Array.from(a).filter(function (id) { return b.has(id); });
    var favA = new Set((mine.favorites || []).map(String)), favB = new Set((theirs.favorites || []).map(String));
    shared.sort(function (x, y) { return (favA.has(y) && favB.has(y)) - (favA.has(x) && favB.has(x)); });
    var overlap = shared.length / Math.min(a.size, b.size), cosine = na && nb ? dot / Math.sqrt(na * nb) : 0;
    return { score: Math.round(100 * Math.min(1, 0.55 * Math.sqrt(overlap) + 0.45 * cosine)), shared: shared, genre: genre };
  }
  return {
    tasteMatch: tasteMatch,
    authorWorks: authorWorks,
    authorKey: authorKey,
    KEYS: KEYS,
    REPORT_REASONS: REPORT_REASONS,
    CORRECTION_ISSUES: CORRECTION_ISSUES,
    createMemoryStore: createMemoryStore,
    createProductCore: createProductCore,
    canonicalWorkKey: canonicalWorkKey,
    buildPortableExport: buildPortableExport,
    storageSnapshot: storageSnapshot,
    isPortableKey: isPortableKey
  };
});
