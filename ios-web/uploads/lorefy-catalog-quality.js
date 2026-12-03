(function (global) {
  'use strict';

  // Sources mix Arabic, English and placeholder values; unknown stays empty, never "completed".
  function publicationStatus(value) {
    var status = String(value || '').trim().toLowerCase();
    if (/^(?:مكتملة?|completed?|finished)$/.test(status)) return 'مكتملة';
    if (/^(?:مستمرة?|ongoing|publishing|releasing)$/.test(status)) return 'مستمرة';
    if (/^(?:متوقفة?|(?:on )?hiatus|paused|stalled|cancelled|canceled|discontinued)$/.test(status)) return 'متوقفة';
    if (/^(?:قادمة|upcoming|not_yet_released)$/.test(status)) return 'قادمة';
    return '';
  }

  // Chapter metadata carries a dated provider status (Vagabond: MAL "On Hiatus", catalog said ongoing).
  function statusFor(work, chapterData) {
    var chapter = chapterData && chapterData[work.id];
    var verified = chapter && !/freewebnovel/i.test(String(chapter.source || '')) && publicationStatus(chapter.status);
    return verified || publicationStatus(work.st);
  }

  function apply(records) {
    records = Array.isArray(records) ? records : [];
    var corrected = 0;
    var comics = global.LorefyComicsTaxonomy;
    if (comics && typeof comics.apply === 'function') comics.apply(records);
    if (global.LorefyEditorialCatalog) global.LorefyEditorialCatalog.apply(records);
    if (global.LorefyCatalogPolicy) global.LorefyCatalogPolicy.filterInPlace(records);
    records.forEach(function (work) {
      if (!work || typeof work !== 'object') return;
      // Manhua is Chinese and keeps its own name; manhwa (مانهوا) is Korean.
      if (/^(?:مانهوا صيني|مانهوا صينية|مانهوا صينيّة|manhua)$/i.test(String(work.type || ''))) {
        work.type = 'مانها';
        work._indexed = false;
        corrected += 1;
      }
      if (work.type === 'مانها') ['synopsis', 'synopsisAr'].forEach(function (field) {
        if (typeof work[field] === 'string') work[field] = work[field].replace(/مانهوا صيني(?:ّ?ة)?/g, 'مانها صينية');
      });
      work.st = statusFor(work, global.LorefyChapterData);
      // No catalog source reports Lorefy reading activity; these were made up.
      work.weeklyReads = 0;
      work.listAdds = 0;
      var id = String(work.id || '');
      // Imported scores match the source on checked titles (Monster: MAL 9.15 -> 4.6).
      if (Number(work.r) > 0 && !String(work.rSrc || '').trim()) {
        if (/^mal-/i.test(id)) work.rSrc = 'MyAnimeList';
        else if (/^(?:api-)?anilist-/i.test(id)) work.rSrc = 'AniList';
      }
      var mangaDex = /^md-/i.test(id) || /mangadex/i.test(String(work._apiSource || work.pl || ''));
      // Curated and featured novels carry invented scores that fall in fixed steps.
      var unattributedWebNovel = /^(?:fwn-novel-|fwn-featured-|wn-|n-)/i.test(id) && !String(work.rSrc || '').trim();
      if (mangaDex || unattributedWebNovel) {
        ['r', 'pop', 'baseRatings', 'baseReviews', 'weeklyReads', 'listAdds'].forEach(function (field) { work[field] = 0; });
        work.rSrc = '';
        work.sc = {};
        work.rec = false;
        work._catalogEstimated = true;
        work._catalogEstimatedEngagement = true;
      }
      // FreeWebNovel republishes novels without rights: keep the bibliographic facts only.
      // Jarir store product photos are not licensed for reuse either (owner decision 2026-12-03).
      if (/freewebnovel/i.test(String(work.pl || ''))) work.pl = '';
      ['sourceCoverUrl', 'cover', 'coverImage'].forEach(function (field) {
        if (/^https?:\/\/(?:[^/]*\.)?(?:freewebnovel\.com|jarir\.com)\//i.test(String(work[field] || ''))) work[field] = '';
      });
      if (/listed on FreeWebNovel/i.test(String(work.synopsis || ''))) work.synopsis = '';
      var openLibrary = /^(?:ol-|ol_)/i.test(String(work.id || '')) || /open library/i.test(String(work.pl || ''));
      var declaredEstimate = /^(?:تقدير(?: Lorefy)?|estimate(?:d)?(?: Lorefy)?|synthetic)$/i.test(String(work.rSrc || '').trim());
      var estimated = declaredEstimate || (openLibrary && !work.rSrc);
      if (openLibrary) {
        ['pop', 'baseRatings', 'baseReviews', 'weeklyReads', 'listAdds'].forEach(function (field) { work[field] = 0; });
        if (work.sc && typeof work.sc === 'object') {
          Object.keys(work.sc).forEach(function (field) { work.sc[field] = 0; });
        }
        work.rec = false;
        work._catalogEstimatedEngagement = true;
      }
      if (estimated) {
        ['r', 'pop', 'baseRatings', 'baseReviews', 'weeklyReads', 'listAdds'].forEach(function (field) { work[field] = 0; });
        work.rSrc = '';
        work.sc = {};
        work.rec = false;
        work._catalogEstimated = true;
        work._catalogEstimatedEngagement = true;
        corrected += 1;
      }
      if (openLibrary && (/This Lorefy entry includes source rating, reading progress, lists, reviews, and community discovery\./i.test(String(work.synopsis || '')) ||
        /^«[^»]+» (?:عمل مصوّر|رواية|كتاب|مانجا|مانهوا)/.test(String(work.synopsis || '')))) {
        work.synopsis = '';
      }
      if (/\.\s*متاح ضمن فهرس مكتبة جرير في تصنيف [^.]+\.$/.test(String(work.synopsis || ''))) work.synopsis = '';
      if (global.LorefyBibliographicOverrides && global.LorefyBibliographicOverrides.apply(work)) corrected += 1;
    });
    return corrected;
  }

  var corrected = apply(global.LorefyMangaData);

  global.LorefyCatalogQuality = {
    schema: 1,
    version: '2026-12-03-catalog-status-v9',
    correctedSyntheticRatings: corrected,
    statusFor: statusFor,
    apply: apply
  };
})(window);
