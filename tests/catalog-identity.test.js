const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const {
  organizeCatalog,
  sameWork,
  validWorkTitle
} = require('../modules/lorefy-catalog-identity.js');

function normalizationHarness() {
  const context=vm.createContext({});
  vm.runInContext('globalThis.calls=0;const original=String.prototype.normalize;String.prototype.normalize=function(){calls++;return original.apply(this,arguments);}',context);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../modules/lorefy-catalog-identity.js'),'utf8'),context);
  return {context,normalize:context.LorefyCatalogIdentity.normalizeText};
}

test('identity reuses exact short text without repeating Unicode normalization',()=>{
  const {context,normalize}=normalizationHarness();
  assert.equal(normalize('MANGA: Berserk'),'manga berserk');
  assert.equal(normalize('MANGA: Berserk'),'manga berserk');
  assert.equal(context.calls,1);
  assert.equal(normalize('   '),'');assert.equal(normalize('   '),'');
  assert.equal(context.calls,2);
});

test('identity text memo is bounded and does not retain oversized strings',()=>{
  const {context,normalize}=normalizationHarness();
  normalize('oldest');for(let i=0;i<8192;i++)normalize('unique '+i);
  const count=context.calls;normalize('oldest');assert.equal(context.calls,count+1);
  const long='x'.repeat(257);normalize(long);normalize(long);assert.equal(context.calls,count+3);
  const expanded='\uFDFA'.repeat(20);normalize(expanded);normalize(expanded);assert.equal(context.calls,count+5);
});

test('failed platform normalization is not retained in the identity memo',()=>{
  const {context,normalize}=normalizationHarness();
  vm.runInContext('const tracked=String.prototype.normalize;globalThis.fail=true;String.prototype.normalize=function(){if(fail)throw Error("Unavailable");return tracked.apply(this,arguments);}',context);
  assert.equal(normalize('Ａ'),'ａ');context.fail=false;
  assert.equal(normalize('Ａ'),'a');
});

