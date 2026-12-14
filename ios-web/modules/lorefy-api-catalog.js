(function (global) {
  "use strict";

  var CACHE_KEY = "lorefy.api.catalog.cache.v3";
  var STATE_KEY = "lorefy.api.catalog.state.v3";
  var DAY_MS = 1000 * 60 * 60 * 24;
  var DEFAULT_TTL_MS = DAY_MS * 14;
  var DEFAULT_PER_PAGE = 50;
  var DEFAULT_EXPANSION_TARGET = 500;
  var DEFAULT_EXPANSION_PAGE_SIZE = 100;
  var MAX_CACHED_WORKS = 6000;
  var MAX_CACHE_CHARS = 512 * 1024; // At most 1 MiB of UTF-16 storage; reserve space for user data.
  var SEARCH_DEBOUNCE_MS = 250;

  var TYPES = {
    manga: "مانجا",
    manhwa: "مانهوا",
    manhua: "مانها",
    webNovel: "ويب نوفل",
    novel: "رواية",
    lightNovel: "لايت نوفل",
    book: "كتاب",
    comics: "كوميكس"
  };

  var TYPE_ALIASES = {
    "manga": TYPES.manga,
    "مانجا": TYPES.manga,
    "manhwa": TYPES.manhwa,
    "مانهوا": TYPES.manhwa,
    "manhua": TYPES.manhua,
    "مانهوا صينية": TYPES.manhua,
    "مانهوا صيني": TYPES.manhua,
    "مانها": TYPES.manhua,
    "chinese manhua": TYPES.manhua,
    "web novel": TYPES.webNovel,
    "web novels": TYPES.webNovel,
    "ويب نوفل": TYPES.webNovel,
    "رواية ويب": TYPES.webNovel,
    "novel": TYPES.novel,
    "novels": TYPES.novel,
    "رواية": TYPES.novel,
    "روايات": TYPES.novel,
    "light novel": TYPES.lightNovel,
    "light novels": TYPES.lightNovel,
    "لايت نوفل": TYPES.lightNovel,
    "روايات خفيفة": TYPES.lightNovel,
    "book": TYPES.book,
    "books": TYPES.book,
    "كتاب": TYPES.book,
    "كتب": TYPES.book,
    "comic": TYPES.comics,
    "comics": TYPES.comics,
    "كوميكس": TYPES.comics
  };

  var TYPE_CONFIG = {};
  var EXPANSION_FILES = {
    "مانجا": "manga", "مانهوا": "manhwa", "مانهوا صينية": "manhua", "مانها": "manhua",
    "كوميكس": "comics", "رواية": "novel", "كتاب": "book",
    "لايت نوفل": "light-novel", "ويب نوفل": "web-novel"
  };
  var bundledExpansion = new Map();
  TYPE_CONFIG[TYPES.manga] = {
    providers: ["anilist", "mangaDex"],
    anilist: { country: "JP", formats: ["MANGA"] },
    mangaDex: { originalLanguages: ["ja"] },
    seeds: ["manga", "shounen manga", "seinen manga"]
  };
  TYPE_CONFIG[TYPES.manhwa] = {
    providers: ["anilist", "mangaDex"],
    anilist: { country: "KR", formats: ["MANGA"] },
    mangaDex: { originalLanguages: ["ko"] },
    seeds: ["manhwa", "webtoon", "korean comic"]
  };
  TYPE_CONFIG[TYPES.manhua] = {
    providers: ["anilist", "mangaDex"],
    anilist: { country: "CN", formats: ["MANGA"] },
    mangaDex: { originalLanguages: ["zh", "zh-hk"] },
    seeds: ["manhua", "chinese comic"]
  };
  TYPE_CONFIG[TYPES.lightNovel] = {
    providers: ["anilist", "openLibrary", "googleBooks", "bookBrainz", "wikidata"],
    anilist: { country: "JP", formats: ["NOVEL"] },
    seeds: ["light novel", "japanese light novel"]
  };
  TYPE_CONFIG[TYPES.webNovel] = {
    providers: ["anilist", "openLibrary", "googleBooks", "bookBrainz", "wikidata"],
    anilist: { formats: ["NOVEL"] },
    seeds: ["web novel", "web fiction", "online fiction"]
  };
  TYPE_CONFIG[TYPES.novel] = {
    providers: ["openLibrary", "googleBooks", "bookBrainz", "wikidata"],
    seeds: ["fiction novel", "literary fiction", "fantasy novel"]
  };
  TYPE_CONFIG[TYPES.book] = {
    providers: ["openLibrary", "googleBooks", "bookBrainz", "wikidata"],
    seeds: ["nonfiction", "science history philosophy", "popular books"]
  };
  TYPE_CONFIG[TYPES.comics] = {
    providers: ["openLibrary", "googleBooks", "bookBrainz", "wikidata", "gcd"],
    seeds: ["comics", "comic books", "graphic novel"]
  };

  function config() {
    return Object.assign({
      enabled: true,
      autoSearch: true,
      autoWarmCurrentType: true,
      warmAllTypes: false,
      warmDelayMs: 900,
      cacheTtlMs: DEFAULT_TTL_MS,
      perPage: DEFAULT_PER_PAGE,
      minimumNewWorksPerType: DEFAULT_EXPANSION_TARGET,
      expandedPageSize: DEFAULT_EXPANSION_PAGE_SIZE,
      pagesPerWarmType: 1,
      maxCachedWorks: MAX_CACHED_WORKS,
      providers: {}
    }, global.LOREFY_REMOTE_CATALOG || {});
  }

  function safeJson(value, fallback) {
    try {
      return JSON.parse(value || "null") || fallback;
    } catch (e) {
      return fallback;
    }
  }

  function read(key, fallback) {
    try {
      return safeJson(global.localStorage && global.localStorage.getItem(key), fallback);
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      if (global.localStorage) global.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function data() {
    if (!Array.isArray(global.LorefyMangaData)) global.LorefyMangaData = [];
    return global.LorefyMangaData;
  }

  var duplicateIndex = null;
  var duplicateIndexSize = -1;

  function catalogTitleKey(work) {
    return canonical(work && work.title) + "|" + normalizeType(work && work.type);
  }

  function rebuildDuplicateIndex() {
    var records = new Map();
    var titles = new Map();
    var items = data();
    items.forEach(function (work) {
      if (!work || !work.id) return;
      records.set(String(work.id), work);
      var key = catalogTitleKey(work);
      if (!titles.has(key)) titles.set(key, []);
      titles.get(key).push(work);
    });
    duplicateIndex = { records: records, titles: titles };
    duplicateIndexSize = items.length;
    return duplicateIndex;
  }

  function currentDuplicateIndex() {
    if (!duplicateIndex || duplicateIndexSize !== data().length) return rebuildDuplicateIndex();
    return duplicateIndex;
  }

  function rememberDuplicateWorks(works) {
    if (!duplicateIndex || !works || !works.length) return;
    var storedRecords = new Map(data().slice(-works.length).map(function(work) { return [String(work && work.id), work]; }));
    (works || []).forEach(function (work) {
      if (!work || !work.id) return;
      // The updater clones provider records; index the actual catalog object.
      var stored = storedRecords.get(String(work.id)) || work;
      duplicateIndex.records.set(String(work.id), stored);
      var key = catalogTitleKey(work);
      if (!duplicateIndex.titles.has(key)) duplicateIndex.titles.set(key, []);
      duplicateIndex.titles.get(key).push(stored);
    });
    duplicateIndexSize = data().length;
  }

  function normalizeSpaces(value) {
    return String(value || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  }

  function canonical(value) {
    return normalizeSpaces(value).toLowerCase().replace(/[’'`]/g, "").replace(/[^a-z0-9\u0600-\u06ff]+/g, " ").trim();
  }

  function slug(value) {
    var text = canonical(value).replace(/[\u0600-\u06ff]+/g, "").trim();
    return (text || "work").replace(/\s+/g, "-").slice(0, 64);
  }

  function normalizeType(value) {
    var key = canonical(value);
    return TYPE_ALIASES[key] || TYPE_ALIASES[String(value || "").trim()] || TYPES.manga;
  }

  function typeConfig(type) {
    return TYPE_CONFIG[normalizeType(type)] || TYPE_CONFIG[TYPES.manga];
  }

  function ensureHttps(url) {
    url = String(url || "").trim();
    return /^http:\/\//i.test(url) ? url.replace(/^http:\/\//i, "https://") : url;
  }

  function clampRating(value) {
    value = Number(value);
    if (!Number.isFinite(value) || value <= 0) return 0;
    if (value > 10) value = value / 20;
    else if (value > 5) value = value / 2;
    return Math.max(1, Math.min(5, Math.round(value * 10) / 10));
  }

  function scoreFields(rating, type) {
    var r = clampRating(rating);
    var textType = [TYPES.webNovel, TYPES.novel, TYPES.lightNovel, TYPES.book].includes(type);
    return {
      story: Math.min(5, Math.round((r + 0.1) * 10) / 10),
      art: textType ? Math.min(5, Math.round((r + 0.05) * 10) / 10) : r,
      trans: r,
      chars: r,
      world: Math.min(5, Math.round((r + 0.1) * 10) / 10)
    };
  }

  function statusFromAniList(status) {
    status = String(status || "").toUpperCase();
    if (status === "FINISHED") return "مكتملة";
    if (status === "RELEASING") return "مستمرة";
    if (status === "NOT_YET_RELEASED") return "قادمة";
    if (status === "HIATUS" || status === "CANCELLED") return "متوقفة";
    return "";
  }

  function statusFromMangaDex(status) {
    status = String(status || "").toLowerCase();
    if (status === "completed") return "مكتملة";
    if (status === "ongoing") return "مستمرة";
    if (status === "hiatus" || status === "cancelled") return "متوقفة";
    return "";
  }

  function typeFromAniList(media, requestedType) {
    var requested = normalizeType(requestedType);
    var format = String(media && media.format || "").toUpperCase();
    var country = String(media && media.countryOfOrigin || "").toUpperCase();
    if (format === "NOVEL") return requested === TYPES.lightNovel || requested === TYPES.webNovel || requested === TYPES.novel ? requested : TYPES.lightNovel;
    if (country === "KR") return TYPES.manhwa;
    if (country === "CN" || country === "TW" || country === "HK") return TYPES.manhua;
    return requested === TYPES.comics ? TYPES.comics : TYPES.manga;
  }

  function typeFromMangaDex(item, requestedType) {
    var requested = normalizeType(requestedType);
    var lang = String(item && item.attributes && item.attributes.originalLanguage || "").toLowerCase();
    if (lang === "ko") return TYPES.manhwa;
    if (lang === "zh" || lang === "zh-hk") return TYPES.manhua;
    if (lang === "en" && requested === TYPES.comics) return TYPES.comics;
    return requested === TYPES.comics ? TYPES.comics : TYPES.manga;
  }

  function isSupportedDisplayTitle(value) {
    var title = normalizeSpaces(value);
    if (!title) return false;
    // Native provider names remain useful for matching, but Lorefy displays
    // Arabic or Latin titles only.
    if (/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/.test(title)) return false;
    return /[A-Za-z\u00c0-\u024f\u0600-\u06ff]/.test(title);
  }

  function firstSupportedTitle(title) {
    if (!title || typeof title !== "object") {
      var direct = normalizeSpaces(title);
      return isSupportedDisplayTitle(direct) ? direct : "";
    }
    var preferred = [title.ar, title.arabic, title.english, title.romaji, title.en, title.ja_ro];
    var values = Object.keys(title).map(function (key) { return title[key]; });
    return preferred.concat(values).map(normalizeSpaces).find(isSupportedDisplayTitle) || "";
  }

  function firstTitle(title) {
    return firstSupportedTitle(title);
  }

  function normalizeCachedWork(work) {
    if (!work || typeof work !== "object") return null;
    var fallback = firstSupportedTitle(work.ar) || firstSupportedTitle(work.title) || firstSupportedTitle(work.searchTitle) || firstSupportedTitle(work.titleEnglish) || firstSupportedTitle(work.english);
    if (!fallback) return null;
    var normalized = Object.assign({}, work);
    if(['BookBrainz','Wikidata','Grand Comics Database'].includes(normalized._apiSource)){normalized.st='غير معروفة';normalized.metadataOnly=true;}
    if (!isSupportedDisplayTitle(normalized.title)) normalized.title = fallback;
    if (!isSupportedDisplayTitle(normalized.ar)) normalized.ar = fallback;
    return normalized;
  }

  function altTitle(altTitles) {
    if (!Array.isArray(altTitles)) return "";
    for (var i = 0; i < altTitles.length; i++) {
      var title = firstTitle(altTitles[i]);
      if (title) return title;
    }
    return "";
  }

  function providerTitles(titles, extra) {
    var values = titles && typeof titles === 'object' ? Object.keys(titles).map(function(key) { return titles[key]; }) : [titles];
    return Array.from(new Set(values.concat(extra || []).map(normalizeSpaces).filter(Boolean)));
  }

  function arabicTitle(titles, fallback) {
    return titles.find(function(title) { return /[\u0600-\u06ff]/.test(title) && isSupportedDisplayTitle(title); }) || fallback;
  }

  function sourceLine(source, title, type) {
    return "عمل مستورد من " + source + " ضمن مكتبة " + type + ": " + title + ".";
  }

  function finishWork(work, source, sourceId) {
    var type = normalizeType(work.type);
    var rating = clampRating(work.r);
    var pop = Math.max(0, Number(work.pop) || 0);
    return Object.assign({
      ar: work.title,
      cover: "",
      coverMode: "external",
      sourceCoverUrl: "",
      r: rating,
      rSrc: rating > 0 ? source : '',
      st: "",
      ch: 0,
      vol: 0,
      pl: source,
      type: type,
      synopsis: sourceLine(source, work.title, type),
      rec: false,
      sc: {},
      prog: { ch: 0 },
      mySt: null,
      pop: pop,
      related: [],
      banner: "",
      baseRatings: Math.max(0, Number(work.baseRatings) || 0),
      baseReviews: Math.max(0, Number(work.baseReviews) || 0),
      weeklyReads: Math.max(0, Number(work.weeklyReads) || 0),
      listAdds: Math.max(0, Number(work.listAdds) || 0),
      genres: [],
      coverImage: "",
      _apiDynamic: true,
      _apiSource: source,
      _apiSourceId: String(sourceId || ""),
      _apiFetchedAt: nowIso()
    }, work);
  }

  function mapAniList(media, requestedType) {
    if (!media || !media.id) return null;
    var title = firstTitle(media.title);
    if (!title) return null;
    var type = typeFromAniList(media, requestedType);
    if (requestedType && normalizeType(requestedType) !== type && normalizeType(requestedType) !== TYPES.manga) return null;
    var author = "";
    try {
      author = media.staff && media.staff.nodes && media.staff.nodes[0] && media.staff.nodes[0].name && media.staff.nodes[0].name.full || "";
    } catch (e) {}
    var rating = clampRating(media.averageScore);
    var pop = Number(media.popularity) || Number(media.favourites) || 100;
    var titles = providerTitles(media.title, media.synonyms);
    return finishWork({
      id: "api-anilist-" + media.id + "-" + slug(title),
      malId: media.idMal || null,
      anilistId: media.id,
      isAdult: typeof media.isAdult === 'boolean' ? media.isAdult : null,
      title: title,
      ar: arabicTitle(titles, title),
      altTitles: titles.filter(function(value) { return value !== title; }),
      auth: author,
      yr: media.startDate && media.startDate.year || 0,
      sourceCoverUrl: ensureHttps(media.coverImage && (media.coverImage.large || media.coverImage.medium)),
      r: rating,
      st: statusFromAniList(media.status),
      ch: Number(media.chapters) || 0,
      vol: Number(media.volumes) || 0,
      type: type,
      synopsis: normalizeSpaces(media.description) || sourceLine("AniList", title, type),
      pop: pop,
      baseRatings: 0,
      baseReviews: Number(media.favourites) || Math.round(pop / 30),
      genres: Array.isArray(media.genres) ? media.genres.slice(0, 8) : []
    }, "AniList", media.id);
  }

  function generalBookType(subjects) {
    var text = (Array.isArray(subjects) ? subjects : []).join(" ").toLowerCase();
    if (/light novel/.test(text)) return TYPES.lightNovel;
    if (/web novel|web fiction/.test(text)) return TYPES.webNovel;
    if (/comic|graphic novel|manga/.test(text)) return TYPES.comics;
    if (/fiction|novel/.test(text) && !/non[ -]?fiction/.test(text)) return TYPES.novel;
    return TYPES.book;
  }

  function sourceBookType(subjects, requestedType) {
    if (requestedType === 'All') return generalBookType(subjects);
    var requested = normalizeType(requestedType || TYPES.book);
    // A selected tab must not turn explicit comics/fiction/nonfiction metadata
    // into a different format. Unclassified bibliographic records retain the
    // caller's scope until the source supplies stronger evidence.
    var labels = (Array.isArray(subjects) ? subjects : []).join(' ').toLowerCase();
    if (/light novel|web novel|web fiction|comic|graphic novel|manga|fiction|novel/.test(labels)) {
      return generalBookType(subjects) === requested ? requested : null;
    }
    return requested;
  }

  function mapOpenLibrary(doc, requestedType) {
    if (!doc || !doc.key || !doc.title) return null;
    var title = firstSupportedTitle(doc.title);
    if (!title) return null;
    var baseTitle = title;
    var subtitle = normalizeSpaces(doc.subtitle);
    if (subtitle && title.toLowerCase().indexOf(subtitle.toLowerCase()) < 0) title += ': ' + subtitle;
    var olid = String(doc.key).split("/").pop();
    var type = sourceBookType(doc.subject, requestedType);
    if (!type) return null;
    var cover = doc.cover_i ? "https://covers.openlibrary.org/b/id/" + doc.cover_i + "-L.jpg" : "";
    var subjects = Array.isArray(doc.subject) ? doc.subject : [];
    var rating = Number(doc.ratings_average) > 0 ? clampRating(doc.ratings_average) : 0;
    var ratingCount = Math.max(0, Number(doc.ratings_count) || 0);
    var pop = Math.max(0, Number(doc.want_to_read_count) || ratingCount);
    return finishWork({
      id: "ol-" + olid,
      openLibraryId:olid,catalogLevel:'work',sourceUrl:'https://openlibrary.org/works/'+olid,
      title: title,
      ar: title,
      altTitles: title === baseTitle ? [] : [baseTitle],
      availableLanguages: Array.isArray(doc.language) ? doc.language : [],
      auth: Array.isArray(doc.author_name) ? doc.author_name.slice(0, 2).join(", ") : "",
      yr: Number(doc.first_publish_year) || 0,
      sourceCoverUrl: cover,
      r: rating,
      rSrc: rating ? "Open Library" : "",
      st: "مكتملة",
      ch: 0,
      vol: 0,
      editionCount: Number(doc.edition_count) || 0,
      pages: Number(doc.number_of_pages_median) || 0,
      type: type,
      synopsis: "",
      pop: pop,
      baseRatings: ratingCount,
      baseReviews: 0,
      weeklyReads: 0,
      listAdds: 0,
      sc: rating ? scoreFields(rating, type) : { story: 0, art: 0, trans: 0, chars: 0, world: 0 },
      genres: subjects
    }, "Open Library", olid);
  }

  function mapGoogleBook(item, requestedType) {
    if (!item || !item.id || !item.volumeInfo || !item.volumeInfo.title) return null;
    var info = item.volumeInfo;
    var title = firstSupportedTitle(info.title);
    if (!title) return null;
    var type = sourceBookType(info.categories, requestedType);
    if (!type) return null;
    var image = info.imageLinks && (info.imageLinks.extraLarge || info.imageLinks.large || info.imageLinks.medium || info.imageLinks.thumbnail || info.imageLinks.smallThumbnail);
    var year = String(info.publishedDate || "").match(/\d{4}/);
    var rating = clampRating(info.averageRating);
    var pop = Number(info.ratingsCount) || 100;
    return finishWork({
      id: "gb-" + item.id,
      googleBooksId:String(item.id),catalogLevel:'edition',sourceUrl:'https://books.google.com/books?id='+encodeURIComponent(item.id),
      isbn13:(info.industryIdentifiers||[]).find(function(p){return p.type==='ISBN_13';})?.identifier||'',
      title: title,
      subtitle: normalizeSpaces(info.subtitle),
      publisher: normalizeSpaces(info.publisher),
      language: normalizeSpaces(info.language),
      publicationDate: normalizeSpaces(info.publishedDate),
      ar: title,
      auth: Array.isArray(info.authors) ? info.authors.slice(0, 2).join(", ") : "",
      yr: year ? Number(year[0]) : 0,
      sourceCoverUrl: ensureHttps(image),
      r: rating,
      st: "مكتملة",
      ch: 0,
      vol: 0,
      pages: Number(info.pageCount) || 0,
      type: type,
      synopsis: normalizeSpaces(info.description) || sourceLine("Google Books", title, type),
      pop: pop,
      baseRatings: Number(info.ratingsCount) || 0,
      genres: Array.isArray(info.categories) ? info.categories.slice(0, 8) : []
    }, "Google Books", item.id);
  }

  function mapMangaDex(item, requestedType) {
    if (!item || !item.id || !item.attributes) return null;
    var attrs = item.attributes;
    var title = firstTitle(attrs.title) || altTitle(attrs.altTitles);
    if (!title) return null;
    var titles = providerTitles(attrs.title, [].concat.apply([], (Array.isArray(attrs.altTitles) ? attrs.altTitles : []).map(function(value) { return providerTitles(value); })));
    var type = typeFromMangaDex(item, requestedType);
    var coverRel = Array.isArray(item.relationships) ? item.relationships.find(function (rel) { return rel.type === "cover_art" && rel.attributes && rel.attributes.fileName; }) : null;
    var cover = coverRel ? "https://uploads.mangadex.org/covers/" + item.id + "/" + coverRel.attributes.fileName + ".512.jpg" : "";
    var tags = Array.isArray(attrs.tags) ? attrs.tags.map(function (tag) {
      return tag && tag.attributes && firstTitle(tag.attributes.name);
    }).filter(Boolean).slice(0, 8) : [];
    return finishWork({
      id: "md-" + item.id,
      contentRating: String(attrs.contentRating || ''),
      title: title,
      ar: arabicTitle(titles, altTitle(attrs.altTitles) || title),
      altTitles: titles.filter(function(value) { return value !== title; }),
      auth: "",
      yr: Number(attrs.year) || 0,
      sourceCoverUrl: cover,
      r: 0,
      st: statusFromMangaDex(attrs.status),
      ch: Number(attrs.lastChapter) || 0,
      vol: Number(attrs.lastVolume) || 0,
      type: type,
      synopsis: firstTitle(attrs.description) || sourceLine("MangaDex", title, type),
      pop: 0,
      genres: tags
    }, "MangaDex", item.id);
  }

  function findDuplicateWork(work) {
    if (!work || !work.id) return null;
    var index = currentDuplicateIndex();
    var id = String(work.id);
    if (index.records.has(id)) return index.records.get(id);
    var matches = index.titles.get(catalogTitleKey(work)) || [];
    return matches.find(function (item) {
      if (global.LorefyCatalogIdentity && typeof global.LorefyCatalogIdentity.sameWork === "function") {
        return global.LorefyCatalogIdentity.sameWork(item, work, global.LorefyCatalogAliases || {});
      }
      return String(item && item.id) === id;
    });
  }

  function uniqueWorks(works) {
    if (global.LorefyCatalogIdentity && typeof global.LorefyCatalogIdentity.uniqueWorks === "function") {
      return global.LorefyCatalogIdentity.uniqueWorks(works, {
        aliases: global.LorefyCatalogAliases || (global.LorefyCatalogAliases = {})
      });
    }
    var seenIds = new Set();
    var seenTitles = new Set();
    return (Array.isArray(works) ? works : []).filter(function (work) {
      if (!work || !work.id || !work.title) return false;
      var id = String(work.id);
      var titleKey = canonical(work.title) + "|" + normalizeType(work.type);
      if (seenIds.has(id) || seenTitles.has(titleKey)) return false;
      seenIds.add(id);
      seenTitles.add(titleKey);
      return true;
    });
  }

  var cachedRaw, cachedValue, cachedPolicy;
  function cache() {
    var raw = null;
    try { raw = global.localStorage && global.localStorage.getItem(CACHE_KEY) || null; } catch (e) {}
    if (cachedValue && raw === cachedRaw && cachedPolicy === global.LorefyCatalogPolicy) return cachedValue;
    var cached = safeJson(raw, null);
    if (!cached || typeof cached !== "object" || Array.isArray(cached)) cached = {};
    cached.version = 1;
    cached.works = (Array.isArray(cached.works) ? cached.works : []).map(normalizeCachedWork).filter(function (work) {
      // Older bundles labelled 500 Open Library print novels as web novels; phones that opened that page kept them.
      if (work && work.type === TYPES.webNovel && /^ol-/.test(String(work.id))) return false;
      return work && !(global.LorefyCatalogPolicy && (global.LorefyCatalogPolicy.isExcludedWork(work) || global.LorefyCatalogPolicy.isExplicitWork(work) || global.LorefyCatalogPolicy.isAiGeneratedWork(work)));
    });
    cached.batches = cached.batches && typeof cached.batches === "object" ? cached.batches : {};
    cachedRaw = raw;
    cachedValue = cached;
    cachedPolicy = global.LorefyCatalogPolicy;
    if(raw && raw.length>MAX_CACHE_CHARS)saveCache(cached);
    return cached;
  }

  function saveCache(cached) {
    var cfg = config();
    var max = Number(cfg.maxCachedWorks) || MAX_CACHED_WORKS;
    cached.works = uniqueWorks(cached.works).slice(-max);
    cached.updatedAt = nowIso();
    var keys=Object.keys(cached.batches||{}).filter(function(key){var batch=cached.batches[key];return batch&&typeof batch==="object"&&Array.isArray(batch.ids);}).sort(function(a,b){return Date.parse(cached.batches[b].at||0)-Date.parse(cached.batches[a].at||0);}).slice(0,128);
    var batches={};keys.forEach(function(key){batches[key]=cached.batches[key];});cached.batches=batches;
    // Writing half a megabyte as text is the slow part, so it runs again only after something was dropped.
    var serialized = JSON.stringify(cached);
    while(serialized.length>MAX_CACHE_CHARS && cached.works.length){
      cached.works=cached.works.slice(Math.max(1,Math.ceil(cached.works.length/4)));
      var retained=new Set(cached.works.map(function(work){return String(work.id);}));
      Object.keys(cached.batches).forEach(function(key){
        var batch=cached.batches[key], count=(batch.ids||[]).length;batch.ids=(batch.ids||[]).filter(function(id){return retained.has(String(id));});
        if (batch.ids.length !== count) batch.incomplete = true;
        if(!batch.ids.length)delete cached.batches[key];
      });
      serialized = JSON.stringify(cached);
    }
    while(serialized.length>MAX_CACHE_CHARS && Object.keys(cached.batches).length){
      delete cached.batches[Object.keys(cached.batches).pop()];
      serialized = JSON.stringify(cached);
    }
    try { if (global.localStorage) global.localStorage.setItem(CACHE_KEY, serialized); } catch (e) {}
    cachedRaw = serialized;
    cachedValue = cached;
    cachedPolicy = global.LorefyCatalogPolicy;
  }

  function batchKey(kind, type, query, providers, page, perPage) {
    // Identifier slugs deliberately omit some scripts. Search cache identity
    // must preserve them, or unrelated Japanese/Unicode queries share a key.
    var queryKey = encodeURIComponent(normalizeSpaces(query || '').normalize('NFKC').toLowerCase());
    if (normalizeType(type) === TYPES.comics) kind += ':comics-v2';
    return [kind, normalizeType(type), queryKey, (providers || []).slice().sort().join("+"), page || 1, perPage || config().perPage || DEFAULT_PER_PAGE].join("|");
  }

  function cachedBatch(key) {
    var cfg = config();
    var ttl = Number(cfg.cacheTtlMs) || DEFAULT_TTL_MS;
    var cached = cache();
    var batch = cached.batches[key];
    if(batch&&batch.partial)ttl=Math.min(ttl,60000);
    if (!batch || batch.incomplete || !Array.isArray(batch.ids) || !Number.isFinite(Date.parse(batch.at)) || Date.now() - Date.parse(batch.at) > ttl) return null;
    var byId = new Map(cached.works.map(function (work) { return [String(work.id), work]; }));
    var works = batch.ids.map(function (id) { return byId.get(String(id)); }).filter(Boolean);
    // Eviction or an external cache edit must not make a truncated batch look
    // like a complete, fresh response for another fourteen days.
    if (works.length !== batch.ids.length) return null;
    return {works:works, errors:Array.isArray(batch.errors) ? batch.errors : [], partial:!!batch.partial};
  }

  function rememberBatch(key, works, errors) {
    var cached = cache();
    var byId = new Map(cached.works.map(function (work) { return [String(work.id), work]; }));
    // Catalog consumers may attach reading state to their live records. Keep
    // the reusable public-metadata cache detached from those mutable objects.
    var incoming = safeJson(JSON.stringify(uniqueWorks(works)), []);
    incoming.forEach(function (work) { byId.set(String(work.id), work); });
    cached.works = Array.from(byId.values());
    cached.batches[key] = { at: nowIso(), ids: uniqueWorks(works).map(function (work) { return String(work.id); }), partial:!!(errors && errors.length), errors:errors || [] };
    saveCache(cached);
  }

  function applyWorks(works, meta) {
    if (global.LorefyCatalogQuality) global.LorefyCatalogQuality.apply(works);
    var namesUpdated = 0;
    var candidates = uniqueWorks(works).filter(function (work) {
      if (global.LorefyCatalogPolicy && (global.LorefyCatalogPolicy.isExcludedWork(work) || global.LorefyCatalogPolicy.isExplicitWork(work) || global.LorefyCatalogPolicy.isAiGeneratedWork(work))) return false;
      var existing = findDuplicateWork(work);
      if (!existing) return true;
      var previous = Array.isArray(existing.altTitles) ? existing.altTitles : [];
      var names = Array.from(new Set(previous.concat([work.title, work.ar], work.altTitles || []).map(normalizeSpaces).filter(function(title) { return title && title !== existing.title; })));
      var changed = names.length !== previous.length;
      if (changed) existing.altTitles = names;
      if ((!existing.ar || existing.ar === existing.title) && /[\u0600-\u06ff]/.test(work.ar || '') && work.ar !== existing.ar) {
        existing.ar = work.ar;
        changed = true;
      }
      if (changed) { existing._indexed = false; namesUpdated++; }
      return false;
    });
    try {
      if (global.LorefyComicsTaxonomy && typeof global.LorefyComicsTaxonomy.apply === "function") global.LorefyComicsTaxonomy.apply(candidates);
    } catch (e) {}
    var summary;
    if (!candidates.length) {
      summary = { added: 0, updatedWorks: 0, removed: 0, aliases: 0 };
    } else if (global.LorefyCatalogUpdater && typeof global.LorefyCatalogUpdater.applyDelta === "function") {
      summary = global.LorefyCatalogUpdater.applyDelta({
        schema: 1,
        version: "api-" + Date.now(),
        generatedAt: nowIso(),
        upserts: candidates
      }, { cache: false, refresh: true, canonicalize: false });
    } else {
      Array.prototype.push.apply(data(), safeJson(JSON.stringify(candidates), []));
      try { if (typeof global.__lorefyIngest === "function") global.__lorefyIngest(); } catch (e) {}
      try { if (typeof global.__lorefyRefresh === "function") global.__lorefyRefresh(); } catch (e) {}
      summary = { added: candidates.length, updatedWorks: 0, removed: 0, aliases: 0 };
    }
    if (namesUpdated && !candidates.length) {
      try { if (typeof global.__lorefyIngest === 'function') global.__lorefyIngest(); } catch (e) {}
      try { if (!global.__lorefyIngestAsync && typeof global.__lorefyRefresh === 'function') global.__lorefyRefresh(); } catch (e) {}
    }
    summary.updatedWorks = (summary.updatedWorks || 0) + namesUpdated;
    rememberDuplicateWorks(candidates);
    write(STATE_KEY, Object.assign({}, state(), {
      status: "ready",
      checkedAt: nowIso(),
      lastType: meta && meta.type || "",
      lastQuery: meta && meta.query || "",
      lastAdded: candidates.length,
      cachedWorks: cache().works.length
    }));
    return Object.assign({ added: candidates.length, works: candidates }, summary || {});
  }

  function headers() {
    return { Accept: "application/json" };
  }

  function sourceError(message, status, retryAfter) {
    var error = new Error(message);
    error.status = Number(status) || 0;
    if (error.status === 429 || error.status === 503 && retryAfter) {
      var seconds = Number(retryAfter), deadline = Number.isFinite(seconds) && seconds > 0 ? Date.now() + seconds * 1000 : Date.parse(retryAfter);
      error.retryAt = Math.min(Date.now() + 300000, Math.max(Date.now() + 1000, deadline || Date.now() + 30000));
    }
    return error;
  }

  function fetchJson(url, options) {
    options = options || {};
    var controller = global.AbortController ? new global.AbortController() : null;
    var parent = options.signal, timer, cancel;
    function aborted() { var error = new Error('Catalog search cancelled'); error.name = 'AbortError'; return error; }
    var timeout = Math.max(20, Math.min(20000, Number(config().requestTimeoutMs) || 18000));
    var deadline = new Promise(function (_resolve, reject) {
      timer = global.setTimeout(function () { if (controller) controller.abort(); reject(new Error('Catalog source timeout')); }, timeout);
    });
    var cancellation = new Promise(function (_resolve, reject) {
      cancel = function () { if (controller) controller.abort(); reject(aborted()); };
      if (parent) { if (parent.aborted) cancel(); else parent.addEventListener('abort', cancel, { once: true }); }
    });
    var request = Promise.resolve().then(function () {
      if (parent && parent.aborted) throw aborted();
      var request = Object.assign({ headers: headers() }, options, controller ? { signal: controller.signal } : {});
      if (options.method === "POST" && global.LorefyDataProxy?.fetchAniList) return global.LorefyDataProxy.fetchAniList(url, request);
      return global.fetch(url, request);
    }).then(function (response) {
      if (!response.ok) throw sourceError('api catalog fetch ' + response.status, response.status, response.headers && response.headers.get('Retry-After'));
      return response.json();
    });
    return Promise.race([request, deadline, cancellation]).finally(function () {
      global.clearTimeout(timer);
      if (parent) parent.removeEventListener('abort', cancel);
    });
  }

  function enabledProvider(name) {
    var providerConfig = config().providers || {};
    if(['bookBrainz','wikidata','gcd'].includes(name)){
      var local=config().openSourcesPreview===true&&!global.Capacitor?.isNativePlatform?.()&&['localhost','127.0.0.1'].includes(global.location&&global.location.hostname);
      if(!global.LorefyOpenCatalog||(!local&&!(config().openSourcesEnabled===true&&config().openSourcesProxyUrl)))return false;
    }
    return providerConfig[name] !== false;
  }

  function proxyBase() {
    var base = String(config().proxyBaseUrl || "").trim();
    return base ? base.replace(/\/+$/, "") : "";
  }

  function providerUrl(provider, directBase, params) {
    var query = params ? params.toString() : "";
    var directUrl = directBase + (query ? "?" + query : "");
    try {
      if (global.LorefyDataProxy && typeof global.LorefyDataProxy.catalogUrl === "function") {
        return global.LorefyDataProxy.catalogUrl(provider, directUrl);
      }
    } catch (e) {}
    var base = proxyBase();
    if (base) return base + "/" + provider + (query ? "?" + query : "");
    return directUrl;
  }

  function providerPostUrl(provider, directUrl) {
    try {
      if (global.LorefyDataProxy && typeof global.LorefyDataProxy.catalogUrl === "function") {
        return global.LorefyDataProxy.catalogUrl(provider, directUrl);
      }
    } catch (e) {}
    var base = proxyBase();
    return base ? base + "/" + provider : directUrl;
  }

  function fetchAniList(query, type, page, perPage, options) {
    if (!enabledProvider("anilist")) return Promise.resolve([]);
    var cfg = typeConfig(type).anilist || {};
    var variables = {
      page: page || 1,
      perPage: perPage || config().perPage || DEFAULT_PER_PAGE,
      search: query || null,
      country: cfg.country || null,
      formats: cfg.formats || ["MANGA"],
      sort: query ? ["SEARCH_MATCH", "POPULARITY_DESC"] : ["POPULARITY_DESC", "SCORE_DESC"]
    };
    var queryText = [
      "query LorefyCatalog($page:Int,$perPage:Int,$search:String,$country:CountryCode,$formats:[MediaFormat],$sort:[MediaSort]){",
      "Page(page:$page,perPage:$perPage){media(type:MANGA,search:$search,countryOfOrigin:$country,format_in:$formats,sort:$sort,isAdult:false){",
      "id idMal isAdult title{romaji english native} synonyms coverImage{large medium} averageScore popularity favourites chapters volumes status format countryOfOrigin genres description(asHtml:false) startDate{year}",
      "staff(sort:RELEVANCE,perPage:2){nodes{name{full}}}",
      "}}}"
    ].join("");
    return fetchJson(providerPostUrl("anilist", "https://graphql.anilist.co"), {
      method: "POST",
      headers: Object.assign(headers(), { "Content-Type": "application/json" }),
      body: JSON.stringify({ query: queryText, variables: variables }),
      signal: options && options.signal
    }).then(function (json) {
      if (json && Array.isArray(json.errors) && json.errors.length) {
        var error = json.errors[0];
        throw sourceError('AniList: ' + (error.message || 'source error'), error.status);
      }
      var media = json && json.data && json.data.Page && json.data.Page.media;
      if (!Array.isArray(media)) throw new Error('AniList: invalid catalog response');
      return media.map(function (item) { return mapAniList(item, type); }).filter(Boolean);
    });
  }

  function fetchOpenLibrary(query, type, page, perPage, options) {
    if (!enabledProvider("openLibrary")) return Promise.resolve([]);
    var q = query || (typeConfig(type).seeds || ["fiction"])[0];
    if (type === TYPES.comics) {
      var literalQuery = q.replace(/([+\-!(){}\[\]^"~*?:\\/]|&&|\|\|)/g, '\\$1');
      var scopedQuery = '(' + literalQuery + ') AND (subject:comics OR subject:"graphic novels" OR subject:"comic books" OR subject:"comic strips")';
      // Preserve a long title instead of exceeding the existing gateway budget.
      q = scopedQuery.length <= 160 ? scopedQuery : literalQuery;
    }
    var params = new URLSearchParams();
    params.set("q", q);
    params.set("page", String(page || 1));
    params.set("limit", String(Math.min(100, perPage || config().perPage || DEFAULT_PER_PAGE)));
    params.set("fields", "key,title,subtitle,language,author_name,first_publish_year,cover_i,subject,ratings_average,ratings_count,want_to_read_count,edition_count,number_of_pages_median");
    return fetchJson(providerUrl("openlibrary", "https://openlibrary.org/search.json", params), {signal: options && options.signal}).then(function (json) {
      if (!json || !Array.isArray(json.docs)) throw new Error('Open Library: invalid catalog response');
      return json.docs.map(function (doc) { return mapOpenLibrary(doc, options && options.generalSearch ? "All" : type); }).filter(Boolean);
    });
  }

  function fetchGoogleBooks(query, type, page, perPage, options) {
    if (!enabledProvider("googleBooks")) return Promise.resolve([]);
    var cfg = config();
    var q = query || (typeConfig(type).seeds || ["books"])[0];
    var params = new URLSearchParams();
    params.set("q", q);
    params.set("maxResults", String(Math.min(40, perPage || cfg.perPage || DEFAULT_PER_PAGE)));
    params.set("startIndex", String(((page || 1) - 1) * Math.min(40, perPage || cfg.perPage || DEFAULT_PER_PAGE)));
    params.set("printType", type === TYPES.comics ? "all" : "books");
    params.set("projection", "lite");
    if (cfg.googleBooksApiKey) params.set("key", cfg.googleBooksApiKey);
    return fetchJson(providerUrl("googlebooks", "https://www.googleapis.com/books/v1/volumes", params), {signal: options && options.signal}).then(function (json) {
      if (!json || json.error || !Array.isArray(json.items) && json.totalItems !== 0) throw new Error('Google Books: invalid catalog response');
      return (json && json.items || []).map(function (item) { return mapGoogleBook(item, options && options.generalSearch ? "All" : type); }).filter(Boolean);
    });
  }

  function fetchMangaDex(query, type, page, perPage, options) {
    if (!enabledProvider("mangaDex")) return Promise.resolve([]);
    var cfg = typeConfig(type).mangaDex || {};
    var limit = Math.min(50, perPage || config().perPage || DEFAULT_PER_PAGE);
    var params = new URLSearchParams();
    params.set("limit", String(limit));
    params.set("offset", String(((page || 1) - 1) * limit));
    params.append("includes[]", "cover_art");
    params.append("contentRating[]", "safe");
    params.append("contentRating[]", "suggestive");
    if (query) params.set("title", query);
    else params.set("order[followedCount]", "desc");
    (cfg.originalLanguages || []).forEach(function (lang) { params.append("originalLanguage[]", lang); });
    return fetchJson(providerUrl("mangadex", "https://api.mangadex.org/manga", params), {signal: options && options.signal}).then(function (json) {
      if (!json || !Array.isArray(json.data)) throw new Error('MangaDex: invalid catalog response');
      return json.data.map(function (item) { return mapMangaDex(item, type); }).filter(Boolean);
    });
  }

  var PROVIDERS = {
    anilist: fetchAniList,
    openLibrary: fetchOpenLibrary,
    googleBooks: fetchGoogleBooks,
    mangaDex: fetchMangaDex,
    bookBrainz: function(q,t,p,n,o){return openClient(o).bookBrainz(q,o&&o.generalSearch?'All':t,p,n);},
    wikidata: function(q,t,p,n,o){return openClient(o).wikidata(q,o&&o.generalSearch?'All':t,p,n);},
    gcd: function(q,t,p,n,o){return openClient(o).gcd(q,o&&o.generalSearch?'All':t,p,n);}
  };
  var openCatalogClient;
  function openClient(options){
    if(openCatalogClient && !(options && options.signal))return openCatalogClient;
    var client=global.LorefyOpenCatalog.create({fetchJson:function(url,init){return fetchJson(url,Object.assign({},init,options && options.signal ? {signal:options.signal} : {}));},urlFor:function(provider,url){
      if(config().openSourcesEnabled&&config().openSourcesProxyUrl){
        var parsed=new URL(url),params=new URLSearchParams(parsed.search);
        if(provider==='bookbrainz')params.set('path',parsed.pathname);
        if(provider==='gcd'){params.set('q',decodeURIComponent(parsed.pathname.split('/name/')[1].replace(/\/$/,'')));}
        return String(config().openSourcesProxyUrl).replace(/\/$/,'')+'/'+provider+'?'+params;
      }
      return providerUrl(provider,url.split('?')[0],new URLSearchParams(new URL(url).search));
    }});if(!(options && options.signal))openCatalogClient=client;return client;
  }

  function chooseProviders(type, requestedProviders) {
    var providers = requestedProviders && requestedProviders.length ? requestedProviders : typeConfig(type).providers;
    return Array.from(new Set(providers.filter(function (name) { return PROVIDERS[name] && enabledProvider(name); })));
  }

  var providerCooldowns = new Map();
  function runProviders(kind, query, type, options) {
    options = options || {};
    var cfg = config();
    if (cfg.enabled === false || !global.fetch) return Promise.resolve({ added: 0, works: [], skipped: "disabled" });
    type = normalizeType(type || readRouteType() || TYPES.manga);
    var providers = chooseProviders(type, options.providers);
    if(options.signal&&options.signal.aborted || options.isCurrent&&!options.isCurrent())return Promise.resolve({works:[],providers:providers,cancelled:true});
    if(!providers.length)return Promise.resolve({works:[],providers:[],skipped:'no-providers'});
    var page = Number(options.page) || 1;
    var key = batchKey(kind, type, query, providers, page, options.perPage);
    var cached = options.force ? null : cachedBatch(key);
    if (cached) {
      var cachedSummary = applyWorks(cached.works, { type: type, query: query });
      if (cached.partial) write(STATE_KEY, Object.assign({}, state(), {status:'partial', errors:cached.errors}));
      return Promise.resolve(Object.assign(cachedSummary, { cached: true, providers: providers, providerErrors:cached.errors, type: type }));
    }
    write(STATE_KEY, Object.assign({}, state(), { status: "checking", checkedAt: nowIso(), lastType: type, lastQuery: query || "" }));
    var published = [], summaries = [];
    function current() { return !(options.signal && options.signal.aborted) && (!options.isCurrent || options.isCurrent()); }
    return Promise.all(providers.map(function (provider) {
      return Promise.resolve().then(function () {
        if (!current()) return [];
        var cooldown = providerCooldowns.get(provider);
        if (cooldown && cooldown.retryAt > Date.now()) throw cooldown;
        providerCooldowns.delete(provider);
        return PROVIDERS[provider](query, type, page, options.perPage, options);
      }).then(function (works) {
        if (!current()) return [];
        // Publish each source immediately. A slow source may enrich this batch
        // later, but it cannot hold already verified results behind Promise.all.
        if (works.length) {
          var summary = applyWorks(works, {type:type, query:query});
          summaries.push(summary);
          published = published.concat(summary.works || []);
        }
        return works;
      }).catch(function (error) {
        if (error && error.retryAt > Date.now()) providerCooldowns.set(provider, error);
        return [{_providerError:provider, error:error && error.message || String(error), status:error && error.status || 0, retryAt:error && error.retryAt || 0}];
      });
    })).then(function (groups) {
      if (!current()) return {works:[], providers:providers, cancelled:true};
      var errors = [], works = [];
      groups.forEach(function (group) { group.forEach(function (item) {
        if (item && item._providerError) errors.push(item); else works.push(item);
      }); });
      works = uniqueWorks(works);
      if (works.length || !errors.length) rememberBatch(key, works, errors);
      if (!summaries.length) applyWorks([], {type:type, query:query});
      if (errors.length) write(STATE_KEY, Object.assign({}, state(), {status:'partial', errors:errors}));
      return {added:summaries.reduce(function(total,s){return total+(s.added||0);},0), works:uniqueWorks(published),
        updatedWorks:summaries.reduce(function(total,s){return total+(s.updatedWorks||0);},0),
        removed:summaries.reduce(function(total,s){return total+(s.removed||0);},0),
        aliases:summaries.reduce(function(total,s){return total+(s.aliases||0);},0),
        providers:providers, providerErrors:errors, type:type, fetched:true};
    }).catch(function (error) {
      if (!current()) return {works:[], providers:providers, cancelled:true};
      write(STATE_KEY, Object.assign({}, state(), {status:'error', checkedAt:nowIso(), error:error && error.message || String(error)}));
      return {added:0, works:[], error:error && error.message || String(error), type:type};
    });
  }

  function search(query, type, options) {
    query = normalizeSpaces(query);
    if (!query || query.length < 2) return Promise.resolve({ added: 0, works: [], skipped: "short-query" });
    if (/^(all|الكل)$/i.test(String(type || "").trim())) {
      // Search only on demand, with at most two format jobs running together.
      var types = [TYPES.manga,TYPES.book,TYPES.comics,TYPES.manhwa,TYPES.manhua,TYPES.lightNovel,TYPES.webNovel], next = 0, results = [];
      function worker() {
        if (next >= types.length || options && (options.signal && options.signal.aborted || options.isCurrent && !options.isCurrent())) return Promise.resolve();
        var selected = types[next++];
        var jobOptions=Object.assign({},options,{generalSearch:true,providers:selected===TYPES.lightNovel||selected===TYPES.webNovel?["anilist"]:undefined});
        // General bibliographic hits can bury comics with ambiguous titles.
        // Add one scoped pass, without repeating authenticated community APIs.
        if(selected===TYPES.comics){jobOptions.generalSearch=false;jobOptions.providers=['openLibrary'];}
        if(selected===TYPES.book&&typeof global!=='undefined'&&global.LorefyOpenCatalog)jobOptions.providers=['openLibrary','googleBooks','bookBrainz','wikidata','gcd'];
        return runProviders("search-all", query, selected, jobOptions).then(function(result){results.push(result);return worker();});
      }
      return Promise.all([worker(),worker()]).then(function(){
        if(options && (options.signal && options.signal.aborted || options.isCurrent && !options.isCurrent()))return {type:type,works:[],providers:[],cancelled:true};
        return {type:type,works:uniqueWorks([].concat.apply([],results.map(function(r){return r.works||[];}))),
          providers:[].concat.apply([],results.map(function(r){return r.providers||[];})),
          providerErrors:[].concat.apply([],results.map(function(r){return r.providerErrors||[];})),
          error:results.length && results.every(function(r){return r.error;}) ? "Search providers unavailable" : undefined};
      });
    }
    return runProviders("search", query, type, options);
  }

  function expandedPageReader(type) {
    var slug = EXPANSION_FILES[type];
    if (!slug) return function (page, limit) { return fetchExpandedRemotePage(type, page, limit); };
    if (!bundledExpansion.has(slug)) {
      bundledExpansion.set(slug, fetchJson("output/api-catalog/" + slug + ".json").then(function (payload) {
        if (!Array.isArray(payload && payload.works)) throw new Error("Invalid catalog bundle");
        return payload.works.filter(function (work) {
          return !(global.LorefyCatalogPolicy && (global.LorefyCatalogPolicy.isExcludedWork(work) || global.LorefyCatalogPolicy.isExplicitWork(work) || global.LorefyCatalogPolicy.isAiGeneratedWork(work)));
        });
      }).catch(function () {
        bundledExpansion.delete(slug);
        return null;
      }));
    }
    // Each batch keeps one source for all pages. A later load may retry a failed bundle.
    var bundle = bundledExpansion.get(slug);
    return function (page, limit) {
      return bundle.then(function (works) {
        if (!works) return fetchExpandedRemotePage(type, page, limit);
        var start = (Math.max(1, Number(page) || 1) - 1) * limit;
        return { works: works.slice(start, start + limit), total: works.length, hasNext: start + limit < works.length, bundled: true };
      });
    };
  }

  function fetchExpandedRemotePage(type, page, limit) {
    var base = proxyBase();
    // A Capacitor localhost serves the packaged assets and has no catalog API.
    if (!base || (global.Capacitor?.isNativePlatform?.() && !/^https:\/\//i.test(base)) || global.document?.visibilityState === 'hidden') {
      return Promise.reject(new Error("Catalog bundle unavailable"));
    }
    var params = new URLSearchParams();
    params.set("type", normalizeType(type));
    params.set("page", String(page || 1));
    params.set("limit", String(limit || DEFAULT_EXPANSION_PAGE_SIZE));
    return fetchJson(base + "/expanded?" + params.toString());
  }

  function expansionTarget(type, options) {
    var cfg = config();
    var perType = cfg.expandedTargets && cfg.expandedTargets[normalizeType(type)];
    return Math.max(1, Number(options && options.target) || Number(perType) || Number(cfg.minimumNewWorksPerType) || DEFAULT_EXPANSION_TARGET);
  }

  function loadExpandedType(type, options) {
    options = options || {};
    type = normalizeType(type || readRouteType() || TYPES.manga);
    if (!enabledProvider("expanded")) return Promise.resolve({ added: 0, works: [], skipped: "expanded-disabled", type: type });
    var cfg = config();
    var target = expansionTarget(type, options);
    var pageSize = Math.max(1, Math.min(100, Number(options.expandedPageSize) || Number(cfg.expandedPageSize) || DEFAULT_EXPANSION_PAGE_SIZE));
    var key = batchKey("expanded", type, "", ["expanded"], 1);
    var cached = options.force ? null : cachedBatch(key);
    if (cached && cached.works.length >= target) {
      var cachedSummary = applyWorks(cached.works.slice(0, target), { type: type, query: "" });
      return Promise.resolve(Object.assign(cachedSummary, {
        cached: true,
        type: type,
        catalogWorks: cached.works.slice(0, target),
        target: target,
        coverage: cached.works.length
      }));
    }

    write(STATE_KEY, Object.assign({}, state(), { status: "expanding", checkedAt: nowIso(), lastType: type }));
    var collected = [];
    var page = 1;
    var hasNext = true;
    var totalAvailable = 0;
    var chain = Promise.resolve();
    var readPage = expandedPageReader(type);
    var maxPages = Math.ceil(target / pageSize) + 1;
    for (var index = 0; index < maxPages; index++) {
      chain = chain.then(function () {
        if (!hasNext || uniqueWorks(collected).length >= target) return null;
        var currentPage = page++;
        return readPage(currentPage, pageSize).then(function (payload) {
          var rows = payload && payload.works || [];
          totalAvailable = Number(payload && payload.total) || totalAvailable;
          hasNext = Boolean(payload && payload.hasNext);
          Array.prototype.push.apply(collected, rows);
        });
      });
    }
    return chain.then(function () {
      var works = uniqueWorks(collected).slice(0, target);
      if (works.length) rememberBatch(key, works);
      var summary = applyWorks(works, { type: type, query: "" });
      return Object.assign(summary, {
        fetched: true,
        type: type,
        catalogWorks: works,
        target: target,
        coverage: works.length,
        totalAvailable: totalAvailable
      });
    }).catch(function (error) {
      write(STATE_KEY, Object.assign({}, state(), { status: "partial", checkedAt: nowIso(), lastType: type, error: error && error.message || String(error) }));
      return { added: 0, works: [], catalogWorks: [], type: type, error: error && error.message || String(error) };
    });
  }

  function loadRemoteType(type, options) {
    options = options || {};
    type = normalizeType(type || readRouteType() || TYPES.manga);
    var seeds = options.query ? [options.query] : (typeConfig(type).seeds || [type]);
    var pages = Math.max(1, Number(options.pages) || 1);
    var chain = Promise.resolve({ added: 0, works: [] });
    seeds.slice(0, Number(options.seedCount) || 1).forEach(function (seed) {
      for (var page = 1; page <= pages; page++) {
        (function (q, p) {
          chain = chain.then(function (summary) {
            return runProviders("type", q, type, Object.assign({}, options, { page: p })).then(function (next) {
              return Object.assign({}, next, { added: (summary.added || 0) + (next.added || 0), works: (summary.works || []).concat(next.works || []) });
            });
          });
        })(seed, page);
      }
    });
    return chain;
  }

  function loadType(type, options) {
    options = options || {};
    type = normalizeType(type || readRouteType() || TYPES.manga);
    return loadExpandedType(type, options).then(function (expanded) {
      var target = expansionTarget(type, options);
      if ((expanded.catalogWorks || []).length >= target || expanded.cached || options.expandedOnly) return expanded;
      return loadRemoteType(type, options).then(function (remote) {
        return Object.assign({}, remote, {
          added: (expanded.added || 0) + (remote.added || 0),
          works: (expanded.works || []).concat(remote.works || []),
          expanded: expanded
        });
      });
    });
  }

  function loadAllTypes(options) {
    options = options || {};
    var cfg = config();
    var types = options.types || Object.values(TYPES);
    var delay = Number(options.delayMs != null ? options.delayMs : cfg.warmDelayMs) || 0;
    var chain = Promise.resolve({ added: 0, works: [] });
    types.forEach(function (type) {
      chain = chain.then(function (summary) {
        return wait(delay).then(function () {
          return loadType(type, Object.assign({}, options, { pages: options.pages || cfg.pagesPerWarmType || 1 })).then(function (next) {
            return Object.assign({}, next, { added: (summary.added || 0) + (next.added || 0), works: (summary.works || []).concat(next.works || []) });
          });
        });
      });
    });
    return chain;
  }

  function wait(ms) {
    return new Promise(function (resolve) { global.setTimeout(resolve, ms); });
  }

  function readRouteType() {
    try {
      var raw = new URLSearchParams(global.location && global.location.search || "").get("type");
      return !raw || /^(all|الكل)$/i.test(raw.trim()) ? "All" : normalizeType(raw);
    } catch (e) {
      return TYPES.manga;
    }
  }

  function readRouteSearch() {
    try {
      return normalizeSpaces(new URLSearchParams(global.location && global.location.search || "").get("search") || "");
    } catch (e) {
      return "";
    }
  }

  var inputTimer = null;
  var inputController = null;
  var inputEpoch = 0;
  function cancelInputSearch() {
    global.clearTimeout(inputTimer);
    inputTimer = null;
    inputEpoch++;
    if (inputController) inputController.abort();
    inputController = null;
  }
  function notifyInputSearch(query,type,status){
    if(global.dispatchEvent&&global.CustomEvent)global.dispatchEvent(new global.CustomEvent("lorefy:catalog-remote-search",{detail:{query:query,type:type,status:status}}));
  }
  function bindSearchInputs() {
    if (!global.document || !global.document.addEventListener) return;
    if (global.addEventListener) {
      global.addEventListener("popstate", cancelInputSearch);
      global.addEventListener("lorefy:route-change", cancelInputSearch);
      global.addEventListener("lorefy:routechange", cancelInputSearch);
    }
    function handleCatalogInput(event) {
      if (!config().autoSearch) return;
      var target = event && event.target;
      // Only the work catalog search opts into remote enrichment. Drafts and
      // local character/user searches must never leave the device this way.
      if (!target || target.tagName !== "INPUT" || !target.closest ||
          !target.closest(".lf-search-box, [data-lorefy-catalog-search]")) return;
      cancelInputSearch();
      if(target.closest("[data-lorefy-search-local]"))return;
      var value = normalizeSpaces(target.value || "");
      if (value.length < 3) return;
      var host=target.closest("[data-lorefy-catalog-search]"), explicitType=host&&host.getAttribute&&host.getAttribute("data-lorefy-catalog-search");
      var type = explicitType ? (/^(all|الكل)$/i.test(explicitType) ? "All" : normalizeType(explicitType)) : readRouteType();
      var epoch = inputEpoch;
      function current(){return epoch === inputEpoch && !target.closest("[data-lorefy-search-local]")&&target.isConnected&&normalizeSpaces(target.value||"")===value&&(explicitType?host.getAttribute("data-lorefy-catalog-search")===explicitType:type===readRouteType());}
      notifyInputSearch(value,type,"searching");
      inputTimer = global.setTimeout(function () {
        inputTimer = null;
        if (!current()) return;
        inputController = global.AbortController ? new global.AbortController() : null;
        search(value, type, {isCurrent:current, signal:inputController && inputController.signal}).then(function(result){
          if(!current() || result && result.cancelled)return;
          var failed=result&&(result.error||result.providerErrors&&result.providers&&result.providers.length&&result.providerErrors.length===result.providers.length);
          notifyInputSearch(value,type,failed?"error":result&&result.providerErrors&&result.providerErrors.length?"partial":"ready");
        }).catch(function(){if(current())notifyInputSearch(value,type,"error");});
      }, SEARCH_DEBOUNCE_MS);
    }
    global.document.addEventListener("input", handleCatalogInput, true);
    // The lazy module may finish loading after the reader has already typed.
    var existing=global.document.querySelector&&global.document.querySelector('.lf-search-box input,[data-lorefy-catalog-search] input,input[data-lorefy-catalog-search]');
    if(existing&&existing.value)handleCatalogInput({target:existing});
  }

  function hookHistory() {
    if (!global.history || global.history.__lorefyApiHooked) return;
    ["pushState", "replaceState"].forEach(function (method) {
      var original = global.history[method];
      if (typeof original !== "function") return;
      global.history[method] = function () {
        var result = original.apply(this, arguments);
        scheduleRouteLoad();
        return result;
      };
    });
    global.history.__lorefyApiHooked = true;
  }

  var routeTimer = null, warmedAt = {}, WARM_INTERVAL_MS = 10 * 60 * 1000;
  function scheduleRouteLoad() {
    var active=global.document&&global.document.querySelector&&global.document.querySelector('.lf-search-box input,[data-lorefy-catalog-search] input,input[data-lorefy-catalog-search]');
    if(active&&normalizeSpaces(active.value||'').length>=3&&active.closest&&!active.closest('[data-lorefy-search-local]'))return;
    cancelInputSearch();
    var cfg = config();
    if (!cfg.autoWarmCurrentType) return;
    global.clearTimeout(routeTimer);
    routeTimer = global.setTimeout(function () {
      var q = readRouteSearch();
      var type = readRouteType();
      // One warm-up per type every ten minutes: a batch too big for the cache stays "incomplete",
      // so warming on every screen change re-fetched it and rewrote ~500 KB of storage each time.
      var warmKey = String(type || ''), now = Date.now();
      var warm = now - (warmedAt[warmKey] || 0) < WARM_INTERVAL_MS ? Promise.resolve() : (warmedAt[warmKey] = now, loadType(type, { expandedOnly: true }).catch(function (error) { delete warmedAt[warmKey]; throw error; }));
      warm.then(function () {
        if (q) return search(q, type);
        return null;
      }).catch(function () {});
    }, 800);
  }

  function applyCached(type) {
    var cached = cache();
    type = normalizeType(type || readRouteType() || TYPES.manga);
    var works = cached.works.filter(function (work) { return normalizeType(work && work.type) === type; });
    if (works.length) applyWorks(works, { type: type, query: "" });
    return works.length;
  }

  function state() {
    var cached = cache();
    return Object.assign({
      status: "idle"
    }, read(STATE_KEY, {}), {
      cachedWorks: cached.works.length,
      batches: Object.keys(cached.batches).length,
      types: Object.values(TYPES)
    });
  }

  var bootstrapStarted = false;
  var bootstrapTimer = null;

  function startAfterCatalog() {
    if (bootstrapStarted || config().enabled === false) return;
    bootstrapStarted = true;
    if (bootstrapTimer) {
      global.clearTimeout(bootstrapTimer);
      bootstrapTimer = null;
    }
    scheduleRouteLoad();
    if (config().warmAllTypes) {
      var cfg = config();
      var target = Math.max(1, Number(cfg.baselineWarmTarget) || 100);
      wait(Number(cfg.warmDelayMs) || 1000).then(function () {
        return loadAllTypes({
          target: target,
          pages: cfg.pagesPerWarmType || 1,
          seedCount: 1,
          delayMs: cfg.baselineWarmDelayMs || 220
        });
      }).catch(function () {});
    }
  }

  function start() {
    if (config().enabled === false) return;
    try { applyCached(readRouteType()); } catch (e) {}
    bindSearchInputs();
    hookHistory();
    global.addEventListener("lorefy:catalog-ready", function () {
      duplicateIndex = null;
      duplicateIndexSize = -1;
      startAfterCatalog();
    });
    if (global.__lorefyCatalogReady) startAfterCatalog();
    else {
      // Older browsers that cannot create a worker still get their API
      // additions after the fallback loader has had time to run.
      bootstrapTimer = global.setTimeout(startAfterCatalog, 15000);
    }
  }

  // Live works pass the catalog policy and join the catalog, so they open like any other work.
  function adoptWorks(works, source) {
    var policy = global.LorefyCatalogPolicy;
    var kept = works.filter(function (work) {
      return work && !(policy && (policy.isExcludedWork(work) || policy.isExplicitWork(work) || policy.isAiGeneratedWork(work)));
    });
    applyWorks(kept, { source: source });
    return kept;
  }

  // Home rails: AniList titles trending now ("trending") or started in the last nine months ("fresh").
  // About 9 in 10 titles match the reading types picked at sign-up. The works join the catalog so
  // they open like any other; each list is kept for six hours, so the rails change through the day.
  var HOME_RAIL_KEY = "lorefy.home.rails.v2", HOME_RAIL_TTL = 6 * 3600000, homeRailJobs = {};
  // AniList has no novels, books or comics from outside Asia: Open Library's live trending list covers them.
  var BOOK_RAILS = {};
  BOOK_RAILS[TYPES.novel] = "subject:fiction";
  BOOK_RAILS[TYPES.book] = "subject:nonfiction";
  // Open Library's comics subject, minus manga, which has its own AniList lists.
  BOOK_RAILS[TYPES.comics] = 'subject:"comic books, strips, etc" -subject:manga';
  function railFilters(picked) {
    var seen = {}, out = [];
    picked.forEach(function (type) {
      var cfg = BOOK_RAILS[type] ? { book: type } : TYPE_CONFIG[type] && TYPE_CONFIG[type].anilist;
      if (!cfg) return;
      var key = cfg.book || (cfg.country || "") + "|" + (cfg.formats || []).join(",");
      if (!seen[key]) { seen[key] = 1; out.push(cfg); }
    });
    return out;
  }
  // An expired list is returned at once; onFresh(rows) then delivers the new one.
  function homeRail(kind, onFresh) {
    if (kind !== "trending" && kind !== "fresh") return Promise.reject(new Error("Unknown rail"));
    if (!enabledProvider("anilist")) return Promise.resolve([]);
    var mixer = global.LorefyTasteMix, picked = mixer ? mixer.saved() : new Set(), filters = railFilters(picked);
    var slot = kind + ":" + filters.map(function (cfg) { return cfg.book || (cfg.country || "") + (cfg.formats || []).join(""); }).sort().join(",");
    var cached = read(HOME_RAIL_KEY, {}) || {}, entry = cached[slot];
    function ready(rows) {
      var works = adoptWorks(rows.map(function (row) { return row.work; }), "home-rail");
      return rows.filter(function (row) { return works.indexOf(row.work) !== -1; }).map(function (row) {
        var existing = findDuplicateWork(row.work);
        return { work: existing || row.work, start: row.start, genres: row.work.genres || [] };
      });
    }
    if (entry && Date.now() - entry.at < HOME_RAIL_TTL && Array.isArray(entry.rows)) return Promise.resolve(ready(entry.rows));
    function staleFirst(job) {
      if (!onFresh || !entry || !Array.isArray(entry.rows)) return job;
      job.then(onFresh, function () {});
      return Promise.resolve(ready(entry.rows));
    }
    if (homeRailJobs[slot]) return staleFirst(homeRailJobs[slot]);
    var since = new Date(Date.now() - 270 * 86400000), sinceInt = since.getFullYear() * 10000 + (since.getMonth() + 1) * 100 + since.getDate();
    var queryText = "query LorefyHomeRail($status:MediaStatus,$since:FuzzyDateInt,$sort:[MediaSort],$country:CountryCode,$formats:[MediaFormat]){" +
      "Page(page:1,perPage:18){media(type:MANGA,status:$status,startDate_greater:$since,sort:$sort,countryOfOrigin:$country,format_in:$formats,isAdult:false){" +
      "id idMal isAdult title{romaji english native} synonyms coverImage{large medium} " +
      "averageScore popularity favourites chapters volumes status format countryOfOrigin genres description(asHtml:false) startDate{year month day} " +
      "staff(sort:RELEVANCE,perPage:2){nodes{name{full}}}}}}";
    function books(type) {
      // Open Library ranks by reading activity over recent days, so this list moves daily.
      var year = new Date().getFullYear(), params = new URLSearchParams();
      params.set("q", BOOK_RAILS[type] + (kind === "fresh" ? " first_publish_year:[" + (year - 1) + " TO " + year + "]" : ""));
      params.set("sort", "trending");
      params.set("limit", "24");
      params.set("fields", "key,title,subtitle,language,author_name,first_publish_year,cover_i,subject,ratings_average,ratings_count,want_to_read_count,edition_count,number_of_pages_median");
      return fetchJson(providerUrl("openlibrary", "https://openlibrary.org/search.json", params)).then(function (json) {
        if (!json || !Array.isArray(json.docs)) throw new Error("Open Library: invalid rail response");
        return json.docs.filter(function (doc) { return doc.cover_i; }).map(function (doc) {
          var work = mapOpenLibrary(doc, type);
          return work && { work: work, start: { year: work.yr }, picked: true };
        }).filter(Boolean);
      });
    }
    function query(cfg) {
      if (cfg && cfg.book) return enabledProvider("openLibrary") ? books(cfg.book) : Promise.resolve([]);
      // Unused filters are left out: AniList rejects an explicit null date filter.
      var variables = kind === "trending"
        ? { sort: ["TRENDING_DESC"] }
        : { status: "RELEASING", since: sinceInt, sort: ["POPULARITY_DESC"] };
      if (cfg && cfg.country) variables.country = cfg.country;
      if (cfg && cfg.formats) variables.formats = cfg.formats;
      return fetchJson(providerPostUrl("anilist", "https://graphql.anilist.co"), {
        method: "POST",
        headers: Object.assign(headers(), { "Content-Type": "application/json" }),
        body: JSON.stringify({ query: queryText, variables: variables })
      }).then(function (json) {
        var media = json && json.data && json.data.Page && json.data.Page.media;
        if (!Array.isArray(media)) throw new Error("AniList: invalid rail response");
        return media.map(function (item) {
          var work = mapAniList(item), start = item.startDate || {};
          // AniList sometimes returns an old series despite startDate_greater.
          if (variables.since && (start.year || 0) * 10000 + (start.month || 0) * 100 + (start.day || 0) < variables.since) return null;
          return work && { work: work, start: start, picked: !!cfg };
        }).filter(Boolean);
      });
    }
    var failed = false;
    var job = homeRailJobs[slot] = Promise.all([query(null)].concat(filters.map(function (cfg) {
      return query(cfg).catch(function () { failed = true; return []; });
    }))).then(function (lists) {
      var general = lists[0], mine = [], ids = {};
      // Alternate between the picked types so one type does not fill the rail.
      for (var i = 0; i < 18; i++) lists.slice(1).forEach(function (list) { if (list[i]) mine.push(list[i]); });
      var rows = mine.concat(general).filter(function (row) {
        var id = row.work.id;
        return ids[id] ? false : (ids[id] = true);
      });
      if (mine.length && mixer) rows = mixer.mix(rows, function (row) { return row.picked ? "picked" : ""; }, ["picked"], 18);
      else rows = rows.slice(0, 18);
      // A list missing one of the picked types is shown but not kept, so the next visit asks again.
      if (!failed) {
        var store = read(HOME_RAIL_KEY, {}) || {};
        store[slot] = { at: Date.now(), rows: rows };
        write(HOME_RAIL_KEY, store);
      }
      return ready(rows);
    }).catch(function (error) {
      // An old list beats an empty rail when AniList is unreachable.
      if (entry && Array.isArray(entry.rows)) return ready(entry.rows);
      throw error;
    }).finally(function () { delete homeRailJobs[slot]; });
    return staleFirst(job);
  }

  // Explore lists ranked by the sources' own live numbers: AniList trending, score and start date;
  // Open Library reading activity, ratings and publication year. Each page is kept for six hours.
  var EXPLORE_KEY = "lorefy.explore.live.v1", EXPLORE_TTL = 6 * 3600000, explorePages = {}, exploreJobs = {};
  var EXPLORE_PAGE = 50;
  function live(works) {
    return adoptWorks(works, "explore").map(function (work) { return findDuplicateWork(work) || work; });
  }
  function exploreList(spec, sort, page) {
    spec = typeof spec === "string" ? { type: spec } : spec || {};
    var type = normalizeType(spec.type || TYPES.comics), publisher = String(spec.publisher || "");
    sort = sort === "rating" || sort === "newest" ? sort : "popular";
    page = Math.max(1, Number(page) || 1);
    var slot = [type, publisher, sort, page].join("|"), saved = explorePages[slot];
    if (!saved) {
      var store = read(EXPLORE_KEY, {}) || {};
      saved = store[slot];
    }
    if (saved && Date.now() - saved.at < EXPLORE_TTL) return Promise.resolve({ works: live(saved.works), more: saved.more });
    // A list up to three days old is shown at once and replaced for the next visit.
    function staleFirst(job) {
      if (!saved || Date.now() - saved.at > 3 * 86400000) return job;
      job.catch(function () {});
      return Promise.resolve({ works: live(saved.works), more: saved.more });
    }
    if (exploreJobs[slot]) return staleFirst(exploreJobs[slot]);
    var year = new Date().getFullYear(), job;
    if (publisher || BOOK_RAILS[type]) {
      if (!enabledProvider("openLibrary")) return Promise.resolve({ works: [], more: false });
      var q = publisher ? 'publisher:"' + publisher.replace(/"/g, "") + '" (subject:comics OR subject:"bandes dessinées")' : BOOK_RAILS[type];
      // Comics get fewer ratings on Open Library than novels; both thresholds keep one-vote scores out.
      if (sort === "rating") q += " ratings_count:[" + (publisher || type === TYPES.comics ? 10 : 25) + " TO *]";
      if (sort === "newest") q += " first_publish_year:[" + (year - 2) + " TO " + year + "]";
      // Only works with a cover, so every page is full and no placeholder art appears.
      q += " cover_i:[1 TO *]";
      var params = new URLSearchParams();
      params.set("q", q);
      params.set("sort", sort === "rating" ? "rating" : "trending");
      params.set("page", String(page));
      params.set("limit", String(EXPLORE_PAGE));
      params.set("fields", "key,title,subtitle,language,author_name,first_publish_year,cover_i,subject,ratings_average,ratings_count,want_to_read_count,edition_count,number_of_pages_median");
      job = fetchJson(providerUrl("openlibrary", "https://openlibrary.org/search.json", params)).then(function (json) {
        if (!json || !Array.isArray(json.docs)) throw new Error("Open Library: invalid explore response");
        return {
          works: json.docs.filter(function (doc) { return doc.cover_i; }).map(function (doc) { return mapOpenLibrary(doc, publisher ? TYPES.comics : type); }).filter(Boolean),
          more: page * EXPLORE_PAGE < Number(json.numFound || json.num_found || 0)
        };
      });
    } else {
      var cfg = TYPE_CONFIG[type] && TYPE_CONFIG[type].anilist;
      // AniList lists no Korean or Chinese web novels; its novels are Japanese light novels.
      if (!cfg || type === TYPES.webNovel || !enabledProvider("anilist")) return Promise.resolve({ works: [], more: false });
      // Unused filters are left out: AniList rejects explicit null filters.
      var variables = { page: page, perPage: EXPLORE_PAGE, sort: sort === "rating" ? ["SCORE_DESC"] : ["TRENDING_DESC", "POPULARITY_DESC"] };
      if (cfg.country) variables.country = cfg.country;
      if (cfg.formats) variables.formats = cfg.formats;
      // A high score from a handful of readers is not a real ranking.
      if (sort === "rating") variables.minPop = 2000;
      if (sort === "newest") { var since = new Date(Date.now() - 365 * 86400000); variables.since = since.getFullYear() * 10000 + (since.getMonth() + 1) * 100 + since.getDate(); }
      var queryText = "query LorefyExplore($page:Int,$perPage:Int,$sort:[MediaSort],$country:CountryCode,$formats:[MediaFormat],$minPop:Int,$since:FuzzyDateInt){" +
        "Page(page:$page,perPage:$perPage){pageInfo{hasNextPage}media(type:MANGA,sort:$sort,countryOfOrigin:$country,format_in:$formats,popularity_greater:$minPop,startDate_greater:$since,isAdult:false){" +
        "id idMal isAdult title{romaji english native} synonyms coverImage{large medium} averageScore popularity favourites chapters volumes status format countryOfOrigin genres description(asHtml:false) startDate{year month day} " +
        "staff(sort:RELEVANCE,perPage:2){nodes{name{full}}}}}}";
      job = fetchJson(providerPostUrl("anilist", "https://graphql.anilist.co"), {
        method: "POST",
        headers: Object.assign(headers(), { "Content-Type": "application/json" }),
        body: JSON.stringify({ query: queryText, variables: variables })
      }).then(function (json) {
        var data = json && json.data && json.data.Page;
        if (!data || !Array.isArray(data.media)) throw new Error("AniList: invalid explore response");
        return { works: data.media.map(function (item) { return mapAniList(item, type); }).filter(Boolean), more: !!(data.pageInfo && data.pageInfo.hasNextPage) };
      });
    }
    exploreJobs[slot] = job = job.then(function (result) {
      var entry = { at: Date.now(), works: result.works, more: result.more };
      explorePages[slot] = entry;
      // Only first pages persist; later pages are cheap to ask again and would fill storage.
      if (page === 1) {
        var store = read(EXPLORE_KEY, {}) || {};
        store[slot] = entry;
        // Keep the eight most recent lists so storage stays small.
        Object.keys(store).sort(function (a, b) { return store[b].at - store[a].at; }).slice(8).forEach(function (key) { delete store[key]; });
        write(EXPLORE_KEY, store);
      }
      return { works: live(result.works), more: result.more };
    }).catch(function (error) {
      if (saved) return { works: live(saved.works), more: saved.more };
      throw error;
    }).finally(function () { delete exploreJobs[slot]; });
    return staleFirst(job);
  }

  global.LorefyApiCatalog = {
    exploreList: exploreList,
    homeRail: homeRail,
    CACHE_KEY: CACHE_KEY,
    STATE_KEY: STATE_KEY,
    TYPES: TYPES,
    normalizeType: normalizeType,
    search: search,
    loadExpandedType: loadExpandedType,
    loadType: loadType,
    loadAllTypes: loadAllTypes,
    applyCached: applyCached,
    state: state,
    mapOpenLibrary: mapOpenLibrary
  };

  if (global.document && global.document.readyState === "loading") {
    global.document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})(typeof window !== "undefined" ? window : this);
