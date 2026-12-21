(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.LorefyExploreStudio = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';

  function SearchSuggestions(props) {
    var state = props.state || {}, query = String(props.query || '').trim();
    function typeKey(type) { return root.LorefyCatalogPlan.normalizeSearchType(type); }
    if (!query || state.searching || state.searchError || state.searchQuery !== query
      || typeKey(state.searchType) !== typeKey(props.type) || !Array.isArray(state.suggestions) || !state.suggestions.length) return null;
    var h = root.React.createElement, en = props.language === 'en';
    return h('section', {className:'lf-search-suggestions', 'aria-label':en ? 'Suggested searches' : 'اقتراحات البحث'},
      h('p', null, en ? 'Did you mean?' : 'هل تقصد؟'),
      h('div', null, state.suggestions.slice(0, 3).map(function (text) {
        return h('button', {key:text, type:'button', dir:'auto', onClick:function () { props.onChoose(text); }}, text);
      })));
  }

  function count(value) { return Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0; }
  function first(value, keys) {
    for (var i = 0; i < keys.length; i++) if (count(value && value[keys[i]])) return count(value[keys[i]]);
    return 0;
  }
  function readingSnapshot(work, progress, totals) {
    work = work || {}; totals = totals || {};
    progress = typeof progress === 'number' ? {chapter: progress} : progress || {};
    var page = count(progress.page), chapter = count(progress.chapter != null ? progress.chapter : progress.ch);
    var pages = first(totals, ['page']) || first(work, ['pages', 'pageCount', 'totalPages']);
    var chapters = first(totals, ['chapter']) || first(work, ['ch', 'chapters', 'chapterCount', 'totalChapters']);
    var text = /^(Book|Novel|كتاب|رواية)$/i.test(work.type || '');
    var unit = text && (pages || page) ? 'page' : chapters || chapter ? 'chapter' : text ? 'page' : 'chapter';
    var current = unit === 'page' ? page : chapter, total = unit === 'page' ? pages : chapters;
    var ongoing = typeof totals.ongoing === 'boolean' ? totals.ongoing : /مستمر|ongoing|publishing/i.test(work.st || work.status || '');
    return {unit: unit, current: current, total: total, percent: total ? Math.min(100, Math.round(current / total * 100)) : null, ongoing: ongoing};
  }
  function readingItems(library, progress, getWork, getTotals) {
    return Object.keys(library || {}).filter(function (id) {
      return /^(أقرأ حالياً|reading)$/i.test(library[id]);
    }).map(function (id) {
      var work = getWork(id);
      return work && {work: work, snapshot: readingSnapshot(work, (progress || {})[id], getTotals && getTotals(work))};
    }).filter(Boolean);
  }
  function normalized(value) { return String(value || '').trim().toLowerCase(); }
  function formatKey(value) {
    var key=normalized(value), types={all:'الكل',manga:'مانجا',manhwa:'مانهوا',manhua:'مانها',comics:'كوميكس',novel:'رواية',book:'كتاب','light novel':'لايت نوفل','web novel':'ويب نوفل','مانهوا صينية':'مانها','مانهوا صيني':'مانها'};
    return types[key] || key;
  }
  var COLLECTIONS = [
    ['manga-worlds','مانجا','مغامرات بين الصفحات','Adventures between pages','خيال وأكشن وعوالم مختلفة','Fantasy, action and different worlds'],
    ['manga-mystery','مانجا','ألغاز تبقيك مستيقظًا','Mysteries to keep you reading','غموض وحكايات نفسية','Mystery and psychological stories'],
    ['manga-life','مانجا','حياة وعلاقات وأحلام','Life, relationships and dreams','دراما وكوميديا وقصص إنسانية','Drama, comedy and human stories'],
    ['manhwa-worlds','مانهوا','أبواب إلى عوالم أخرى','Doors to other worlds','مغامرات وخيال من سلاسل مختلفة','Adventure and fantasy across different series'],
    ['manhwa-mystery','مانهوا','كل صفحة تخفي سرًا','Every page hides a secret','ألغاز وصراعات نفسية','Mysteries and psychological conflicts'],
    ['manhwa-life','مانهوا','بين الضحك والدراما','Between comedy and drama','علاقات وحكايات قريبة من الحياة','Relationships and stories close to life'],
    ['manhua-worlds','مانها','رحلات القوة والخيال','Journeys of power and imagination','عوالم صينية ومغامرات متنوعة','Chinese worlds and varied adventures'],
    ['manhua-mystery','مانها','وجوه وأسرار','Faces and secrets','غموض وتشويق وشخصيات مختلفة','Mystery, suspense and different characters'],
    ['manhua-life','مانها','حكايات من زوايا أخرى','Stories from other perspectives','كوميديا ودراما وعلاقات','Comedy, drama and relationships'],
    ['comic-worlds','كوميكس','عوالم مرسومة بلا حدود','Worlds beyond the panel','مغامرات وخيال من رسامين وكتّاب مختلفين','Adventure and imagination from different creators'],
    ['comic-life','كوميكس','حياة تُروى بالرسوم','Life in pictures','المدرسة والعائلة والصداقة من زوايا مختلفة','School, family and friendship through different eyes'],
    ['comic-laugh','كوميكس','ابتسامة في كل صفحة','A smile on every page','شخصيات وحكايات بروح خفيفة','Characters and stories with a lighter touch'],
    ['comic-heroes','كوميكس','خلف أقنعة الأبطال','Behind the heroes’ masks','حكايات الأبطال وخياراتهم الصعبة','Heroes and the choices they face'],
    ['novel-world','رواية','روايات تعبر الحدود','Stories across borders','أصوات عربية وعالمية وحكايات مختلفة','Arabic and international voices, different stories'],
    ['novel-classics','رواية','كلاسيكيات تستحق العودة','Classics worth returning to','من العائلة والمجتمع إلى المغامرة والخيال','From family and society to adventure and imagination'],
    ['novel-adventure','رواية','رحلات ومغامرات بعيدة','Journeys and adventures','بحار وأسفار ومواجهات غير متوقعة','Voyages, journeys and unexpected encounters'],
    ['novel-imagination','رواية','حين يتجاوز الخيال الواقع','When imagination goes further','حكايات عجيبة وعوالم غير مألوفة','Strange tales and unfamiliar worlds'],
    ['book-science','كتاب','أسئلة يجيب عنها العلم','Questions for science','الكون والطبيعة والعقل والتقنيات','Space, nature, the mind and technology'],
    ['book-ideas','كتاب','أفكار تغيّر زاوية النظر','Ideas that change your perspective','فلسفة وأخلاق وسياسة من مدارس مختلفة','Philosophy, ethics and politics from different traditions'],
    ['book-journeys','كتاب','أماكن وتجارب إنسانية','Places and human experiences','رحلات وسِيَر وأصوات من بلدان متعددة','Travel, memoir and voices from different countries'],
    ['book-history','كتاب','ذاكرة العالم والمجتمع','The world’s memory','تاريخ وثقافة وتحولات اجتماعية','History, culture and social change'],
    ['light-worlds','لايت نوفل','عوالم سحرية ومغامرات','Magic and adventure','سلاسل مختلفة تستحق بداية جديدة','Different series to begin exploring'],
    ['light-mystery','لايت نوفل','ألغاز وشخصيات معقدة','Mystery and complex characters','غموض وقرارات تغيّر مصير الحكاية','Mysteries and decisions that shape the story'],
    ['light-future','لايت نوفل','المستقبل كما تتخيله القصص','Imagined futures','خيال علمي وعوالم تتجاوز المألوف','Science fiction and worlds beyond the familiar'],
    ['light-life','لايت نوفل','قربٌ من الحياة اليومية','Closer to everyday life','علاقات وكوميديا ولحظات صغيرة','Relationships, comedy and small moments'],
    ['web-magic','ويب نوفل','مغامرات تتطور معك','Adventures that grow','سحر وعوالم ومسارات مختلفة','Magic, worlds and different paths'],
    ['web-escape','ويب نوفل','هروب إلى حكاية جديدة','Escape into a new story','خيال وكوميديا وحياة بين المغامرات','Fantasy, comedy and life between adventures'],
    ['web-future','ويب نوفل','قوى وتقنيات غير مألوفة','Unfamiliar powers and technologies','خيال علمي وأبطال خارج القواعد','Science fiction and unconventional heroes']
  ];
  var GENRES = [['أكشن','Action'],['مغامرة','Adventure'],['خيال','Fantasy'],['رومانسي','Romance'],['إثارة','Thriller'],
    ['خيال علمي','Science Fiction'],['غموض','Mystery'],['كوميدي','Comedy'],['دراما','Drama'],['رعب','Horror'],
    ['إيسيكاي','Isekai'],['شونين','Shounen'],['شوجو','Shoujo'],['سينين','Seinen'],['نفسي','Psychological'],
    ['تاريخي','Historical'],['تاريخ','History'],['تطوير الذات','Self-help'],['سيرة ذاتية','Biography'],['فلسفة','Philosophy'],['غير خيالي','Nonfiction']];
  // Browse by mood: each mood is a set of catalog genres; a work matching any of them belongs to it.
  var MOODS = [
    ['thrill','مشوّق وسريع','Fast and thrilling','Zap',['Action','Thriller','Mystery']],
    ['light','خفيف ومضحك','Light and funny','Laugh',['Comedy','Slice of Life','Humorous Stories']],
    ['dark','مظلم ومخيف','Dark and eerie','Ghost',['Horror','Psychological','Supernatural','Vampires']],
    ['love','رومانسي','Romantic','Heart',['Romance']],
    ['worlds','عوالم ومغامرات','Worlds and quests','Compass',['Adventure','Fantasy','Isekai','Magic','Reincarnation']],
    ['moving','مؤثر وعميق','Moving','Drama',['Drama','Literary','Classic Literature']],
    ['mind','يحرّك التفكير','Thought-provoking','Lightbulb',['Philosophy','Psychology','Science','History']],
    ['future','نحو المستقبل','Into the future','Rocket',['Science Fiction','Sci-Fi','Time Travel']]
  ];
  // Resolve both languages once instead of scanning every label for every work.
  var labelsByGenre = new Map();
  GENRES.forEach(function (pair) {
    pair.forEach(function (label) { labelsByGenre.set(normalized(label), pair); });
  });
  function genreLabel(value, lang) {
    var pair = labelsByGenre.get(normalized(value));
    return pair ? pair[lang === 'en' ? 1 : 0] : value;
  }
  function genreMatches(work, genre) {
    var key = normalized(genreLabel(genre, 'en'));
    function matches(value) { return normalized(genreLabel(value, 'en')) === key; }
    return (Array.isArray(work.genres) && work.genres.some(matches)) ||
      (Array.isArray(work._tasteGenreKeys) ? work._tasteGenreKeys.some(matches) :
        !!work._tasteGenreKeys && matches(work._tasteGenreKeys));
  }
  function buildShelves(ranked, preferences, library, seeds, lang, activeType) {
    preferences = preferences || {}; library = library || {};
    var en = lang === 'en', seen = new Set(), shelves = [];
    var identity=root.LorefyCatalogIdentity, aliases=root.LorefyCatalogAliases || {};
    function idOf(work) { var key=String(work.id), checked=new Set();while(aliases[key]&&!checked.has(key)){checked.add(key);key=String(aliases[key]);}return key; }
    var owned=new Set(Object.keys(library).map(function(id){return idOf({id:id});}));
    var candidates = (ranked || []).filter(function (work) {
      return work && work.id && work._discoveryEligible !== false &&
        (work._discoveryEligible === true || work._recommendationEligible !== false) && !owned.has(idOf(work));
    });
    function add(key, title, items, subtitle, limit, minimum) {
      var selected = [], authors = new Map(), localIds = new Set();
      items.forEach(function (work) {
        var author = normalized(work._tasteAuthor || work.auth), id = idOf(work);
        if (selected.length >= (limit || 12) || seen.has(id) || localIds.has(id)) return;
        if (author && authors.has(author)) return;
        if (identity && selected.some(function(previous){return identity.sameWork(previous,work,aliases);})) return;
        selected.push(work); localIds.add(id);
        if (author) authors.set(author, (authors.get(author) || 0) + 1);
      });
      if (selected.length < (minimum || 3)) return;
      selected.forEach(function (w) { seen.add(idOf(w)); });
      shelves.push({key: key, title: title, subtitle: subtitle || '', items: selected});
    }
    add('for-you', en ? 'You might like' : 'قد يعجبك', candidates, '', 6, 1);
    var genreKeys=new Set();
    (preferences.genres || []).forEach(function (genre, index) {
      var key=normalized(genreLabel(genre,'en'));
      if(genreKeys.has(key)||genreKeys.size>=3)return;genreKeys.add(key);
      add('genre-' + index, genre, candidates.filter(function (w) { return genreMatches(w, genre); }), en ? 'From your favorite genres' : 'من أنواعك المفضلة');
    });
    // Series order and awards come from Wikidata (tools/import-wikidata-series.cjs).
    add('series-start', en ? 'Series to start from book one' : 'سلاسل تبدأها من الجزء الأول', candidates.filter(function (w) { return w.seriesFirst === true; }), en ? 'Fantasy and science fiction with a set reading order' : 'فانتازيا وخيال علمي بترتيب قراءة واضح');
    add('awards', en ? 'Award-winning novels' : 'روايات حائزة على جوائز', candidates.filter(function (w) { return (w.awards || []).length > 0; }), en ? 'Hugo, Nebula, World Fantasy and Locus' : 'هوغو ونيبولا والفانتازيا العالمية ولوكس');
    add('comic-series', en ? 'Comic series from volume one' : 'سلاسل كوميكس تبدأها من المجلد الأول', candidates.filter(function (w) { return w.comicSeriesFirst === true; }), en ? 'Every volume in order, from Lucky Luke to The Walking Dead' : 'كل المجلدات بالترتيب، من لاكي لوك إلى The Walking Dead');
    add('free-classics', en ? 'Free classics to read now' : 'كلاسيكيات تقرأها مجانًا', candidates.filter(function (w) { return w.gutenberg > 0 && w.type === 'رواية'; }), en ? 'Public-domain texts on Project Gutenberg' : 'نصوص ملكية عامة على Project Gutenberg');
    // Author bibliographies remain on author pages; general discovery mixes writers.
    add('short', en ? 'A shorter next read' : 'قراءات لوقت أقصر', candidates.filter(function (w) {
      var pages = first(w, ['pages', 'pageCount']), chapters = first(w, ['ch', 'chapters']);
      return pages > 0 && pages <= 250 || chapters > 0 && chapters <= 40;
    }));
    // Keep short reads available without preloading extra catalog shards.
    if(candidates.length&&!shelves.some(function(shelf){return shelf.key==='short';}))shelves.push({key:'short',title:en?'A shorter next read':'قراءات لوقت أقصر',subtitle:'',items:[]});
    return shelves;
  }

  var SECTION_TOPICS={worlds:['Fantasy','Adventure','Action'],world:['Fantasy','Adventure','Drama'],mystery:['Mystery','Psychological','Thriller'],life:['Drama','Comedy','Romance'],laugh:['Comedy'],heroes:['Action','Adventure'],classics:['Classics','Historical','Drama'],adventure:['Adventure'],imagination:['Fantasy'],science:['Science','Science Fiction'],ideas:['Philosophy','Nonfiction'],journeys:['Biography','Adventure'],history:['History','Historical'],future:['Science Fiction'],magic:['Fantasy','Action'],escape:['Fantasy','Comedy']};
  function sectionType(key,fallback){var entry=COLLECTIONS.find(function(row){return 'collection-'+row[0]===key;});return entry?entry[1]:fallback;}
  function sectionWorks(key,catalog,preferences,library,seeds){
    preferences=preferences||{};library=library||{};
    var definition=COLLECTIONS.find(function(row){return 'collection-'+row[0]===key;}),topic=definition&&definition[0].split('-').slice(1).join('-');
    var curated=new Set(((root.LorefyEditorialCatalog||{}).picks||[]).filter(function(work){return definition&&(work.editorialTopics||[]).includes(definition[0]);}).map(function(work){return String(work.id);}));
    var aliases=root.LorefyCatalogAliases||{},seen=new Set(),owned=new Set(),authors=new Set((seeds||[]).map(function(w){return normalized(w.auth);}));
    var feedback=root.LorefyProductTools&&root.LorefyProductTools.core.recommendations.getFeedback()||{};
    function idOf(work){var id=String(work.id),visited=new Set();while(aliases[id]&&!visited.has(id)){visited.add(id);id=String(aliases[id]);}return id;}
    Object.keys(library).forEach(function(id){owned.add(idOf({id:id}));});
    return (catalog||[]).filter(function(work){
      if(!work||!work.id)return false;var id=idOf(work);if(seen.has(id)||owned.has(id))return false;seen.add(id);
      if(work._discoveryEligible===false||work._discoveryEligible!==true&&work._recommendationEligible===false||feedback[id]&&feedback[id].value==='not_interested')return false;
      var policy=root.LorefyCatalogPolicy;if(policy&&(policy.isExcludedWork(work)||policy.isExplicitWork(work)||policy.isAiGeneratedWork(work)))return false;
      if(definition)return formatKey(work.type)===formatKey(definition[1])&&(curated.has(id)||(work.editorialTopics||[]).includes(definition[0])||(SECTION_TOPICS[topic]||[]).some(function(g){return genreMatches(work,g);}));
      if(key.indexOf('mood-')===0)return (MOODS.find(function(row){return 'mood-'+row[0]===key;})||[0,0,0,0,[]])[4].some(function(g){return genreMatches(work,g);});
      if(key.indexOf('genre-')===0)return genreMatches(work,(preferences.genres||[])[Number(key.slice(6))]);
      if(key==='short')return first(work,['pages','pageCount'])>0&&first(work,['pages','pageCount'])<=250||first(work,['ch','chapters'])>0&&first(work,['ch','chapters'])<=40;
      if(key==='series-start')return work.seriesFirst===true;
      if(key==='awards')return (work.awards||[]).length>0;
      if(key==='comic-series')return work.comicSeriesFirst===true;
      if(key==='free-classics')return work.gutenberg>0&&work.type==='رواية';
      if(key==='classics')return work.type==='رواية'&&(work.gutenberg>0||Number(work.yr)>0&&Number(work.yr)<1950);
      if(key==='finished')return /^(مكتمل|مكتملة|completed|finished)$/i.test(work.st||work.status||'');
      if(key==='new-voices')return !!work.auth&&!authors.has(normalized(work.auth));
      if(key==='beyond')return !(preferences.genres||[]).some(function(g){return genreMatches(work,g);});
      return key==='for-you';
    });
  }
  function matchesFilters(work,filters) {
    // Each chosen genre narrows the list.
    if((filters.genres||[]).length && !(filters.genres||[]).every(function(genre){return genreMatches(work,genre);}))return false;
    var status=normalized(work.st||work.status);
    if(filters.status==='completed'&&!/^(مكتمل|مكتملة|completed|finished)$/.test(status))return false;
    if(filters.status==='ongoing'&&!/^(مستمر|مستمرة|ongoing|publishing)$/.test(status))return false;
    if(filters.short && !(first(work,['pages','pageCount'])>0&&first(work,['pages','pageCount'])<=250||first(work,['ch','chapters'])>0&&first(work,['ch','chapters'])<=40))return false;
    return !filters.rating || !!work.rSrc && Number(work.r)>=Number(filters.rating);
  }
  // A generated placeholder is not a cover: browsing lists show only works with a real image.
  function realCover(work) {
    var api = root.LorefyCoverAPI, url = api && api.primary ? api.primary(work) : work && (work.cover || work.sourceCoverUrl);
    return typeof url === 'string' && /^https?:\/\//i.test(url);
  }
  // Live list first (ranked by the source's own numbers), then the bundled works it did not include.
  function browseResults(live, rows, sort, ratingScore) {
    var seen = new Set(), out = [];
    (live || []).concat(rows).forEach(function (work) {
      if (!work || seen.has(String(work.id)) || !realCover(work)) return;
      // Top rated lists only works that have a real rating.
      if (sort === 'rating' && !(ratingScore ? ratingScore(work) > 0 : work.rSrc && count(work.r) > 0)) return;
      seen.add(String(work.id)); out.push(work);
    });
    return out;
  }
  function catalogResults(catalog, type, query, sort, ratingScore) {
    var policy = root.LorefyCatalogPolicy, data = root.LorefyCatalogData;
    var seen = new Set(), aliases = root.LorefyCatalogAliases || {}, requestedFormat=formatKey(type), allFormats=!type||/^(all|الكل)$/i.test(type), normalizedQuery=normalized(query);
    var rows = (catalog || []).filter(function (work) {
      if (!work || !work.id || !allFormats && formatKey(work.type) !== requestedFormat) return false;
      // The text match rejects almost every work, so the slower content checks run only on what is left.
      if (query && !(data && data.matchesCatalogQuery ? data.matchesCatalogQuery(work, query) :
        normalized([work.title, work.ar, work.auth].join(' ')).includes(normalizedQuery))) return false;
      if (policy && (policy.isExcludedWork(work) || policy.isExplicitWork(work) || policy.isAiGeneratedWork(work))) return false;
      var id = String(work.id), visited = new Set();
      while (aliases[id] && !visited.has(id)) { visited.add(id); id = String(aliases[id]); }
      if (seen.has(id)) return false;
      seen.add(id); return true;
    });
    function score(work) {
      if (sort === 'rating') return ratingScore ? ratingScore(work) : work.rSrc ? count(work.r) : 0;
      if (sort === 'newest') return count(work.yr);
      // Book records carry no reader counts; their edition count is the real signal there.
      return count(work.pop) * 1000 + count(work.editionCount);
    }
    var scores=sort==='rating'?new Map(rows.map(function(work){return [work,score(work)];})):null;
    rows.sort(function (a, b) { return (scores?scores.get(b)-scores.get(a):score(b)-score(a)) || String(a.id).localeCompare(String(b.id)); });
    return root.LorefyComicsSearch ? root.LorefyComicsSearch.groupResults(rows) : rows;
  }
  // The spotlight and the recommendations should offer different choices.
  function discoveryPool(eligible,features,lens){
    var heroIds=new Set(features.map(function(w){return String(w.id);}));
    var filters={short:lens==='short',status:lens==='finished'?'completed':'all',rating:lens==='rated'?4:0};
    return eligible.filter(function(work){
      return !heroIds.has(String(work.id))&&matchesFilters(work,filters);
    });
  }
  function discoveryBatch(pool,offset){
    var picks=[],authors=new Set(),deferred=[];
    for(var i=0;i<pool.length&&picks.length<3;i++){
      var work=pool[(i+offset)%pool.length],author=normalized(work.auth);
      if(author&&authors.has(author))deferred.push(work);
      else {picks.push(work);authors.add(author);}
    }
    return picks.concat(deferred).slice(0,3);
  }
  function featuredWorks(ranked) {
    var seen = new Set();
    return (ranked || []).filter(function (work) {
      if (!work || !work.id || work._discoveryEligible === false ||
        (work._discoveryEligible !== true && work._recommendationEligible === false)) return false;
      var policy = root.LorefyCatalogPolicy;
      if (policy && (policy.isExcludedWork(work) || policy.isExplicitWork(work) || policy.isAiGeneratedWork(work))) return false;
      if (seen.has(String(work.id))) return false;
      seen.add(String(work.id)); return true;
    }).slice().sort(function (a, b) { return count(b.pop) - count(a.pop) || Number(!!b.rec) - Number(!!a.rec); }).slice(0, 3);
  }
  function featureArtwork(work,cover,rightsSafe) {
    return root.LorefyHomeCinema ? root.LorefyHomeCinema.artwork(work,cover,rightsSafe) : cover;
  }
  function searchKey(value) {
    return String(value||'').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/[^\p{L}\p{N}]+/gu,' ').replace(/\s+/g,' ').trim();
  }
  function searchEditionKey(work) {
    var type=formatKey(work.type),title=searchKey(work.title),author=searchKey(work.auth||work.author);
    if(!['كتاب','رواية','لايت نوفل','ويب نوفل'].includes(type)||!title||work.volumeNumber||work.issueNumber)return '';
    var description=[work.title,work.subtitle].concat(work.genres||[]).join(' ');
    if(/\b(?:vol(?:ume)?|part|book|issue)\.?\s*#?\s*[0-9٠-٩]|\b(?:adaptation|abridged|collection|omnibus|study guide|graphic novel)\b|اقتباس|مختصر|مجلد|الجزء|مجموعة كاملة/i.test(description))return '';
    var linked=String(work.openLibraryId||'');
    if(/^OL\d+W$/.test(linked))return 'ol:'+type+':'+linked;
    // Cached records without a known subtitle cannot safely identify editions.
    if(work.catalogLevel!=='edition'||typeof work.subtitle!=='string'||!author||/^(unknown|various authors|غير معروف|مجهول)$/.test(author))return '';
    return 'edition:'+JSON.stringify([type,title,author,searchKey(work.subtitle)]);
  }
  function groupSearchEditions(rows, previous) {
    var groups=[],byKey=new Map(),seen=new Set();
    (rows||[]).forEach(function(work){
      if(!work||work.id==null||seen.has(String(work.id)))return;
      seen.add(String(work.id));var family=searchEditionKey(work),key=family||'id:'+String(work.id),group=byKey.get(key);
      if(!group){group={key:key,work:work,items:[],eligible:!!family};byKey.set(key,group);groups.push(group);}
      group.items.push(work);
    });
    var ordered=[];
    (previous||[]).forEach(function(old){var group=byKey.get(old.key);if(!group)return;group.work=group.items.find(function(work){return String(work.id)===String(old.work.id);})||group.work;ordered.push(group);byKey.delete(old.key);});
    return ordered.concat(groups.filter(function(group){return byKey.has(group.key);}));
  }
  function editionDescription(work) {
    return [work.publisher,work.publicationDate||work.yr,work.language,work.isbn13&&'ISBN '+work.isbn13,work._apiSource||work.source].filter(Boolean).join(' · ');
  }
  function editionCountLabel(count, language) {
    if(language==='en')return count+(count===1?' edition':' editions');
    return count===1?'طبعة واحدة':count===2?'طبعتان':count+(count%100>=3&&count%100<=10?' طبعات':' طبعة');
  }
  var relevanceIndexes=new WeakMap();
  function rankSearchResults(rows,query) {
    var q=searchKey(query),tokens=q.split(' ');
    function score(work){
      var data=root.LorefyCatalogData,index=data&&data.getCatalogQueryIndex&&data.getCatalogQueryIndex(work),entry=index&&relevanceIndexes.get(index);
      if(!entry){
        entry={titles:index?index.fields.slice(0,2).filter(Boolean):[work.title,work.ar].filter(Boolean).map(searchKey),aliases:[].concat(work.altTitles||[],work.aliases||[]).slice(0,40).filter(value=>typeof value==='string').map(searchKey),author:index?index.fields[work.auth?2:3]:searchKey(work.auth||work.author)};
        if(index)relevanceIndexes.set(index,entry);
      }
      var titles=entry.titles,aliases=entry.aliases,author=entry.author;
      if(titles.includes(q))return 0;if(aliases.includes(q))return 1;
      if(titles.some(title=>title.startsWith(q)))return 2;
      if(titles.some(title=>tokens.every(token=>title.includes(token))))return 3;
      return author===q?4:author.startsWith(q)?5:6;
    }
    if(!q)return (rows||[]).slice();
    return (rows||[]).map(work=>({work:work,score:score(work),popularity:count(work.pop),id:String(work.id)})).sort((a,b)=>a.score-b.score||b.popularity-a.popularity||a.id.localeCompare(b.id)).map(row=>row.work);
  }
  function searchPhase(query,total,busy,failed){
    if(!String(query||'').trim())return 'idle';if(searchKey(query).length<2)return 'short';
    if(busy)return total?'updating':'loading';if(failed)return total?'partial':'error';return total?'ready':'empty';
  }
  function searchHistoryKey(owner){return 'lorefy.search.recent.v1.'+encodeURIComponent(String(owner||''));}
  function readSearchHistory(storage,owner,now){
    if(!owner)return [];now=now==null?Date.now():now;
    try{var rows=JSON.parse(storage.getItem(searchHistoryKey(owner))||'[]');return (Array.isArray(rows)?rows:[]).filter(row=>row&&typeof row.q==='string'&&row.q.length<=120&&searchKey(row.q).length>=2&&['media','people','lists'].includes(row.mode)&&typeof row.format==='string'&&row.format.length<=60&&Number.isFinite(row.at)&&row.at<=now+300000&&now-row.at<30*86400000).slice(0,8);}catch(_){return [];}
  }
  function saveSearchHistory(storage,owner,entry,now){
    var rows=readSearchHistory(storage,owner,now),q=String(entry&&entry.q||'').trim().replace(/\s+/g,' ').slice(0,120);
    if(!owner||searchKey(q).length<2)return rows;
    var mode=['media','people','lists'].includes(entry.mode)?entry.mode:'media',format=mode==='media'?String(entry.format||'').slice(0,60):'';
    var next={q:q,mode:mode,format:format,at:now==null?Date.now():now};
    rows=[next].concat(rows.filter(row=>!(searchKey(row.q)===searchKey(q)&&row.mode===mode&&formatKey(row.format)===formatKey(format)))).slice(0,8);
    try{storage.setItem(searchHistoryKey(owner),JSON.stringify(rows));}catch(_){}return rows;
  }
  function clearSearchHistory(storage,owner){try{storage.removeItem(searchHistoryKey(owner));}catch(_){}return [];}
  // Transient navigation only; preferences and library still use their existing owner storage.
  var viewMemory = new Map();
  // Grid, list or a wall of covers for result pages, kept across visits. Module state, not a hook: tests address Explore's hooks by position.
  var VIEW_KEY = 'lorefy.explore.view.v1', VIEWS = ['grid','list','covers'], heroSwipe = {x:null, moved:false};
  function readView() { try { var value = root.localStorage && root.localStorage.getItem(VIEW_KEY); return VIEWS.indexOf(value) > 0 ? value : 'grid'; } catch (_) { return 'grid'; } }
  // Shelves and featured picks show only works with a real cover; search still lists the rest.
  function buildCategories(catalog, types, coverOf) {
    var groups = new Map(types.map(function(type){return [type,{type:type,count:0,rep:null,hasCover:false}];}));
    (catalog||[]).forEach(function(work){
      var entry=groups.get(work.type);if(!entry)return;
      entry.count++;
      if(!entry.rep)entry.rep=work;
      if(!entry.hasCover&&/^https?:/.test(coverOf(work)||'')){entry.rep=work;entry.hasCover=true;}
    });
    return Array.from(groups.values()).filter(function(entry){return entry.rep;}).map(function(entry){return {type:entry.type,count:entry.count,rep:entry.rep};});
  }
  // Comic publishers (tools/build-runtime-catalog.js): [key, name, cover, workIds], shown under Formats.
  // Module state rather than a hook: tests address Explore's hooks by position.
  var comicPublishers = null, publishersRequest = null;
  function loadPublishers(done) {
    if (comicPublishers || publishersRequest || !root.fetch) return;
    publishersRequest = root.fetch('uploads/lorefy-comic-publishers.json?v=20261203-catalog-gcd-v1').then(function (r) { if (!r.ok) throw new Error('publishers'); return r.json(); })
      .then(function (rows) { if (Array.isArray(rows)) { comicPublishers = rows; done(); } }).catch(function () {}).then(function () { publishersRequest = null; });
  }
  function Explore(props) {
    var React = root.React, h = React.createElement, en = props.language === 'en';
    var owner = String(props.userKey || 'local'), saved = (!props.onCancelAdd && viewMemory.get(owner)) || {mode:'you', format:'', query:'', sort:'popular', limit:60, scroll:0};
    var modeState = React.useState(saved.mode), mode = modeState[0], setMode = modeState[1];
    var formatState = React.useState(saved.format), format = formatState[0], setFormat = formatState[1];
    var queryState = React.useState(saved.query), query = queryState[0], setQuery = queryState[1];
    var sortState = React.useState(saved.sort==='trending'?'newest':saved.sort), sort = sortState[0], setSort = sortState[1];
    var limitState = React.useState(saved.limit), limit = limitState[0], setLimit = limitState[1];
    var filtersState=React.useState(saved.filters||{genres:[],status:'all',rating:0}),filters=filtersState[0],setFilters=filtersState[1];
    var collectionLimitState=React.useState(60),collectionLimit=collectionLimitState[0],setCollectionLimit=collectionLimitState[1];
    var dialogState = React.useState(null), dialog = dialogState[0], setDialog = dialogState[1];
    var draftState = React.useState(null), draft = draftState[0], setDraft = draftState[1];
    var revisionState = React.useState(0), revision = revisionState[0], setRevision = revisionState[1];
    var dataRevision = React.useRef(0);
    var slideState = React.useState(saved.slide || 0), slide = slideState[0], setSlide = slideState[1];
    var searchState=React.useState(!!props.onCancelAdd||!!saved.searchActive),searchActive=searchState[0],setSearchActive=searchState[1];
    var searchQueryState=React.useState(saved.searchQuery||''),searchQuery=searchQueryState[0],setSearchQuery=searchQueryState[1];
    var searchFiltersState=React.useState(saved.searchFilters||{format:'',genres:[],status:'all',sort:'relevance'}),searchFilters=searchFiltersState[0],setSearchFilters=searchFiltersState[1];
    var searchLimitState=React.useState(saved.searchLimit||36),searchLimit=searchLimitState[0],setSearchLimit=searchLimitState[1];
    var attemptState=React.useState(0),searchAttempt=attemptState[0],setSearchAttempt=attemptState[1];
    var historyStorage;try{historyStorage=root.sessionStorage;}catch(_){}
    var recentState=React.useState(readSearchHistory(historyStorage,owner)),recent=recentState[0],setRecent=recentState[1];
    var searchRetry=React.useRef(0);
    var pendingState=React.useState(false),searchPending=pendingState[0],setSearchPending=pendingState[1];
    var inputTimer=React.useRef(null), searchInput=React.useRef(null), formatSearchInput=React.useRef(null);
    React.useEffect(function(){return function(){root.clearTimeout(inputTimer.current);};},[]);
    var searchModeState=React.useState(saved.searchMode||'media'),searchMode=searchModeState[0],setSearchMode=searchModeState[1];
    var previousSearchContext=React.useRef(null);
    React.useEffect(function(){
      var context=JSON.stringify([owner,format,query,searchQuery,searchMode,searchFilters]);searchRetry.current++;
      if(previousSearchContext.current!==null&&previousSearchContext.current!==context)setSearchLimit(36);
      previousSearchContext.current=context;return function(){searchRetry.current++;};
    },[owner,format,query,searchQuery,searchMode,searchFilters]);
    var previousOwner=React.useRef(owner);
    React.useEffect(function(){
      if(previousOwner.current===owner)return;
      previousOwner.current=owner;searchRetry.current++;root.clearTimeout(inputTimer.current);
      if(searchInput.current)searchInput.current.value='';
      setSearchQuery('');setSearchMode('media');setSearchActive(false);setRemoteSearch(null);
      setSearchFilters({format:'',genres:[],status:'all',sort:'relevance'});setRecent(readSearchHistory(historyStorage,owner));
    },[owner]);
    var readersState=React.useState([]),readers=readersState[0],setReaders=readersState[1];
    var searchStatusState=React.useState(''),searchStatus=searchStatusState[0],setSearchStatus=searchStatusState[1];
    var remoteState=React.useState(null),remoteSearch=remoteState[0],setRemoteSearch=remoteState[1];
    React.useEffect(function(){function changed(event){setRemoteSearch(event.detail);}root.addEventListener('lorefy:catalog-remote-search',changed);return function(){root.removeEventListener('lorefy:catalog-remote-search',changed);};},[]);
    var activeSearchType=format||searchFilters.format||props.allType;
    var remoteMatches=remoteSearch&&formatKey(remoteSearch.type)===formatKey(activeSearchType)&&normalized(remoteSearch.query)===normalized(format?query:searchQuery),remoteBusy=remoteMatches&&remoteSearch.status==='searching',remoteFailed=remoteMatches&&(remoteSearch.status==='error'||remoteSearch.status==='partial');
    var pauseState = React.useState(true), paused = pauseState[0], setPaused = pauseState[1];
    var reducedMotion = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var errorState = React.useState(false), loadError = errorState[0], setLoadError = errorState[1];
    // Last hook, so the hook order other code and tests rely on stays the same.
    var liveState=React.useState(null),liveList=liveState[0],setLiveList=liveState[1];
    var opener = React.useRef(null), panel = React.useRef(null), screen = React.useRef(null), sentinel = React.useRef(null), hero = React.useRef(null), busy = React.useRef(null), dialogInstance = React.useRef(0);
    var scrollPosition = React.useRef(saved.scroll || 0);
    React.useEffect(function(){
      var scope={active:true,request:null,loader:root.LorefyCatalogLoader,owner:owner,format:format,query:query,sort:sort,filters:filters,searchActive:searchActive,searchQuery:searchQuery,searchMode:searchMode,searchFilters:searchFilters};busy.current=scope;
      return function(){scope.active=false;};
    },[owner,format,query,sort,filters,searchActive,searchQuery,searchMode,searchFilters]);
    var t = function (ar, english) { return en ? english : ar; };
    var Icon = function (name, size) {
      if (en && name === 'ChevronLeft') name = 'ChevronRight';
      else if (en && name === 'ChevronRight') name = 'ChevronLeft';
      var component = root.NenIcons && root.NenIcons[name];
      return component ? h(component, {size:size || 19, 'aria-hidden':true}) : null;
    };
    // A rating is always the feather and its number.
    var Score = function (value) { return h('span', {className:'lf-score', dir:'ltr'}, Icon('Feather', 12), value); };
    var view = readView();
    // One button steps through the views; its icon and label name the view it switches to.
    function viewToggle() {
      var next = VIEWS[(VIEWS.indexOf(view) + 1) % VIEWS.length];
      var label = {grid:t('عرض شبكي', 'Grid view'), list:t('عرض قائمة', 'List view'), covers:t('عرض الأغلفة', 'Cover wall')}[next];
      return h('button', {type:'button', className:'lf-explore-icon lf-explore-view-toggle', 'aria-label':label, title:label, onClick:function () {
        try { root.localStorage.setItem(VIEW_KEY, next); } catch (_) {}
        setRevision(function (n) { return n + 1; });
      }}, Icon({grid:'LayoutGrid', list:'Rows3', covers:'Grid3x3'}[next], 20));
    }
    function gridClass(base) { return base + (view === 'grid' ? '' : ' is-' + view); }
    var lensState=React.useState(saved.lens||'all'),lens=lensState[0],setLens=lensState[1];
    var batchState=React.useState(saved.batch||0),batch=batchState[0],setBatch=batchState[1];
    function moods() {
      return h('section', {key:'moods', className:'lf-explore-shelf lf-explore-moods', 'data-shelf':'moods'},
        h('header', {className:'lf-explore-section-head'}, h('div', null, h('small',{className:'lf-explore-section-eyebrow'},t('اختر ما يناسب يومك','Pick what fits your day')), h('h2', null, t('حسب مزاجك', 'By mood'))),
          h('button', {type:'button', className:'lf-explore-surprise', onClick:surprise}, Icon('Shuffle', 16), t('فاجئني', 'Surprise me'))),
        h('div', {className:'lf-explore-mood-grid'}, MOODS.map(function (mood) {
          var title = en ? mood[2] : mood[1];
          var art=moodCovers.get(mood[0]);
          return h('button', {key:mood[0], type:'button', className:'lf-explore-mood', 'data-mood':mood[0], onClick:function () { openShelf({key:'mood-' + mood[0]}, title); }},
            art&&h('span',{className:'lf-mood-cover','aria-hidden':true},cover(art)),
            h('span', {className:'lf-explore-mood-icon', 'aria-hidden':true}, Icon(mood[3], 22)), h('strong', null, title));
        })));
    }
    // A random work from the recommendation pool, never one already in the library.
    function surprise() {
      var pool = (mix.length?mix:eligible).slice(0, 120);
      if (pool.length) openWork(pool[Math.floor(Math.random() * pool.length)]);
    }
    // A background catalog chunk can complete during a visit to a work. Remember only the
    // visible result IDs, scoped to the exact filters, so Back does not reshuffle the grid.
    var gridOrder = format && !query && format===saved.format && sort===saved.sort && filters===saved.filters ? saved.gridOrder : null;
    function remember(scroll, openingWork) {
      if(props.onCancelAdd)return;
      if(scroll != null)scrollPosition.current=scroll;
      if(openingWork && format && !query)gridOrder=results.slice(0,limit).map(function(work){return String(work.id);});
      viewMemory.set(owner, {lens:lens,batch:batch,mode:mode, format:format, query:query, sort:sort, filters:filters, limit:limit,slide:slide,searchActive:searchActive,searchQuery:searchQuery,searchMode:searchMode,searchFilters:searchFilters,searchLimit:searchLimit, scroll:scrollPosition.current,gridOrder:gridOrder});
      if (viewMemory.size > 8) viewMemory.delete(viewMemory.keys().next().value);
    }
    React.useEffect(function () { remember(); }, [owner, mode, format, query, sort, filters,limit,lens,batch,slide,searchActive,searchQuery,searchMode,searchFilters,searchLimit]);
    React.useLayoutEffect(function () {
      if(screen.current && saved.scroll>0) {
        if(screen.current.scrollTo)screen.current.scrollTo({top:saved.scroll,behavior:'instant'});
        else screen.current.scrollTop=saved.scroll;
      }
      if(props.onCancelAdd && searchInput.current) searchInput.current.focus({preventScroll:true});
    }, []);
    function top() {
      scrollPosition.current=0;
      if(!screen.current)return;
      if(screen.current.scrollTo)screen.current.scrollTo({top:0,behavior:'instant'});
      else screen.current.scrollTop=0;
    }
    React.useEffect(function () {
      var loader = root.LorefyCatalogLoader, active = true;
      setLoadError(false);
      if (loader) {
        var request = format && loader.loadFormat ? loader.loadFormat(format, query) : loader.loadExplore(props.allType);
        Promise.resolve(request).catch(function () { if (active) setLoadError(true); });
      }
      return function () { active = false; };
    }, [format, query]);
    React.useEffect(function () {
      function changed() { setRevision(function (n) { return n + 1; }); }
      function dataChanged() { dataRevision.current++;changed(); }
      if (root.LorefyBookSeries) root.LorefyBookSeries.ensureShelves();
      loadPublishers(changed);
      root.addEventListener('lorefy:catalog-ingested', dataChanged);
      root.addEventListener('lorefy:catalog-progress', changed);
      root.addEventListener('lorefy:reader-safety-changed', dataChanged);
      return function () {
        root.removeEventListener('lorefy:catalog-ingested', dataChanged);
        root.removeEventListener('lorefy:catalog-progress', changed);
        root.removeEventListener('lorefy:reader-safety-changed', dataChanged);
      };
    }, []);
    var publishers = comicPublishers;
    var catalogState = root.LorefyCatalogLoader && root.LorefyCatalogLoader.state();
    var catalogReady = !catalogState || catalogState.ready, catalogPartial = !!(catalogState && catalogState.partial);
    // Search has its own relevance/filter pipeline. Catalog progress must not
    // also rebuild personalized shelves and featured picks hidden behind it.
    var needsRanked = !props.getCatalog || !format && (searchActive?searchMode==='media'&&!searchQuery.trim():mode==='you');
    var needsShelves = !format && !searchActive && mode==='you';
    var rankingType = searchActive && searchMode==='media' ? activeSearchType : props.allType;
    // A save closes its sheet first; the suggestions it changes are worked out right after, without blocking.
    var settled=React.useDeferredValue?React.useDeferredValue(props):props,library=settled.library,getRanked=settled.getRanked;
    var ranked = React.useMemo(function () { if(!needsRanked)return [];return root.LorefyPerformanceProbe?root.LorefyPerformanceProbe.measure("explore.ranking",function(){return getRanked(rankingType);}):getRanked(rankingType); }, [needsRanked,getRanked,rankingType,dataRevision.current]);
    var idleResults = React.useMemo(function(){
      if(!searchActive||searchMode!=='media'||searchQuery.trim())return [];
      var rows=ranked.filter(function(work){return (formatKey(activeSearchType)===formatKey(props.allType)||formatKey(work.type)===formatKey(activeSearchType))&&matchesFilters(work,searchFilters);});
      return searchFilters.sort==='relevance'?rows:catalogResults(rows,activeSearchType,'',searchFilters.sort,props.ratingScore);
    },[searchActive,searchMode,searchQuery,ranked,activeSearchType,props.allType,searchFilters,props.ratingScore]);
    var seeds = needsShelves ? (props.favorites || []).concat(props.preferences.seedWorkIds || [], Object.keys(library).filter(function (id) {
      return !/متوقف|متروك|paused|dropped/i.test(library[id]);
    })).slice(0, 24).map(props.getWork).filter(Boolean) : [];
    var shelfPreferences = props.preferences;
    if (needsShelves && !(shelfPreferences.genres || []).length) {
      var genreCounts = new Map();
      seeds.forEach(function (work) { (work.genres || []).forEach(function (genre) { genreCounts.set(genre, (genreCounts.get(genre) || 0) + 1); }); });
      shelfPreferences = Object.assign({}, props.preferences, {genres:Array.from(genreCounts).sort(function (a,b) { return b[1]-a[1]; }).slice(0,3).map(function (entry) { return entry[0]; })});
    }
    var shelves = React.useMemo(function(){if(!needsShelves)return [];return root.LorefyPerformanceProbe?root.LorefyPerformanceProbe.measure("explore.shelves",function(){return buildShelves(ranked, shelfPreferences, library, seeds, props.language, props.allType);}):buildShelves(ranked, shelfPreferences, library, seeds, props.language, props.allType);},[needsShelves,ranked,props.preferences,library,props.favorites,props.language]);
    // Bring account recommendations forward, without changing their ranking or deduplication.
    shelves.sort(function (a, b) { return Number(b.key === 'for-you') - Number(a.key === 'for-you'); });
    var eligible=React.useMemo(function(){
      return needsShelves?sectionWorks('for-you',ranked,shelfPreferences,library,seeds):[];
    },[needsShelves,ranked,library,props.preferences,revision]);
    var features=React.useMemo(function(){return featuredWorks(eligible);},[eligible]),selected=features[slide % (features.length || 1)];
    var catalog = props.getCatalog ? props.getCatalog() : ranked;
    var mix=React.useMemo(function(){
      if(!needsShelves)return [];
      var picks=discoveryPool(eligible,features,lens);
      // Rare filters need more than the initial recommendation sample.
      if(lens==='all'||picks.length>=6||catalog===ranked)return picks;
      var extra=discoveryPool(catalog.filter(function(w){return w&&w.id&&realCover(w);}),features,lens);
      return sectionWorks('for-you',picks.concat(extra),shelfPreferences,library,seeds);
    },[eligible,features,lens,needsShelves,catalog,dataRevision.current]);
    var moodCovers=React.useMemo(function(){
      var used=new Set(features.map(function(w){return w.id;})),covers=new Map();
      var options=eligible.slice(6,100).map(function(work){
        var genres=(work.genres||[]).concat(work._tasteGenreKeys||[]);
        return {work:work,keys:new Set(genres.map(function(g){return normalized(genreLabel(g,'en'));}))};
      });
      MOODS.forEach(function(row){
        var keys=row[4].map(normalized);
        var art=options.find(function(entry){
          return !used.has(entry.work.id)&&keys.some(function(g){return entry.keys.has(g);})&&!/^data:/.test(props.cover(entry.work)||'data:');
        });
        if(art){used.add(art.work.id);covers.set(row[0],art.work);}
      });
      return covers;
    },[eligible,features]);
    var preview=React.useMemo(function(){return discoveryBatch(mix,batch);},[mix,batch]);
    var reserved=new Set(features.concat(preview).map(function(work){return String(work.id);}));
    var feed=shelves.filter(function(s){return s.key!=='for-you';}).map(function(s){
      return Object.assign({},s,{items:s.items.filter(function(w){return !reserved.has(String(w.id));})});
    }).filter(function(s){return s.items.length||s.key==='short';});
    var categories = !format&&!searchActive&&mode==='browse' ? (props.getCategories?props.getCategories():props.categories||[]) : [];
    // Browsing a format (no search text) starts with the source's live ranking for the chosen sort.
    var liveKey = format && !String(query||'').trim() ? format + '|' + sort : '', liveReady = !!(root.LorefyApiCatalog && root.LorefyApiCatalog.exploreList);
    var liveCurrent = liveList && liveList.key === liveKey ? liveList : null, liveLoading = !!(liveCurrent && liveCurrent.loading);
    React.useEffect(function () {
      if (!liveKey || !liveReady) return;
      var cancelled = false, key = liveKey;
      setLiveList({key:key, works:[], page:1, more:false, loading:true});
      root.LorefyApiCatalog.exploreList(format, sort, 1).then(function (result) {
        if (!cancelled) setLiveList({key:key, works:result.works, page:1, more:result.more, loading:false});
      }, function () { if (!cancelled) setLiveList({key:key, works:[], page:1, more:false, loading:false}); });
      return function () { cancelled = true; };
    }, [liveKey, liveReady]);
    var results = React.useMemo(function () {
      if (!format) return [];
      var rows = catalogResults(catalog, format, query, sort, props.ratingScore);
      if (liveKey) rows = browseResults(liveCurrent ? liveCurrent.works : [], rows, sort, props.ratingScore);
      rows=rows.filter(function(work){return matchesFilters(work,filters);});
      if(!gridOrder || !gridOrder.length)return rows;
      // Reuse current eligible objects only. Removed or restricted works stay out.
      var next=new Map(rows.map(function(work){return [String(work.id),work];})), restored=[];
      gridOrder.forEach(function(id){if(next.has(id)){restored.push(next.get(id));next.delete(id);}});
      return restored.concat(Array.from(next.values()));
    }, [format, query, sort, dataRevision.current, catalog, filters, props.ratingScore, liveKey, liveCurrent, liveLoading,gridOrder]);
    function moreLive() {
      if (!liveCurrent || !liveCurrent.more || liveCurrent.paging || liveCurrent.loading || limit + 60 < liveCurrent.works.length) return;
      var key = liveCurrent.key, next = liveCurrent.page + 1;
      setLiveList(Object.assign({}, liveCurrent, {paging:true}));
      root.LorefyApiCatalog.exploreList(format, sort, next).then(function (result) {
        setLiveList(function (current) { return current && current.key === key ? {key:key, works:current.works.concat(result.works), page:next, more:result.more, loading:false} : current; });
      }, function () {
        setLiveList(function (current) { return current && current.key === key ? Object.assign({}, current, {more:false, paging:false}) : current; });
      });
    }
    function more() {
      var scope=busy.current;
      var currentState = root.LorefyCatalogLoader && root.LorefyCatalogLoader.state();
      if (!scope || !scope.active || scope.request || scope.loader!==root.LorefyCatalogLoader || scope.owner!==owner || scope.format!==format || scope.query!==query || scope.sort!==sort || scope.filters!==filters || scope.searchActive!==searchActive || scope.searchQuery!==searchQuery || scope.searchMode!==searchMode || scope.searchFilters!==searchFilters || currentState && currentState.searchError) return;
      if (liveKey) moreLive();
      var globalSearch=!format&&searchActive&&searchMode==='media',shown=globalSearch?searchLimit:limit,total=globalSearch?editionEntries.length:resultCount;
      if (shown < total) { if(globalSearch)setSearchLimit(function(n){return n+36;});else setLimit(function(n){return n+60;});return; }
      if(currentState&&currentState.searching)return;
      if (catalogState && catalogState.hasMore && root.LorefyCatalogLoader) {
        var request={};scope.request=request;setLoadError(false);
        function current(){return scope.active&&busy.current===scope&&scope.request===request&&scope.loader===root.LorefyCatalogLoader;}
        Promise.resolve().then(function(){if(current())return scope.loader.loadMore();}).then(function(){
          if(current()){if(globalSearch)setSearchLimit(function(n){return n+36;});else setLimit(function(n){return n+60;});setRevision(function(n){return n+1;});}
        }).catch(function(){if(current())setLoadError(true);}).finally(function(){if(current())scope.request=null;});
      }
    }
    function retryMediaSearch() {
      var loader = root.LorefyCatalogLoader;
      if(remoteFailed&&root.LorefyApiCatalog){
        var request=++searchRetry.current,text=format?query:searchQuery,type=activeSearchType;
        setRemoteSearch({query:text,type:type,status:'searching'});
        Promise.resolve().then(function(){if(request!==searchRetry.current)return {cancelled:true};return root.LorefyApiCatalog.search(text,type,{force:true,isCurrent:function(){return request===searchRetry.current;}});}).then(function(result){if(request!==searchRetry.current||result&&result.cancelled)return;var failed=result&&(result.error||result.providerErrors&&result.providers&&result.providers.length&&result.providerErrors.length===result.providers.length);setRemoteSearch({query:text,type:type,status:failed?'error':result&&result.providerErrors&&result.providerErrors.length?'partial':'ready'});}).catch(function(){if(request===searchRetry.current)setRemoteSearch({query:text,type:type,status:'error'});});return;
      }
      if (!loader) return;
      setLoadError(false);
      if (catalogState && catalogState.searchError && loader.retrySearch) loader.retrySearch();
      else Promise.resolve(loader.loadFormat(activeSearchType, format ? query : searchQuery)).catch(function () { setLoadError(true); });
    }
    React.useEffect(function () {
      if (!format || !sentinel.current || !root.IntersectionObserver) return;
      var observer = new root.IntersectionObserver(function (entries) {
        if (entries.some(function (entry) { return entry.isIntersecting; })) more();
      }, {root:screen.current, rootMargin:'0px 0px 300px 0px'});
      observer.observe(sentinel.current); return function () { observer.disconnect(); };
    }, [owner, format, query, sort, filters, limit, results.length, revision]);
    React.useEffect(function () {
      if (features.length < 2 || paused || format || mode !== 'you' || searchActive || reducedMotion) return;
      var timer = root.setInterval(function () {
        if (root.document.hidden || hero.current && hero.current.contains(root.document.activeElement)) return;
        setSlide(function (n) { return n + 1; });
      }, 7000);
      return function () { root.clearInterval(timer); };
    }, [features.length, paused, format, mode,searchActive,reducedMotion]);
    React.useEffect(function(){
      setSearchPending(false);
      if(!searchActive||searchMode!=='media'||searchQuery.trim()&&searchKey(searchQuery).length<2)return;
      var active=true;setLoadError(false);setSearchPending(true);
      var timer=root.setTimeout(function(){var loader=root.LorefyCatalogLoader;Promise.resolve().then(function(){return loader&&loader.loadFormat?loader.loadFormat(searchFilters.format||props.allType,searchQuery):null;}).catch(function(){if(active)setLoadError(true);}).finally(function(){if(active)setSearchPending(false);});},0);
      return function(){active=false;root.clearTimeout(timer);};
    },[searchActive,searchQuery,searchMode,searchFilters.format]);
    React.useEffect(function(){
      setReaders([]);setSearchStatus('');
      if(!searchActive||searchMode!=='people'||searchKey(searchQuery).length<2)return;
      setSearchStatus('loading');
      var active=true,timer=root.setTimeout(function(){
        setSearchStatus('loading');var discovery=root.LorefyUserDiscovery;
        Promise.resolve().then(function(){if(!discovery||!discovery.buildDirectory)throw Error('Reader directory unavailable');return discovery.buildDirectory().search(searchQuery,{strict:!!(root.LorefyBackend&&root.LorefyBackend.mode==='live'),includeFollowing:false});}).then(function(rows){if(active){setReaders(rows);setSearchStatus('');}}).catch(function(){if(active)setSearchStatus('error');});
      },0);
      return function(){active=false;root.clearTimeout(timer);};
    },[owner,searchActive,searchQuery,searchMode,searchAttempt]);
    var mediaResults=React.useMemo(function(){
      if(!searchActive||searchMode!=='media'||searchKey(searchQuery).length<2)return [];
      var rows=catalogResults(catalog,searchFilters.format||props.allType,searchQuery,searchFilters.sort==='relevance'?'popular':searchFilters.sort,props.ratingScore).filter(function(work){return matchesFilters(work,searchFilters);});
      return searchFilters.sort==='relevance'?rankSearchResults(rows,searchQuery):rows;
    },[searchActive,searchMode,searchQuery,dataRevision.current,catalog,props.allType,props.ratingScore,searchFilters]);
    var editionContext=JSON.stringify([owner,format,format?query:searchQuery,searchMode,searchFilters,filters,sort]);
    var editionView=React.useRef({context:'',entries:[]});
    var groupingActive=format?searchKey(query).length>=2:searchActive&&searchMode==='media'&&searchKey(searchQuery).length>=2;
    var editionEntries=React.useMemo(function(){
      var previous=editionView.current.context===editionContext?editionView.current.entries:[];
      var entries=groupSearchEditions(format?results:mediaResults,previous);
      editionView.current={context:editionContext,entries:entries};return entries;
    },[results,mediaResults,editionContext,format]);
    var resultCount=groupingActive?editionEntries.length:results.length;
    React.useEffect(function(){if(dialog&&dialog.kind==='editions'&&dialog.context!==editionContext)close();},[editionContext,dialog]);
    React.useEffect(function(){
      if(searchActive&&searchMode==='media'&&searchInput.current&&searchInput.current.value.trim().length>=3)searchInput.current.dispatchEvent(new root.Event('input',{bubbles:true}));
    },[searchMode,searchFilters.format]);
    function rememberSearch(){
      var text=searchInput.current?searchInput.current.value:searchQuery;
      setRecent(saveSearchHistory(historyStorage,owner,{q:text,mode:searchMode,format:searchFilters.format}));
    }
    function clearSearch(restoreFocus){
      searchRetry.current++;root.clearTimeout(inputTimer.current);
      if(searchInput.current){searchInput.current.value='';searchInput.current.dispatchEvent(new root.Event('input',{bubbles:true}));if(restoreFocus!==false)searchInput.current.focus();}
      setSearchQuery('');setRemoteSearch(null);
      if(searchMode==='media'&&root.LorefyCatalogLoader)Promise.resolve(root.LorefyCatalogLoader.loadFormat(searchFilters.format||props.allType,'')).catch(function(){});
    }
    function cancelSearch(){
      if(props.onCancelAdd){props.onCancelAdd();return;}
      clearSearch(false);setSearchActive(false);setSearchMode('media');
      var heading=screen.current&&screen.current.querySelector('.lf-explore-header h1');
      if(heading)heading.focus({preventScroll:true});
    }
    function chooseSearchSuggestion(text) {
      if (format) { if(formatSearchInput.current&&formatSearchInput.current.value.trim()!==query.trim())return;root.clearTimeout(inputTimer.current);if(formatSearchInput.current)formatSearchInput.current.value=text;setQuery(text); setLimit(60); }
      else {
        // An uncontrolled field may be ahead of its debounced state.
        if (!searchInput.current || searchInput.current.value.trim() !== searchQuery.trim()) return;
        root.clearTimeout(inputTimer.current);
        searchInput.current.value = text;
        searchRetry.current++;
        setSearchQuery(text);
        searchInput.current.dispatchEvent(new root.Event('input',{bubbles:true}));
        searchInput.current.focus();
      }
    }
    function suggestionsFor(text, type) {
      return h(SearchSuggestions, {state:catalogState, query:text, type:type, language:props.language, onChoose:chooseSearchSuggestion});
    }
    function changeSearchMode(nextMode){
      searchRetry.current++;root.clearTimeout(inputTimer.current);
      if(searchInput.current)setSearchQuery(searchInput.current.value);
      setRemoteSearch(null);setSearchMode(nextMode);
      if(nextMode!=='media'&&root.LorefyCatalogLoader)Promise.resolve(root.LorefyCatalogLoader.loadFormat(searchFilters.format||props.allType,'')).catch(function(){});
      if(nextMode==='media')root.setTimeout(function(){
        var input=searchInput.current;
        if(input&&input.isConnected&&!input.closest('[data-lorefy-search-local]'))input.dispatchEvent(new root.Event('input',{bubbles:true}));
      },0);
    }
    function navigateTabs(event){
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      var buttons=Array.from(event.currentTarget.querySelectorAll('[role=tab]')),index=buttons.indexOf(root.document.activeElement);
      if(index<0)return;event.preventDefault();
      var step=event.key==='ArrowRight'?(en?1:-1):(en?-1:1),next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+step+buttons.length)%buttons.length;
      buttons[next].click();buttons[next].focus();
    }
    function replaySearch(entry){
      searchRetry.current++;root.clearTimeout(inputTimer.current);setSearchMode(entry.mode);setSearchActive(true);setRemoteSearch(null);
      setSearchFilters({format:entry.format,genres:[],status:'all',sort:'relevance'});setSearchQuery(entry.q);
      if(searchInput.current){searchInput.current.value=entry.q;searchInput.current.focus();}
      setRecent(saveSearchHistory(historyStorage,owner,entry));
      root.setTimeout(function(){if(searchInput.current)searchInput.current.dispatchEvent(new root.Event('input',{bubbles:true}));},0);
    }
    function searchIdle(){
      return h('section',{className:'lf-explore-search-idle'},
        recent.length>0&&h('section',{className:'lf-explore-recent'},h('header',null,h('h2',null,t('بحثك الأخير','Recent searches')),h('button',{onClick:function(){setRecent(clearSearchHistory(historyStorage,owner));}},t('مسح الكل','Clear all'))),recent.map(function(entry,index){return h('button',{key:entry.mode+entry.q+index,className:'lf-explore-recent-chip',onClick:function(){replaySearch(entry);}},Icon('History',18),h('span',{dir:'auto'},entry.q),h('small',null,entry.mode==='people'?t('الأشخاص','People'):entry.mode==='lists'?t('قوائمي','My lists'):entry.format?props.typeLabel(entry.format):t('الأعمال','Media')),Icon('ArrowUpLeft',17));})),
        searchMode==='media'&&!props.onCancelAdd&&h('nav',{className:'lf-explore-quick-types','aria-label':t('تصفّح حسب النوع','Browse by format')},h('h2',null,t('تصفّح حسب النوع','Browse by format')),
          h('div',null,props.types.filter(function(type){return type!==props.allType;}).map(function(type){return h('button',{key:type,type:'button',onClick:function(){cancelSearch();chooseFormat(type);}},Icon('BookOpen',16),props.typeLabel(type));}))),
        searchMode==='media'?h('section',null,h('h2',null,t('اكتشف عملك القادم','Find your next read')),idleResults.length?h('div',{className:'lf-design-search-grid'},idleResults.slice(0,6).map(function(work){return item(work,false);})):searchMessage(searchPending?'loading':loadError?'error':'empty'))
          :h('div',{className:'lf-explore-search-message'},Icon(searchMode==='people'?'Users':'List',32),h('h2',null,searchMode==='people'?t('ابحث عن قارئ','Find a reader'):t('ابحث في قوائمك','Search your lists')),h('p',null,searchMode==='people'?t('الاسم أو اسم المستخدم','Name or username'):t('اسم القائمة أو وصفها','List name or description'))));
    }
    function searchMessage(phase){
      var messages={short:[t('أكمل البحث','Keep typing'),t('حرفان على الأقل','At least two characters')],loading:[t('جارٍ البحث…','Searching…'),''],error:[t('تعذّر الاتصال','Could not connect'),t('حاول مجدداً بعد التحقق من اتصالك','Check your connection and try again')],empty:[t('لا توجد نتائج مطابقة','No matching results'),t('جرّب عنواناً آخر أو غيّر الفلاتر','Try another title or change the filters')]};
      if(phase==='empty'&&searchMode==='people')messages.empty=[t('لا توجد حسابات مطابقة','No matching readers'),t('جرّب الاسم أو اسم المستخدم','Try a name or username')];
      var text=messages[phase];return text&&h('div',{className:'lf-explore-search-message',role:'status'},Icon(phase==='error'?'WifiOff':'Search',30),h('h2',null,text[0]),text[1]&&h('p',null,text[1]));
    }
    function searchBody(){
      if(!searchQuery.trim())return searchIdle();
      if(searchKey(searchQuery).length<2)return searchMessage('short');
      var rows=mediaResults;
      if(searchMode==='media'){
        var scoped=catalogState&&normalized(catalogState.searchQuery)===normalized(searchQuery)&&formatKey(catalogState.searchType)===formatKey(activeSearchType),failed=loadError||remoteFailed||scoped&&catalogState.searchError;
        var phase=searchPhase(searchQuery,rows.length,searchPending||remoteBusy||scoped&&catalogState.searching,failed);
        return h('section',{className:'lf-design-inline-results'},h('p',{className:'lf-design-search-status',role:'status'},phase==='updating'?t('جارٍ تحديث النتائج…','Updating results…'):phase==='partial'?t('بعض المصادر غير متاحة؛ هذه النتائج المتوفرة','Some sources are unavailable; showing available results'):phase==='ready'?editionEntries.length+' '+t('نتيجة متوفرة','available results'):''),
          searchMessage(phase),(phase==='partial'||phase==='error')&&h('button',{type:'button',className:'lf-explore-search-retry',onClick:retryMediaSearch},Icon('RotateCw',17),t('إعادة المحاولة','Try again')),
          suggestionsFor(searchQuery,activeSearchType),h('div',{className:gridClass('lf-design-search-grid')},editionEntries.slice(0,searchLimit).map(searchEntry)),
          (editionEntries.length>searchLimit||scoped&&catalogState.hasMore&&!catalogState.searchError)&&h('button',{className:'lf-explore-search-more',disabled:!!(scoped&&catalogState.searching),onClick:more},t('عرض المزيد','Show more')),
          (phase==='empty'||phase==='partial'||phase==='error')&&root.LorefyProductTools&&root.LorefyProductTools.openMissingRequests&&h('button',{className:'lf-catalog-request-button',onClick:function(){root.LorefyProductTools.openMissingRequests(searchQuery);}},Icon('BookPlus',18),t('طلب إضافة عمل','Request a missing work')));
      }
      if(searchMode==='people')return h('section',{className:'lf-design-inline-results'},searchStatus?searchMessage(searchStatus==='loading'?'loading':'error'):readers.length?readers.map(function(reader){return h('button',{key:reader.id,className:'lf-design-person',onClick:function(){rememberSearch();remember();root.LorefyUserDiscovery.openReaderProfile(reader,root.LorefyUserDiscovery.buildDirectory());}},reader.avatar?h('img',{src:reader.avatar,alt:''}):Icon('UserRound',24),h('span',null,h('strong',{dir:'auto'},reader.name),h('small',{dir:'ltr'},'@'+reader.username)),Icon('ChevronLeft',18));}):searchMessage('empty'),searchStatus==='error'&&h('button',{className:'lf-explore-search-retry',onClick:function(){setSearchAttempt(searchAttempt+1);}},Icon('RotateCw',17),t('إعادة المحاولة','Try again')));
      var lists=[];try{lists=root.LorefyProfileSections?root.LorefyProfileSections.foldersFor({},true,root.localStorage):[];}catch(_){}
      lists=lists.filter(function(list){return normalized(list.name+' '+list.description).includes(normalized(searchQuery));});
      return h('section',{className:'lf-design-inline-results'},lists.length?lists.map(function(list){return h('button',{key:list.id,className:'lf-design-person',onClick:function(){rememberSearch();open({kind:'shelf',title:list.name,items:list.items.map(function(entry){return props.getWork(entry.workId||entry.id);}).filter(Boolean)});}},Icon('List',20),h('span',null,h('strong',null,list.name),h('small',null,list.items.length+' '+t('عنصر','items'))),Icon('ChevronLeft',18));}):h('p',{className:'lf-design-search-status',role:'status'},t('لا توجد قوائم مطابقة في حسابك','No matching lists in your account')));
    }
    function cover(work, eager, featured) {
      var src=props.cover(work),safe=!!(root.LOREFY_RUNTIME&&root.LOREFY_RUNTIME.rightsSafeMedia||root.LOREFY_RELEASE&&root.LOREFY_RELEASE.rightsSafeMedia);
      return h('img', {className:featured?'lf-explore-feature-art':undefined,src:featured?featureArtwork(work,src,safe):src,alt:'',loading:eager?'eager':'lazy',decoding:'async',onError:props.onCoverError,'data-fallback':props.fallback(work)});
    }
    function heroArtwork(work){
      var src=props.cover(work),safe=!!(root.LOREFY_RUNTIME&&root.LOREFY_RUNTIME.rightsSafeMedia||root.LOREFY_RELEASE&&root.LOREFY_RELEASE.rightsSafeMedia);
      if(!root.LorefyCoverMedia)return h('div',{className:'lf-explore-immersive-art','aria-hidden':true},cover(work,true,true));
      return h(root.LorefyCoverMedia,{workId:'explore-art:'+work.id,src:featureArtwork(work,src,safe),fallback:props.fallback(work),language:props.language,loading:'eager',fetchPriority:'high',render:function(surface,retry){
        return h(React.Fragment,null,h('div',{className:'lf-explore-immersive-art','aria-hidden':true},surface),retry&&React.cloneElement(retry,{className:'lf-cover-retry lf-explore-art-retry','aria-label':t('إعادة تحميل الصورة','Retry artwork'),title:t('إعادة تحميل الصورة','Retry artwork')}));
      }});
    }
    function open(value) { dialogInstance.current++;opener.current = root.document.activeElement; setDialog(value); }
    function close() { collectionRequest.current++;setDialog(null); setDraft(null); }
    function openWork(work) { if(searchActive&&searchQuery.trim())rememberSearch();remember(screen.current?.scrollTop,true); if (root.document.activeElement && root.document.activeElement.blur) root.document.activeElement.blur(); props.onWork(work); }
    React.useEffect(function () {
      if (!dialog || !panel.current) return;
      var previous = opener.current;
      (panel.current.querySelector('header>button:last-child')||panel.current.querySelector('button'))?.focus();
      var changed = [], node = panel.current.parentElement;
      while (node && node.parentElement && node !== root.document.body) {
        Array.from(node.parentElement.children).forEach(function (sibling) {
          if (sibling === node || sibling.tagName === 'SCRIPT' || sibling.tagName === 'STYLE') return;
          changed.push([sibling, sibling.inert]); sibling.inert = true;
        }); node = node.parentElement;
      }
      return function () { changed.forEach(function (entry) { entry[0].inert = entry[1]; }); if (previous && previous.isConnected) previous.focus({preventScroll:true}); };
    }, [!!dialog, dialogInstance.current, owner]);
    function trap(event) {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape') { event.preventDefault();event.stopPropagation(); close(); }
      if (event.key !== 'Tab' || !panel.current) return;
      var controls = Array.from(panel.current.querySelectorAll('button:not([disabled]),input,select,a[href]')).filter(function (node) { return node.getClientRects().length; });
      var firstNode = controls[0], lastNode = controls[controls.length - 1];
      if (event.shiftKey && root.document.activeElement === firstNode) { event.preventDefault(); lastNode?.focus(); }
      if (!event.shiftKey && root.document.activeElement === lastNode) { event.preventDefault(); firstNode?.focus(); }
    }
    function searchEntry(entry) {
      var multiple=entry.items.length>1;
      return h('div',{key:entry.key,className:'lf-explore-search-entry','data-edition-group':entry.key},item(entry.work,false),
        multiple&&entry.eligible&&h('div',{className:'lf-search-edition-actions'},h('button',{type:'button',className:'lf-search-editions-button','aria-label':t('طبعات ','Editions of ')+entry.work.title+' · '+entry.items.length,
          onClick:function(){open({kind:'editions',title:entry.work.title,context:editionContext,items:entry.items.map(function(work){return Object.assign({},work);})});}},Icon('BookOpen',16),editionCountLabel(entry.items.length,props.language))));
    }
    function item(work, feedback, edition) {
      // Type, year and rating: shown only by the list view.
      var rating=Number(work.r),rated=!!(work.rSrc&&Number.isFinite(rating)&&rating>0&&rating<=5);
      var inLibrary=!!(props.library&&props.library[work.id]);
      var facts=[props.typeLabel?props.typeLabel(work.type):work.type,Number(work.yr)||''].filter(Boolean).join(' · ');
      var byline=work.metadataOnly?work.source||work._apiSource:work.auth;
      function renderCard(surface, retry) {return h('article', {key:work.id, className:'lf-explore-work lf-cover-card'+(inLibrary?' is-in-library':'')},
        h('button', {type:'button', className:'lf-explore-work-open','data-no-translate':'1',onClick:function () { openWork(work); }, 'aria-label':[surface?.props?.['aria-label'],!edition&&rated&&rating.toFixed(1),work.title,byline,edition&&(editionDescription(work)||t('بيانات الطبعة غير متاحة','Edition details unavailable'))].filter(Boolean).join(' '), title:work.title},
          surface,
          !edition && rated && h('span',{className:'lf-exp-card-rating',dir:'ltr','aria-hidden':true},Score(rating.toFixed(1))), ' ',
          !edition && inLibrary && h('span',{className:'lf-exp-card-inlib','aria-hidden':true},Icon('Check',11)),
          h('strong',{className:'lf-explore-work-caption lf-catalog-work-title',dir:'auto',title:work.title,'data-no-translate':'1'},work.title),' ',h('small',{className:'lf-explore-work-author',dir:'auto',title:byline,'data-no-translate':'1'},byline),' ',!edition&&h('small',{className:'lf-explore-work-meta',dir:'auto','aria-hidden':true},facts,rated&&h(React.Fragment,null,' · ',Score(rating.toFixed(1)))),edition&&h('small',{className:'lf-search-edition-meta',dir:'auto',title:editionDescription(work),'data-no-translate':'1'},editionDescription(work)||t('بيانات الطبعة غير متاحة','Edition details unavailable'))),retry,
        !edition && props.onEditProgress && !inLibrary && h('button', {type:'button', className:'lf-exp-card-quick-add', 'aria-label':t('إضافة إلى مكتبتي: ','Add to my library: ')+work.title, title:t('إضافة إلى مكتبتي','Add to my library'), onClick:function (e) { e.stopPropagation(); remember(); props.onEditProgress(work); }}, Icon('Plus', 14)),
        feedback && h('button', {type:'button', className:'lf-explore-work-options', 'aria-label':t('خيارات اقتراح ', 'Recommendation options for ') + work.title,
          onClick:function () { open({kind:'feedback', work:work, title:work.title}); }}, Icon('Ellipsis', 16)));}
      return root.LorefyCoverMedia?h(root.LorefyCoverMedia,{key:work.id,workId:work.id,src:props.cover(work),fallback:props.fallback(work),loading:'lazy',language:props.language,render:renderCard}):renderCard(cover(work),null);
    }
    var collectionRequest=React.useRef(0);
    React.useEffect(function(){return function(){collectionRequest.current++;};},[owner]);
    async function fillCollection(shelf,title,target,request,existingPager) {
      var pager=existingPager,loader=root.LorefyCatalogLoader;
      if(!pager&&loader&&loader.createCollectionPager)pager=loader.createCollectionPager(sectionType(shelf.key,props.allType));
      function active(){return collectionRequest.current===request;}
      function collect(){
        var candidates=sectionWorks(shelf.key,ranked.concat(props.getCatalog?props.getCatalog():[]),shelfPreferences,props.library,seeds);
        return shelf.lens?discoveryPool(candidates,features,shelf.lens):candidates;
      }
      var items=collect();
      if(active())setDialog({kind:'shelf',title:title,items:items,shelf:shelf,pager:pager,loading:true});
      try {
        // At most three catalog shards per explicit open/Load more action.
        for(var batch=0;active()&&pager&&pager.hasMore()&&items.length<target&&batch<3;batch++){
          await pager.next(active);if(!active())return;items=collect();
        }
        if(active())setDialog({kind:'shelf',title:title,items:items,shelf:shelf,pager:pager,loading:false});
      }catch(_){if(active())setDialog({kind:'shelf',title:title,items:items,shelf:shelf,pager:pager,loading:false,error:true});}
    }
    function openShelf(shelf,title) {
      var request=++collectionRequest.current;setCollectionLimit(60);
      open({kind:'shelf',title:title,items:[],shelf:shelf,loading:true});
      fillCollection(shelf,title,60,request);
    }
    // Open Library publisher names for the bundled publisher keys.
    var PUBLISHER_NAMES={marvel:'Marvel Comics',dc:'DC Comics',image:'Image Comics','dark-horse':'Dark Horse',boom:'BOOM! Studios',archie:'Archie Comics'};
    function publisherItems(entry,live){return browseResults(live,entry[3].map(props.getWork).filter(Boolean),'popular');}
    // The publisher's comics on Open Library, most read first, one page at a time.
    function publisherPage(entry,live,page){
      var api=root.LorefyApiCatalog;
      if(!api||!api.exploreList)return Promise.resolve({live:live,more:false,ok:false});
      return api.exploreList({publisher:PUBLISHER_NAMES[entry[0]]||entry[1]},'popular',page).then(function(result){return {live:live.concat(result.works),more:result.more,ok:true};},function(){return {live:live,more:false,ok:false};});
    }
    // A publisher's bundled works load by id: they are spread over many catalog parts.
    function openPublisher(entry,retry) {
      var request=++collectionRequest.current,loader=root.LorefyCatalogLoader;
      function active(){return collectionRequest.current===request;}
      (retry?setDialog:open)({kind:'shelf',title:entry[1],items:publisherItems(entry,[]),publisher:entry,loading:true});
      if(!retry)setCollectionLimit(60);
      Promise.all([Promise.resolve(loader&&loader.loadWorks&&loader.loadWorks(entry[3])).then(function(){return true;},function(){return false;}),publisherPage(entry,[],1)]).then(function(result){
        var live=result[1];
        if(active())setDialog({kind:'shelf',title:entry[1],items:publisherItems(entry,live.live),publisher:entry,live:live.live,livePage:1,liveMore:live.more,loading:false,error:!result[0]&&!live.ok});
      });
    }
    function moreCollection(){
      if(dialog.loading)return;
      if(dialog.error&&dialog.publisher)return openPublisher(dialog.publisher,true);
      var target=collectionLimit+60;setCollectionLimit(target);
      if(dialog.publisher&&dialog.liveMore&&target>=dialog.items.length){
        var current=dialog,request=collectionRequest.current;
        setDialog(Object.assign({},current,{loading:true}));
        publisherPage(current.publisher,current.live,current.livePage+1).then(function(page){
          if(collectionRequest.current===request)setDialog(Object.assign({},current,{items:publisherItems(current.publisher,page.live),live:page.live,livePage:current.livePage+1,liveMore:page.more,loading:false}));
        });
      }
      if(dialog.shelf)fillCollection(dialog.shelf,dialog.title,target,collectionRequest.current,dialog.pager);
    }
    function workCount(n) {
      if(en)return n+(n===1?' title':' titles');
      if(n===1)return 'عمل واحد';
      if(n===2)return 'عملان';
      var form=new Intl.PluralRules('ar').select(n);
      return n+(form==='few'?' أعمال':form==='many'?' عملًا':' عمل');
    }
    function appliedFilters(searching) {
      var active=searching?searchFilters:filters, tags=[];
      function chip(key,label,patch){
        tags.push(h('button',{key:key,type:'button','aria-label':t('إزالة فلتر: ','Remove filter: ')+label,onClick:function(){
          var next=Object.assign({},active,patch);
          if(searching){setSearchFilters(next);setSearchLimit(36);}else{setFilters(next);setLimit(60);}
          screen.current?.querySelector(searching?'.lf-explore-search-filter':'.lf-explore-format-filter')?.focus({preventScroll:true});
          top();
        }},label,Icon('X',14)));
      }
      (active.genres||[]).forEach(function(g){chip('genre:'+g,genreLabel(g,props.language),{genres:active.genres.filter(function(value){return value!==g;})});});
      if(active.status!=='all')chip('status',active.status==='completed'?t('مكتمل','Completed'):t('مستمر','Ongoing'),{status:'all'});
      if(Number(active.rating)>0)chip('rating',Score(Number(active.rating).toFixed(1)+'+'),{rating:0});
      if(active.short)chip('short',t('قراءة قصيرة','Short read'),{short:false});
      if(searching&&active.sort!=='relevance')chip('sort',active.sort==='rating'?t('الأعلى تقييماً','Top rated'):active.sort==='newest'?t('الأحدث','Newest'):t('الشائع','Popular'),{sort:'relevance'});
      return tags.length?h('div',{className:'lf-explore-applied',role:'group','aria-label':t('الفلاتر المطبّقة','Applied filters')},tags):null;
    }
    function filtersBody() {
      var searching=dialog.kind==='searchFilters', enh=root.LorefyExploreEnhancements;
      var patchDraft=function(p){setDraft(Object.assign({},draft,p));};
      return h(React.Fragment,null,
        searching&&h('label',{className:'lf-explore-filter-field'},t('نوع العمل','Format'),h('select',{value:draft.format||'',onChange:function(event){patchDraft({format:event.target.value});}},h('option',{value:''},t('كل الأعمال','All formats')),props.types.filter(function(type){return type!==props.allType;}).map(function(type){return h('option',{key:type,value:type},props.typeLabel(type));}))),
        h('label',{className:'lf-explore-filter-field'},t('التصنيف','Genre'),h('select',{value:(draft.genres||[])[0]||'',onChange:function(event){patchDraft({genres:event.target.value?[event.target.value]:[]});}},h('option',{value:''},t('الكل','All genres')),props.genres.map(function(genre){return h('option',{key:genre,value:genre},genreLabel(genre,props.language));}))),
        enh&&enh.FilterPillSection&&h(enh.FilterPillSection,{label:t('الحالة','Status'),value:draft.status||'all',options:[{value:'all',label:t('الكل','All')},{value:'completed',label:t('مكتمل','Completed')},{value:'ongoing',label:t('مستمر','Ongoing')}],onChange:function(v){patchDraft({status:v});}}),
        enh&&enh.FilterPillSection&&h(enh.FilterPillSection,{label:t('الحد الأدنى للتقييم','Minimum rating'),value:Number(draft.rating)||0,options:[{value:0,label:t('الكل','Any')},{value:3.5,label:Score('3.5+')},{value:4,label:Score('4.0+')},{value:4.5,label:Score('4.5+')}],onChange:function(v){patchDraft({rating:v});}}),
        enh&&enh.FilterPillSection&&h(enh.FilterPillSection,{label:t('طول العمل','Length'),value:!!draft.short,options:[{value:false,label:t('أي طول','Any length')},{value:true,label:t('قراءة قصيرة','Short read')}],onChange:function(v){patchDraft({short:v});}}),
        enh&&enh.FilterPillSection&&h(enh.FilterPillSection,{label:t('الترتيب','Sort'),value:draft.sort||(searching?'relevance':'popular'),options:(searching?[{value:'relevance',label:t('الأكثر صلة','Relevant')}]:[]).concat([{value:'popular',label:t('الشائع','Popular')},{value:'rating',label:t('الأعلى تقييماً','Top rated')},{value:'newest',label:t('الأحدث','Newest')}]),onChange:function(v){patchDraft({sort:v});}}),
        !(enh&&enh.FilterPillSection)&&h('label',{className:'lf-explore-filter-field'},t('الحالة','Status'),h('select',{value:draft.status,onChange:function(event){patchDraft({status:event.target.value});}},[['all',t('الكل','All')],['completed',t('مكتمل','Completed')],['ongoing',t('مستمر','Ongoing')]].map(function(entry){return h('option',{key:entry[0],value:entry[0]},entry[1]);}))),
        !(enh&&enh.FilterPillSection)&&h('label',{className:'lf-explore-filter-field'},t('الترتيب','Sort'),h('select',{value:draft.sort,onChange:function(event){patchDraft({sort:event.target.value});}},(searching?[['relevance',t('الأكثر صلة','Most relevant')]]:[]).concat([['popular',t('الشائع','Popular')],['rating',t('الأعلى تقييماً','Top rated')],['newest',t('الأحدث','Newest')]]).map(function(entry){return h('option',{key:entry[0],value:entry[0]},entry[1]);}))),
        h('button',{className:'lf-explore-save',onClick:function(){if(searching){searchRetry.current++;setSearchFilters(draft);setSearchLimit(36);}else{setFilters({genres:draft.genres,status:draft.status,rating:Number(draft.rating)||0,short:!!draft.short});setSort(draft.sort);setLimit(60);}close();top();}},t('تطبيق','Apply')),
        h('button',{className:'lf-explore-filter-reset',onClick:function(){setDraft({format:'',genres:[],status:'all',rating:0,short:false,sort:searching?'relevance':'popular'});}},t('إعادة ضبط','Reset')));
    }
    function pickMeta(work) {
      var liked=(shelfPreferences.genres||[]).filter(function(g){return genreMatches(work,g);});
      var reason=liked.length?genreLabel(liked[Math.max(0,preview.indexOf(work))%liked.length],props.language):'';
      var facts=[props.typeLabel(work.type)],score=null;
      if(lens==='short'){
        var pages=first(work,['pages','pageCount']),chapters=first(work,['ch','chapters']);
        facts.push(pages&&pages<=250?pages+t(' صفحة',' pages'):chapters+t(' فصل',' chapters'));
      }else if(work.rSrc&&Number(work.r)>0&&Number(work.r)<=5)score=Score(Number(work.r).toFixed(1));
      return h('span',{className:'lf-explore-pick-meta'},
        h('span',{className:'lf-explore-pick-facts'},facts.join(' · '),score),
        reason&&h('em',{className:'lf-explore-pick-why'},t('لأنك تحب ','Because you like ')+reason));
    }
    var lenses=[['all',t('لك','For you')],['finished',t('مكتمل','Finished')],['short',t('قصير','Short')],['rated',t('4 فأعلى','4 and up')]];
    function personalShelf(){
      if(!eligible.length||eligible.length===features.length)return null;
      var label=lenses.find(function(pair){return pair[0]===lens;})[1];
      var title=t('ترشيحاتك','Your picks');
      return h('section',{className:'lf-explore-shelf lf-curated','data-shelf':'for-you'},
        h('header',{className:'lf-explore-section-head'},h('h2',null,title),
          h('button',{type:'button',disabled:!mix.length,onClick:function(){
            openShelf({key:'for-you',lens:lens},lens==='all'?title:title+' · '+label);
          }},t('عرض الكل','See all'),Icon('ChevronLeft',16))),
        h('div',{className:'lf-pick-lenses',role:'group','aria-label':t('نوع الترشيحات','Filter picks')},
          lenses.map(function(pair){return h('button',{type:'button',key:pair[0],'aria-pressed':pair[0]===lens,onClick:function(){setBatch(0);setLens(pair[0]);}},pair[1]);}),
          mix.length>3&&h('button',{type:'button',className:'lf-pick-refresh','aria-label':t('بدّل الترشيحات','Refresh picks'),title:t('بدّل الترشيحات','Refresh picks'),onClick:function(){setBatch((batch+Math.min(3,mix.length-3))%mix.length);}},Icon('Shuffle',19))),
        preview.length?h('div',{className:'lf-explore-picks',key:lens+batch,'aria-live':'polite'},preview.map(function(w,i){return pick(w,i===0);}))
          :h('p',{role:'status',className:'lf-mix-empty'},t('لا توجد ترشيحات بهذا الاختيار. جرّب فلترًا آخر.','No picks here yet. Try another filter.')));
    }
    // Own classes: the layered cinema rules for rail cards are !important and cannot be overridden.
    function pick(work, lead) {
      var byline=work.metadataOnly?work.source||work._apiSource:work.auth;
      function renderCard(surface, retry) {return h('article',{key:work.id,className:'lf-explore-pick'+(lead?' is-lead':'')},
        h('button',{type:'button',className:'lf-explore-pick-open','data-no-translate':'1',onClick:function(){openWork(work);},'aria-label':[work.title,byline].filter(Boolean).join(' · ')},surface,
          h('span',{className:'lf-explore-pick-copy'},h('strong',{dir:'auto'},work.title),byline&&h('small',{dir:'auto'},byline),pickMeta(work))),retry,
          props.onFeedback&&h('button',{type:'button',className:'lf-pick-feedback','aria-label':t('خيارات اقتراح ','Recommendation options for ')+work.title,
            onClick:function(){open({kind:'feedback',work:work,title:work.title});}},Icon('Ellipsis',17)));}
      return root.LorefyCoverMedia?h(root.LorefyCoverMedia,{key:work.id,workId:work.id,src:props.cover(work),fallback:props.fallback(work),loading:lead?'eager':'lazy',language:props.language,render:renderCard}):renderCard(cover(work,lead),null);
    }
    function section(shelf) {
      var title = shelf.key.indexOf('genre-') === 0 ? genreLabel(shelf.title, props.language) : shelf.title;
      var eyebrow=shelf.key==='genre-0'?shelf.subtitle:'';
      return h('section', {key:shelf.key, className:'lf-explore-shelf', 'data-shelf':shelf.key},
        h('header', {className:'lf-explore-section-head'}, h('div', null, eyebrow&&h('small',{className:'lf-explore-section-eyebrow'},eyebrow), h('h2', {dir:'auto'}, title)),
          h('button', {onClick:function () { openShelf(shelf,title); }}, t('عرض الكل', 'See all'), Icon('ChevronLeft', 16))),
        root.LorefyCoverMedia?.RetryGroup&&h(root.LorefyCoverMedia.RetryGroup,{language:props.language,scope:'.lf-explore-shelf'}),
        shelf.items.length?h('div', {className:'lf-explore-rail'}, shelf.items.map(function (work) { return item(work, false); })):
          h('button',{className:'lf-explore-short-cta',onClick:function(){openShelf(shelf,title);}},h('span',{className:'lf-explore-short-icon','aria-hidden':true},Icon('Hourglass',24)),
            h('span',null,h('strong',null,t('اكتشف قراءة قصيرة','Find a shorter read')),h('small',null,t('حكايات تُنهيها في جلسة أو جلستين','Stories you can finish in a sitting or two'))),Icon('ChevronLeft',18)));
    }
    function toggle(field, value) {
      setDraft(function (current) { var next=Object.assign({},current), values=(current[field] || []).slice(); next[field]=values.includes(value)?values.filter(function(x){return x!==value;}):values.concat(value); return next; });
    }
    function preferencesBody() {
      var enh=root.LorefyExploreEnhancements;
      if(enh&&enh.TastePillGroup){
        return h(React.Fragment,null,
          h(enh.TastePillGroup,{label:t('أنواع الأعمال المفضلة','Favorite formats'),selected:draft.formats||[],items:props.types.filter(function(type){return type!==props.allType;}).map(function(type){return {value:type,label:props.typeLabel(type)};}),onToggle:function(v){toggle('formats',v);}}),
          h(enh.TastePillGroup,{label:t('التصنيفات المفضلة','Favorite genres'),selected:draft.genres||[],items:props.genres.map(function(genre){return {value:genre,label:genreLabel(genre,props.language)};}),onToggle:function(v){toggle('genres',v);}}),
          h('button',{className:'lf-explore-save',onClick:function(){props.onPreferences(draft);close();}},t('حفظ الذوق','Save taste')));
      }
      return h(React.Fragment,null,
        h('details',{className:'lf-explore-filter-options'},h('summary',null,t('أنواع الأعمال','Formats')+' · '+(draft.formats||[]).length),
          h('div',{className:'lf-explore-preferences'},props.types.filter(function(type){return type!==props.allType;}).map(function(type){return h('label',{key:type},h('input',{type:'checkbox',checked:(draft.formats||[]).includes(type),onChange:function(){toggle('formats',type);}}),props.typeLabel(type));}))),
        h('details',{className:'lf-explore-filter-options'},h('summary',null,t('التصنيفات','Genres')+' · '+(draft.genres||[]).length),
          h('div',{className:'lf-explore-preferences'},props.genres.map(function(genre){return h('label',{key:genre},h('input',{type:'checkbox',checked:(draft.genres||[]).includes(genre),onChange:function(){toggle('genres',genre);}}),genreLabel(genre,props.language));}))),
        h('button',{className:'lf-explore-save',onClick:function(){props.onPreferences(draft);close();}},t('حفظ','Save')));
    }
    function chooseFormat(type) { root.clearTimeout(inputTimer.current);setFilters({genres:[],status:'all',rating:0});setFormat(type); setMode('browse'); setQuery(''); setSort('popular'); setLimit(60); top(); }
    function back() { root.clearTimeout(inputTimer.current);setFormat(''); setMode('browse'); setQuery(''); top(); }
    function featureControls() {
      return h('div',{className:'lf-explore-feature-controls'},h('button',{'aria-label':t('العمل السابق','Previous work'),onClick:function(){setPaused(true);setSlide((slide+features.length-1)%features.length);}},Icon('ChevronRight',16)),
          features.map(function(work,index){return h('button',{key:work.id,className:'lf-explore-feature-dot','aria-label':work.title,'aria-pressed':index===slide%features.length,onClick:function(){setPaused(true);setSlide(index);}},h('span',null));}),
          h('button',{'aria-label':t('العمل التالي','Next work'),onClick:function(){setPaused(true);setSlide(slide+1);}},Icon('ChevronLeft',16)),
          !reducedMotion && h('button',{type:'button',className:'lf-explore-feature-rotation','aria-label':paused?t('تشغيل العرض التلقائي','Start automatic slideshow'):t('إيقاف العرض التلقائي','Pause automatic slideshow'),title:paused?t('تشغيل العرض التلقائي','Start automatic slideshow'):t('إيقاف العرض التلقائي','Pause automatic slideshow'),onClick:function(){setPaused(function(value){return !value;});}},Icon(paused?'Play':'Pause',16)));
    }
    function carousel() {
      if (!selected) return null;
      var rating=Number(selected.r),rated=selected.rSrc&&Number.isFinite(rating)&&rating>0&&rating<=5;
      var poster=h('button',{type:'button',className:'lf-explore-feature-poster','aria-label':t('فتح ','Open ')+selected.title,onClick:function(){openWork(selected);}},cover(selected,true));
      if(root.LorefyLibraryMedia)poster=root.LorefyLibraryMedia.card(poster,{lang:props.language,workId:selected.id,title:selected.title,loading:'eager'});
      var many=features.length>1;
      // A horizontal swipe turns the page like the arrows do; the tap that ends a swipe does not open the work.
      function swipeStart(event){heroSwipe.x=many&&event.isPrimary?event.clientX:null;heroSwipe.moved=false;}
      function swipeEnd(event){
        if(heroSwipe.x==null)return;var dx=event.clientX-heroSwipe.x;heroSwipe.x=null;if(Math.abs(dx)<48)return;
        heroSwipe.moved=true;setPaused(true);var forward=en?dx<0:dx>0;setSlide(forward?slide+1:(slide+features.length-1)%features.length);
      }
      return h('section', {className:'lf-explore-feature',ref:hero,'aria-label':t('تحت الضوء','Spotlight'),'data-featured-work':selected.id,
        onPointerDown:swipeStart,onPointerUp:swipeEnd,onPointerCancel:function(){heroSwipe.x=null;},onClickCapture:function(event){if(heroSwipe.moved){heroSwipe.moved=false;event.preventDefault();event.stopPropagation();}}},
        heroArtwork(selected),
        h('div',{className:'lf-spot-books'},features.map(function(work,index){
          var side=(index-slide%features.length+features.length)%features.length;
          if(!side)return h('div',{key:work.id,className:'lf-spot-book', 'data-pos':'front'},poster);
          return h('div',{key:work.id,className:'lf-spot-book','data-pos':side===1?'next':'previous'},
            h('button',{type:'button','aria-label':t('اعرض ','Preview ')+work.title,onClick:function(){setPaused(true);setSlide(index);}},cover(work,true)));
        })),
        h('div',{className:'lf-explore-feature-card',key:selected.id},
          h('div',{className:'lf-design-feature-copy'},
            h('span',{className:'lf-explore-feature-label'},t('تحت الضوء','Spotlight')),
            h('button',{type:'button',className:'lf-explore-feature-open',onClick:function(){openWork(selected);},'aria-label':selected.title},h('strong',{dir:'auto','data-no-translate':'1'},selected.title)),
            h('p',{className:'lf-spot-byline',dir:'auto','data-no-translate':'1'},[selected.auth,selected.yr].filter(Boolean).join(' · ')),
            h('div',{className:'lf-explore-feature-action-row'},
              h('button',{type:'button',className:'lf-exp-feature-cta',onClick:function(){openWork(selected);}},t('عرض العمل','View work')),
              props.onEditProgress&&h('button',{type:'button',className:'lf-explore-feature-add','aria-label':t('إضافة إلى مكتبتي: ','Add to my library: ')+selected.title,title:t('إضافة إلى مكتبتي','Add to my library'),onClick:function(){remember();props.onEditProgress(selected);}},Icon(props.library&&props.library[selected.id]?'Check':'Plus',21)),
              h('span',{className:'lf-explore-feature-meta',dir:en?'ltr':'rtl'},props.typeLabel(selected.type),rated&&h('span',{className:'lf-explore-feature-score',dir:'ltr'},rating.toFixed(1),Icon('Feather',15)))))),
        many&&featureControls());
    }
    var immersive=!!selected&&!format&&mode==='you'&&!searchActive;
    var pageTitle=format?props.typeLabel(format):props.onCancelAdd?t('إضافة عمل','Add a work'):searchActive?t('البحث','Search'):t('استكشف','Explore');
    return h('div', {className:'lf-screen-scroll lf-discover-page lf-explore-studio lf-explore-cinema'+(format?' is-format':'')+(immersive?' has-feature':'')+(searchActive?' is-searching':'')+(!format&&!searchActive&&mode==='browse'?' is-types':''),dir:en?'ltr':'rtl',ref:screen,onScroll:function(event){
      // The small-title bar sits right after the header; it reaches the top, and shows, once the header has scrolled away.
      var node=event.currentTarget,header=node.querySelector('.lf-explore-header');
      node.toggleAttribute('data-scrolled',node.scrollTop>(header?header.offsetTop+header.offsetHeight:44));remember(node.scrollTop);}},

      h('div',{className:'lf-explore-header',dir:format?'ltr':undefined},
        format && h('button',{className:'lf-explore-icon','aria-label':t('العودة إلى الأنواع','Back to types'),onClick:back},Icon(en?'ArrowLeft':'ArrowRight')),
        h('div',null,h('h1',{tabIndex:-1},pageTitle)),format&&viewToggle(),
        searchActive&&!format?h('button',{className:'lf-explore-search-cancel',onClick:cancelSearch},t('إلغاء','Cancel')):format ? h('button',{className:'lf-explore-icon lf-explore-format-filter','aria-label':t('تصفية الأعمال','Filter works'),onClick:function(){setDraft(Object.assign({},filters,{sort:sort}));open({kind:'filters',title:t('تصفية الأعمال','Filter works')});}},Icon('SlidersHorizontal',22)) : h('button',{className:'lf-explore-icon','aria-label':t('تعديل ذوقي','Edit preferences'),onClick:function(){setDraft(Object.assign({},props.preferences));open({kind:'preferences',title:t('ذوقك في القراءة','Your reading taste')});}},Icon('SlidersHorizontal',22))),
      // Sticky and zero-height: once the large title scrolls under it, it shows the small title on a material bar.
      h('div',{className:'lf-explore-navbar','aria-hidden':true},h('span',{dir:'auto'},pageTitle)),
      format ? h('label',{key:'format-search-'+format,className:'lf-explore-format-search','data-lorefy-catalog-search':format},Icon('Search'),h('input',{type:'search',dir:'auto',ref:formatSearchInput,defaultValue:query,'aria-label':t('بحث في ','Search ')+props.typeLabel(format),placeholder:t('ابحث في ','Search ')+props.typeLabel(format),onChange:function(event){var value=event.target.value;searchRetry.current++;root.clearTimeout(inputTimer.current);inputTimer.current=root.setTimeout(function(){setQuery(value);setLimit(60);},180);},onKeyDown:function(event){if(event.key==='Escape'){event.target.blur();back();}if(event.key==='Enter'){root.clearTimeout(inputTimer.current);setQuery(event.currentTarget.value);setLimit(60);}}})) :
        h('div',{key:'global-search',className:'lf-design-inline-search lf-search-box','data-lorefy-catalog-search':searchFilters.format||props.allType,'data-lorefy-search-local':searchMode==='media'?undefined:'true'},Icon('Search'),h('input',{type:'search',dir:'auto',ref:searchInput,defaultValue:searchQuery,autoComplete:'off',enterKeyHint:'search','aria-label':t('بحث','Search'),placeholder:searchMode==='people'?t('ابحث عن شخص','Search people'):searchMode==='lists'?t('ابحث في قوائمك','Search your lists'):t('ابحث عن عمل أو مؤلف','Search media or authors'),onFocus:function(){setSearchActive(true);},onChange:function(event){var value=event.target.value;searchRetry.current++;root.clearTimeout(inputTimer.current);inputTimer.current=root.setTimeout(function(){setSearchQuery(value);},180);},onKeyDown:function(event){if(event.key==='Escape')cancelSearch();if(event.key==='Enter'){root.clearTimeout(inputTimer.current);setSearchQuery(event.currentTarget.value);rememberSearch();event.currentTarget.blur();}}}),searchActive&&h('button',{type:'button',className:'lf-explore-search-clear','aria-label':t('مسح البحث','Clear search'),title:t('مسح البحث','Clear search'),onClick:clearSearch},Icon('X',17))),
      format&&query.trim()&&!resultCount&&!remoteBusy&&root.LorefyProductTools&&root.LorefyProductTools.openMissingRequests&&h('button',{type:'button',className:'lf-catalog-request-button',onClick:function(){root.LorefyProductTools.openMissingRequests(query);}},Icon('BookPlus',16),t('عمل غير موجود؟','Missing work?')),
      !format&&searchActive&&!props.onCancelAdd&&h('div',{className:'lf-design-search-modes',role:'tablist','aria-label':t('نوع البحث','Search type'),onKeyDown:navigateTabs},[['media',t('الأعمال','Media'),'BookOpen'],['people',t('الأشخاص','People'),'Users'],['lists',t('قوائمي','My lists'),'List']].map(function(entry){return h('button',{key:entry[0],role:'tab',tabIndex:searchMode===entry[0]?0:-1,'aria-selected':searchMode===entry[0],onClick:function(){changeSearchMode(entry[0]);}},Icon(entry[2],16),entry[1]);})),
      !format&&searchActive&&searchMode==='media'&&h('div',{className:'lf-explore-search-tools'},h('button',{className:'lf-explore-search-filter',onClick:function(){setDraft(Object.assign({},searchFilters));open({kind:'searchFilters',title:t('تصفية البحث','Search filters')});}},Icon('SlidersHorizontal',17),t('الفلاتر','Filters'),(searchFilters.genres.length||searchFilters.status!=='all')&&h('span',null,t('مفعّلة','Active'))),h('select',{className:'lf-explore-search-format','aria-label':t('نوع العمل','Format'),value:searchFilters.format,onChange:function(event){searchRetry.current++;setRemoteSearch(null);setSearchFilters(Object.assign({},searchFilters,{format:event.target.value}));setSearchLimit(36);}},h('option',{value:''},t('كل الأعمال','All formats')),props.types.filter(function(type){return type!==props.allType;}).map(function(type){return h('option',{key:type,value:type},props.typeLabel(type));})),viewToggle()),
      !format&&searchActive&&searchMode==='media'&&searchQuery.trim()&&root.LorefyExploreEnhancements&&root.LorefyExploreEnhancements.QuickFilterRail&&h(root.LorefyExploreEnhancements.QuickFilterRail,{searching:true,language:props.language,filters:searchFilters,types:props.types,allType:props.allType,typeLabel:props.typeLabel,onPatch:function(patch){searchRetry.current++;setRemoteSearch(null);setSearchFilters(Object.assign({},searchFilters,patch));setSearchLimit(36);}}),
      format ? h('div',{className:'lf-explore-sorts',role:'group','aria-label':t('ترتيب الأعمال','Sort works')},[['popular',t('الشائع','Popular')],['rating',t('الأعلى تقييماً','Top rated')],['newest',t('الجديد','New')]].map(function(entry){return h('button',{key:entry[0],'aria-pressed':sort===entry[0],onClick:function(){setSort(entry[0]);setLimit(60);top();}},entry[1]);})) :
        !searchActive&&h('div',{className:'lf-explore-tabs',role:'tablist','aria-label':t('أقسام استكشف','Explore views'),onKeyDown:navigateTabs},[['you',t('مختارات','Discover')],['browse',t('الأنواع','Types')]].map(function(tab){return h('button',{key:tab[0],role:'tab',id:'explore-tab-'+tab[0],tabIndex:mode===tab[0]?0:-1,'aria-controls':'explore-panel','aria-selected':mode===tab[0],onClick:function(){setMode(tab[0]);top();}},tab[1]);})),
      format&&root.LorefyExploreEnhancements&&root.LorefyExploreEnhancements.QuickFilterRail&&h(root.LorefyExploreEnhancements.QuickFilterRail,{searching:false,language:props.language,filters:filters,onPatch:function(patch){setFilters(Object.assign({},filters,patch));setLimit(60);top();}}),
      format&&root.LorefyExploreEnhancements&&root.LorefyExploreEnhancements.FormatGenreStrip&&h(root.LorefyExploreEnhancements.FormatGenreStrip,{language:props.language,genres:props.genres,activeGenres:filters.genres||[],genreLabel:function(g){return genreLabel(g,props.language);},onSelect:function(nextGenres){setFilters(Object.assign({},filters,{genres:nextGenres}));setLimit(60);top();}}),
      (format||searchActive&&searchMode==='media')&&appliedFilters(!format),
      format ? h(React.Fragment,null,
        h('p',{className:'lf-explore-catalog-status',role:'status'},loadError||remoteFailed||catalogState&&catalogState.searchError?t('تعذر تحميل النتائج، حاول مجدداً.','Could not load results. Try again.'):remoteBusy||catalogState&&catalogState.searching?t('جارٍ البحث…','Searching…'):(!catalogReady||liveLoading)&&!resultCount?t('جارٍ تحميل الأعمال…','Loading works…'):resultCount>0?t('متاح: ','Available: ')+workCount(resultCount):''),
        suggestionsFor(query,format),
        h('div',{className:gridClass('lf-explore-format-grid')},groupingActive?editionEntries.slice(0,limit).map(searchEntry):results.slice(0,limit).map(function(work){return item(work,false);})),
        !results.length&&catalogReady&&!liveLoading&&!loadError&&!remoteBusy&&!remoteFailed&&!(catalogState&&(catalogState.searching||catalogState.searchError))&&h('p',{className:'lf-explore-empty'},t('لا توجد نتائج لهذا البحث','No results for this search')),
        h('div',{ref:sentinel,className:'lf-explore-more'},loadError||remoteFailed||catalogState&&catalogState.searchError?h('button',{type:'button',onClick:retryMediaSearch},t('إعادة المحاولة','Try again')):(limit<resultCount||liveCurrent&&liveCurrent.more||catalogState&&catalogState.hasMore)&&h('button',{onClick:more},t('تحميل المزيد','Load more')))) :
        searchActive?searchBody():h('div',{role:'tabpanel',id:'explore-panel','aria-labelledby':'explore-tab-'+mode},mode==='you'?h(React.Fragment,null,carousel(),
          !catalogReady&&h('p',{className:'lf-explore-catalog-status',role:'status'},t('جارٍ تحديث المكتبة…','Updating the library…')),
          eligible.length?personalShelf():h('div',{className:'lf-explore-empty'},h('h2',null,t('لا توجد اقتراحات بعد','No suggestions yet'))),
          moods(),
          root.LorefyExploreEnhancements&&root.LorefyExploreEnhancements.TrendingCommunityShelf&&props.friendProps&&h(root.LorefyExploreEnhancements.TrendingCommunityShelf,{reviews:props.friendProps.reviews,getWork:props.getWork,library:library,language:props.language,cover:props.cover,fallback:props.fallback,onCoverError:props.onCoverError,onOpen:openWork,onSeeAll:function(title,items){setCollectionLimit(60);open({kind:'shelf',title:title,items:items});}}),
          root.LorefyFriendActivity&&props.friendProps&&h(root.LorefyFriendActivity.Rails,Object.assign({},props.friendProps,{compact:true,showRecent:false,onSeeAll:function(title,items){setCollectionLimit(60);open({kind:'shelf',title:title,items:items});}})),feed.map(section)):
          h('section',{className:'lf-explore-browse'},h('h2',null,t('أنواع الأعمال','Formats')),h('div',{className:'lf-explore-category-grid'},props.types.filter(function(type){return type!==props.allType;}).map(function(type){
            var category=categories.find(function(entry){return entry.type===type;})||{type:type};
            // A work whose cover is only the generated placeholder would show "No cover" on the format card; the icon tile reads better.
            var representative=[category.rep].concat(ranked.length?ranked:catalog).find(function(work){return work&&formatKey(work.type)===formatKey(type)&&!work.metadataOnly&&!/^data:/.test(props.cover(work)||'data:');});
            var categoryCard=h('button',{key:type,className:'lf-explore-category',onClick:function(){chooseFormat(type);}},h('span',{className:'lf-explore-category-art'},representative?cover(representative):Icon('BookOpen',32)),
              h('span',{className:'lf-explore-category-copy'},h('span',{className:'lf-exp-cat-text'},h('strong',null,props.typeLabel(type))),Icon('ChevronLeft',18)));
            return root.LorefyLibraryMedia&&representative?root.LorefyLibraryMedia.card(categoryCard,{lang:props.language,workId:'format:'+type+':'+representative.id,title:props.typeLabel(type)}):categoryCard;
          })),
          root.LorefyExploreEnhancements&&root.LorefyExploreEnhancements.BrowseCollections&&h(root.LorefyExploreEnhancements.BrowseCollections,{language:props.language,onOpenShelf:function(shelf,title){openShelf(shelf,title);}}),
          root.LorefyExploreEnhancements&&root.LorefyExploreEnhancements.BrowseGenres&&h(root.LorefyExploreEnhancements.BrowseGenres,{language:props.language,genres:props.genres,genreLabel:function(g){return genreLabel(g,props.language);},onPickGenre:function(genre,label){
            var matches=ranked.concat(props.getCatalog?props.getCatalog():[]).filter(function(w){return genreMatches(w,genre);});
            var seen=new Set(),dedup=[];matches.forEach(function(w){if(w&&w.id&&!seen.has(String(w.id))){seen.add(String(w.id));dedup.push(w);}});
            setCollectionLimit(60);open({kind:'shelf',title:label,items:dedup});
          }}),
          (publishers||[]).length>0&&h('div',{className:'lf-explore-publishers'},h('header',{className:'lf-explore-section-head'},h('div',null,h('small',{className:'lf-explore-section-eyebrow'},t('دور النشر','Comic imprints')),h('h2',null,t('ناشرو الكوميكس','Comic publishers')))),h('div',{className:'lf-explore-category-grid'},publishers.map(function(entry){
            var pubArt = root.LorefyCoverAPI && root.LorefyCoverAPI.displayUrl ? root.LorefyCoverAPI.displayUrl(entry[2]) : entry[2];
            return h('button',{key:entry[0],className:'lf-explore-category',onClick:function(){openPublisher(entry);}},h('span',{className:'lf-explore-category-art'},h('img',{src:pubArt,alt:'',loading:'lazy',decoding:'async',referrerPolicy:'no-referrer'})),
              h('span',{className:'lf-explore-category-copy'},h('span',{className:'lf-exp-cat-text'},h('strong',{dir:'ltr','data-no-translate':'1'},entry[1])),Icon('ChevronLeft',18)));
          }))))),
      dialog&&h('div',{className:'lf-explore-overlay'+(dialog.kind==='shelf'?' is-fullscreen':''),onClick:function(event){if(event.target===event.currentTarget)close();},onKeyDown:trap},h('section',{className:'lf-explore-dialog'+(dialog.kind==='editions'?' lf-search-editions-dialog':''),ref:panel,role:'dialog','aria-modal':true,'aria-label':dialog.title},
        h('header',null,h('h2',{dir:'auto'},dialog.title),dialog.kind==='shelf'&&viewToggle(),h('button',{className:'lf-explore-icon','aria-label':t('إغلاق','Close'),onClick:close},Icon('X'))),
        dialog.kind==='editions'?h('div',{className:'lf-explore-dialog-grid lf-search-edition-grid'},dialog.items.map(function(work){return item(work,false,true);})):dialog.kind==='preferences'?preferencesBody():dialog.kind==='filters'||dialog.kind==='searchFilters'?filtersBody():dialog.kind==='feedback'?h('div',{className:'lf-explore-feedback'},[['more_like_this',t('المزيد مثل هذا','More like this'),'Sparkles'],['not_interested',t('غير مهتم','Not interested'),'EyeOff']].map(function(action){return h('button',{key:action[0],onClick:function(){props.onFeedback(dialog.work.id,action[0]);setRevision(function(n){return n+1;});close();}},Icon(action[2]),action[1]);})):
          h('div',{className:gridClass('lf-explore-dialog-grid')},dialog.items.slice(0,collectionLimit).map(function(work){return item(work,false);}),dialog.loading&&h('p',{className:'lf-explore-collection-status',role:'status'},t('جارٍ تحميل الأعمال…','Loading works…')),!dialog.loading&&!dialog.error&&!dialog.items.length&&h('div',{className:'lf-empty',role:'status'},h('i',{'aria-hidden':true},Icon('BookOpen')),h('strong',null,t('لا توجد أعمال هنا بعد','No works here yet'))),(collectionLimit<dialog.items.length||dialog.liveMore||dialog.pager&&dialog.pager.hasMore()||dialog.error)&&h('button',{className:'lf-explore-collection-more',disabled:dialog.loading,onClick:moreCollection},dialog.error?t('إعادة المحاولة','Try again'):t('تحميل المزيد','Load more'))))));
  }
  return {discoveryPool:discoveryPool,discoveryBatch:discoveryBatch,buildCategories:buildCategories,editionCountLabel:editionCountLabel,groupSearchEditions:groupSearchEditions,rankSearchResults:rankSearchResults,searchPhase:searchPhase,readSearchHistory:readSearchHistory,saveSearchHistory:saveSearchHistory,clearSearchHistory:clearSearchHistory,featureArtwork:featureArtwork,sectionWorks:sectionWorks,sectionType:sectionType,matchesFilters:matchesFilters,catalogResults:catalogResults, featuredWorks:featuredWorks, genreLabel: genreLabel, formatKey: formatKey, collections: COLLECTIONS, SearchSuggestions: SearchSuggestions, readingSnapshot: readingSnapshot, readingItems: readingItems, buildShelves: buildShelves, Explore: Explore};
});