test('identity memo preserves Unicode results and reevaluates mutable string inputs',()=>{
  const {normalize}=normalizationHarness();
  for(const value of ['Ｆｕｌｌ！','Ａ','A','JoJo’s Bizarre Adventure','\uD800','كتاب: ١٢',null,0,false]){
    const expected=String(value||'').normalize('NFKC').toLowerCase().replace(/[\u2018\u2019'`]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').replace(/\s+/g,' ').trim();
    assert.equal(normalize(value),expected);assert.equal(normalize(value),expected);
  }
  const value={title:'First',toString(){return this.title;}};
  assert.equal(normalize(value),'first');value.title='Second';assert.equal(normalize(value),'second');
});

test('Arabic ebook format suffixes and author spelling variants do not create another work',()=>{
  const base={id:'print',title:'ثلاثية غرناطة',auth:'رضوى عاشور',type:'رواية'};
  const ebook={id:'ebook',title:'ثلاثية غرناطة، كتاب إلكتروني',auth:'رضوي عاشور',type:'رواية'};
  assert.equal(sameWork(base,ebook,{}),true);
  assert.equal(sameWork(base,{...ebook,auth:'مؤلف آخر'},{}),false);
  assert.equal(sameWork(base,{...ebook,type:'كوميكس'},{}),false);
  assert.equal(sameWork({...base,title:'دليل الكتاب الإلكتروني'},ebook,{}),false);
  const aliases={};const records=[base,ebook];organizeCatalog(records,{aliases});
  assert.equal(records.length,1);assert.equal(aliases[records[0].id==='print'?'ebook':'print'],records[0].id);
});

function loadCatalogParts() {
  const uploads = path.join(__dirname, '..', 'uploads');
  const parts = fs.readdirSync(uploads)
    .filter((name) => /^lorefy-data-part\d+\.js$/.test(name))
    .sort();
  const sandbox = { window: { LorefyMangaData: [] } };
  sandbox.window.window = sandbox.window;
  parts.forEach((name) => {
    vm.runInNewContext(fs.readFileSync(path.join(uploads, name), 'utf8'), sandbox, { filename: name });
  });
  return sandbox.window.LorefyMangaData;
}

test('merges MAL and AniList records for Solo Leveling into one complete work', () => {
  const aliases = {};
  const works = [
    {
      id: 'mal-manhwa-121496-solo-leveling',
      title: 'Solo Leveling',
      type: 'مانهوا',
      auth: 'Chugong',
      yr: 2016,
      ch: 0,
      vol: 0,
      pop: 145459,
      sourceCoverUrl: 'https://cdn.myanimelist.net/solo.jpg'
    },
    {
      id: 'anilist-105398',
      title: 'Solo Leveling',
      type: 'مانهوا',
      auth: 'Seong-Rak Jang',
      yr: 2018,
      ch: 201,
      vol: 15,
      pop: 75737,
      sourceCoverUrl: 'https://s4.anilist.co/solo.jpg'
    }
  ];

  const report = organizeCatalog(works, { aliases });

  assert.equal(works.length, 1);
  assert.equal(works[0].id, 'mal-manhwa-121496-solo-leveling');
  assert.equal(works[0].ch, 201);
  assert.equal(works[0].vol, 15);
  assert.equal(aliases['anilist-105398'], works[0].id);
  assert.equal(report.duplicatesRemoved, 1);
});

test('keeps genuinely different works with the same title separate', () => {
  const works = [
    { id: 'mal-manga-13290', title: 'No Longer Human', type: 'مانجا', auth: 'Usamaru Furuya', yr: 2009 },
    { id: 'anilist-43290', title: 'No Longer Human', type: 'مانجا', auth: 'Furuya, Usamaru', yr: 2009 },
    { id: 'mal-manga-106609', title: 'No Longer Human', type: 'مانجا', auth: 'Junji Ito', yr: 2017 },
    { id: 'anilist-107790', title: 'No Longer Human', type: 'مانجا', auth: 'Itou, Junji', yr: 2017 }
  ];

  organizeCatalog(works, { aliases: {} });

  assert.equal(works.length, 2);
  assert.notEqual(works[0].yr, works[1].yr);
});

test('merges duplicate editions by matching cover or author and year', () => {
  const byCover = [
    { id: 'ol-a', title: 'Reading by Numbers', type: 'رواية', auth: 'Worpole, Ken', yr: 1984, sourceCoverUrl: 'https://covers.openlibrary.org/b/id/4160939-L.jpg' },
    { id: 'ol-b', title: 'Reading by numbers', type: 'رواية', auth: 'Ken Worpole', yr: 1984, sourceCoverUrl: 'https://covers.openlibrary.org/b/id/4160939-M.jpg' }
  ];
  assert.equal(sameWork(byCover[0], byCover[1], {}), true);
  organizeCatalog(byCover, { aliases: {} });
  assert.equal(byCover.length, 1);
});

test('merges shared coauthors when one source omits publication year in either order', () => {
  const records = [
    { id: 'known', title: 'Treasure Island', type: 'Comics', auth: 'Robert Louis Stevenson', yr: 1880 },
    { id: 'unknown', title: 'Treasure Island', type: 'Comics', auth: 'Dennis R. Shealy, Robert Louis Stevenson', yr: 0 }
  ];
  for (const order of [records, records.slice().reverse()]) {
    const works = order.map(record => ({ ...record }));
    assert.equal(sameWork(works[0], works[1], {}), true);
    organizeCatalog(works, { aliases: {} });
    assert.equal(works.length, 1);
  }
});

test('bounds same-title organization for hostile large groups', () => {
  const works = Array.from({ length: 2000 }, (_, index) => ({
    id: `remote-${index}`,
    title: 'Same Title',
    type: 'مانجا',
    yr: 1980 + (index % 40)
  }));
  const started = Date.now();
  const report = organizeCatalog(works, { aliases: {} });
  const elapsed = Date.now() - started;

  assert.equal(report.after, 2000);
  assert.equal(report.duplicatesRemoved, 0);
  assert.ok(elapsed < 1000, `same-title organization took ${elapsed}ms`);
});

test('bounds colliding author-year candidates without changing their identity result', () => {
  const works = Array.from({ length: 8000 }, (_, index) => ({
    id: `remote-colliding-${index}`,
    title: 'Same Title',
    type: 'Manga',
    auth: 'Same Author',
    yr: 2000
  }));
  const started = Date.now();
  const report = organizeCatalog(works, { aliases: {} });
  const elapsed = Date.now() - started;

  assert.equal(report.after, 1);
  assert.equal(report.duplicatesRemoved, 7999);
  assert.equal(works[0]._catalogMergedIds.length, 8000);
  assert.equal(new Set(works[0]._catalogMergedIds).size, 8000);
  assert.ok(elapsed < 5000, `colliding author-year organization took ${elapsed}ms`);
});

test('rejects empty and numeric-only catalog titles', () => {
  assert.equal(validWorkTitle(''), false);
  assert.equal(validWorkTitle('12'), false);
  assert.equal(validWorkTitle('  '), false);
  assert.equal(validWorkTitle('One Piece'), true);
  assert.equal(validWorkTitle('1984: A Novel'), true);
});

test('batched merged IDs preserve pairwise metadata and serialization order', () => {
  const {mergeRecord} = require('../modules/lorefy-catalog-identity.js');
  for (const initial of [undefined, null, [], ['legacy-primary']]) {
    const inputs = [
      {id:'primary',title:'Same Title',type:'Manga',auth:'Author',yr:2000,pop:1000},
      {id:'second',title:'Same Title',type:'Manga',auth:'Author',yr:2000,pop:10,_catalogMergedIds:['previous','second']},
      {id:'third',title:'Same Title',type:'Manga',auth:'Author',yr:2000,pop:10,_catalogMergedIds:['previous','third']}
    ];
    if (initial !== undefined) inputs[0]._catalogMergedIds = initial;
    const expected = structuredClone(inputs[0]);
    mergeRecord(expected,inputs[1]); mergeRecord(expected,inputs[2]);
    const grouped = structuredClone(inputs); organizeCatalog(grouped,{aliases:{}});
    delete grouped[0]._catalogIdentityKey;
    assert.equal(JSON.stringify(grouped[0]),JSON.stringify(expected));
  }
});

test('organizes all bundled catalog parts with no remaining duplicate identities', () => {
  const works = loadCatalogParts();
  const before = works.length;
  const report = organizeCatalog(works, { aliases: {} });

  assert.ok(report.duplicatesRemoved > 500, `expected a library-wide cleanup, removed ${report.duplicatesRemoved}`);
  assert.ok(works.length < before);
  assert.ok(works.every((work) => validWorkTitle(work.title, work)));

  const solo = works.filter((work) => work.type === 'مانهوا' && work.title.toLowerCase() === 'solo leveling');
  assert.equal(solo.length, 1);

  const exactTitleGroups = new Map();
  works.forEach((work) => {
    const key = `${work.type}|${work.title.toLowerCase()}`;
    if (!exactTitleGroups.has(key)) exactTitleGroups.set(key, []);
    exactTitleGroups.get(key).push(work);
  });
  for (const group of exactTitleGroups.values()) {
    for (let i = 0; i < group.length; i += 1) {
      for (let j = i + 1; j < group.length; j += 1) {
        assert.equal(sameWork(group[i], group[j], {}), false, `${group[i].id} duplicates ${group[j].id}`);
      }
    }
  }
});

test('browser bootstrap organizes loaded catalog parts before the app mounts', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'modules', 'lorefy-catalog-identity.js'), 'utf8');
  const sandbox = {
    window: {
      LorefyMangaData: [
        { id: 'mal-manhwa-1', title: 'Solo Leveling', type: 'مانهوا', auth: 'Chugong', yr: 2016 },
        { id: 'anilist-1', title: 'Solo Leveling', type: 'مانهوا', auth: 'Seong-Rak Jang', yr: 2018 }
      ],
      LorefyCatalogAliases: {}
    }
  };
  sandbox.window.window = sandbox.window;

  vm.runInNewContext(source, sandbox, { filename: 'lorefy-catalog-identity.js' });

  assert.equal(sandbox.window.LorefyMangaData.length, 1);
  assert.equal(sandbox.window.LorefyCatalogAliases['anilist-1'], 'mal-manhwa-1');
});

