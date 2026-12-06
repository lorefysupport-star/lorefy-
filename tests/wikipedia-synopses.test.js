const test=require('node:test'),assert=require('node:assert/strict');
const wiki=require('../tools/enrich-wikipedia-synopses.cjs');

test('only novels, books and comics without a real synopsis are looked up', () => {
  const filler='Dune is a رواية by Frank Herbert in Sci-Fi. This Lorefy entry includes source rating, reading progress, lists, reviews, and community discovery.';
  assert.deepEqual(wiki.needs({type:'رواية',title:'Dune',auth:'Frank Herbert',synopsis:filler}),{en:true,ar:true});
  assert.deepEqual(wiki.needs({type:'كتاب',title:'X',auth:'A B',synopsisAr:'نبذة عربية حقيقية عن الكتاب ومحتواه وأفكاره الرئيسية كما يصفها الناشر.'}),{en:true,ar:false});
  assert.equal(wiki.needs({type:'مانجا',title:'Berserk',auth:'Miura'}),null);
  assert.equal(wiki.needs({type:'رواية',title:'X',auth:'A B',synopsisEn:'A real English synopsis that is long enough to count as one.',synopsisAr:'نبذة عربية حقيقية عن الرواية وأحداثها وشخصياتها الرئيسية.'}),null);
});

test('an article is kept only when it names the author and the kind of work', () => {
  const row={type:'رواية',auth:'Herbert, Frank, 1920-1986'};
  assert.equal(wiki.surname(row.auth),'herbert');
  assert.ok(wiki.fits('Dune is a 1965 epic science fiction novel by American author Frank Herbert.',row));
  assert.ok(!wiki.fits('Dune is a 2021 American epic science fiction film directed by Denis Villeneuve.',row), 'a film of the same name is not the novel');
  assert.ok(!wiki.fits('Dune is a novel by someone else entirely.',row), 'another author');
});

test('the lead keeps whole sentences within the runtime limit and drops parentheses', () => {
  const text='Dune is a 1965 novel (first serialised in 1963) by Frank Herbert. '+'It tells a long story. '.repeat(30);
  const out=wiki.lead(text);
  assert.ok(out.length<=400&&/\.$/.test(out));
  assert.ok(!out.includes('serialised'));
  assert.equal(wiki.lead('هذا المقال عن رواية سيد الخواتم إذا كنت تبحث عن فيلم سيد الخواتم أنظر سيد الخواتم. سيد الخواتم رواية خيالية.'),'سيد الخواتم رواية خيالية.');
});

test('apply fills only missing text, keeps publisher credits and records the Wikipedia articles', () => {
  const entry={en:'Dune is a 1965 novel by Frank Herbert.',enUrl:'https://en.wikipedia.org/wiki/Dune_(novel)',ar:'كثيب رواية خيال علمي.',arUrl:'https://ar.wikipedia.org/wiki/x'};
  const row={type:'رواية',title:'Dune',auth:'Frank Herbert',synopsis:'Dune is a رواية by Frank Herbert. This Lorefy entry includes source rating.'};
  assert.equal(wiki.apply(row,entry),true);
  assert.equal(row.synopsis,entry.en);
  assert.deepEqual(row.synopsisAttribution,{source:'Wikipedia',license:'CC BY-SA 4.0',en:entry.enUrl,ar:entry.arUrl});
  const publisher={type:'كتاب',title:'Y',auth:'A B',synopsisAttribution:'https://publisher.example/y'};
  assert.equal(wiki.apply(publisher,entry),false, 'a publisher-credited work is left alone');
});

test('a series article shared by several books stays only with the book it is named after', () => {
  const works={a:{enUrl:'https://en.wikipedia.org/wiki/Shadow_and_Bone'},b:{enUrl:'https://en.wikipedia.org/wiki/Shadow_and_Bone'},c:{enUrl:'https://en.wikipedia.org/wiki/Gor'},d:{enUrl:'https://en.wikipedia.org/wiki/Gor'},e:{enUrl:'https://en.wikipedia.org/wiki/Dune_(novel)'}};
  const titles={a:'Shadow and Bone',b:'Ruin and Rising',c:'Assassin of Gor',d:'Nomads of Gor',e:'Dune'};
  assert.deepEqual([...wiki.sharedArticles(works,id=>titles[id])].sort(),['b','c','d']);
  const row={synopsisEn:'Shadow and Bone is a novel.',synopsis:'Shadow and Bone is a novel.',synopsisAr:'نبذة الناشر',synopsisAttribution:{source:'Wikipedia',license:'CC BY-SA 4.0',en:'x'}};
  assert.equal(wiki.unapply(row,{en:'Shadow and Bone is a novel.'}),true);
  assert.deepEqual(row,{synopsisAr:'نبذة الناشر'}, 'only the Wikipedia text and credit are removed');
});
