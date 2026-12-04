const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const api = require('../modules/lorefy-author-page.js');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

const works = [
  {id: 1, title: 'Berserk', author: 'Miura, Kentarou', type: 'مانجا', year: 1989},
  {id: 2, title: 'Gigantomakhia', author: 'Kentarou Miura', type: 'مانجا', year: 2013},
  {id: 3, title: 'New Saga', author: 'Jun Miura', type: 'مانجا', year: 2014},
  {id: 4, title: 'Other', author: 'Someone Else', type: 'رواية'}
];

test('search matches authors by word prefix, merging name orders', () => {
  assert.deepEqual(api.matchAuthors('miura', works, 5), [
    {key: 'kentaro miura', name: 'Miura, Kentarou', count: 2},
    {key: 'jun miura', name: 'Jun Miura', count: 1}
  ]);
  assert.deepEqual(api.matchAuthors('ken mi', works, 5).map(a => a.key), ['kentaro miura']);
  assert.deepEqual(api.matchAuthors('iura', works, 5), []);
  assert.equal(api.authorKey('Miura, Kentarou'), api.authorKey('Kentarou Miura'));
});

test('the Top authors picker searches the whole catalog, not the first 600 works', () => {
  const catalog = Array.from({length: 700}, (_, i) => ({id: i, title: 'W' + i, author: i === 650 ? 'Ursula Le Guin' : 'Filler Person'}));
  assert.deepEqual(api.matchAuthors('guin', catalog, 12), []);
  assert.deepEqual(api.matchAuthors('guin', catalog, 12, Infinity).map(a => a.name), ['Ursula Le Guin']);
  const source = read('modules/lorefy-author-page.js');
  assert.match(source, /matchAuthors\(query, global\.LorefyMangaData \|\| \[\], 12, Infinity\)/);
  // Messages go through the app's real toast; LorefyToast never existed.
  assert.match(source, /global\.LorefyUI\.toast\(text\)/);
  assert.doesNotMatch(source, /LorefyToast/);
  // A search fallback must name one of the author's works, so a namesake's photo and bio are dropped.
  assert.match(source, /titles\.some\(function \(title\) \{ return text\.indexOf\(title\) >= 0; \}\) \? hit : null/);
});

test('catalog "Last, First" names display as "First Last" only when unambiguous', () => {
  assert.equal(api.displayName('Miura, Kentarou'), 'Kentarou Miura');
  assert.equal(api.displayName('Smith, J., 1950'), 'Smith, J., 1950');
  assert.equal(api.displayName('Jun Miura'), 'Jun Miura');
});

test('stats count works, formats, years and owned copies', () => {
  assert.deepEqual(api.stats(works.slice(0, 2), {1: {}}), {works: 2, types: ['مانجا'], from: 1989, to: 2013, owned: 1});
  assert.deepEqual(api.stats([works[3]], null), {works: 1, types: ['رواية'], from: 0, to: 0, owned: 0});
});

test('top authors are unique, capped at four, and keep only https images', () => {
  const top = api.normalizeTop([
    {key: 'a', name: 'A', image: 'http://x'}, {key: 'a', name: 'A'}, {key: 'b', name: 'B', image: 'https://y'},
    {key: 'c', name: 'C'}, {key: 'd', name: 'D'}, {key: 'e', name: 'E'}, null
  ]);
  assert.equal(api.TOP_MAX, 4);
  assert.deepEqual(top.map(t => t.key), ['a', 'b', 'c', 'd']);
  assert.equal(top[0].image, '');
  assert.equal(top[1].image, 'https://y');
  // Account sync covers lorefy.user.* keys.
  assert.match(api.K_TOP, /^lorefy\.user\./);
  assert.match(api.K_RATINGS, /^lorefy\.user\./);
});

test('wikidata years read the claim time, and missing claims give 0', () => {
  assert.equal(api.wikidataYear({P569: [{mainsnak: {datavalue: {value: {time: '+1966-07-11T00:00:00Z'}}}}]}, 'P569'), 1966);
  assert.equal(api.wikidataYear({}, 'P570'), 0);
});

test('search, work detail and the page are wired in and cache-pinned', () => {
  assert.match(read('uploads/files/lorefy-app.js'), /window\.LorefyAuthorPage&&React\.createElement\(window\.LorefyAuthorPage\.SearchMatch,\{query:re,works:r,language:W\}\)/);
  assert.match(read('modules/lorefy-product-tools.js'), /global\.LorefyAuthorPage && global\.LorefyAuthorPage\.open\(author\)\) return;/);
  for (const file of ['index.html', 'sw.js']) {
    const text = read(file);
    assert.ok(text.includes('modules/lorefy-author-page.js?v=20261204-author-votes-v1'), file);
    assert.ok(text.includes('styles/lorefy-author-page.css?v=20261204-author-votes-v1'), file);
  }
  const css = read('styles/lorefy-author-page.css');
  assert.doesNotMatch(css, /letter-spacing:\s*[^0\s]/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /prefers-reduced-transparency/);
});

test('romanization variants of one author share a key and a search row', () => {
  for (const [a, b] of [['Eiichirou Oda', 'Oda, Eiichirō'], ['Yuuki Tabata', 'Tabata Yuki'], ['Kentarou Miura', 'Kentaro Miura']]) assert.equal(api.authorKey(a), api.authorKey(b), a);
  assert.notEqual(api.authorKey('Jun Miura'), api.authorKey('Kentaro Miura'));
  const rows = api.matchAuthors('oda', [{id: 1, author: 'Eiichirou Oda'}, {id: 2, author: 'Eiichiro Oda'}], 5);
  assert.deepEqual(rows.map(r => [r.key, r.count]), [['eiichiro oda', 2]]);
});