test('every catalog entrypoint organizes records before refreshing the interface', () => {
  const root = path.join(__dirname, '..');
  const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const loader = fs.readFileSync(path.join(root, 'modules', 'lorefy-catalog-loader.js'), 'utf8');
  const updater = fs.readFileSync(path.join(root, 'modules', 'lorefy-catalog-updater.js'), 'utf8');
  const apiCatalog = fs.readFileSync(path.join(root, 'modules', 'lorefy-api-catalog.js'), 'utf8');

  const identityAt = index.indexOf('modules/lorefy-catalog-identity.js');
  const appAt = index.indexOf('uploads/files/lorefy-app.js');
  assert.ok(identityAt > 0 && identityAt < appAt, 'catalog identity must run before the app');

  assert.ok(loader.indexOf('LorefyCatalogIdentity.organizeCatalog') < loader.indexOf('__lorefyIngest'));
  assert.ok(updater.indexOf('LorefyCatalogIdentity.organizeCatalog') < updater.indexOf('__lorefyIngest'));
  assert.match(apiCatalog, /LorefyCatalogIdentity\.uniqueWorks/);
  assert.match(apiCatalog, /LorefyCatalogIdentity\.sameWork/);
});

test('duplicates across sources merge despite articles, initials, accents and pen-name notes', () => {
  const work = (id, title, auth, yr, type = 'book') => ({ id, title, auth, yr, type });
  assert.equal(sameWork(work('a', 'The Mirror of Her Dreams', 'Stephen R. Donaldson', 1986), work('b', 'Mirror of Her Dreams', 'Stephen R. Donaldson', 1986)), true);
  assert.equal(sameWork(work('a', 'Bestsellers', 'C. Bloom', 2002), work('b', 'Bestsellers', 'Clive Bloom', 2002)), true);
  assert.equal(sameWork(work('a', 'Uzumaki', 'Itou Junji', 1998, 'manga'), work('b', 'Uzumaki', 'Junji Itō', 2007, 'manga')), true);
  assert.equal(sameWork(work('a', 'Run, Meil', 'Ellianyang', 2022, 'manhwa'), work('b', 'Run, Meil', 'Ellian Yang (엘리아냥)', 2022, 'manhwa')), true);
  assert.equal(sameWork(work('a', "Mike Mignola's B.P.R.D", 'Mike Mignola', 2003, 'comics'), work('b', 'Mike Mignolas Bprd', 'Mike Mignola', 0, 'comics')), true);
  // Different people and different comic runs stay apart.
  assert.equal(sameWork(work('a', 'Wild Worlds', 'Alan Moore', 1997), work('b', 'Wild Worlds', 'John Francis Moore', 1999)), false);
  assert.equal(sameWork(work('a', 'Batman (2011)', 'Scott Snyder', 2011, 'comics'), work('b', 'Batman (2016)', 'Scott Snyder', 2016, 'comics')), false);
  assert.equal(sameWork(work('a', 'Dune', 'Frank Herbert', 1965), work('b', 'Dune', 'Brian Herbert', 2020)), false);
});

