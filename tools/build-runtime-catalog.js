'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const data = require('../modules/lorefy-catalog-data');
const policy = require('../modules/lorefy-catalog-policy');
const identity = require('../modules/lorefy-catalog-identity');
const editorial = require('../uploads/lorefy-editorial-picks');
const root = path.resolve(__dirname, '..');

function featuresRuntime() {
  const source = fs.readFileSync(path.join(root, 'uploads/files/lorefy-app.js'), 'utf8');
  const start = source.indexOf('const SEARCH_CACHE=');
  const end = source.indexOf('function App(', start);
  const context = {window:{}, arGenreOf:x=>x};
  vm.createContext(context);
  vm.runInContext(source.slice(start,end) + ';window.features={workGenreKeys,normTasteKey};', context);
  return context.window.features;
}
// Comic publishers Explore can browse, matched on the record's `pl`; imprints join their publisher.
const COMIC_PUBLISHERS = [
  ['marvel', 'Marvel', /^(?:marvel|icon comics|epic comics)/i], ['dc', 'DC', /^(?:dc comics|vertigo|wildstorm)/i],
  ['image', 'Image', /^(?:image comics|top cow|skybound)/i], ['dark-horse', 'Dark Horse', /^dark horse/i],
  ['boom', 'BOOM! Studios', /^boom/i], ['idw', 'IDW', /^idw/i], ['archie', 'Archie', /^archie/i],
  ['oni', 'Oni Press', /^oni press/i], ['fantagraphics', 'Fantagraphics', /^fantagraphics/i],
  ['drawn-quarterly', 'Drawn & Quarterly', /^drawn & quarterly/i], ['king-features', 'King Features', /^king features/i],
  ['dupuis', 'Dupuis', /^dupuis/i], ['dargaud', 'Dargaud', /^dargaud/i], ['lombard', 'Le Lombard', /^(?:le )?lombard/i],
  ['casterman', 'Casterman', /^casterman/i], ['delcourt', 'Delcourt', /^delcourt/i], ['glenat', 'Glénat', /^gl[ée]nat/i],
  ['bonelli', 'Sergio Bonelli', /^sergio bonelli/i], ['norma', 'Norma Editorial', /^norma editorial/i]
];
// Shelves and rails show artwork: a work whose cover the app cannot show stays searchable but is not promoted.
require('../modules/lorefy-cover-api.js');
const covered = record => Boolean(globalThis.LorefyCoverAPI.primary(record));
function compactRecord(record, features) {
  const fields = ['id','title','ar','auth','type','yr','ch','vol','pages','r','rSrc','pop',
    'weeklyReads','listAdds','baseRatings','baseReviews','sourceCoverUrl','coverImage',
    'cover','sourceCover','genres','tags','altTitles','authorAliases','st','rec',
    'contentRating','isAdult','adult','aiGenerated','isAiGenerated','language','originalLanguage','malId','anilistId','_apiDynamic','_apiSource','pl','related','sc',
    '_catalogMergedIds','_catalogEditions','alternateCovers',
    'metadataOnly','catalogLevel','typeSource','wikidataId','source','sourceUrl','sourceLicense','awards','seriesFirst','comicSeriesFirst','gutenberg'];
  const card = {_catalogCompact:true};
  for (const key of fields) if(record[key]!==undefined) card[key]=record[key];
  card._tasteGenreKeys = features.workGenreKeys(record).filter(key=>key.length<=40).slice(0,32);
  card._tasteType = features.normTasteKey(record.type);
  card._tasteAuthor = features.normTasteKey(record.auth);
  card._recommendationEligible = covered(record) && policy.isRecommendationEligible(record);
  card._discoveryEligible = covered(record) && policy.isDiscoveryEligible(record);
  for (const key of ['synopsis','synopsisAr','synopsisEn','description','sourceSynopsis','originalSynopsis']) {
    if (typeof record[key] === 'string' && record[key]) card[key] = record[key].slice(0,400);
  }
  if (record.synopsisAttribution) card.synopsisAttribution = record.synopsisAttribution;
  if(record.provenance) card.provenance={url:record.provenance.url,acceptableUse:record.provenance.acceptableUse,license:record.provenance.license,webNovelUrl:record.provenance.webNovelUrl,publisherUrl:record.provenance.publisherUrl};
  if (card.ar === card.title) card.ar = '';
  return card;
}
// Most works reach the app one record at a time, never merged, so a MAL, retailer or piracy
// cover is replaced here with the safe cover the merged work chooses (see mergeRecord).
function safeCovers(parts) {
  const copies = parts.flatMap(part => part.rows.filter(row => row.id).map(row => structuredClone(row)));
  identity.organizeCatalog(copies, {aliases:{}});
  const covers = new Map();
  for (const work of copies) {
    if (!work.sourceCoverUrl || identity.isRiskyCover(work.sourceCoverUrl)) continue;
    for (const id of work._catalogMergedIds || [work.id]) covers.set(String(id), work.sourceCoverUrl);
  }
  return covers;
}
function main() {
  const features = featuresRuntime();
  const dir = path.join(root, 'uploads/catalog-runtime');
  fs.mkdirSync(dir,{recursive:true});
  let sourceBytes=0, runtimeBytes=0, count=0;
  const contentHash = crypto.createHash('sha256');
  const parts = fs.readdirSync(path.join(root,'uploads')).filter(x=>/^lorefy-data-part\d+\.js$/.test(x)).map(name => {
    const source = fs.readFileSync(path.join(root,'uploads',name),'utf8');
    const rows = data.extractCatalogRecords(source);
    editorial.apply(rows);
    policy.filterInPlace(rows);
    // Same rename as uploads/lorefy-catalog-quality.js, so precomputed taste keys match.
    for (const row of rows) if (/^(?:مانهوا صيني|مانهوا صينية|مانهوا صينيّة|manhua)$/i.test(String(row.type||''))) row.type = 'مانها';
    return {name, sourceBytes: Buffer.byteLength(source), rows};
  });
  const covers = safeCovers(parts);
  // The catalog worker never loads chapter metadata, so its provider statuses are applied here.
  const chapterWindow = {};
  vm.runInNewContext(fs.readFileSync(path.join(root,'uploads/lorefy-chapter-overrides.js'),'utf8'), {window: chapterWindow});
  const qualityWindow = {LorefyMangaData: []};
  vm.runInNewContext(fs.readFileSync(path.join(root,'uploads/lorefy-catalog-quality.js'),'utf8'), {window: qualityWindow});
  const statusFor = work => qualityWindow.LorefyCatalogQuality.statusFor(work, chapterWindow.LorefyChapterData);
  // Explore shelves read these from the worker catalog; the full series order loads on the work page.
  const seriesWindow = {};
  vm.runInNewContext(fs.readFileSync(path.join(root,'uploads/lorefy-series-catalog.js'),'utf8'), {window: seriesWindow});
  const books = seriesWindow.LorefySeriesCatalog;
  const seriesLength = new Map();
  for (const [, , entries] of Object.values(books.series)) {
    const first = String((entries.find(e => e[0] === 1) || entries[0])[1]);
    // Series with an award-winning book first; length alone favours long TV tie-in lines.
    const score = (entries.some(e => books.awards[e[1]]) ? 100 : 0) + Math.min(entries.length, 12);
    seriesLength.set(first, Math.max(seriesLength.get(first) || 0, score));
  }
  const seriesFirst = new Set(seriesLength.keys());
  // Volume 1 of each comic series (tools/import-openlibrary-comic-volumes.cjs), ranked by how many volumes follow.
  const comicWindow = {};
  vm.runInNewContext(fs.readFileSync(path.join(root,'uploads/lorefy-comic-series.js'),'utf8'), {window: comicWindow});
  const comicFirst = new Map(Object.values(comicWindow.LorefyComicSeries.series).filter(s => s[2][0][0] === 1).map(s => [String(s[2][0][1]), s[2].length]));
  const freeWindow = {};
  vm.runInNewContext(fs.readFileSync(path.join(root,'uploads/lorefy-free-reads.js'),'utf8'), {window: freeWindow});
  const freeReads = freeWindow.LorefyFreeReads.works;
  const retyped = new Map(require('../uploads/catalog-sources/comic-type-fixes.json').fixes.map(f => [String(f[0]), f[1]]));
  const shelfCards = [], publisherCards = {};
  for (const {name, sourceBytes: bytes, rows} of parts) {
    for (const row of rows) {
      row.st = statusFor(row);
      if (books.awards[row.id]) row.awards = books.awards[row.id];
      if (seriesFirst.has(String(row.id))) row.seriesFirst = true;
      if (freeReads[row.id]) row.gutenberg = freeReads[row.id];
      if (comicFirst.has(String(row.id))) row.comicSeriesFirst = true;
      if (books.arabic[row.id] && (!row.ar || row.ar === row.title)) row.ar = books.arabic[row.id];
      if (identity.isRiskyCover(row.sourceCoverUrl) && covers.has(String(row.id))) row.sourceCoverUrl = covers.get(String(row.id));
      // Same rule as uploads/lorefy-catalog-quality.js, so precomputed discovery eligibility matches.
      for (const field of ['sourceCoverUrl','cover','coverImage']) {
        if (/^https?:\/\/(?:[^/]*\.)?(?:freewebnovel\.com|jarir\.com)\//i.test(String(row[field]||''))) row[field] = '';
      }
    }
    const cards = rows.map(row => {
      const card = compactRecord(row, features), from = retyped.get(String(row.id));
      // A comic retyped as manga keeps the subject-heading check it passed as a comic; library manga is not admitted by headings.
      if (from === 'كوميكس') Object.assign(card, {_recommendationEligible: covered(row) && policy.isRecommendationEligible({...row, type: from}), _discoveryEligible: covered(row) && policy.isDiscoveryEligible({...row, type: from})});
      return card;
    });
    for (const card of cards) if ((card.seriesFirst || card.awards || card.gutenberg || card.comicSeriesFirst) && card._discoveryEligible && card.sourceCoverUrl) shelfCards.push(card);
    for (const card of cards) {
      // Volume 2+ would fill a publisher page with one series; its series page lists them.
      if (card.type !== 'كوميكس' || !card._discoveryEligible || !card.sourceCoverUrl || card.catalogLevel === 'volume' && card.vol > 1) continue;
      const brand = COMIC_PUBLISHERS.find(p => p[2].test(String(card.pl || '')));
      if (brand) (publisherCards[brand[0]] = publisherCards[brand[0]] || []).push(card);
    }
    const payload = JSON.stringify(cards);
    contentHash.update(name).update(payload);
    const outputName = name.replace('.js','.json');
    fs.writeFileSync(path.join(dir,outputName),payload);
    sourceBytes+=bytes; runtimeBytes+=Buffer.byteLength(payload); count+=rows.length;
  }
  // Explore loads only a few catalog parts, so its series and award shelves get their own small file.
  const pick = (rank, test) => shelfCards.filter(test).sort((a, b) => rank(b) - rank(a) || String(a.id).localeCompare(String(b.id))).slice(0, 48);
  const shelves = new Map([...pick(card => seriesLength.get(String(card.id)) || 0, card => card.seriesFirst),
    ...pick(card => card.awards.length * 10000 + (Number(card.yr) || 0), card => card.awards),
    ...pick(card => Number(card.r) || 0, card => card.gutenberg && card.type === 'رواية'),
    ...pick(card => comicFirst.get(String(card.id)) || 0, card => card.comicSeriesFirst)].map(card => [card.id, card]));
  fs.writeFileSync(path.join(root,'uploads/lorefy-book-shelves.json'), JSON.stringify([...shelves.values()]));
  // Explore's publisher browsing: [key, name, cover, ids], series openers first; works load by id when a publisher opens.
  const publishers = COMIC_PUBLISHERS.map(([key, label]) => [key, label, (publisherCards[key] || [])
    .sort((a, b) => (comicFirst.get(String(b.id)) || 0) - (comicFirst.get(String(a.id)) || 0) || String(a.id).localeCompare(String(b.id))).slice(0, 120)])
    .filter(([, , cards]) => cards.length >= 6).map(([key, label, cards]) => [key, label, cards[0].sourceCoverUrl, cards.map(card => card.id)]);
  fs.writeFileSync(path.join(root,'uploads/lorefy-comic-publishers.json'), JSON.stringify(publishers));
  const report={sourceBytes,runtimeBytes,count,contentHash:contentHash.digest('hex')};
  fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(report));
  console.log(report);
}
if(require.main===module)main();
module.exports={compactRecord,featuresRuntime};