test('portraits fall back to Wikidata P18, then to the matching AniList creator', () => {
  assert.equal(api.commonsImage({P18: [{mainsnak: {datavalue: {value: 'Hajime Isayama 2019.jpg'}}}]}),
    'https://commons.wikimedia.org/wiki/Special:FilePath/Hajime_Isayama_2019.jpg?width=480');
  assert.equal(api.commonsImage({}), '');
  const staff = (full, image, jobs = ['Mangaka'], extra = {}) => ({name: {full, native: '', alternative: [], ...extra}, image: {large: image}, primaryOccupations: jobs});
  const img = 'https://s4.anilist.co/file/anilistcdn/staff/large/n1.png';
  // Romanization and hyphen variants match; word order does not matter.
  assert.equal(api.staffImage([staff('Eiichirou Oda', img)], 'Oda, Eiichiro'), img);
  assert.equal(api.staffImage([staff('Yong-Je Park', img)], 'Yongje Park'), img);
  assert.equal(api.staffImage([staff('Someone', img, [], {native: '尾田栄一郎'})], '尾田栄一郎'), img);
  // A namesake who does not write or draw, AniList's placeholder, a different person, or http are all rejected.
  assert.equal(api.staffImage([staff('Eiichirou Oda', img, ['Voice Actor'])], 'Eiichiro Oda'), '');
  assert.equal(api.staffImage([staff('Chu-Gong', 'https://s4.anilist.co/file/anilistcdn/staff/large/default.jpg', ['Writer'])], 'Chugong'), '');
  assert.equal(api.staffImage([staff('Tomohito Oda', img)], 'Eiichiro Oda'), '');
  assert.equal(api.staffImage([staff('Eiichirou Oda', 'http://x/y.png')], 'Eiichiro Oda'), '');
  const source = read('modules/lorefy-author-page.js');
  assert.match(source, /gateway\('anilist', 'https:\/\/graphql\.anilist\.co'\)/);
  // AniList only fills a missing portrait; it never replaces the Wikipedia image.
  assert.match(source, /if \(result && result\.image\) return result;\s*return aniListPortrait\(name\)/);
});

test('visitors see the owner Top authors through a narrow, guarded projection', () => {
  const sql = read('supabase/migrations/20261204190000_profile_top_authors.sql');
  for (const guard of ['auth.uid() is not null', 'not p.is_private', 'not private.author_has_blocked_viewer', 'not private.reader_has_blocked_author',
    'position<=4', "~* '^https://'", "~ '^[1-5]$'", 'revoke all on function public.get_public_profile_top_authors(uuid) from public, anon',
    'grant execute on function public.get_public_profile_top_authors(uuid) to authenticated']) assert.ok(sql.includes(guard), guard);
  // Only the two author keys are read from user_state.
  assert.deepEqual([...sql.matchAll(/us\.data->>'([^']+)'/g)].map(m => m[1]), ['lorefy.user.profileTopAuthors.v1', 'lorefy.user.authorRatings.v1']);
  assert.match(read('backend/lorefy-backend.js'), /rpc\("get_public_profile_top_authors", \{ profile_ref:profileId \}\)/);
  const page = read('modules/lorefy-public-profile.js');
  assert.match(page, /shelf\('characters', characters\.map\(characterCard\)\),\s*authorsShelf\(\),/);
  assert.match(page, /onClick:\(\) => pages\.open\(author\.name\)/);
});

test('author votes: one vote per reader that moves or clears, and a divisive mark only for a close, real split', () => {
  const start = { likes: 6, dislikes: 4, mine: 0 };
  assert.deepEqual(api.tally(start, 1), { likes: 7, dislikes: 4, mine: 1 });
  assert.deepEqual(api.tally({ likes: 7, dislikes: 4, mine: 1 }, -1), { likes: 6, dislikes: 5, mine: -1 }, 'switching moves the vote');
  assert.deepEqual(api.tally({ likes: 6, dislikes: 5, mine: -1 }, 0), { likes: 6, dislikes: 4, mine: 0 }, 'tapping again clears it');
  assert.deepEqual(api.cleanVotes({ likes: '3', dislikes: -2, mine: 5 }), { likes: 3, dislikes: 0, mine: 0 });
  assert.equal(api.verdictOf(5, 5).divisive, true);
  assert.equal(api.verdictOf(3, 2).divisive, false, 'too few votes');
  assert.equal(api.verdictOf(9, 3).divisive, false, '75% is not a split');
  assert.equal(api.verdictOf(0, 0).share, 0);
});

test('author votes live behind two guarded functions with the reaction rate limit', () => {
  const sql = read('supabase/migrations/20261204200000_author_votes.sql');
  assert.match(sql, /primary key \(author_key, user_id\)/);
  assert.match(sql, /alter table public\.author_votes enable row level security;\s*revoke all on table public\.author_votes from public, anon, authenticated;/);
  assert.match(sql, /perform private\.consume_reaction_quota\(\);/);
  assert.match(sql, /grant execute on function public\.set_author_vote\(text, integer\) to authenticated;/);
  assert.doesNotMatch(sql, /to anon/);
  const backend = read('backend/lorefy-backend.js');
  assert.match(backend, /rpc\("set_author_vote", \{ author_ref:authorKey, vote_value:vote > 0 \? 1 : vote < 0 \? -1 : 0 \}\)/);
});