test('a merged work shows a provider cover instead of MyAnimeList, retailer or piracy art', () => {
  const works = [
    { id: 'mal-manga-664-akira', title: 'Akira', type: 'manga', auth: 'Otomo, Katsuhiro', yr: 1982, sourceCoverUrl: 'https://cdn.myanimelist.net/images/manga/3/271629l.jpg' },
    { id: 'ol-OL1W', title: 'Akira', type: 'manga', auth: 'Katsuhiro Ōtomo', yr: 2001, sourceCoverUrl: 'https://covers.openlibrary.org/b/id/814991-L.jpg' },
    { id: 'anilist-30664', title: 'Akira', type: 'manga', auth: 'Katsuhiro Otomo', yr: 1982, sourceCoverUrl: 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30664.jpg' }
  ];
  organizeCatalog(works, { aliases: {} });
  const [work] = works;
  assert.equal(works.length, 1);
  assert.equal(work.id, 'mal-manga-664-akira');
  assert.equal(work.sourceCoverUrl, 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30664.jpg');
});

test('the Three Days of Happiness novel stays apart from its manga instead of posing as one', () => {
  const identity = require('../modules/lorefy-catalog-identity.js');
  const records = [
    { id: 'mal-manga-126479-mikkakan-no-koufuku', title: 'Three Days of Happiness', type: 'مانجا', yr: 2013, auth: 'Miaki, Sugaru' },
    { id: 'anilist-98361', title: 'Three Days of Happiness', type: 'لايت نوفل', yr: 2013, auth: 'Sugaru Miaki' },
    { id: 'mal-manga-100448-jumyou-wo-kaitotte-moratta-ichinen-ni-tsuki-ichimanen-de', title: 'Three Days of Happiness', type: 'مانجا', yr: 2016, auth: 'Taguchi, Shouichi' },
    { id: 'anilist-97553', title: 'Three Days of Happiness', type: 'مانجا', yr: 2016, auth: 'Shouichi Taguchi' }
  ];
  const aliases = {};
  const result = identity.organizeCatalog(records, { aliases });
  assert.deepEqual(result.items.map(work => [work.type, work.yr]).sort(), [['لايت نوفل', 2013], ['مانجا', 2016]]);
  const home = id => aliases[id] || id;
  const novel = result.items.find(work => work.yr === 2013).id;
  assert.equal(home('mal-manga-126479-mikkakan-no-koufuku'), novel);
  assert.equal(home('anilist-98361'), novel);
});
